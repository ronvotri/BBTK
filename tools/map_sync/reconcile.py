"""Certify a lossless editor save without rewriting historical source evidence.

The first supported policy is deliberately exact: every tile, actor, spawn,
town, house and opaque extension must survive. Only editor descriptions and
empty town/waypoint wrappers may differ. Geometry edits need a separate policy.
"""
import base64
import hashlib
import json
import sqlite3
import gzip
import collections
from pathlib import Path
from .inventory import canonical
from .otbm import attributes, normalized_attributes
from .bindings import check_bindings
from .export_support import reference_world, reference_original_world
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


POLICIES = ('lossless-editor-save-v1', 'monster-placement-v1', 'ground-extension-v1', 'ground-and-monsters-v1', 'source-monsters-v1', 'studio-actors-v2', 'studio-world-v3')
MONSTER_PLACEMENT_POLICIES = {'monster-placement-v1', 'ground-and-monsters-v1'}
GROUND_EXTENSION_POLICIES = {'ground-extension-v1', 'ground-and-monsters-v1', 'source-monsters-v1', 'studio-actors-v2'}


def monster_signature(value, check_bounds=False):
    """Only relative X/Y may change, inside the same existing spawn/floor.

    Count whole signatures rather than guessing which identical monster moved.
    Unknown attributes, children, text, owner, radius and timers stay protected.
    """
    value = dict(value)
    attrs = dict(value['attributes'])
    cx, cy, cz = map(int, value['owner'].split(','))
    if (value['x'] != cx + int(attrs['x']) or value['y'] != cy + int(attrs['y'])
            or value['z'] != int(attrs.get('z', cz))):
        raise ValueError('Monster coordinate provenance mismatch')
    if check_bounds and (value['z'] != cz or max(abs(value['x'] - cx), abs(value['y'] - cy)) > value['radius']):
        raise ValueError('Monster placement must remain inside its existing spawn and floor')
    for key in ('x', 'y'):
        value.pop(key)
        attrs.pop(key)
    value['attributes'] = attrs
    return canonical(value)


def source_copy_signature(value):
    value = dict(value)
    attrs = dict(value['attributes'])
    for name in ('x', 'y', 'z'):
        value.pop(name, None)
        attrs.pop(name, None)
    value.pop('owner', None)
    value.pop('radius', None)  # Parent geometry is independently validated; not species combat data.
    attrs['name'] = attrs['name'].casefold()
    value['attributes'] = attrs
    return canonical(value)


def check_source_copies(previous, current):
    prototypes = set()
    radii = set()
    for payload, digest in previous.execute("SELECT payload,digest FROM objects WHERE kind='monster'"):
        if hashlib.sha256(payload.encode()).hexdigest() != digest:
            raise ValueError('Inventory payload checksum mismatch')
        prototypes.add(source_copy_signature(json.loads(payload)))
    for payload, digest in previous.execute("SELECT payload,digest FROM objects WHERE kind='spawn'"):
        if hashlib.sha256(payload.encode()).hexdigest() != digest:
            raise ValueError('Inventory payload checksum mismatch')
        radii.add(int(json.loads(payload)['attributes']['radius']))
    for identity, payload, digest in current.execute("SELECT identity,payload,digest FROM objects WHERE kind IN ('monster','spawn')"):
        if hashlib.sha256(payload.encode()).hexdigest() != digest:
            raise ValueError('Inventory payload checksum mismatch')
        value = json.loads(payload)
        old = previous.execute("SELECT payload FROM objects WHERE kind=? AND identity=?", (value['tag'],identity)).fetchone()
        if old and old[0] == payload:
            continue
        if value['tag'] == 'monster':
            monster_signature(value, check_bounds=True)
            if source_copy_signature(value) not in prototypes:
                raise ValueError('New monster must copy an existing source name/level/timer/radius/metadata prototype')
        else:
            attrs = value['attributes']
            if (set(value) != {'tag','attributes'} or set(attrs) != {'centerx','centery','centerz','radius'}
                    or int(attrs['radius']) not in radii
                    or not all(0 <= int(attrs[k]) <= high for k,high in [('centerx',65535),('centery',65535),('centerz',15)])):
                raise ValueError('Unsupported new spawn attributes/radius')


def equivalence(previous, current, policy='lossless-editor-save-v1'):
    """Read every row, verify its digest and compare even beyond report caps."""
    if policy not in POLICIES:
        raise ValueError('Unknown map import policy')
    connections = [sqlite3.connect(f'file:{Path(p).resolve().as_posix()}?mode=ro', uri=True)
                   for p in (previous, current)]
    try:
        manifests = [json.loads(db.execute('SELECT payload FROM manifest').fetchone()[0]) for db in connections]
        if any(m.get('normalization') != 2 for m in manifests):
            raise ValueError('Rebuild semantic inventories before reconciliation')
        monster_counts = []
        if policy in MONSTER_PLACEMENT_POLICIES:
            for db in connections:
                counts = collections.Counter()
                for payload, digest in db.execute("SELECT payload,digest FROM objects WHERE kind='monster'"):
                    if hashlib.sha256(payload.encode()).hexdigest() != digest:
                        raise ValueError('Inventory payload checksum mismatch')
                    counts[monster_signature(json.loads(payload))] += 1
                monster_counts.append(counts)
            if monster_counts[0] != monster_counts[1]:
                raise ValueError('Monster definitions/counts changed; placement policy cannot certify this edit')
            # Preserve unchanged inherited source defects, but never introduce
            # a new out-of-radius or cross-floor placement.
            for identity, payload in connections[1].execute("SELECT identity,payload FROM objects WHERE kind='monster'"):
                old = connections[0].execute("SELECT payload FROM objects WHERE kind='monster' AND identity=?", (identity,)).fetchone()
                if old is None or old[0] != payload:
                    monster_signature(json.loads(payload), check_bounds=True)
        if policy == 'source-monsters-v1':
            check_source_copies(*connections)
        if policy in ('studio-actors-v2', 'studio-world-v3'):
            from .authored_actors import check_authored
            check_authored(*connections)
        ground_count = 0
        if policy in GROUND_EXTENSION_POLICIES:
            from .ground_extension import additions
            _, ground_count, _ = additions(previous, current, allow_empty=policy in ('source-monsters-v1', 'studio-actors-v2', 'studio-world-v3'))
        if policy == 'studio-world-v3':
            from .terrain_world import tile_changes
            terrain_counts, _ = tile_changes(previous,current)
            ground_count = terrain_counts.get('checkedTiles',0)
        excluded = []
        # v3 verifies these typed records against the independently exported
        # profiles and tile memberships in terrain_world.verify.
        if policy == 'studio-world-v3':
            excluded.extend(["'town'", "'house'"])
        if policy in GROUND_EXTENSION_POLICIES or policy == 'studio-world-v3': excluded.append("'tile'")
        if policy in MONSTER_PLACEMENT_POLICIES: excluded.append("'monster'")
        if policy == 'source-monsters-v1': excluded.extend(["'monster'", "'spawn'"])
        if policy in ('studio-actors-v2', 'studio-world-v3'): excluded.extend(["'monster'", "'spawn'", "'npc'"])
        where = ' WHERE kind NOT IN (' + ','.join(excluded) + ')' if excluded else ''
        cursors = [db.execute('SELECT kind,identity,payload,digest FROM objects' + where + ' ORDER BY kind,identity') for db in connections]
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
        authored = connections[1].execute("SELECT COUNT(*) FROM objects WHERE kind IN ('monster','spawn')").fetchone()[0] if policy in ('source-monsters-v1', 'studio-actors-v2', 'studio-world-v3') else 0
        return manifests, count + ground_count + authored + (sum(monster_counts[0].values()) if monster_counts else 0)
    finally:
        for db in connections:
            db.close()


def runtime_projection(pack, inventory_path, require_provenance=False):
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
                if require_provenance and not {'spawnOwner', 'spawnCenter', 'spawnRadius', 'spawnTimeSeconds', 'sourceAttributes'}.issubset(value):
                    raise ValueError('Edited-map actor export is missing source provenance')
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
        return result
    finally:
        db.close()


def reconcile(previous, current, staged, repository, output, policy='lossless-editor-save-v1', authoring_source=None):
    repository, staged, output = [Path(p).resolve() for p in (repository, staged, output)]
    if (staged.is_relative_to(repository) or output != staged / 'assets/map-import-lineage.json'
            or (staged / 'INCOMPLETE.txt').exists()):
        raise ValueError('Certificate requires a completed isolated export and its dedicated assets/map-import-lineage.json')
    if output.exists():
        raise ValueError('Reconciliation certificate already exists; use a new output')
    manifests, count = equivalence(previous, current, policy)
    bindings = check_bindings(previous, current, repository, allow_terrain=policy=='studio-world-v3')
    if bindings['status'] == 'BLOCKED':
        raise ValueError('Runtime source bindings failed; certificate refused')
    candidate = reference_world(staged)
    baseline = reference_original_world(repository)
    if policy in ('studio-actors-v2', 'studio-world-v3'):
        if authoring_source is None:
            raise ValueError('Authored actor certificate requires exact source definitions')
        from .source_variants import variant_plan
        runtime_names=set(json.loads(gzip.decompress(base64.b64decode((repository/'assets/content.json.gz.b64').read_bytes())))['monsterDefinitions'])
        plans, repairs = variant_plan(authoring_source,[a['sourceName'] for a in candidate['spawns']],runtime_names=runtime_names)
        if repairs or candidate.get('sourceVariants') != plans:
            raise ValueError('Exported level variants disagree with exact source definitions')
        if candidate.get('studioActors') is not True:
            raise ValueError('Missing authored actor payload declaration')

    if policy in MONSTER_PLACEMENT_POLICIES or policy in ('source-monsters-v1', 'studio-actors-v2', 'studio-world-v3'):
        from .runtime_validation import validate_runtime
        from .export_support import reference_data
        data = reference_data(repository)
        rules = json.loads((repository / 'assets/source-rules.json').read_text(encoding='utf8'))
        collision = validate_runtime(baseline, candidate, [s['key'] for s in data['species']], rules.get('tiles', {}))
        if collision['status'] == 'BLOCKED':
            raise ValueError('Introduced actor collision/species error; placement certificate refused')
        existing = {(a['sourceName'], a['x'], a['y'], a['z']) for a in baseline['spawns']}
        for actor in candidate['spawns']:
            if (actor['sourceName'], actor['x'], actor['y'], actor['z']) in existing:
                continue
            position = ','.join(str(actor[k]) for k in ('x', 'y', 'z'))
            if position in candidate['transitions'] or position in candidate['specials']:
                raise ValueError('New monster placement on a transition/special tile requires review')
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
    old_runtime = runtime_projection(baseline, previous)
    new_runtime = runtime_projection(candidate, current, require_provenance=policy in MONSTER_PLACEMENT_POLICIES or policy in ('source-monsters-v1', 'studio-actors-v2', 'studio-world-v3'))
    terrain_proof = None
    if policy == 'studio-world-v3':
        from .terrain_world import verify
        terrain_proof = verify(previous,current,baseline,candidate,authoring_source,repository)
        for pack in (old_runtime,new_runtime):
            for name in ('chunks','palette','images','atlases','transitions','specials'):pack.pop(name)
        new_runtime.pop('studioWorld')
    ground_proof = None
    if policy in GROUND_EXTENSION_POLICIES:
        from .ground_extension import additions, verify_runtime, overlay_footprints, ADAPTER_HASHES
        before, after, added = additions(previous, current, allow_empty=policy in ('source-monsters-v1', 'studio-actors-v2', 'studio-world-v3'))
        footprints = overlay_footprints(repository, baseline)
        verify_runtime(baseline, candidate, before, after, added, footprints, allow_empty=policy in ('source-monsters-v1', 'studio-actors-v2', 'studio-world-v3'))
        ground_proof = dict(baselineTiles=before, checkedTiles=after, addedTiles=len(added),
                            checkedOverlayFootprints=len(footprints), adapterProofs=dict(ADAPTER_HASHES))
        old_runtime.pop('chunks'); new_runtime.pop('chunks')
    if policy in MONSTER_PLACEMENT_POLICIES:
        # Every exported field remains exact except monster X/Y and list order.
        # Inventory above independently proves the unchanged parent/attributes.
        for pack in (old_runtime, new_runtime):
            pack['spawns'] = sorted(canonical({k: v for k, v in actor.items() if k not in ('x', 'y')})
                                    for actor in pack['spawns'])
    if policy == 'source-monsters-v1':
        def actor_template(actor):
            value = {k:v for k,v in actor.items() if k not in ('x','y','z')}
            value['sourceName'] = value['sourceName'].casefold()
            return canonical(value)
        templates = {actor_template(a) for a in old_runtime['spawns']}
        if any(actor_template(a) not in templates for a in new_runtime['spawns']):
            raise ValueError('Edited actor export changed a source gameplay prototype')
        old_runtime.pop('spawns'); new_runtime.pop('spawns')
        # Full per-cell art/flag equality already proves every original palette use.
        # Only a newly added empty non-walkable record may add an empty palette.
        old_palette = {canonical(p) for p in old_runtime['palette']}
        if any(canonical(p) not in old_palette and p != [[],0] for p in new_runtime['palette']):
            raise ValueError('New palette/art is not an existing source type')
        old_runtime.pop('palette'); new_runtime.pop('palette')
    if policy in ('studio-actors-v2', 'studio-world-v3'):
        from .authored_actors import runtime_signature
        from .source_variants import level_name
        for kind, plural in [('monster', 'spawns'), ('npc', 'npcs')]:
            templates = {runtime_signature(a, kind == 'monster') for a in old_runtime[plural]}
            if any(runtime_signature(a, kind == 'monster') not in templates
                   and not (kind == 'monster' and set(a) == {'name','sourceName','x','y','z'}
                            and a['name'] == level_name(a['sourceName'])[0])
                   for a in new_runtime[plural]):
                raise ValueError('Exported authored actor changed its source gameplay template')
            old_runtime.pop(plural); new_runtime.pop(plural)
        # Derived definitions only clone an existing source-backed runtime
        # template. Exact source XML is checked before export, and hash-bound
        # to the receipt. No raw XML/private source is in the public payload.
        new_runtime.pop('studioActors', None)
        new_runtime.pop('npcAuthority', None)
        new_runtime.pop('sourceVariants', None)
        if policy != 'studio-world-v3':
            old_palette = {canonical(p) for p in old_runtime['palette']}
            if any(canonical(p) not in old_palette and p != [[],0] for p in new_runtime['palette']):
                raise ValueError('New terrain art needs a reviewed terrain policy')
            old_runtime.pop('palette'); new_runtime.pop('palette')
    if old_runtime != new_runtime:
        raise ValueError('Lossless map export changed runtime payload; certificate refused')
    certificate = dict(schema=1, policy=policy, worldSha256=pack_manifest['sha256'],
                       baselineSource=source, candidateSource=target, checkedObjects=count,
                       proofFiles=bindings['files'], checkedAnchors=bindings['checkedAnchors'],
                       checkedSourceProofs=bindings['checkedSourceProofs'])
    if policy in MONSTER_PLACEMENT_POLICIES or policy in ('source-monsters-v1', 'studio-actors-v2', 'studio-world-v3'):
        certificate['checkedMonsterPlacements'] = len(candidate['spawns'])
    if policy == 'source-monsters-v1':
        certificate['sourcePrototypeCopies'] = True
    if policy in ('studio-actors-v2', 'studio-world-v3'):
        certificate.update(mapAuthoredActors=True, checkedNpcPlacements=len(candidate['npcs']), checkedSourceVariants=len(candidate['sourceVariants']))
    if terrain_proof is not None:
        certificate.update(terrain_proof)
        certificate['mapAuthoredTerrain'] = True
        from .ground_extension import ADAPTER_HASHES
        for name,expected in ADAPTER_HASHES.items():
            if hashlib.sha256((repository/name).read_text(encoding='utf8').encode()).hexdigest()!=expected:raise ValueError('Terrain adapter source changed: '+name)
        certificate['adapterProofs'] = dict(ADAPTER_HASHES)
    if ground_proof is not None:
        certificate.update(ground_proof)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('x', encoding='utf8') as stream:
        stream.write(canonical(certificate) + '\n')
    return dict(status='PASS', certificate=str(output), policy=certificate['policy'],
                checkedObjects=count, runtimeWritten=False)
