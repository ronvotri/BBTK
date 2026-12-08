"""Add bare walkable ground without changing existing terrain or overlays."""
import hashlib
import json
import sqlite3
import subprocess
from pathlib import Path
from .runtime_validation import RuntimeTiles

# Reviewed offline positioning algorithms, normalized to LF like tools/build.
# A future gameplay change needs an explicit footprint review, not a silent
# assumption that the old search bounds still describe its behavior.
ADAPTER_HASHES = {
    'src/world.js': 'e4ff531c1e4cd1ad219257a046ac64f23fade3044931e048266f06637470c93d',
    'src/campaign.js': '6e892cc1b76ff30e1e56fd8daa36973b19a3ecdbfea16bae1ca6257f62de75a4',
    'src/town-services.js': '0cfd95dbaddd33f75d778dd86bb82ee6203c3fae5fc60295b65acd6a760a76e9',
}


def checked(row):
    identity, payload, digest = row
    if hashlib.sha256(payload.encode()).hexdigest() != digest:
        raise ValueError('Inventory payload checksum mismatch')
    return identity, json.loads(payload)


def additions(previous, current, allow_empty=False):
    databases = [sqlite3.connect(f'file:{Path(p).resolve().as_posix()}?mode=ro', uri=True) for p in (previous, current)]
    try:
        cursors = [db.execute("SELECT identity,payload,digest FROM objects WHERE kind='tile' ORDER BY identity") for db in databases]
        old = next(cursors[0], None)
        added, old_count, total = set(), 0, 0
        for new in cursors[1]:
            identity, value = checked(new)
            total += 1
            if old is not None and old[0] == identity:
                checked(old)
                if old[1] != new[1]:
                    raise ValueError('Existing terrain changed; ground extension cannot certify it')
                old_count += 1
                old = next(cursors[0], None)
            else:
                if old is not None and old[0] < identity:
                    raise ValueError('Existing terrain removed')
                if allow_empty and value == ['tile', None, {}, []]:
                    added.add(tuple(map(int, identity.split(','))))
                    continue
                item = value[3][0] if isinstance(value, list) and len(value) == 4 and isinstance(value[3], list) and len(value[3]) == 1 else None
                if (not isinstance(value, list) or len(value) != 4 or value[:3] != ['tile', None, {}]
                        or not isinstance(item, list) or len(item) != 4 or item[0] != 'item'
                        or type(item[1]) is not int or not 1 <= item[1] <= 65535 or item[2:] != [{}, []]):
                    raise ValueError('Only bare ground without house/flags/items/actions may be added')
                added.add(tuple(map(int, identity.split(','))))
        if old is not None:
            raise ValueError('Existing terrain removed')
        return old_count, total, added
    finally:
        for db in databases:
            db.close()


def verify_runtime(previous, current, before, after, added, footprints, allow_empty=False):
    old, new = RuntimeTiles(previous), RuntimeTiles(current)
    if previous.get('report', {}).get('tiles') != before or current.get('report', {}).get('tiles') != after:
        raise ValueError('Export report disagrees with inventory tile count')
    if sum(1 for _ in old.cells()) != before:
        raise ValueError('Baseline export tile count disagrees with inventory')
    seen, count = set(), 0
    for position, value in new.cells():
        count += 1
        if position in added:
            if allow_empty and value == [[],0]:
                seen.add(position)
                continue
            if value[1] != 1 or len(value[0]) != 1:
                raise ValueError('New ground must be walkable, non-solid and unprotected')
            for x, y, z, radius in footprints:
                if position[2] == z and max(abs(position[0] - x), abs(position[1] - y)) <= radius:
                    raise ValueError('Ground extension intersects an offline overlay search area')
            seen.add(position)
        elif old.value(*position) != value:
            raise ValueError('Existing exported terrain/art/collision changed')
    if count != after or seen != added or after != before + len(added):
        raise ValueError('Exported added ground does not match semantic inventory')


def overlay_footprints(repository, pack):
    repository = Path(repository)
    for name, expected in ADAPTER_HASHES.items():
        if hashlib.sha256((repository / name).read_text(encoding='utf8').encode()).hexdigest() != expected:
            raise ValueError('Offline overlay adapter changed; footprint review required: ' + name)
    result = subprocess.run(['node', str(repository / 'tools/map-overlay-footprints.cjs')], cwd=repository,
                            capture_output=True, text=True, encoding='utf8', timeout=30)
    if result.returncode:
        raise ValueError('Cannot certify overlay search footprints: ' + result.stderr[-1000:])
    rows = json.loads(result.stdout)
    if not rows or any(not isinstance(r, list) or len(r) != 4 or any(type(v) is not int for v in r)
                       or not (0 <= r[0] <= 65535 and 0 <= r[1] <= 65535 and 0 <= r[2] <= 15 and 0 <= r[3] <= 64) for r in rows):
        raise ValueError('Invalid overlay search footprints')
    # The shop adapter scans radius6 and also y+1 on both floors. Refuse if
    # its known algorithm changes, instead of silently under-protecting it.
    source = (repository / 'src/town-services.js').read_text(encoding='utf8')
    if 'for(let r=2;r<=6&&!spot;r++)' not in source or 'walk(x,y+1,f)' not in source:
        raise ValueError('Shop overlay search changed; adapter review required')
    for npc in pack['npcs']:
        if npc['name'] == 'Mark':
            for z in (npc['z'], npc['z'] - 1):
                if 0 <= z <= 15:
                    rows.append([npc['x'], npc['y'], z, 7])
    return rows
