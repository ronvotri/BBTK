"""Publish only verified public map packs to a NEW preview branch; never change HEAD/main."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import uuid
from .restore_build import validate_build, validate_artifact_files
from .managed_runtime import _verify_live_map

REMOTE = 'https://github.com/ronvotri/BBTK.git'
PREVIEW = 'https://map-test.bbtk-web.pages.dev/'
WORLD_NAMES = ('world-parts.json', 'map-import-lineage.json')


def _git(repo, *args, env=None, data=None):
    environment = dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never')
    if env:
        environment.update(env)
    result = subprocess.run(['git', '-c', 'credential.username=ronvotri', '-c', 'credential.interactive=false',
                             '-C', str(repo), *args], input=data, stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE, env=environment)
    if result.returncode:
        raise ValueError('Git operation failed (' + args[0] + '): ' + result.stderr.decode('utf8', errors='replace')[-1200:])
    return result.stdout


def public_input(name):
    return (name.startswith(('src/', 'vendor/', 'tests/'))
            or name.startswith('assets/') and not name.startswith('assets/world-parts/')
               and name not in ('assets/world-parts.json', 'assets/map-import-lineage.json')
            or name in ('package.json', 'package-lock.json', 'tools/build.mjs'))


def validate_publication(build, map_path, repository):
    build, repository = Path(build).resolve(), Path(repository).resolve()
    receipt, _ = validate_build(build)
    _verify_live_map(receipt, map_path)
    files = receipt.get('worldFiles')
    if not isinstance(files, dict) or not all(name in files for name in WORLD_NAMES):
        raise ValueError('Build lacks frozen public-world hashes; run a NEW Build Test')
    if any(name not in WORLD_NAMES and not re.fullmatch(r'world-parts/[A-Za-z0-9_.-]+', name) for name in files):
        raise ValueError('Only exported public world packs may be published')
    validated = validate_artifact_files(build / 'world/assets', files, exact=True)
    certificate = json.loads((build / 'world/assets/map-import-lineage.json').read_text(encoding='utf8'))
    if certificate.get('schema') != 1 or certificate.get('policy') != receipt.get('policy'):
        raise ValueError('World certificate/receipt mismatch')
    proofs = certificate.get('proofFiles')
    if not isinstance(proofs, dict) or not proofs:
        raise ValueError('World certificate has no public binding proofs')
    for name, expected in proofs.items():
        if not name.startswith('assets/') or '..' in name or '\\' in name:
            raise ValueError('Unsafe public binding proof')
        if name == 'assets/shiny-fallback/manifest.json':
            # This one generated dependency is rebuilt by the pinned CI
            # action, rather than tracked in Git. Validate its full art,
            # credits and decoded checksum using the same build loader;
            # still require exact receipt/proof bytes below.
            check = subprocess.run(['node', '-e', "const p=require('./docs/shiny-candidate-plan-20261207.json');require('./tools/pack-shiny-fallback.cjs').load(process.cwd(),p)"],
                                   cwd=repository, capture_output=True)
            if check.returncode:
                raise ValueError('Pinned generated Shiny dependency failed validation')
            raw = (repository / name).read_bytes()
            if receipt.get('inputFiles', {}).get(name) != expected:
                raise ValueError('Generated proof was not frozen in this successful build')
        else:
            raw = _git(repository, 'show', 'HEAD:' + name)
        if hashlib.sha256(raw).hexdigest() != expected:
            raise ValueError('Public proof bytes differ on GitHub; enforce LF and run a NEW Build Test: ' + name)
    if _git(repository, 'status', '--porcelain', '--untracked-files=no').strip():
        raise ValueError('Repository has uncommitted code; preserve it and commit/rebuild before publishing')
    names = _git(repository, 'ls-tree', '-r', '--name-only', 'HEAD').decode('utf8').splitlines()
    required = {name for name in names if public_input(name)}
    inputs = receipt.get('inputFiles', {})
    if not {'src/core.js', 'src/app.js', 'tools/build.mjs', 'package.json'}.issubset(required):
        raise ValueError('Not a BBTK source repository')
    required.update(name for name in inputs if name.startswith('assets/shiny-fallback/'))
    if required != {name for name in inputs if public_input(name)}:
        raise ValueError('Public code/assets changed since Build Test; rebuild first')
    for name in sorted(required):
        if hashlib.sha256((repository / name).read_bytes()).hexdigest() != inputs[name]:
            raise ValueError('Tested public input changed: ' + name)
    return receipt, validated


def publish_build(build, map_path, repository, history):
    repository, history = Path(repository).resolve(), Path(history).resolve()
    if history.is_relative_to(repository) or repository.is_relative_to(history):
        raise ValueError('Publication history must be outside source repository')
    if _git(repository, 'remote', 'get-url', 'origin').decode().strip() != REMOTE:
        raise ValueError('Expected the authorized ronvotri/BBTK GitHub remote')
    receipt, files = validate_publication(build, map_path, repository)
    if not (repository / '.github/workflows/map-preview.yml').is_file():
        raise ValueError('Preview CI workflow missing')
    head = _git(repository, 'rev-parse', 'HEAD').decode().strip()
    identifier = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d-%H%M%S-') + uuid.uuid4().hex[:8]
    branch = 'map-preview/' + identifier
    history.mkdir(parents=True, exist_ok=True)
    index = history / (identifier + '.index')
    env = dict(GIT_INDEX_FILE=str(index), GIT_AUTHOR_NAME='BBTK Map Sync',
               GIT_AUTHOR_EMAIL='map-sync@users.noreply.github.com',
               GIT_COMMITTER_NAME='BBTK Map Sync', GIT_COMMITTER_EMAIL='map-sync@users.noreply.github.com')
    try:
        _git(repository, 'read-tree', head, env=env)
        old = _git(repository, 'ls-tree', '-r', '--name-only', head, '--', 'assets/world-parts',
                   'assets/world-parts.json', 'assets/map-import-lineage.json').decode().splitlines()
        for name in old:
            _git(repository, 'update-index', '--force-remove', '--', name, env=env)
        for name, (path, digest) in sorted(files.items()):
            raw = path.read_bytes()
            if hashlib.sha256(raw).hexdigest() != digest:
                raise ValueError('World pack changed during publication')
            blob = _git(repository, 'hash-object', '-w', '--stdin', data=raw).decode().strip()
            _git(repository, 'update-index', '--add', '--cacheinfo', '100644,' + blob + ',assets/' + name, env=env)
        _verify_live_map(receipt, map_path)
        tree = _git(repository, 'write-tree', env=env).decode().strip()
        commit = _git(repository, 'commit-tree', tree, '-p', head, env=env,
                      data=('Preview tested map ' + identifier + '\n\nLocal logic/browser/build PASS; original source and main unchanged.\n').encode()).decode().strip()
        changed = _git(repository, 'diff-tree', '--no-commit-id', '--name-only', '-r', head, commit).decode().splitlines()
        if any(not (n in ('assets/world-parts.json', 'assets/map-import-lineage.json') or n.startswith('assets/world-parts/')) for n in changed):
            raise ValueError('Publication changed non-map files')
        result = dict(schema=1, status='READY', commit=commit, base=head, branch=branch,
                      commitUrl='https://github.com/ronvotri/BBTK/commit/' + commit,
                      checksUrl='https://github.com/ronvotri/BBTK/actions?query=branch%3A' + branch.replace('/', '%2F'),
                      previewUrl=PREVIEW, mainWritten=False, productionDeployed=False,
                      worldFiles=receipt['worldFiles'], mapFiles=receipt['mapFiles'],
                      sourceFiles=receipt.get('sourceFiles'), sourceRoot=receipt.get('sourceRoot'),
                      sourceRelativeToMap=receipt.get('sourceRelativeToMap'))
        report = history / ('publish-' + identifier + '.json')
        report.write_text(json.dumps(result, indent=2), encoding='utf8')
        # New branch only. Never checkout, merge, force-push, update main or upload raw map/XML.
        _git(repository, 'push', 'origin', commit + ':refs/heads/' + branch)
        result['status'] = 'PUSHED_WAITING_CI'
        report.write_text(json.dumps(result, indent=2), encoding='utf8')
        return result
    finally:
        if index.exists():
            index.unlink()
        lock = index.with_name(index.name + '.lock')
        if lock.exists():
            lock.unlink()
