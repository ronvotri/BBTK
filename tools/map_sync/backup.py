"""Immutable editable-world backups; never write to Original Source."""
from pathlib import Path
import datetime
import hashlib
import json
import os
import shutil
import uuid
from .otbm import sidecars, resolve_sidecar


def backup(map_path, backup_root, original_source):
    map_path, root, original = [Path(p).resolve() for p in (map_path, backup_root, original_source)]
    if map_path.is_relative_to(original) or root.is_relative_to(original) or root.is_relative_to(map_path.parent):
        raise ValueError('Backup requires a separate editable world and backup directory')
    initial_map_hash = hashlib.sha256(map_path.read_bytes()).hexdigest()
    paths = [map_path] + [resolve_sidecar(map_path, name) for name in sidecars(map_path).values()]
    before = {str(p.relative_to(map_path.parent)): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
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
    after = {str(p.relative_to(map_path.parent)): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
    copied = {name: hashlib.sha256((temporary / name).read_bytes()).hexdigest() for name in before}
    if before != after or before != copied:
        (temporary / 'ABORTED.txt').write_text('Source changed while copying. This is not a valid backup. Retry after Save completes.', encoding='utf-8')
        raise ValueError('Editable map changed while backing up; incomplete copy retained as .pending')
    manifest = {'schema': 1, 'map': map_path.name, 'files': before, 'originalSourceUntouched': True}
    (temporary / 'backup.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    os.replace(temporary, final)
    return {'backup': str(final), **manifest}
