"""Immutable editable-world backups; never write to Original Source."""
from pathlib import Path, PureWindowsPath
import datetime
import hashlib
import json
import os
import shutil
import uuid
from .otbm import sidecars, resolve_sidecar


def backup(map_path, backup_root, original_source):
    map_path, root, original = [Path(p).resolve() for p in (map_path, backup_root, original_source)]
    repository = Path(__file__).resolve().parents[2]
    if (map_path.is_relative_to(original) or root.is_relative_to(original)
            or root.is_relative_to(map_path.parent) or root.is_relative_to(repository)):
        raise ValueError('Backup requires a separate editable world and backup directory')
    initial_map_hash = hashlib.sha256(map_path.read_bytes()).hexdigest()
    paths = [map_path] + [resolve_sidecar(map_path, name) for name in sidecars(map_path).values()]
    dialogue = map_path.with_name(map_path.name + '.npcs.json')
    if dialogue.is_symlink():
        raise ValueError('NPC dialogue cannot be a symlink')
    if dialogue.exists():
        if not dialogue.is_file() or dialogue.stat().st_size > 5000000 or dialogue in paths:
            raise ValueError('Invalid NPC companion file')
        paths.append(dialogue)
    before = {p.relative_to(map_path.parent).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
    if before[map_path.name] != initial_map_hash:
        raise ValueError('Map changed while discovering sidecars; retry after Save completes')
    root.mkdir(parents=True, exist_ok=True)
    identifier = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ-') + uuid.uuid4().hex[:12]
    temporary, final = root / (identifier + '.pending'), root / identifier
    temporary.mkdir()
    for source in paths:
        target = temporary / source.relative_to(map_path.parent)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
    after = {p.relative_to(map_path.parent).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
    copied = {name: hashlib.sha256((temporary / name).read_bytes()).hexdigest() for name in before}
    if before != after or before != copied:
        (temporary / 'ABORTED.txt').write_text('Source changed while copying. This is not a valid backup. Retry after Save completes.', encoding='utf-8')
        raise ValueError('Editable map changed while backing up; incomplete copy retained as .pending')
    manifest = {'schema': 1, 'map': map_path.name, 'files': before, 'originalSourceUntouched': True}
    (temporary / 'backup.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    os.replace(temporary, final)
    return {'backup': str(final), **manifest}


def restore_copy(backup_path, destination, original_source):
    """Restore only into a NEW separate directory; never replace an open world."""
    backup_path, destination, original = [Path(p).resolve() for p in (backup_path, destination, original_source)]
    if (destination.is_relative_to(original) or destination.is_relative_to(Path(__file__).resolve().parents[2])
            or destination.is_relative_to(backup_path)
            or backup_path.is_relative_to(destination) or destination.exists()):
        raise ValueError('Restore requires a new directory outside Original Source and backup')
    manifest = json.loads((backup_path / 'backup.json').read_text(encoding='utf-8'))
    if not isinstance(manifest, dict) or manifest.get('schema') != 1 or not isinstance(manifest.get('files'), dict) or not manifest['files']:
        raise ValueError('Invalid backup manifest')
    files, windows_names = {}, set()
    for name, expected in manifest['files'].items():
        if not isinstance(name, str) or (PureWindowsPath(name).drive or PureWindowsPath(name).root):
            raise ValueError('Invalid backup relative file name')
        normalized = name.replace('\\', '/')
        # A manifest must also be unambiguous when restored on Windows from
        # a case-sensitive filesystem; Spawn.xml and spawn.xml are one target.
        windows_name = normalized.casefold()
        if any(part in ('', '.', '..') for part in normalized.split('/')) or windows_name in windows_names:
            raise ValueError('Ambiguous backup relative file name')
        windows_names.add(windows_name)
        files[normalized] = expected
    if not isinstance(manifest.get('map'), str) or manifest['map'] not in files:
        raise ValueError('Backup map is absent from manifest')
    for name, expected in files.items():
        if not isinstance(name, str) or not isinstance(expected, str) or name == 'INCOMPLETE.txt':
            raise ValueError('Invalid backup file entry')
        target = (backup_path / name).resolve()
        if (not target.is_relative_to(backup_path)
                or Path(name).is_absolute() or not target.is_file() or len(expected) != 64
                or hashlib.sha256(target.read_bytes()).hexdigest() != expected):
            raise ValueError('Unsafe or damaged backup file: ' + str(name))
    # Confirm all sidecars referenced by the saved OTBM are actually covered by
    # the manifest. Do not load a stray file that was never backed up.
    restored_map = backup_path / manifest['map']
    for name in sidecars(restored_map).values():
        source = resolve_sidecar(restored_map, name)
        if source.relative_to(backup_path).as_posix() not in files:
            raise ValueError('Referenced sidecar missing from backup manifest')
    destination.parent.mkdir(parents=True, exist_ok=True)
    # Atomic directory reservation refuses an existing destination on every OS.
    # A failed copy remains explicitly incomplete; no active world is replaced.
    destination.mkdir(exist_ok=False)
    marker = destination / 'INCOMPLETE.txt'
    marker.write_text('Restoring backup. Do not open/build until complete.\n', encoding='utf-8')
    for name, expected in files.items():
        target = destination / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(backup_path / name, target)
        if hashlib.sha256(target.read_bytes()).hexdigest() != expected:
            raise ValueError('Backup changed during restore; incomplete copy retained')
    marker.unlink()
    return {'status': 'PASS', 'restoredCopy': str(destination), 'map': manifest['map'],
            'files': files, 'activeWorldReplaced': False, 'runtimeWritten': False}
