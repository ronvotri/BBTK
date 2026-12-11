"""Read-only structural checks on semantic snapshots, never a gameplay certificate.

Existing source defects are reported separately from newly introduced failures.
No object movement or quest reward is inferred from coordinates alone.
"""
from pathlib import Path
import collections
import json
import sqlite3


def scan(path, definitions=None):
    db = sqlite3.connect(f'file:{Path(path).resolve().as_posix()}?mode=ro', uri=True)
    findings, uids = {}, collections.defaultdict(list)

    def issue(code, identity, **details):
        key = (code, identity, json.dumps(details, sort_keys=True))
        findings[key] = dict(code=code, identity=identity, **details)

    def tile_exists(position):
        return db.execute("SELECT 1 FROM objects WHERE kind='tile' AND identity=?",
                          (','.join(map(str, position)),)).fetchone() is not None

    def item(value, identity, slot):
        if not value or value[0] != 'item':
            issue('UNSUPPORTED_ITEM_PAYLOAD', identity, slot=slot)
            return
        _, sid, attributes, children = value
        if '5' in attributes:
            uid = int.from_bytes(bytes.fromhex(attributes['5']), 'little')
            if uid:
                uids[uid].append(dict(position=identity, slot=slot, sid=sid))
        if '8' in attributes:
            raw = bytes.fromhex(attributes['8'])
            destination = [int.from_bytes(raw[:2], 'little'), int.from_bytes(raw[2:4], 'little'), raw[4]]
            if not tile_exists(destination):
                issue('TELEPORT_DESTINATION_MISSING', identity, slot=slot, destination=destination)
        for index, child in enumerate(children):
            item(child, identity, slot + '/' + str(index))

    try:
        for identity, payload in db.execute("SELECT identity,payload FROM objects WHERE kind='tile'"):
            value = json.loads(payload)
            if value[0] != 'tile':
                issue('UNSUPPORTED_TILE_PAYLOAD', identity)
                continue
            for index, value in enumerate(value[3]):
                item(value, identity, str(index))
        for kind, identity, payload in db.execute("SELECT kind,identity,payload FROM objects WHERE kind IN ('monster','npc')"):
            actor = json.loads(payload)
            if definitions is not None and definitions.available:
                name = actor.get('attributes', {}).get('name', '')
                problem = definitions.check(kind, name)
                if problem:
                    issue(problem, identity, actorType=kind, sourceName=name)
            position = [actor[k] for k in ('x', 'y', 'z')]
            if not tile_exists(position):
                issue('ACTOR_TILE_MISSING', identity, actorType=kind, position=position)
            center = list(map(int, actor['owner'].split(',')))
            if position[2] != center[2] or max(abs(position[0]-center[0]), abs(position[1]-center[1])) > actor['radius']:
                issue('ACTOR_OUTSIDE_PARENT', identity, actorType=kind, position=position,
                      center=center, radius=actor['radius'])
        for uid, placements in uids.items():
            if len(placements) > 1:
                # Order of XML/tiles is immaterial; UID occurrence identity is exact.
                issue('DUPLICATE_UID', str(uid), placements=sorted(placements, key=lambda p: (p['position'], p['slot'])))
        return findings, uids
    finally:
        db.close()


def validate(previous, current, limit=2000, original_source=None, allow_uid_removal=False):
    from .definitions import SourceDefinitions
    definitions = SourceDefinitions(original_source) if original_source is not None else None
    old, old_uids = scan(previous, definitions)
    new, new_uids = scan(current, definitions)
    if definitions is not None:
        definitions.verify()
    rows, counts = [], collections.Counter()

    def append(row):
        counts[row['severity']] += 1
        if len(rows) < limit:
            rows.append(row)

    for key, finding in sorted(new.items()):
        inherited = key in old
        append(dict(finding, severity='WARNING' if inherited else 'BLOCKED',
                    provenance='baseline' if inherited else 'introduced'))
    for uid in sorted(old_uids.keys() - new_uids.keys()):
        append(dict(code='UID_REMOVED_REQUIRES_REVIEW', identity=str(uid), severity='WARNING' if allow_uid_removal else 'BLOCKED',
                    provenance='introduced', previousPlacements=old_uids[uid]))
    if definitions is not None and not definitions.available:
        append(dict(code='SOURCE_DEFINITION_CATALOG_UNAVAILABLE', identity='source', severity='WARNING', provenance='not-checked'))
    return dict(status='BLOCKED' if counts['BLOCKED'] else 'WARNING' if counts['WARNING'] else 'PASS',
                counts=dict(counts), findings=rows, detailTruncated=sum(counts.values()) > limit,
                resolvedBaselineFindings=len(old.keys() - new.keys()),
                sourceDefinitions=definitions.evidence() if definitions is not None else {'available': False, 'scope': 'not requested'},
                limitations=['Tile existence does not prove walkability or quest reachability.',
                             'Spawn containment is structural; native engine scheduling is not certified.',
                             'Gameplay definitions, sprites, stairs, overlays and save migration still require validation.',
                             'Removing any previously present UID requires review; quest dependencies are not guessed.'])
