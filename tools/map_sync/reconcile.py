"""Certify a lossless editor save without rewriting historical source evidence.

The first supported policy is deliberately exact: every tile, actor, spawn,
town, house and opaque extension must survive. Only editor descriptions and
empty town/waypoint wrappers may differ. Geometry edits need a separate policy.
"""
import base64
import hashlib
import json
import sqlite3
from pathlib import Path
from .inventory import canonical
from .otbm import attributes, normalized_attributes
from .bindings import check_bindings
from .export_support import reference_world
import re


def metadata(value):
    raw = base64.b64decode(value[0], validate=True)
    children = []
    for encoded, nested in value[1]:
        body = base64.b64decode(encoded, validate=True)
        if body[:1] == b'\x02':
            attrs = attributes(body[1:])
            attrs.pop(1, None)  # Editor attribution, not geometry or gameplay.
            # File references stay exact: don't certify a different sidecar path.
            wrappers = []
            for child in nested:
                payload = base64.b64decode(child[0], validate=True)
                if payload in (b'\x0c', b'\x0f') and child[1] == []:
                    continue  # Typed town/waypoint records are compared separately.
                wrappers.append(child)
            children.append(['map-data', normalized_attributes(attrs), wrappers])
        else:
            children.append([encoded, nested])
    return [raw.hex(), children]


def equivalence(previous, current):
    """Read every row, verify its digest and compare even beyond report caps."""
    connections = [sqlite3.connect(f'file:{Path(p).resolve().as_posix()}?mode=ro', uri=True)
                   for p in (previous, current)]
    try:
        manifests = [json.loads(db.execute('SELECT payload FROM manifest').fetchone()[0]) for db in connections]
        if any(m.get('normalization') != 2 for m in manifests):
            raise ValueError('Rebuild semantic inventories before reconciliation')
        cursors = [db.execute('SELECT kind,identity,payload,digest FROM objects ORDER BY kind,identity') for db in connections]
        count = 0
        while True:
            rows = [cursor.fetchone() for cursor in cursors]
            if rows == [None, None]:
                break
            if any(row is None for row in rows) or rows[0][:2] != rows[1][:2]:
                raise ValueError('Map objects added/removed; lossless-save policy cannot certify this edit')
            values = []
            for kind, identity, payload, digest in rows:
                if hashlib.sha256(payload.encode()).hexdigest() != digest:
                    raise ValueError('Inventory payload checksum mismatch')
                value = json.loads(payload)
                values.append(metadata(value) if (kind, identity) == ('metadata', 'root') else value)
            if values[0] != values[1]:
                raise ValueError('Map object changed; review required: ' + rows[0][0] + '/' + rows[0][1])
            count += 1
        return manifests, count
    finally:
        for db in connections:
            db.close()


def runtime_projection(pack, inventory_path):
    """Compare the old export with the new lossless representation.

    New provenance/attribute fields must agree with the actual inventory before
    stripping them for comparison. Never strip legacy gameplay fields or art.
    """
    result = dict(pack)
    result.pop('report', None)
    db = sqlite3.connect(f'file:{Path(inventory_path).resolve().as_posix()}?mode=ro', uri=True)
    try:
        for kind, plural in [('npc', 'npcs'), ('monster', 'spawns')]:
            projected = []
            provenance = {'spawnCenter', 'spawnRadius', 'spawnTimeSeconds', 'spawnOwner', 'sourceAttributes', 'sourceLevelRange'}
            for actor in pack[plural]:
                value = dict(actor)
                if 'spawnOwner' in value:
                    position = ','.join(str(value[k]) for k in ('x', 'y', 'z'))
                    row = db.execute('SELECT payload FROM objects WHERE kind=? AND identity=?', (kind, value['spawnOwner'] + '/' + position)).fetchone()
                    if row is None:
                        raise ValueError('Exported actor has no source owner: ' + position)
                    original = json.loads(row[0])
                    if (value['sourceAttributes'] != original['attributes'] or value['sourceName'] != original['attributes']['name']
                            or value['spawnRadius'] != original['radius'] or value['spawnTimeSeconds'] != original['respawn']
                            or value['spawnCenter'] != list(map(int, original['owner'].split(',')))):
                        raise ValueError('Exported actor provenance disagrees with map: ' + position)
                    match = re.search(r'\s+(\d+)(?:\s*[-\u2013]\s*(\d+))?$', value['sourceName'])
                    expected_range = [int(match[1]), int(match[2] or match[1])] if match else None
                    if value.get('sourceLevelRange') != expected_range:
                        raise ValueError('Exported actor level range disagrees with source')
                    if kind == 'npc':
                        value.pop('sourceName')  # New NPC alias, legacy display name remains exact.
                for key in provenance:
                    value.pop(key, None)
                projected.append(value)
            result[plural] = projected
        specials = {}
        for position, special in pack['specials'].items():
            value = dict(special)
            if 'items' in value:
                projected = []
                row = db.execute("SELECT payload FROM objects WHERE kind='tile' AND identity=?", (position,)).fetchone()
                tile = json.loads(row[0]) if row else None
                for entry in value['items']:
                    item = dict(entry)
                    attrs = item.pop('nativeAttributes', None)
                    if attrs is not None and (not tile or tile[0] != 'tile' or not any(i[0] == 'item' and i[1] == item['sid'] and i[2] == attrs for i in tile[3])):
                        raise ValueError('Exported item attributes disagree with tile: ' + position)
                    if set(item) != {'sid'}:
                        projected.append(item)
                if projected:
                    value['items'] = projected
                else:
                    value.pop('items')
            if value:
                specials[position] = value
        result['specials'] = specials
        result['scripts'] = {k: v.replace('\r', '') for k, v in pack['scripts'].items()}
        return result
    finally:
        db.close()


def reconcile(previous, current, staged, repository, output):
    repository, staged, output = [Path(p).resolve() for p in (repository, staged, output)]
    if (staged.is_relative_to(repository) or output != staged / 'assets/map-import-lineage.json'
            or (staged / 'INCOMPLETE.txt').exists()):
        raise ValueError('Certificate requires a completed isolated export and its dedicated assets/map-import-lineage.json')
    if output.exists():
        raise ValueError('Reconciliation certificate already exists; use a new output')
    manifests, count = equivalence(previous, current)
    bindings = check_bindings(previous, current, repository)
    if bindings['status'] == 'BLOCKED':
        raise ValueError('Runtime source bindings failed; certificate refused')
    candidate = reference_world(staged)
    baseline = reference_world(repository)
    pack_manifest = json.loads((staged / 'assets/world-parts.json').read_text(encoding='utf8'))
    inputs = json.loads((staged / 'export-inputs.json').read_text(encoding='utf8'))
    target = {k: v['sha256'] for k, v in manifests[1]['files'].items()}
    source = {k: v['sha256'] for k, v in manifests[0]['files'].items()}
    # Bind the exporter input to the inventoried copy, not a similarly named file.
    for kind, digest in target.items():
        entry = inputs.get('files', {}).get(kind)
        actual = entry.get('sha256') if isinstance(entry, dict) else entry
        if actual != digest:
            raise ValueError('Export input does not match inventory: ' + kind)
    paths = {'map': 'data/world/poke.otbm', 'spawn': 'data/world/spawn.xml'}
    def hashes(pack):
        return {k.replace('\\', '/'): v for k, v in pack['report']['source_sha256'].items()}
    for kind, key in paths.items():
        if hashes(baseline).get(key) != source.get(kind) or hashes(candidate).get(key) != target.get(kind):
            raise ValueError('World source hash does not match reconciliation: ' + kind)
    # Even a lossless OTBM can be exported incorrectly. Preserve every runtime
    # field except the provenance report; this catches ID churn and lost art.
    if runtime_projection(baseline, previous) != runtime_projection(candidate, current):
        raise ValueError('Lossless map export changed runtime payload; certificate refused')
    certificate = dict(schema=1, policy='lossless-editor-save-v1', worldSha256=pack_manifest['sha256'],
                       baselineSource=source, candidateSource=target, checkedObjects=count,
                       proofFiles=bindings['files'], checkedAnchors=bindings['checkedAnchors'],
                       checkedSourceProofs=bindings['checkedSourceProofs'])
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('x', encoding='utf8') as stream:
        stream.write(canonical(certificate) + '\n')
    return dict(status='PASS', certificate=str(output), policy=certificate['policy'],
                checkedObjects=count, runtimeWritten=False)
