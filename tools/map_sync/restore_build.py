"""Recover a verified build into a new folder; never overwrite an active game."""
import hashlib
import json
from pathlib import Path, PureWindowsPath


def restore_build(build_root, destination, original_source):
    root, target, original = [Path(p).resolve() for p in (build_root, destination, original_source)]
    repository = Path(__file__).resolve().parents[2]
    if (target.exists() or target.is_relative_to(original) or target.is_relative_to(repository)
            or target.is_relative_to(root) or root.is_relative_to(target)):
        raise ValueError('Build recovery needs a NEW folder outside source, repository and candidate')
    receipt, validated = validate_build(root)
    files = receipt['artifactFiles']
    target.mkdir(parents=True, exist_ok=False)
    marker = target / 'INCOMPLETE.txt'
    marker.write_text('Verified build recovery in progress.\n', encoding='utf8')
    for name, (path, digest) in validated.items():
        raw = path.read_bytes()
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ValueError('Artifact changed during recovery: ' + name)
        output = target / name
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_bytes(raw)
        if hashlib.sha256(output.read_bytes()).hexdigest() != digest:
            raise ValueError('Recovered artifact readback mismatch')
    marker.unlink()
    return dict(status='PASS', artifact=str(target), files=len(files), runtimeWritten=False,
                existingRuntimeWritten=False, originalSourceWritten=False)


def validate_artifact_files(artifact, files, exact=False):
    artifact = Path(artifact)
    names, validated = set(), {}
    for name, digest in files.items():
        if (not isinstance(name, str) or not name or '\\' in name or PureWindowsPath(name).drive
                or PureWindowsPath(name).root or '..' in name.split('/') or name.startswith('/')
                or PureWindowsPath(name).as_posix() != name
                or any(part.endswith((' ', '.')) or ':' in part for part in name.split('/'))
                or name.casefold() in names):
            raise ValueError('Unsafe/aliased artifact path')
        names.add(name.casefold())
        path = (artifact / name).resolve()
        if not path.is_relative_to(artifact.resolve()) or (artifact / name).is_symlink():
            raise ValueError('Artifact path escapes build')
        raw = path.read_bytes()
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ValueError('Artifact checksum mismatch: ' + name)
        validated[name] = (path, digest)
    if exact:
        actual = set()
        for path in artifact.rglob("*"):
            if path.is_symlink() or (hasattr(path, "is_junction") and path.is_junction()):
                raise ValueError("Linked runtime entries are not managed")
            if path.is_file():
                actual.add(path.relative_to(artifact).as_posix())
        if actual != set(files):
            raise ValueError("Unmanaged runtime files; preserving current game")
    return validated


def validate_build(root):
    root = Path(root).resolve()
    if (root / 'INCOMPLETE.txt').exists():
        raise ValueError('Incomplete build is not restorable')
    receipt = json.loads((root / 'build-test.json').read_text(encoding='utf8'))
    checks = receipt.get('checks', [])
    if (receipt.get('schema') != 1 or receipt.get('status') != 'PASS'
            or any(row.get('exitCode') != 0 for row in checks)
            or not {'npm-test', 'npm-test-browser', 'production-build'}.issubset({r.get('label') for r in checks})
            or receipt.get('existingRuntimeWritten') is not False or receipt.get('originalSourceWritten') is not False):
        raise ValueError('Missing successful logic/browser/production-build receipt')
    files = receipt.get('artifactFiles')
    if not isinstance(files, dict) or 'index.html' not in files or 'sw.js' not in files:
        raise ValueError('Incomplete artifact manifest')
    artifact = root / 'runtime/dist'
    validated = validate_artifact_files(artifact, files)
    return receipt, validated
