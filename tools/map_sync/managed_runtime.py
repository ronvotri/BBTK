"""Transactional activation of verified builds in a dedicated LOCAL test runtime."""
import hashlib
import json
import os
from contextlib import contextmanager
from pathlib import Path
import uuid
from .restore_build import restore_build, validate_artifact_files, validate_build
from .otbm import sidecars, resolve_sidecar


def _read(path):
    return json.loads(path.read_text(encoding='utf8'))


def _write(path, value):
    temp = path.with_name(path.name + '.' + uuid.uuid4().hex + '.tmp')
    with temp.open('w', encoding='utf8') as stream:
        json.dump(value, stream, sort_keys=True, indent=2)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temp, path)


def _overlaps(a, b):
    return a.is_relative_to(b) or b.is_relative_to(a)


def init_runtime(root, original_source, protected=()):
    root = Path(root).resolve()
    original = Path(original_source).resolve()
    guards = [original, Path(__file__).resolve().parents[2]] + [Path(p).resolve() for p in protected]
    if root.exists() or any(_overlaps(root, p) for p in guards):
        raise ValueError('Managed test runtime requires a NEW separate folder')
    root.mkdir(parents=True, exist_ok=False)
    owner = uuid.uuid4().hex
    _write(root / '.bbtk-runtime.json', dict(schema=1, owner=owner, root=str(root),
           originalSource=str(original), protected=[str(p) for p in guards]))
    for name in ('versions', 'staging'):
        (root / name).mkdir()
    _write(root / 'runtime-state.json', dict(schema=1, owner=owner, current=None, previous=None, sequence=0))
    return dict(status='PASS', managedTestRuntime=True, runtimeWritten=False, root=str(root),
                originalSourceWritten=False, originalGameWritten=False)


def _load(root):
    root = Path(root).resolve()
    config = _read(root / '.bbtk-runtime.json')
    state = _read(root / 'runtime-state.json')
    if (config.get('schema') != 1 or config.get('root') != str(root)
            or state.get('schema') != 1 or state.get('owner') != config.get('owner')
            or any(_overlaps(root, Path(p).resolve()) for p in config['protected'])):
        raise ValueError('Invalid managed runtime identity')
    # Refuse redirected directories before any rename/write.
    for path in root.rglob('*'):
        if path.is_symlink() or (hasattr(path, 'is_junction') and path.is_junction()):
            raise ValueError('Linked entries are not allowed in managed runtime')
    return root, config, state


def relocate_runtime(root, original_source, protected=()):
    """Adopt an intact copied Studio runtime; never repair or rewrite game files.

    Only the local ownership marker contains an absolute root. Rebind it after
    checking every active/previous artifact and the unchanged owner/state.
    Interrupted activation, links or edited game data stay blocked.
    """
    root = Path(root).resolve()
    config, state = _read(root / '.bbtk-runtime.json'), _read(root / 'runtime-state.json')
    if config.get('root') == str(root):
        _load(root)
        return False
    guards = [Path(original_source).resolve(), Path(__file__).resolve().parents[2]] + [Path(p).resolve() for p in protected]
    if (config.get('schema') != 1 or state.get('schema') != 1 or not config.get('owner')
            or config['owner'] != state.get('owner') or any(_overlaps(root,p) for p in guards)
            or (root / '.sync.lock').exists() or (root / 'transaction.json').exists()):
        raise ValueError('Copied runtime identity/transaction requires review; no files changed')
    for path in root.rglob('*'):
        if path.is_symlink() or (hasattr(path,'is_junction') and path.is_junction()):
            raise ValueError('Linked copied runtime refused')
    if state.get('current'):
        _verify(root, state['current'], root / 'game')
    elif (root / 'game').exists():
        raise ValueError('Unowned copied game files refused')
    if state.get('previous'):
        _verify(root,state['previous'],_version(root,state['previous']) / 'site')
    # Preserve the old marker as read-only migration evidence. No artifact or
    # save is touched; the owner token/state remain exactly the same.
    history = root / ('relocation-'+uuid.uuid4().hex+'.json')
    _write(history, config)
    _write(root / '.bbtk-runtime.json',dict(config,root=str(root),originalSource=str(Path(original_source).resolve()),
                                           protected=[str(p) for p in guards]))
    _load(root)
    return True


@contextmanager
def _lock(root, name='.sync.lock'):
    path = root / name
    token = uuid.uuid4().hex
    with path.open('x', encoding='utf8') as stream:
        json.dump(dict(pid=os.getpid(), token=token), stream)
    try:
        yield
    finally:
        if path.exists() and _read(path).get('token') == token:
            path.unlink()


def _version(root, identity):
    if not isinstance(identity, str) or len(identity) != 64 or any(c not in '0123456789abcdef' for c in identity):
        raise ValueError('Invalid version identity')
    return root / 'versions' / identity


def _verify(root, identity, site):
    record = _read(_version(root, identity) / 'record.json')
    files = record['artifactFiles']
    if hashlib.sha256(json.dumps(files, sort_keys=True, separators=(',', ':')).encode()).hexdigest() != identity:
        raise ValueError('Version manifest changed')
    validate_artifact_files(site, files, exact=True)


def _move(root, source, target):
    if not source.resolve().is_relative_to(root) or not target.resolve().is_relative_to(root) or target.exists():
        raise ValueError('Unsafe managed runtime move')
    source.rename(target)


def _recover(root, config, state):
    journal = root / 'transaction.json'
    if not journal.exists():
        return state
    tx = _read(journal)
    before, after = tx['before'], tx['after']
    if (before.get('owner') != config['owner'] or after.get('owner') != config['owner']
            or state not in (before, after) or after['sequence'] != before['sequence'] + 1):
        raise ValueError('Invalid runtime transaction')
    game = root / 'game'
    if game.exists():
        try:
            _verify(root, after['current'], game)
        except (OSError, ValueError, KeyError):
            if state != before or not before['current']:
                raise ValueError('Unrecognized active files; preserved for review')
            _verify(root, before['current'], game)
            journal.unlink()
            return before
        if before['current']:
            _verify(root, before['current'], _version(root, before['current']) / 'site')
        _write(root / 'runtime-state.json', after)
        journal.unlink()
        return after
    if state != before:
        raise ValueError('Committed runtime missing; recovery needs review')
    if before['current']:
        archive = _version(root, before['current']) / 'site'
        _verify(root, before['current'], archive)
        _move(root, archive, game)
    journal.unlink()
    return before


def _switch(root, config, state, identity):
    if state['current'] == identity:
        _verify(root, identity, root / 'game')
        return state
    site = _version(root, identity) / 'site'
    _verify(root, identity, site)
    if state['current']:
        _verify(root, state['current'], root / 'game')
    elif (root / 'game').exists():
        raise ValueError('Unmanaged game folder')
    after = dict(state, current=identity, previous=state['current'], sequence=state['sequence'] + 1)
    _write(root / 'transaction.json', dict(before=state, after=after))
    if state['current']:
        _move(root, root / 'game', _version(root, state['current']) / 'site')
    _move(root, site, root / 'game')
    _write(root / 'runtime-state.json', after)
    (root / 'transaction.json').unlink()
    return after


def _result(root, state):
    return dict(status='PASS', managedTestRuntime=True, runtimeWritten=True,
                originalSourceWritten=False, originalGameWritten=False,
                artifact=str(root / 'game'), entry=str(root / 'game/index.html'), state=state)


def _verify_live_map(receipt, map_path):
    from .source_variants import verify_source
    location = receipt.get('sourceRelativeToMap')
    verify_source(receipt, Path(map_path).resolve().parent / location if location else None)
    path = Path(map_path).resolve()
    initial = hashlib.sha256(path.read_bytes()).hexdigest()
    paths = [path] + [resolve_sidecar(path, name) for name in sidecars(path).values()]
    dialogue = path.with_name(path.name + '.npcs.json')
    if dialogue.is_symlink():
        raise ValueError('NPC dialogue cannot be a symlink')
    if dialogue.is_file():
        paths.append(dialogue)
    actual = {p.relative_to(path.parent).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
    if actual.get(path.name) != initial or not receipt.get('mapFiles') or actual != receipt['mapFiles']:
        raise ValueError('Editable map changed or build has no map binding; rebuild first')


def activate_build(build, runtime_root, map_path=None):
    root, config, state = _load(runtime_root)
    build = Path(build).resolve()
    if _overlaps(root, build):
        raise ValueError('Build must be outside managed runtime')
    receipt = _read(build / 'build-test.json')
    if map_path is not None:
        if _overlaps(root, Path(map_path).resolve().parent):
            raise ValueError('Editable map overlaps managed test runtime')
        _verify_live_map(receipt, map_path)
    with _lock(root):
        state = _recover(root, config, state)
        receipt, _ = validate_build(build)
        files = receipt['artifactFiles']
        identity = hashlib.sha256(json.dumps(files, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
        version = _version(root, identity)
        if not version.exists():
            stage = root / 'staging' / uuid.uuid4().hex
            stage.mkdir()
            restore_build(build, stage / 'site', config['originalSource'])
            _write(stage / 'record.json', dict(artifactFiles=files, build=str(build)))
            _move(root, stage, version)
        if map_path is not None:
            _verify_live_map(receipt, map_path)
        return _result(root, _switch(root, config, state, identity))


def rollback_runtime(runtime_root):
    root, config, state = _load(runtime_root)
    with _lock(root):
        state = _recover(root, config, state)
        if not state['previous']:
            raise ValueError('No previous verified runtime')
        return _result(root, _switch(root, config, state, state['previous']))


def _process_alive(pid):
    if not isinstance(pid, int) or pid <= 0:
        raise ValueError('Invalid lock PID; preserve lock for review')
    if os.name == 'nt':
        import ctypes
        from ctypes import wintypes
        kernel = ctypes.WinDLL('kernel32', use_last_error=True)
        kernel.OpenProcess.argtypes = (wintypes.DWORD, wintypes.BOOL, wintypes.DWORD)
        kernel.OpenProcess.restype = wintypes.HANDLE
        kernel.GetExitCodeProcess.argtypes = (wintypes.HANDLE, ctypes.POINTER(wintypes.DWORD))
        kernel.CloseHandle.argtypes = (wintypes.HANDLE,)
        handle = kernel.OpenProcess(0x1000, False, pid)
        if not handle:
            return ctypes.get_last_error() != 87  # Access denied/unknown => preserve lock.
        try:
            code = wintypes.DWORD()
            return not kernel.GetExitCodeProcess(handle, ctypes.byref(code)) or code.value == 259
        finally:
            kernel.CloseHandle(handle)
    try:
        os.kill(pid, 0)
        return True
    except ProcessLookupError:
        return False
    except PermissionError:
        return True


@contextmanager
def _recovery_guard(root):
    # OS-owned advisory lock releases automatically if recovery itself crashes.
    # Keep its file: unlinking a locked inode would permit a second lock owner.
    with (root / '.recovery.lock').open('a+b') as stream:
        if stream.tell() == 0:
            stream.write(b'0')
            stream.flush()
        stream.seek(0)
        if os.name == 'nt':
            import msvcrt
            msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(stream.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            yield
        finally:
            stream.seek(0)
            if os.name == 'nt':
                msvcrt.locking(stream.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(stream.fileno(), fcntl.LOCK_UN)


def recover_runtime(runtime_root):
    root, config, state = _load(runtime_root)
    # Serialize stale-lock recovery itself. Normal writers never remove locks.
    with _recovery_guard(root):
        lock = root / '.sync.lock'
        if lock.exists():
            old = lock.read_bytes()
            if _process_alive(json.loads(old)['pid']):
                raise ValueError('Runtime worker is still alive; lock preserved')
            if lock.read_bytes() != old:
                raise ValueError('Lock changed during recovery')
            lock.unlink()
        with _lock(root):
            return _result(root, _recover(root, config, state))


def inspect_runtime(runtime_root):
    root, config, state = _load(runtime_root)
    if (root / 'transaction.json').exists():
        raise ValueError('Interrupted transaction; run recover-runtime first')
    if state['current']:
        _verify(root, state['current'], root / 'game')
    return dict(_result(root, state), runtimeWritten=False)
