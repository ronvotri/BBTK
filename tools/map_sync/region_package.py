"""Deterministic, inert Smart Copy package. No destination or asset writer.

Packages preserve selected normalized source tiles. Disabled layers and
unreviewed metadata are never treated as active gameplay. A checksum is
integrity evidence, not proof of authorship, compatibility, or permission.
"""
from collections import Counter
import json
from pathlib import Path
import re

from .region_catalog import Catalogue, digest, profile
from .smart_region import DEFAULT_LAYERS, Selection, scan

MAX_BYTES = 12 * 1024 * 1024
SCHEMA = 'bbtk-smart-region-package-v1'
HASH = re.compile(r'[0-9a-f]{64}\Z')


def compact(value):
    return json.dumps(value, ensure_ascii=True, sort_keys=True, separators=(',', ':'),
                      allow_nan=False)


def _list(value, length=None):
    return isinstance(value, (list, tuple)) and (length is None or len(value) == length)


def _integer(value, low, high):
    return type(value) is int and low <= value <= high


def _attributes(value):
    if not isinstance(value, dict):
        raise ValueError('Invalid normalized attributes')
    for key, raw in value.items():
        if not isinstance(key, str) or not key.isdigit() or str(int(key)) != key or not 1 <= int(key) <= 23:
            raise ValueError('Unknown normalized attribute key')
        entries = raw if key == '1' else [raw]
        if not _list(entries) or not entries:
            raise ValueError('Invalid normalized attribute values')
        for entry in entries:
            if (not isinstance(entry, str) or len(entry)%2
                    or re.fullmatch(r'[0-9a-f]*',entry) is None):
                raise ValueError('Invalid normalized attribute bytes')
            widths = {'3':4,'4':2,'5':2,'8':5,'9':2,'10':2,'12':2,'14':1,
                      '15':1,'16':4,'17':1,'18':4,'20':4,'21':4,'22':2,'23':4}
            if key in widths and len(entry) != 2*widths[key]:
                raise ValueError('Invalid normalized attribute width')
            if len(entry)>131070:
                raise ValueError('Normalized attribute exceeds source format')
    return value


def _item(item, counts, depth=0):
    if depth>=64 or not _list(item,4) or item[0]!='item' or not _integer(item[1],1,65535):
        raise ValueError('Opaque or invalid selected item cannot be packaged safely')
    _attributes(item[2])
    if not _list(item[3]):
        raise ValueError('Invalid nested item list')
    counts[item[1]] += 1
    for child in item[3]:
        _item(child,counts,depth+1)


def _tile(value, counts):
    if not _list(value,4) or value[0]!='tile':
        raise ValueError('Opaque or invalid selected tile cannot be packaged safely')
    if value[1] is not None and not _integer(value[1],0,4294967295):
        raise ValueError('Invalid source house ID')
    _attributes(value[2])
    if not _list(value[3]):
        raise ValueError('Invalid tile item stack')
    for item in value[3]:
        _item(item,counts)


def build_package(map_path, selection, source_profile):
    catalog = Catalogue(profile(source_profile))
    region = scan(map_path,selection,capture_tiles=True)
    if not region['sourceTiles']:
        raise ValueError('Selected region has no tiles')
    anchor = (selection.rect[0],selection.rect[1],selection.floors[0])
    tiles, counts = [], Counter()
    for pos, value in sorted(region.pop('sourceTiles'),key=lambda row:(row[0][2],row[0][1],row[0][0])):
        _tile(value,counts)  # Unknown payloads are not discarded or interpreted.
        tiles.append({'offset':[p-a for p,a in zip(pos,anchor)],'sourceTile':value})
    if counts != region.pop('dependencies'):
        raise ValueError('Region inventory/dependency mismatch')
    assets = []
    for sid, count in sorted(counts.items()):
        row = {'serverId':sid,'occurrences':count}
        try:
            row.update(catalog.fingerprint(sid),status='SOURCE_VERIFIED')
        except ValueError as exc:
            row.update(status='MISSING_DEPENDENCY',reason=str(exc))
        assets.append(row)
    catalog.verify_unchanged()

    # Source coordinates, source IDs and exact normalized bytes are inert
    # evidence. Never execute, rewrite or activate them during copy.
    actors = region['actors']
    payload = {
        'schema':SCHEMA,'readyToImport':False,
        'policy':{'requestedLayers':dict(DEFAULT_LAYERS),'activation':'NONE',
                  'assetMode':'REFERENCES_ONLY','sourceRights':'REVIEW_REQUIRED'},
        'provenance':{'map':region['map'],'sidecars':region['sidecars'],
                      'sourceProfile':catalog.provenance()},
        'selection':{'rect':list(selection.rect),'floors':list(selection.floors),
                     'anchor':list(anchor),'coordinateMode':'relative-to-selection-start'},
        'sourceTiles':tiles,'assets':assets,
        'pendingMetadata':{'coordinateMode':'absolute-source-coordinates',
            'npc':[a for a in actors if a['kind']=='npc'],
            'houses':region['houses'],'towns':region['towns'],'waypoints':region['waypoints'],
            'quests':region['quests'],'teleportEvidence':region['teleports'],
            'issues':region['issues']},
        'excludedCounts':{'pokemonSpawnActors':sum(a['kind']=='monster' for a in actors),
                          'teleportLinks':len(region['teleports'])},
        'counts':{'tiles':len(tiles),'items':sum(counts.values()),'distinctItems':len(counts)},
        'limits':['Source tiles are inert evidence, including disabled teleport attributes, source UID/AID and house IDs.',
                  'No Pokémon actor records, owner accounts, NPC scripts, NPC sprite assets or source server scripts bundled.',
                  'Only selected normalized tile trees and dependency references; source art is not embedded.',
                  'Source IDs, relative geometry, metadata and unresolved dependencies require destination validation.']
    }
    result = {'phase':'smart-copy-package','payload':payload,'sha256':digest(payload)}
    verify_package(result)
    return result


def verify_package(package):
    """Validate integrity, geometry, source item trees and dependency accounting.

    No claim of source authenticity, safe import, or gameplay compatibility.
    All future destination decisions must use fresh verified inputs.
    """
    if not isinstance(package,dict) or set(package)!={'phase','payload','sha256'} or package['phase']!='smart-copy-package':
        raise ValueError('Invalid Smart Copy envelope')
    if len(compact(package).encode('ascii'))>MAX_BYTES:
        raise ValueError('Smart Copy package exceeds 12 MiB; select a smaller region')
    p=package['payload']
    if not isinstance(p,dict) or p.get('schema')!=SCHEMA or p.get('readyToImport') is not False:
        raise ValueError('Unsupported or import-ready Smart Copy payload')
    checksum=package['sha256']
    if not isinstance(checksum,str) or HASH.fullmatch(checksum) is None or digest(p)!=checksum:
        raise ValueError('Smart Copy checksum mismatch')
    policy=p.get('policy',{})
    if policy!={'requestedLayers':DEFAULT_LAYERS,'activation':'NONE',
                'assetMode':'REFERENCES_ONLY','sourceRights':'REVIEW_REQUIRED'}:
        raise ValueError('Unsupported or outdated Smart Copy policy; prepare a fresh package with current defaults')
    sel=p['selection']
    if sel.get('coordinateMode')!='relative-to-selection-start':
        raise ValueError('Unsupported package coordinate mode')
    selection=Selection(tuple(sel['rect']),tuple(sel['floors']))
    anchor=[selection.rect[0],selection.rect[1],selection.floors[0]]
    if sel.get('anchor')!=anchor:
        raise ValueError('Invalid package anchor')
    tiles=p['sourceTiles']
    if not _list(tiles) or not tiles:
        raise ValueError('Empty or invalid package tiles')
    seen, counts=set(),Counter()
    for row in tiles:
        offset=row['offset']
        if not _list(offset,3) or any(not _integer(n,0,65535) for n in offset):
            raise ValueError('Invalid relative tile offset')
        pos=tuple(n+a for n,a in zip(offset,anchor))
        if not selection.contains(pos) or pos in seen:
            raise ValueError('Duplicate or out-of-selection package tile')
        seen.add(pos)
        _tile(row['sourceTile'],counts)
    assets=p['assets']
    if not _list(assets):
        raise ValueError('Invalid package asset list')
    declared={}
    for row in assets:
        sid=row.get('serverId')
        if not _integer(sid,1,65535) or sid in declared or not _integer(row.get('occurrences'),1,2**31-1):
            raise ValueError('Invalid/duplicate package asset dependency')
        declared[sid]=row['occurrences']
        if row.get('status')=='SOURCE_VERIFIED':
            if (not _integer(row.get('clientId'),100,65535)
                    or any(not isinstance(row.get(k),str) or HASH.fullmatch(row[k]) is None
                           for k in ('appearance','semantics','fingerprint'))
                    or digest([row['appearance'],row['semantics']])!=row['fingerprint']
                    or not _list(row.get('spriteIds')) or not row['spriteIds']
                    or any(not _integer(n,0,65535) for n in row['spriteIds'])):
                raise ValueError('Invalid package source fingerprint')
        elif row.get('status')!='MISSING_DEPENDENCY' or not isinstance(row.get('reason'),str):
            raise ValueError('Unknown package asset status')
    if dict(counts)!=declared or p.get('counts')!={'tiles':len(seen),'items':sum(counts.values()),'distinctItems':len(counts)}:
        raise ValueError('Package dependency or count mismatch')
    metadata=p.get('pendingMetadata',{})
    if metadata.get('coordinateMode')!='absolute-source-coordinates' or any(
        not _list(metadata.get(k)) for k in ('npc','houses','towns','waypoints','quests','teleportEvidence','issues')):
        raise ValueError('Invalid package pending metadata')
    if any(row.get('kind')!='npc' or row.get('status')!='PENDING_GAMEPLAY' for row in metadata['npc']):
        raise ValueError('Non-NPC or active actor record in pending metadata')
    return {'phase':'smart-copy-verified','readyToImport':False,'sha256':checksum,
            'counts':p['counts'],'unresolvedAssets':sum(r['status']=='MISSING_DEPENDENCY' for r in assets)}


def read_package(path):
    def unique_pairs(pairs):
        result={}
        for key,value in pairs:
            if key in result:
                raise ValueError('Duplicate JSON package key')
            result[key]=value
        return result
    with Path(path).open('rb') as stream:
        raw=stream.read(MAX_BYTES+1)
    if len(raw)>MAX_BYTES:
        raise ValueError('Smart Copy file exceeds 12 MiB')
    package=json.loads(raw.decode('utf-8'),object_pairs_hook=unique_pairs,
                       parse_constant=lambda value: (_ for _ in ()).throw(ValueError('Invalid JSON number')))
    verify_package(package)
    return package
