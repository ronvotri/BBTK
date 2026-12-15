"""Build and test a NEW runtime copy; never replace the editor's active game."""
import hashlib
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import sys
from .analyze import analyze
from .export_support import prepare_staging
from .reconcile import reconcile, POLICIES
from . import process_guard


def browser_failure(log):
    """Surface the failed check directly in the local launcher, bounded to the log tail."""
    with Path(log).open('rb') as stream:
        stream.seek(max(0, stream.seek(0, 2) - 32768))
        tail = stream.read().decode('utf8', 'replace')
    lines = [' '.join(line.split()) for line in tail.splitlines()]
    reason = next((line for line in reversed(lines) if re.search(
        r'(?:[A-Za-z]*Error(?:\s*\[\w+\])?:|^FAIL\b)', line)), '')
    tests = re.findall(r'tests[\\/]([\w.-]+\.cjs:\d+)', tail)
    output = ['Kiểm thử trình duyệt không đạt. Bản Local hiện tại vẫn được giữ.']
    if tests:
        output.append('Bài kiểm tra ' + tests[-1])
    if reason:
        output.append(reason[:280])
    return '\n'.join(output)


def build_environment(output, environment=None, protected=()):
    """Reuse only tool caches between sibling candidates; keep runtimes separate."""
    from .generated_assets import generated_environment
    result = generated_environment(Path(output).resolve()/"runtime", environment)
    cache = Path(output).resolve().parent / '.bbtk-map-sync-cache'
    for owned in (cache, cache / 'npm', cache / 'playwright'):
        if owned.resolve() != owned:
            raise ValueError('Build cache must not redirect through a symlink')
    result['npm_config_cache'] = str(cache / 'npm')
    result.setdefault('PLAYWRIGHT_BROWSERS_PATH', str(cache / 'playwright'))
    # Do not let a disposable candidate collect older shared browser versions.
    result['PLAYWRIGHT_SKIP_BROWSER_GC'] = '1'
    for path in (result['npm_config_cache'], result['PLAYWRIGHT_BROWSERS_PATH']):
        if path == '0':  # Playwright's explicit node_modules-local cache mode.
            continue
        resolved = Path(path).resolve()
        if any(resolved.is_relative_to(Path(root).resolve()) or Path(root).resolve().is_relative_to(resolved) for root in protected):
            raise ValueError('Build cache overlaps protected source/map/runtime')
    return result


def copy_runtime(repository, destination):
    """Copy tracked public inputs with readback checks, excluding replaced packs.

    Include current tracked modifications, not a stale git archive of HEAD.
    Credentials, client, local saves and ignored test data are never enumerated.
    """
    repository, destination = Path(repository).resolve(), Path(destination).resolve()
    destination.mkdir(parents=True, exist_ok=False)
    names = subprocess.check_output(['git', '-C', str(repository), 'ls-files', '-z']).decode('utf8').split('\0')
    hashes = {}
    for name in filter(None, names):
        if name.startswith('assets/world-parts/') or name in ('assets/world-parts.json', 'assets/map-import-lineage.json'):
            continue
        unresolved, target = repository / name, destination / name
        source = unresolved.resolve()
        if not source.is_relative_to(repository) or unresolved.is_symlink() or not source.is_file():
            raise ValueError('Unsafe/missing tracked build input: ' + name)
        raw = source.read_bytes()
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(raw)
        hashes[name] = hashlib.sha256(raw).hexdigest()
    from .generated_assets import validated_generated
    for name in validated_generated(repository):
        source,target=repository/name,destination/name
        raw=source.read_bytes();target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(raw)
        hashes[name]=hashlib.sha256(raw).hexdigest()
    for name, expected in hashes.items():
        if hashlib.sha256((repository / name).read_bytes()).hexdigest() != expected or hashlib.sha256((destination / name).read_bytes()).hexdigest() != expected:
            raise ValueError('Tracked build input changed during copy: ' + name)
    return hashes


def _build_test(map_path, baseline, output, backups, original_source, repository, progress=None,
               policy='lossless-editor-save-v1'):
    process_guard.install()
    if policy not in POLICIES:
        raise ValueError('Unknown map import policy')
    repository, output, baseline = [Path(p).resolve() for p in (repository, output, baseline)]
    if output.is_relative_to(baseline.parent):
        raise ValueError('Build output must be separate from the baseline map')
    prepare_staging(output, original_source, map_path, repository)
    stage = progress or (lambda message: None)
    logs = output / 'logs'
    logs.mkdir()
    runs = []

    def run(label, command, cwd, env=None):
        stage(label + '...')
        log = logs / (label + '.log')
        child_env = build_environment(output, env, (original_source, Path(map_path).resolve().parent, repository))
        with log.open('wb') as stream:
            code = process_guard.run(command, cwd, stream, child_env)
        runs.append(dict(label=label, command=command, exitCode=code,
                         log=log.relative_to(output).as_posix(), sha256=hashlib.sha256(log.read_bytes()).hexdigest()))
        if code:
            detail = browser_failure(log) + '\n' if label == 'npm-test-browser' else ''
            raise ValueError(detail + label + ' failed. Complete output: ' + str(log))

    source_files = None
    if policy in ('studio-actors-v2','studio-world-v3'):
        from .source_variants import repair_registry, source_hashes
        stage('Checking/repairing exact source level registrations with immutable backups...')
        repair_registry(original_source, map_path, backups)
        source_files = source_hashes(original_source)
    report = analyze(map_path, baseline, output / 'analysis', backups, original_source, stage, repository, policy=policy)
    if report['status'] == 'BLOCKED':
        raise ValueError('Map analysis blocked the build; inspect ' + report['report'])
    analysis = json.loads(Path(report['report']).read_text(encoding='utf8'))
    saved = Path(analysis['backup'])
    backup_manifest = json.loads((saved / 'backup.json').read_text(encoding='utf8'))
    frozen = saved / backup_manifest['map']
    run('export-world', [sys.executable, str(repository / 'tools/export-world.py'), str(Path(original_source).resolve()),
                        '--map', str(frozen), '--output-root', str(output / 'world')] + (['--studio-actors'] if policy in ('studio-actors-v2','studio-world-v3') else []) + (['--studio-world-baseline',str(output/'analysis/baseline.sqlite')] if policy=='studio-world-v3' else []), repository)
    stage('Checking exported collision and gameplay species adapters at every actor placement...')
    from .export_support import reference_world, reference_original_world
    from .runtime_validation import validate_runtime
    from .export_support import reference_data
    public_data = reference_data(repository)
    source_rules = json.loads((repository / 'assets/source-rules.json').read_text(encoding='utf8'))
    runtime_validation = validate_runtime(reference_original_world(repository), reference_world(output / 'world'),
        [species['key'] for species in public_data['species']], source_rules.get('tiles', {}))
    (output / 'runtime-validation.json').write_text(json.dumps(runtime_validation, ensure_ascii=False, indent=2), encoding='utf8')
    if runtime_validation['status'] == 'BLOCKED':
        raise ValueError('New actor collision/species failure; inspect runtime-validation.json')
    stage('Verifying source lineage and the complete exported runtime payload...')
    certificate = output / 'world/assets/map-import-lineage.json'
    reconcile(output / 'analysis/baseline.sqlite', output / 'analysis/edited.sqlite', output / 'world', repository, certificate, policy, authoring_source=original_source)
    stage('Creating a separate runtime from tracked public build inputs...')
    runtime = output / 'runtime'
    inputs = copy_runtime(repository, runtime)
    for name in ('world-parts.json', 'map-import-lineage.json'):
        shutil.copyfile(output / 'world/assets' / name, runtime / 'assets' / name)
    shutil.copytree(output / 'world/assets/world-parts', runtime / 'assets/world-parts')
    npm = shutil.which('npm.cmd' if os.name == 'nt' else 'npm')
    if npm is None:
        raise ValueError('npm is required for isolated build tests')
    run('npm-ci', [npm, 'ci', '--ignore-scripts'], runtime)
    run('npm-test', [npm, 'test'], runtime)
    env = dict(os.environ)
    run('browser-runtime', ['node', 'node_modules/playwright/cli.js', 'install', 'chromium', '--only-shell'], runtime, env)
    run('npm-test-browser', [npm, 'run', 'test:browser'], runtime, env)
    run('production-build', [npm, 'run', 'build'], runtime)
    # The source backup must still be exact after the lengthy export/test run.
    for name, digest in backup_manifest['files'].items():
        if hashlib.sha256((saved / name).read_bytes()).hexdigest() != digest:
            raise ValueError('Immutable map backup changed during build')
    dist = {p.relative_to(runtime / 'dist').as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in (runtime / 'dist').rglob('*') if p.is_file()}
    if source_files is not None:
        from .source_variants import source_hashes
        if source_hashes(original_source) != source_files:
            raise ValueError('Source resources changed during Build Test; active runtime preserved')
    receipt = dict(schema=1, status='PASS', policy=policy,
                   runtime=str(runtime), artifact=str(runtime / 'dist'), backup=str(saved),
                   inputFiles=inputs, artifactFiles=dist, checks=runs,
                   mapFiles=backup_manifest['files'],
                   worldFiles={p.relative_to(output / 'world/assets').as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
                               for p in (output / 'world/assets').rglob('*') if p.is_file()},
                   existingRuntimeWritten=False, originalSourceWritten=False, saveSchemaChanged=False,
                   limitations=[('Source-backed terrain, rooms, stairs, services and implemented UID actions only; unknown scripts, incomplete rewards and destructive quest UID deletion are blocked.' if policy == 'studio-world-v3' else 'Only edits covered by the selected policy; changing/removing old terrain, items, NPCs and quest data remains blocked.'),
                                'Headless desktop/mobile browser emulation, not physical device testing.'])
    if source_files is not None:
        receipt.update(sourceRoot=str(Path(original_source).resolve()), sourceFiles=source_files,
                       sourceRelativeToMap=os.path.relpath(Path(original_source).resolve(), Path(map_path).resolve().parent))
    (output / 'build-test.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2), encoding='utf8')
    (output / 'INCOMPLETE.txt').unlink()
    stage('Isolated Build Test passed. No active game or original map was replaced.')
    return dict(status='PASS', report=str(output / 'build-test.json'), artifact=receipt['artifact'],
                runtimeWritten=False, stagedRuntimeWritten=True, runtimeReady=True)


def build_test(map_path, baseline, output, backups, original_source, repository, progress=None,
               policy='lossless-editor-save-v1'):
    from .studio_support import build_lock, vietnamese_report
    with build_lock(Path(output).resolve().parent):
        try:
            return _build_test(map_path, baseline, output, backups, original_source, repository, progress, policy)
        finally:
            if (Path(output) / 'analysis/changes.json').is_file():
                vietnamese_report(output)
