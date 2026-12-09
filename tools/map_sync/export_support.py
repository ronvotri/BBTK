"""Shared exporter adapters; no source writes or invented creature definitions."""
from pathlib import Path
import re
import json
import hashlib
import base64
import gzip
from .inventory import xml
from .otbm import attributes, normalized_attributes


def runtime_attributes(raw):
    values = attributes(raw)
    names = {3: 'flags', 4: 'aid', 5: 'uid', 9: 'ground', 22: 'depot'}
    result = {names[tag]: int.from_bytes(value, 'little') for tag, value in values.items() if tag in names}
    if 8 in values:
        value = values[8]
        result['destination'] = [int.from_bytes(value[:2], 'little'), int.from_bytes(value[2:4], 'little'), value[4]]
    # Keep every supported attribute, including strings, counts, decay and
    # writer metadata; runtime can consume known fields without losing evidence.
    if values:
        result['nativeAttributes'] = normalized_attributes(values)
    return result


def spawn_records(path):
    root = xml(path)
    if root.tag not in ('spawns', 'monsters'):
        raise ValueError('Unexpected spawn XML root')
    seen_centers, seen_actors = set(), set()
    for spawn in root:
        if spawn.tag not in ('spawn', 'monster'):
            raise ValueError('Unsupported spawn group')
        cx, cy, cz, radius = [int(spawn.attrib[k]) for k in ('centerx', 'centery', 'centerz', 'radius')]
        if not (0 <= cx <= 65535 and 0 <= cy <= 65535 and 0 <= cz <= 15 and 0 <= radius <= 65535):
            raise ValueError('Invalid spawn bounds')
        owner = f'{cx},{cy},{cz}'
        if owner in seen_centers:
            raise ValueError('Duplicate spawn center: ' + owner)
        seen_centers.add(owner)
        for child in spawn:
            if child.tag not in ('monster', 'npc'):
                raise ValueError('Unsupported spawn child')
            name = child.get('name', '')
            x, y, z = cx + int(child.attrib['x']), cy + int(child.attrib['y']), int(child.get('z', str(cz)))
            seconds = int(child.get('spawntime', '60'))
            if not name or not (0 <= x <= 65535 and 0 <= y <= 65535 and 0 <= z <= 15) or seconds < 0:
                raise ValueError('Invalid creature name, position or respawn')
            identity = (child.tag, x, y, z)
            if identity in seen_actors:
                raise ValueError('Multiple creature placements at the same position')
            seen_actors.add(identity)
            row = dict(x=x, y=y, z=z, sourceName=name,
                       spawnCenter=[cx, cy, cz], spawnRadius=radius,
                       spawnTimeSeconds=seconds, spawnOwner=owner,
                       sourceAttributes=dict(child.attrib))
            # Exact sourceName remains authoritative; only explicit suffixes
            # describe levels. Never infer ranges from species/default stats.
            match = re.search(r'\s+(\d+)(?:\s*[-\u2013]\s*(\d+))?$', name)
            if match:
                row['sourceLevelRange'] = [int(match[1]), int(match[2] or match[1])]
                if row['sourceLevelRange'][0] > row['sourceLevelRange'][1]:
                    raise ValueError('Reversed explicit creature level range')
            yield child.tag, row


def prepare_staging(output, source, map_path, repository):
    output, source, map_path, repository = [Path(p).resolve() for p in (output, source, map_path, repository)]
    if (output.is_relative_to(source) or output.is_relative_to(map_path.parent)
            or output.is_relative_to(repository) or repository.is_relative_to(output)):
        raise ValueError('Staging must be separate from original source, editable map and active runtime')
    # Existing nonempty/empty directories are both rejected: never reuse or
    # erase a previous candidate after a failed run.
    output.mkdir(parents=True, exist_ok=False)
    (output / 'INCOMPLETE.txt').write_text('Exporter in progress. Not a validated runtime/build.\n', encoding='utf-8')
    return output


def reference_world(repository):
    folder = Path(repository) / 'assets/world-parts'
    manifest = json.loads((folder.parent / 'world-parts.json').read_text(encoding='utf-8'))
    names = manifest.get('parts')
    if not isinstance(names, list) or not names:
        raise ValueError('Runtime world reference has no parts')
    chunks = []
    for name in names:
        if not isinstance(name, str) or '/' in name or '\\' in name or name in ('.', '..'):
            raise ValueError('Unsafe runtime world part name')
        file = (folder / name).resolve()
        if not file.is_relative_to(folder.resolve()):
            raise ValueError('Runtime world reference escapes its directory')
        chunks.append(file.read_text(encoding='ascii').strip())
    raw = gzip.decompress(base64.b64decode(''.join(chunks), validate=True))
    if hashlib.sha256(raw).hexdigest() != manifest.get('sha256'):
        raise ValueError('Runtime world reference hash mismatch')
    return json.loads(raw)


ORIGINAL_RUNTIME_COMMIT = '5f9f184b266e9a07d74d17197b1b36efc252cc77'


def reference_original_world(repository):
    """Immutable original export, independent of the latest approved map HEAD.

    Gameplay branches may advance to a tested map commit. That must not make
    the next import compare original OTBM inventories with last week's map.
    Git objects are local/portable and contain public exports only.
    """
    import subprocess
    repository = Path(repository)
    def read(name):
        result = subprocess.run(['git','-C',str(repository),'show',ORIGINAL_RUNTIME_COMMIT+':'+name],capture_output=True)
        if result.returncode:
            raise ValueError('Missing immutable original runtime Git object; fetch full Studio history before building')
        return result.stdout
    manifest = json.loads(read('assets/world-parts.json'))
    parts = []
    for name in manifest['parts']:
        if not re.fullmatch(r'[A-Za-z0-9_.-]+',name) or name in ('.','..'):
            raise ValueError('Unsafe original world part')
        parts.append(read('assets/world-parts/'+name).strip())
    raw = gzip.decompress(base64.b64decode(b''.join(parts),validate=True))
    if hashlib.sha256(raw).hexdigest()!=manifest['sha256']:
        raise ValueError('Immutable original world checksum mismatch')
    return json.loads(raw)


class StableNpcIds:
    """Reuse only exact name/position matches; never infer a moved NPC."""
    def __init__(self, previous):
        self.previous = {}
        self.ids = set()
        self.used = set()
        self.created = []
        for npc in previous:
            key = self.key(npc)
            identifier = npc.get('id')
            if not isinstance(identifier, str) or not identifier or identifier in self.ids or key in self.previous:
                raise ValueError('Ambiguous NPC identity in runtime reference')
            self.previous[key] = identifier
            self.ids.add(identifier)

    @staticmethod
    def key(npc):
        # Baseline packs stored the XML definition's display name, whereas
        # spawn files may use a registered file alias (Nurse -> Nurse Chansey).
        # Use the caller's resolved definition name, not a fuzzy alias guess.
        name = npc.get('name') or npc.get('sourceName')
        if not isinstance(name, str) or not name.strip() or not all(type(npc.get(k)) is int for k in ('x', 'y', 'z')):
            raise ValueError('Invalid NPC reference name or coordinates')
        return (name.strip().casefold(), npc['x'], npc['y'], npc['z'])

    def assign(self, npc):
        key = self.key(npc)
        identifier = self.previous.get(key)
        created = identifier is None
        if created:
            identifier = 'mapnpc-' + hashlib.sha256(json.dumps(key, ensure_ascii=False).encode()).hexdigest()[:20]
            if identifier in self.ids:
                raise ValueError('New NPC identity collides with an existing runtime ID')
        if identifier in self.used:
            raise ValueError('Duplicate NPC placement identity')
        if created:
            self.created.append({'id': identifier, 'sourceName': npc.get('sourceName') or npc['name'],
                                 'x': npc['x'], 'y': npc['y'], 'z': npc['z']})
        self.used.add(identifier)
        return identifier

    def report(self):
        removed = sorted(self.ids - self.used)
        return {'retained': len(self.used & self.ids), 'newCount': len(self.created),
                'removedCount': len(removed), 'new': self.created[:2000], 'removed': removed[:2000],
                'detailTruncated': len(self.created) > 2000 or len(removed) > 2000,
                'movementInferred': False}


def preserve_actor_order(previous, current, kind):
    """XML serialization order is not gameplay priority. Retain exact identities.

    Never guess a moved actor: a new identity is appended in source order.
    """
    def key(row):
        if kind == 'npc':
            return row['id']
        return row['sourceName'], row['x'], row['y'], row['z']
    old_keys, new_keys = [key(row) for row in previous], [key(row) for row in current]
    if len(set(old_keys)) != len(old_keys) or len(set(new_keys)) != len(new_keys):
        raise ValueError('Ambiguous actor order identity')
    order = {identity: index for index, identity in enumerate(old_keys)}
    return [row for _, row in sorted(enumerate(current), key=lambda pair: order.get(new_keys[pair[0]], len(order) + pair[0]))]


def reference_data(repository):
    """Read the tracked catalog directly; generated assets/data.js may be absent/stale."""
    folder = Path(repository) / 'assets/data-parts'
    manifest = json.loads((folder.parent / 'data-parts.json').read_text(encoding='utf8'))
    names = manifest.get('parts')
    if not isinstance(names, list) or not names:
        raise ValueError('Public gameplay catalog has no parts')
    chunks = []
    for name in names:
        if not isinstance(name, str) or '/' in name or '\\' in name or name in ('.', '..'):
            raise ValueError('Unsafe public catalog part name')
        path = (folder / name).resolve()
        if not path.is_relative_to(folder.resolve()):
            raise ValueError('Public catalog part escapes directory')
        chunks.append(path.read_text(encoding='ascii').strip())
    raw = gzip.decompress(base64.b64decode(''.join(chunks), validate=True))
    if hashlib.sha256(raw).hexdigest() != manifest.get('sha256'):
        raise ValueError('Public catalog checksum mismatch')
    text = raw.decode('utf8').strip()
    if not text.startswith('const GAME_DATA='):
        raise ValueError('Cannot identify public gameplay catalog')
    return json.loads(text[len('const GAME_DATA='):].rstrip(';'))
