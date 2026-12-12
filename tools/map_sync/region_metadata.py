"""Read-only House/Town/NPC metadata planning for Smart Region.

Rebuilds the package and destination plan from explicit current inputs.
Proposes deterministic IDs and translated anchors. No metadata activation,
Lua execution, source account/ownership transfer or native map writes.
"""
from collections import Counter, defaultdict
from pathlib import Path

from .inventory import xml
from .otbm import records, sidecars, resolve_sidecar
from .region_catalog import digest
from .region_package import compact
from .region_paste_plan import plan_paste, snapshot, move, in_bounds
from .smart_region import int_attr

MAX_ID = 2**32-1
MAX_ROWS = 10000
MAX_BYTES = 12*1024*1024

# Hints from the existing BBTK service implementation (src/town-services.js
# and src/npc-actions.js). A name match is NOT a verified source template,
# sprite, script or native binding. No executable handler is imported.
SERVICE_HINTS = {
    'Mark': {'service':'shop','expectedLocalScript':'mark.lua'},
    'Nurse Joy': {'service':'heal','expectedLocalScript':'heal.lua'},
    'Heather': {'service':'pokemonBuyer','expectedLocalScript':'buy pkm.lua'},
}


def positive_id(value, label):
    if type(value) not in (int,str):
        raise ValueError('Invalid '+label)
    result=int(value)
    if not 1<=result<=MAX_ID:
        raise ValueError('Invalid '+label)
    return result


def world_inventory(path):
    """All house IDs, tile counts, town anchors, doors and actor positions.

    Target allocation includes definitions and orphan house IDs outside the
    requested region, not only the preview's bounded collision samples.
    """
    path=Path(path).resolve(strict=True)
    before,files=snapshot(path)
    tiles=set()
    houses=Counter()
    doors=defaultdict(list)
    towns={}
    opaque=0
    def visit(item,pos,house,slot):
        nonlocal opaque
        if not isinstance(item,list) or len(item)!=4 or item[0]!='item':
            opaque+=1
            return
        attrs=item[2]
        if '14' in attrs:
            doors[house].append({'position':pos,'slot':slot,'serverId':item[1],
                                  'doorId':int_attr(attrs,'14')})
        for i,child in enumerate(item[3]):
            visit(child,pos,house,slot+[i])
    for kind,key,value in records(path):
        if kind=='town':
            tid=positive_id(key,'Town ID')
            if tid in towns:
                raise ValueError('Duplicate Town ID in '+path.name)
            towns[tid]=value
        elif kind=='tile':
            pos=tuple(map(int,key.split(',')))
            if pos in tiles:
                raise ValueError('Duplicate tile in '+path.name)
            tiles.add(pos)
            if value[0]!='tile':
                opaque+=1
                continue
            house=value[1]
            if house is not None:
                house=positive_id(house,'House ID')
                houses[house]+=1
            for i,item in enumerate(value[3]):
                visit(item,pos,house,[i])
    definitions={}
    if 'house' in files:
        root=xml(files['house'])
        if root.tag!='houses':
            raise ValueError('Unsupported house sidecar root')
        for row in root:
            if row.tag!='house':
                raise ValueError('Unsupported house sidecar record')
            hid=positive_id(row.get('houseid',row.get('id','0')),'House definition ID')
            if hid in definitions:
                raise ValueError('Duplicate House definition ID')
            # Strict whitelist: never retain ownership, guests, accounts,
            # guild IDs, passwords, scripts, or arbitrary XML attributes.
            definitions[hid]={k:row.get(k) for k in ('name','townid','rent','entryx','entryy','entryz')
                              if k in row.attrib}
    actors=defaultdict(list)
    if 'spawn' in files:
        root=xml(files['spawn'])
        if root.tag not in ('spawns','monsters'):
            raise ValueError('Unsupported spawn sidecar root')
        for group in root:
            center=tuple(int(group.attrib[k]) for k in ('centerx','centery','centerz'))
            for actor in group:
                pos=(center[0]+int(actor.attrib['x']),center[1]+int(actor.attrib['y']),
                     int(actor.get('z',str(center[2]))))
                if actor.tag not in ('npc','monster') or not in_bounds(pos):
                    raise ValueError('Invalid destination/source actor record')
                actors[pos].append(actor.tag)
    if snapshot(path)[0]!=before:
        raise ValueError('Map or sidecar changed during metadata inventory')
    return {'provenance':before,'tiles':tiles,'houses':houses,'definitions':definitions,
            'doors':doors,'towns':towns,'opaque':opaque,'actors':actors,
            'hasHouseSidecar':'house' in files,'hasSpawnSidecar':'spawn' in files}


def allocate_ids(source_ids,target_ids,label):
    # Prefer a free source ID; if a collision exists, allocate above ALL
    # declared/occupied IDs (including the other requested source IDs).
    occupied=set(target_ids)
    reserved=set(source_ids)
    cursor=max(occupied|reserved|{0})+1
    mapping={}
    for sid in sorted(reserved):
        if sid not in occupied:
            dst=sid
        else:
            while cursor in occupied or cursor in reserved:
                cursor+=1
            if cursor>MAX_ID:
                raise ValueError(label+' ID space exhausted')
            dst=cursor
            cursor+=1
        occupied.add(dst)
        mapping[sid]=dst
    return mapping


def house_entry(meta):
    if not all(k in meta for k in ('entryx','entryy','entryz')):
        return None
    pos=tuple(int(meta[k]) for k in ('entryx','entryy','entryz'))
    return pos if in_bounds(pos) else None


def valid_name(name):
    return isinstance(name,str) and bool(name.strip()) and len(name.encode('utf-8'))<=65535 and not any(ord(c)<32 for c in name)


def plan_metadata(package,source_map,source_profile,target_map,target_profile,anchor):
    if Path(source_map).resolve()==Path(target_map).resolve():
        raise ValueError('Choose separate source and target maps')
    paste=plan_paste(package,source_map,source_profile,target_map,target_profile,anchor)
    p=package['payload']
    pending=p['pendingMetadata']
    source=world_inventory(source_map)
    target=world_inventory(target_map)
    if source['provenance']!={'map':paste['source']['map'],'sidecars':paste['source']['sidecars']} or target['provenance']!={'map':paste['target']['map'],'sidecars':paste['target']['sidecars']}:
        raise ValueError('Metadata inputs changed after paste planning')
    selected={tuple(a+b for a,b in zip(p['selection']['anchor'],row['offset'])):row['sourceTile']
              for row in p['sourceTiles']}
    delta=tuple(paste['placement']['delta'])
    occupied=target['tiles']
    def translated(pos):
        if pos is None or not in_bounds(pos):
            return None
        result=move(pos,delta)
        return list(result) if in_bounds(result) else None
    def anchor_state(pos):
        # A translated external source position is not a valid inferred link,
        # even if that coordinate happens to contain a target tile.
        if pos is None or not in_bounds(pos):
            return 'INVALID_SOURCE_POSITION'
        if tuple(pos) not in selected:
            return 'SOURCE_TILE_NOT_SELECTED'
        dest=translated(pos)
        if dest is None:
            return 'DESTINATION_OUT_OF_BOUNDS'
        if tuple(dest) in occupied:
            return 'DESTINATION_TILE_OCCUPIED'
        if tuple(dest) in target['actors']:
            return 'DESTINATION_ACTOR_OCCUPIED'
        return 'TRANSLATED_TILE_PRESENT'
    house_ids={positive_id(r['houseId'],'House ID') for r in pending['houses']}
    town_ids={positive_id(r['id'],'Town ID') for r in pending['towns']}
    # Reserve even orphan references from existing house definitions. A
    # newly allocated Town ID must not suddenly resolve a pre-existing link.
    target_town_ids=set(target['towns'])
    for definition in target['definitions'].values():
        if 'townid' in definition and definition['townid']!='0':
            target_town_ids.add(positive_id(definition['townid'],'Existing house Town ID'))
    town_map=allocate_ids(town_ids,target_town_ids,'Town')
    house_map=allocate_ids(house_ids,set(target['houses'])|set(target['definitions']),'House')
    towns=[]
    target_names={r['name'].casefold() for r in target['towns'].values()}
    proposed_names=set()
    for row in pending['towns']:
        tid=positive_id(row['id'],'Town ID')
        raw=source['towns'][tid]
        pos=(raw['x'],raw['y'],raw['z'])
        reasons=[]
        state=anchor_state(pos)
        if state!='TRANSLATED_TILE_PRESENT':
            reasons.append('TEMPLE_'+state)
        if raw['extra'] or raw['children']:
            reasons.append('UNSUPPORTED_TOWN_PAYLOAD')
        try:
            name=bytes.fromhex(raw['nameBytes']).decode('utf-8')
        except UnicodeDecodeError:
            name=None
        if not valid_name(name):
            reasons.append('INVALID_TOWN_NAME')
        elif name.casefold() in target_names or name.casefold() in proposed_names:
            reasons.append('TOWN_NAME_CONFLICT_REVIEW')
        if name:
            proposed_names.add(name.casefold())
        towns.append({'sourceTownId':tid,'targetTownId':town_map[tid],
                      'name':name,'sourceTemple':list(pos),
                      'targetTemple':translated(pos) if state=='TRANSLATED_TILE_PRESENT' else None,
                      'idCollision':tid in target_town_ids,'status':'BLOCKED' if reasons else 'PENDING_REVIEW',
                      'blockers':reasons})
    town_status={r['sourceTownId']:r for r in towns}
    houses=[]
    for row in pending['houses']:
        hid=positive_id(row['houseId'],'House ID')
        meta=source['definitions'].get(hid)
        src_tiles=sorted(pos for pos,tile in selected.items() if tile[1]==hid)
        reasons=[]
        if len(src_tiles)!=source['houses'][hid] or row['partial']:
            reasons.append('PARTIAL_HOUSE')
        if not target['hasHouseSidecar']:
            reasons.append('TARGET_HOUSE_SIDECAR_REQUIRED')
        name=meta.get('name') if meta else None
        source_tid=None
        entry=None
        rent=None
        if not meta:
            reasons.append('MISSING_HOUSE_DEFINITION')
        else:
            if not valid_name(name):
                reasons.append('INVALID_HOUSE_NAME')
            try:
                source_tid=positive_id(meta.get('townid','0'),'House Town ID')
            except ValueError:
                reasons.append('INVALID_HOUSE_TOWN_ID')
            try:
                entry=house_entry(meta)
            except ValueError:
                entry=None
            try:
                rent=int(meta.get('rent','0'))
                if not 0<=rent<=MAX_ID:
                    raise ValueError('rent')
            except ValueError:
                rent=None
                reasons.append('INVALID_HOUSE_RENT')
        state=anchor_state(entry)
        if state!='TRANSLATED_TILE_PRESENT':
            reasons.append('HOUSE_ENTRY_'+state)
        town=town_status.get(source_tid)
        if not town or town['blockers']:
            reasons.append('HOUSE_TOWN_REQUIRES_REVIEW')
        doors=[]
        door_ids=set()
        for door in source['doors'].get(hid,[]):
            pos=door['position']
            if pos not in selected:
                continue
            did=door['doorId']
            door_reasons=[]
            if did==0 or did in door_ids:
                door_reasons.append('ZERO_OR_DUPLICATE_HOUSE_DOOR_ID')
            if len(door['slot'])!=1:
                door_reasons.append('NESTED_HOUSE_DOOR_UNSUPPORTED')
            if anchor_state(pos)!='TRANSLATED_TILE_PRESENT':
                door_reasons.append('DOOR_DESTINATION_REQUIRES_REVIEW')
            door_ids.add(did)
            doors.append({**door,'position':list(pos),'targetPosition':translated(pos),
                          'targetHouseId':house_map[hid],'targetDoorId':did,
                          'status':'PENDING_DOOR_BINDING','blockers':door_reasons})
        if any(d['blockers'] for d in doors):
            reasons.append('HOUSE_DOOR_CONFLICT')
        if any(anchor_state(pos)!='TRANSLATED_TILE_PRESENT' for pos in src_tiles):
            reasons.append('HOUSE_TILE_DESTINATION_CONFLICT')
        houses.append({'sourceHouseId':hid,'targetHouseId':house_map[hid],
                       'idCollision':hid in target['houses'] or hid in target['definitions'],
                       'name':name,'rent':rent,'sourceTownId':source_tid,
                       'targetTownId':town_map.get(source_tid),'sourceEntry':list(entry) if entry else None,
                       'targetEntry':translated(entry) if state=='TRANSLATED_TILE_PRESENT' else None,
                       'selectedTiles':len(src_tiles),'totalTiles':source['houses'][hid],
                       'sourceFloors':sorted({pos[2] for pos in src_tiles}),
                       'targetFloors':sorted({pos[2]+delta[2] for pos in src_tiles}),
                       'doors':doors,'status':'BLOCKED' if reasons else 'PENDING_REVIEW','blockers':reasons})
    npcs=[]
    proposed_positions=Counter(tuple(a['position']) for a in pending['npc'])
    for actor in pending['npc']:
        pos=tuple(actor['position'])
        state=anchor_state(pos)
        reasons=[]
        if state!='TRANSLATED_TILE_PRESENT':
            reasons.append(state)
        if proposed_positions[pos]>1 or len(source['actors'].get(pos,[]))>1:
            reasons.append('SOURCE_ACTOR_POSITION_CONFLICT')
        hint=SERVICE_HINTS.get(actor['name'])
        # Source actor placements contain names only. Never infer a script,
        # NPC look type, shop inventory or healing implementation from name.
        npcs.append({'name':actor['name'],'sourcePosition':list(pos),
                     'targetPosition':translated(pos) if state=='TRANSLATED_TILE_PRESENT' else None,
                     'serviceHint':hint,'status':'BLOCKED' if reasons else
                     'PENDING_LOCAL_SERVICE_BINDING' if hint else 'PENDING_NPC_TEMPLATE',
                     'activation':'NONE','blockers':reasons,
                     'requires':['target NPC template and sprite verification',
                                 'explicit local behavior binding','walkability and interaction QA']})
    # Door IDs are scoped to each house. Any door record on a selected
    # non-house tile is not automatically reassigned to a neighboring house.
    orphan_doors=[{**d,'position':list(d['position'])} for d in source['doors'].get(None,[])
                  if d['position'] in selected]
    blockers=['METADATA_WRITER_NOT_IMPLEMENTED','RUNTIME_BINDING_QA_REQUIRED',
              'SOURCE_RIGHTS_REVIEW_REQUIRED']
    if target['opaque']:
        blockers.append('OPAQUE_TARGET_METADATA_REVIEW')
    if paste['placement']['occupiedTiles'] or paste['unresolvedAssets']:
        blockers.append('GEOMETRY_OR_ASSETS_UNRESOLVED')
    if paste['destinationAudit']['spawnEnvelopeWarnings']['count']:
        blockers.append('TARGET_SPAWN_ENVELOPE_REVIEW')
    if any(r['blockers'] for r in towns+houses+npcs) or orphan_doors:
        blockers.append('METADATA_CONFLICT_REVIEW')
    if pending['quests'] or pending['teleportEvidence'] or pending['waypoints'] or pending['issues']:
        blockers.append('OTHER_METADATA_REQUIRES_REVIEW')
    if len(towns)+len(houses)+len(npcs)+sum(len(h['doors']) for h in houses)+len(orphan_doors)>MAX_ROWS:
        raise ValueError('Metadata plan exceeds record budget; select smaller region')
    if snapshot(source_map)[0]!=source['provenance'] or snapshot(target_map)[0]!=target['provenance']:
        raise ValueError('Source or target changed during metadata planning')
    report={'schema':1,'phase':'read-only-metadata-plan','readyToImport':False,
            'status':'BLOCKED','packageSha256':package['sha256'],'pastePlanSha256':paste['planSha256'],
            'source':paste['source'],'target':paste['target'],'anchor':list(anchor),
            'defaultLayers':p['policy']['requestedLayers'],
            'houses':houses,'towns':towns,'npc':npcs,'orphanDoorEvidence':orphan_doors,
            'excluded':p['excludedCounts'],
            'otherPending':{key:len(pending[key]) for key in ('quests','teleportEvidence','waypoints','issues')},
            'counts':{'houses':len(houses),'towns':len(towns),'npc':len(npcs),
                      'doors':sum(len(h['doors']) for h in houses),'orphanDoors':len(orphan_doors)},
            'blockers':blockers,
            'limits':['ID reservations cover parsed map and house XML, not external scripts, runtime IDs or account data.',
                      'Door IDs are scoped per source house and proposed unchanged only for review.',
                      'NPC service names are hints, not a verified template or handler.',
                      'No source ownership/account data, scripts, actors, houses or towns activated or written.',
                      'External/missing anchors and partial houses never receive guessed links.']}
    report['metadataPlanSha256']=digest(report)
    if len(compact(report).encode('ascii'))>MAX_BYTES:
        raise ValueError('Metadata plan exceeds 12 MiB; select smaller region')
    return report
