"""Bounded-memory semantic inventories. SQLite files are local build data, not saves."""
from pathlib import Path
import collections
import hashlib
import json
import os
import sqlite3
import uuid
import xml.etree.ElementTree as ET
from .otbm import records, sidecars, resolve_sidecar


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))


def xml(path):
    raw = Path(path).read_bytes()
    if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
        raise ValueError('DTD/entity declarations are not supported')
    return ET.fromstring(raw)


def xml_value(element):
    text, tail = element.text or '', element.tail or ''
    return {'tag': element.tag, 'attributes': dict(element.attrib),
            'text': text if text.strip() else '', 'tail': tail if tail.strip() else '',
            'children': [xml_value(c) for c in element]}


def inventory(map_path, destination):
    map_path, destination = Path(map_path).resolve(), Path(destination).resolve()
    if destination.suffix != '.sqlite' or destination.is_relative_to(map_path.parent):
        raise ValueError('Inventory output must be outside the map directory')
    initial_map_hash = hashlib.sha256(map_path.read_bytes()).hexdigest()
    refs = sidecars(map_path)
    files = {'map': map_path, **{k: resolve_sidecar(map_path, v) for k, v in refs.items()}}
    before = {k: hashlib.sha256(p.read_bytes()).hexdigest() for k, p in files.items()}
    if before['map'] != initial_map_hash:
        raise ValueError('Map changed while discovering sidecars; retry after Save completes')
    destination.parent.mkdir(parents=True, exist_ok=True)
    temp = destination.with_name(destination.name + '.' + uuid.uuid4().hex + '.tmp')
    db = sqlite3.connect(temp)
    counts = collections.Counter()
    try:
        db.execute('CREATE TABLE objects(kind TEXT, identity TEXT, payload TEXT, digest TEXT, PRIMARY KEY(kind,identity))')
        db.execute('CREATE TABLE manifest(payload TEXT)')

        def add(kind, identity, value):
            payload = canonical(value)
            try:
                db.execute('INSERT INTO objects VALUES(?,?,?,?)', (kind, identity, payload, hashlib.sha256(payload.encode()).hexdigest()))
            except sqlite3.IntegrityError as exc:
                raise ValueError(f'Duplicate {kind} identity: {identity}') from exc
            counts[kind] += 1

        for row in records(map_path):
            add(*row)
        if 'spawn' in files:
            root = xml(files['spawn'])
            if root.tag not in ('spawns', 'monsters'):
                raise ValueError('Unexpected spawn XML root')
            add('spawn-document', 'root', {'tag': root.tag, 'attributes': root.attrib})
            for spawn in root:
                if spawn.tag not in ('spawn', 'monster'):
                    raise ValueError('Unsupported spawn group element')
                x, y, z, radius = [int(spawn.attrib[a]) for a in ('centerx', 'centery', 'centerz', 'radius')]
                if not (0 <= x <= 65535 and 0 <= y <= 65535 and 0 <= z <= 15 and 0 <= radius <= 65535):
                    raise ValueError('Spawn coordinate/radius outside bounds')
                owner = f'{x},{y},{z}'
                add('spawn', owner, {'tag': spawn.tag, 'attributes': spawn.attrib})
                for creature in spawn:
                    if creature.tag not in ('monster', 'npc'):
                        raise ValueError('Unsupported creature element')
                    cx, cy = x + int(creature.attrib['x']), y + int(creature.attrib['y'])
                    cz = int(creature.get('z', str(z)))
                    if not (0 <= cx <= 65535 and 0 <= cy <= 65535 and 0 <= cz <= 15):
                        raise ValueError('Creature coordinate outside bounds')
                    value = xml_value(creature)
                    value.update(x=cx, y=cy, z=cz, owner=owner, radius=radius,
                                 respawn=int(creature.get('spawntime', '60')))
                    if value['respawn'] < 0:
                        raise ValueError('Negative respawn time')
                    add(creature.tag, f'{owner}/{cx},{cy},{cz}', value)
        if 'house' in files:
            root = xml(files['house'])
            add('house-document', 'root', {'tag': root.tag, 'attributes': root.attrib})
            for house in root:
                add('house', house.attrib['houseid'] if 'houseid' in house.attrib else house.attrib['id'], xml_value(house))
        after = {k: hashlib.sha256(p.read_bytes()).hexdigest() for k, p in files.items()}
        if before != after:
            raise ValueError('Map or sidecar changed while reading; retry after Save completes')
        manifest = {'schema': 1, 'normalization': 2, 'files': {k: {'name': p.name, 'sha256': before[k]} for k, p in files.items()},
                    'counts': dict(counts), 'limits': ['Read-only inventory, NOT runtime synchronization.',
                    'No inferred movement identity for duplicate/look-alike creatures.',
                    'Opaque OTBM attributes retained; support and overlay checks must precede runtime import.']}
        db.execute('INSERT INTO manifest VALUES(?)', (canonical(manifest),))
        db.commit()
        db.close()
        os.replace(temp, destination)
        return manifest
    finally:
        db.close()
        temp.unlink(missing_ok=True)


def diff(previous, current, limit=2000):
    db = sqlite3.connect(f'file:{Path(current).resolve().as_posix()}?mode=ro', uri=True)
    try:
        db.execute('ATTACH DATABASE ? AS previous', (f'file:{Path(previous).resolve().as_posix()}?mode=ro',))
        current_meta = json.loads(db.execute('SELECT payload FROM manifest').fetchone()[0])
        previous_meta = json.loads(db.execute('SELECT payload FROM previous.manifest').fetchone()[0])
        if current_meta.get('normalization') != previous_meta.get('normalization') or current_meta.get('normalization') != 2:
            raise ValueError('Inventory normalization changed; rebuild both inventories before comparison')
        summary, rows = collections.Counter(), []
        for change, query in [
            ('added', 'SELECT n.kind,n.identity,NULL,n.payload FROM objects n LEFT JOIN previous.objects p USING(kind,identity) WHERE p.identity IS NULL'),
            ('removed', 'SELECT p.kind,p.identity,p.payload,NULL FROM previous.objects p LEFT JOIN objects n USING(kind,identity) WHERE n.identity IS NULL'),
            ('modified', 'SELECT n.kind,n.identity,p.payload,n.payload FROM objects n JOIN previous.objects p USING(kind,identity) WHERE n.digest != p.digest')]:
            for kind, identity, old, new in db.execute(query):
                summary[f'{kind}:{change}'] += 1
                if len(rows) < limit:
                    rows.append({'kind': kind, 'identity': identity, 'change': change,
                                 'before': json.loads(old) if old else None, 'after': json.loads(new) if new else None})
        return {'schema': 1, 'summary': dict(summary), 'changes': rows,
                'detailTruncated': sum(summary.values()) > limit,
                'movementInference': 'Not inferred. Added/removed objects may represent moves; author confirmation is required when identity is ambiguous.'}
    finally:
        db.close()
