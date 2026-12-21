"""Source-backed rooms/terrain and action identities, not arbitrary Lua execution."""
from pathlib import Path
import base64
import collections
import gzip
import hashlib
import json
import sqlite3
from . import settlements
from .inventory import canonical
from .export_support import runtime_attributes
from .otbm import records
from .runtime_validation import RuntimeTiles
from .terrain_source import SourceTerrain

POLICY = 'studio-world-v3'
QUEST_UIDS = {55000,55001,55002,55003,50004,50013}
IMPLEMENTED = {'ladder stair.lua','door/doors.lua','door/crystal door.lua',
               'door/winter door.lua','door/dark abra door.lua','boost machine.lua',
               'computer.lua','video game.lua','quest/dark abra.lua'}


def tile_changes(previous, current):
    dbs = [sqlite3.connect(f'file:{Path(p).resolve().as_posix()}?mode=ro',uri=True) for p in (previous,current)]
    changed = {}; counts = collections.Counter()
    try:
        streams = [iter(db.execute("SELECT identity,payload,digest FROM objects WHERE kind='tile' ORDER BY identity")) for db in dbs]
        rows = [next(s,None) for s in streams]
        while any(r is not None for r in rows):
            identity = min(r[0] for r in rows if r is not None)
            pair = []
            for i,row in enumerate(rows):
                if row is not None and row[0]==identity:
                    if hashlib.sha256(row[1].encode()).hexdigest()!=row[2]: raise ValueError('Inventory payload checksum mismatch')
                    pair.append(row[1]); counts['baselineTiles' if i==0 else 'checkedTiles'] += 1
                    rows[i] = next(streams[i],None)
                else: pair.append(None)
            if pair[0]!=pair[1]:
                changed[identity] = [json.loads(v) if v is not None else None for v in pair]
                counts['addedTiles' if pair[0] is None else 'removedTiles' if pair[1] is None else 'modifiedTiles'] += 1
        return dict(counts),changed
    finally:
        for db in dbs: db.close()


def contents(repository):
    return json.loads(gzip.decompress(base64.b64decode((Path(repository)/'assets/content.json.gz.b64').read_bytes())))


def inventory_tiles(path):
    db = sqlite3.connect(f'file:{Path(path).resolve().as_posix()}?mode=ro',uri=True)
    try:
        for identity,payload,digest in db.execute("SELECT identity,payload,digest FROM objects WHERE kind='tile' ORDER BY identity"):
            if hashlib.sha256(payload.encode()).hexdigest()!=digest: raise ValueError('Inventory tile checksum mismatch')
            yield identity,json.loads(payload)
    finally: db.close()


def select_action(actions, item):
    return (next((a for a in actions if item.get('uid') in a.get('uniqueid',[])),None)
            or next((a for a in actions if item.get('aid') in a.get('actionid',[])),None)
            or next((a for a in actions if item['sid'] in a.get('itemid',[])),None))


def derive(rows, source, repository, changed=None, profiles=None):
    house_cells = collections.defaultdict(list)
    """Every position is read from OTBM/inventory, never old coordinate tables.

    Source Lua semantics already ported by map-actions are reused by identity.
    Unknown newly-authored handlers are rejected, not executed or guessed.
    """
    catalog = source if isinstance(source,SourceTerrain) else SourceTerrain(source)
    repository = Path(repository); content = contents(repository)
    field = json.loads((repository/'assets/field-actions.json').read_text(encoding='utf8'))
    chest_source = json.loads((repository/'assets/map-chests-036/chests.json').read_text(encoding='utf8'))
    templates = {r['sid']:r for r in chest_source['containers']}
    original_pcs = {f"{r['x']},{r['y']},{r['z']}":r for r in json.loads((repository/'assets/services.json').read_text(encoding='utf8'))['pcs']}
    ovens = {sid for rule in content.get('movements',[]) if rule.get('value')=='dough.lua' and rule.get('type')=='AddItem' for sid in rule['itemid']}
    action_ids = {s for a in content['actions'] for s in a.get('itemid',[])}
    map_items,blocked,stairs,transitions,containers,depots,pcs,targets = {},{},{},{},[],[],[],{}
    effective = set(); floor_changes = {}; explicit = {}; candidate_ladders = {}
    specials = {}; warnings = []; uid_positions = collections.defaultdict(list); count = 0
    # Existing unresolved source defects may stay warnings, newly added ones block.
    changed = changed if isinstance(changed,(set,dict)) else set(changed or ())
    for identity,value in rows:
        count += 1; position = tuple(map(int,identity.split(',')))
        if value[0]!='tile':
            raise ValueError('Opaque terrain cannot be silently projected: '+identity)
        if value[1] is not None: house_cells[str(value[1])].append(identity)
        client = catalog.tile(value,position)
        native = catalog.tile(value,position,server_collision=True)
        if client[1]&1 and not native[1]&1: blocked[identity] = 0
        if native[1]&1: effective.add(position)
        entries = []; changes = []; details = []
        for raw in value[3]:
            sid = raw[1]
            # Attributes retain their exact source identity, including count/text.
            attrs = {'nativeAttributes':raw[2]} if raw[2] else {}
            for tag,name in [('4','aid'),('5','uid'),('22','depot')]:
                if tag in raw[2]: attrs[name] = int.from_bytes(bytes.fromhex(raw[2][tag]),'little')
            if '8' in raw[2]:
                dest = bytes.fromhex(raw[2]['8'])
                attrs['destination'] = [int.from_bytes(dest[:2],'little'),int.from_bytes(dest[2:4],'little'),dest[4]]
            item = dict(sid=sid,**attrs)
            if attrs: details.append(item)
            old_tile = changed.get(identity,[None,None])[0] if isinstance(changed,dict) else None
            metadata_changed = identity in changed and (not old_tile or raw not in old_tile[3])
            if raw[3] and metadata_changed:
                raise ValueError('Nội dung lồng trong rương chưa có bộ xử lý an toàn: '+identity)
            action = select_action(content['actions'],item)
            if metadata_changed and (item.get('uid') or item.get('aid') or sid in action_ids):
                if item.get('uid') and not action: raise ValueError('UID chưa đăng ký script: '+str(item['uid'])+' tại '+identity)
                if action:
                    script = action.get('value','')
                    if item.get('uid') and script.startswith('quest/'):
                        if item['uid'] not in QUEST_UIDS: raise ValueError('UID chưa có dữ liệu thưởng đầy đủ: '+str(item['uid']))
                    elif script not in IMPLEMENTED:
                        raise ValueError('Hành động chưa có adapter gameplay: '+script+' tại '+identity)
                    if script in {'door/crystal door.lua','door/winter door.lua','door/dark abra door.lua'}:
                        # These source scripts have coordinate-dependent branches.
                        # Allow art changes there but never relocate their semantics.
                        original = content['mapItems'].get(identity,[])
                        if not any(all(item.get(k)==v for k,v in row.items()) for row in original): raise ValueError('Cửa nhiệm vụ có tọa độ cố định trong Lua: '+identity)
            if attrs or action or sid in ovens: entries.append(item)
            if item.get('uid'): uid_positions[item['uid']].append(identity)
            if 'destination' in item:
                if identity in explicit: raise ValueError('Nhiều điểm dịch chuyển trên cùng ô: '+identity)
                explicit[identity] = item['destination']
            changes.extend(catalog.floor.get(sid,[]))
            if action and action.get('value')=='ladder stair.lua':
                if sid not in (1368,1369) or item.get('aid')==100: candidate_ladders[identity] = sid
            if sid==2589: depots.append(dict(pos=list(position),sid=sid,clientId=catalog.items[sid]['cid']))
            if (action and action.get('value')=='computer.lua') or sid in {*range(2631,2639),12639,12640}:
                pcs.append(dict(original_pcs.get(identity,dict(id='map-pc-'+identity,name='PC Pokémon',x=position[0],y=position[1],z=position[2]))))
            if sid!=2589 and (sid in templates or item.get('uid') and action and catalog.items[sid]['group']==2):
                old = templates.get(sid,{})
                containers.append(dict(pos=list(position),key=identity,sid=sid,clientId=catalog.items[sid]['cid'],
                    name=old.get('name',catalog.names.get(sid,'')),kind=old.get('kind','chest'),
                    contents=raw[3],**{k:item[k] for k in ('uid','aid') if item.get(k)},
                    script=action.get('value') if action else None,
                    status='BOUND_QUEST' if item.get('uid') and action and action.get('value','').startswith('quest/') else 'BOUND_OTHER' if action else 'UNBOUND_EMPTY' if not raw[3] else 'UNBOUND_CONTENTS'))
        if entries: map_items[identity] = entries
        if changes: floor_changes[identity] = changes
        special = {}
        if changes:special['floorChange'] = changes
        if details:special['items'] = details
        if special:specials[identity] = special
        for cid,action in field['actions'].items():
            sid = action['serverId']
            if any(i[1]==sid for i in value[3]):
                replacement = action['replacementId']; replaced = [*value[:3],[(['item',replacement,i[2],i[3]] if i[1]==sid else i) for i in value[3]]]
                geometry = catalog.tile(replaced,position,server_collision=True)
                art = [action['replacement'] if a.startswith('0:'+cid+':') else a for a in client[0]]
                targets[identity] = dict(clientId=int(cid),art=art,walk=bool(geometry[1]&1),solid=bool(geometry[1]&4))
    if isinstance(changed,dict):
        prior_uids=set()
        for old,_ in changed.values():
            if old:
                prior_uids.update(int.from_bytes(bytes.fromhex(i[2].get('5','00')),'little') for i in old[3] if i[0]=='item')
        for uid in sorted(prior_uids & QUEST_UIDS):
            if not uid_positions.get(uid):raise ValueError('Đã xóa UID nhiệm vụ '+str(uid)+'. Đặt UID này ở rương mới để giữ nhiệm vụ có thể hoàn thành.')
        old,new=changed.get('1273,964,9',[None,None])
        if old and any(i[0]=='item' and i[1]==1748 for i in old[3]) and not (new and any(i[0]=='item' and i[1]==1748 for i in new[3])) and not uid_positions.get(55003):
            raise ValueError('Rương Venom đã đổi vị trí/loại. Gắn UID55003 vào rương mới trước khi cập nhật.')
    for uid,places in uid_positions.items():
        introduced=any(k in changed for k in places)
        if isinstance(changed,dict):
            introduced=any(k in changed and (not changed[k][0] or [i for i in changed[k][0][3] if i[0]=='item' and int.from_bytes(bytes.fromhex(i[2].get('5','00')),'little')==uid] != [i for i in changed[k][1][3] if i[0]=='item' and int.from_bytes(bytes.fromhex(i[2].get('5','00')),'little')==uid]) for k in places)
        if len(places)>1 and introduced: raise ValueError('UID bị trùng: '+str(uid)+' — '+', '.join(places))
    for identity,changes in floor_changes.items():
        x,y,z = map(int,identity.split(',')); dz = 1 if 'down' in changes else -1
        dx = int('east' in changes)-int('west' in changes);dy = int('south' in changes)-int('north' in changes)
        choices = [(x+dx,y+dy,z+dz),(x,y,z+dz)]+[(x+a,y+b,z+dz) for a,b in [(0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1)]]
        destination = next((p for p in choices if p in effective),None)
        if destination: transitions[identity] = list(destination)
        elif identity in changed or any(','.join(map(str,p)) in changed for p in choices): raise ValueError('Cầu thang chưa có nền đến hợp lệ: '+identity)
        else: warnings.append(dict(code='INHERITED_STAIR_WITHOUT_LANDING',position=identity))
    for identity,destination in explicit.items():
        if tuple(destination) not in effective:
            if identity in changed or ','.join(map(str,destination)) in changed: raise ValueError('Teleport đến ô không đi được: '+identity)
            warnings.append(dict(code='INHERITED_TELEPORT_BLOCKED',position=identity))
        if identity in floor_changes and identity in changed: raise ValueError('Ô vừa teleport vừa floorchange: '+identity)
        transitions[identity] = destination
    for identity,sid in candidate_ladders.items():
        x,y,z = map(int,identity.split(','));up = sid in {1386,3678,5543,8599,10035}
        choices = [(x,y+1,z-1),(x,y-1,z-1)] if up else [(x,y,z+1)]
        destination = next((p for p in choices if p in effective),None)
        if destination: stairs[identity] = dict(serverId=sid,destination=list(destination))
        elif identity in changed or any(','.join(map(str,p)) in changed for p in choices): raise ValueError('Thang dùng Other chưa có điểm đến: '+identity)
        else: warnings.append(dict(code='INHERITED_LADDER_WITHOUT_LANDING',position=identity))
    containers.sort(key=lambda r:(r['key'],r['sid'],r.get('uid',0),r.get('aid',0)))
    depots.sort(key=lambda r:(r['pos'],r['sid']))
    pcs.sort(key=lambda r:(r['x'],r['y'],r['z'],r['id']))
    warnings.sort(key=canonical)
    extra = {}
    if profiles:
        extra["settlements"] = settlements.project(*profiles, house_cells, effective.__contains__)
    return dict(**extra,schema=1,mapItems=map_items,blocked=blocked,stairs=stairs,transitions=transitions,
                containers=containers,depots=depots,pcs=pcs,fieldTargets=targets,specials=specials,
                explicitVenom=bool(uid_positions.get(55003)),changedTiles=sorted(changed),
                warnings=warnings,tileCount=count)


def export_bindings(map_path, baseline_inventory, source, repository):
    # Export and reconciliation read different representations of the same
    # hash-bound input. Unknown/Opaque attributes never disappear silently.
    db = sqlite3.connect(f'file:{Path(baseline_inventory).resolve().as_posix()}?mode=ro',uri=True)
    try:
        changed = {};positions = set()
        current = {'town':{}, 'house':settlements.houses(map_path)}
        def rows():
            for kind,identity,value in records(map_path):
                if kind=='town':
                    if identity in current['town']: raise ValueError('Trùng thị trấn '+identity)
                    current['town'][identity]=value
                if kind!='tile': continue
                positions.add(identity)
                old = db.execute("SELECT payload FROM objects WHERE kind='tile' AND identity=?",(identity,)).fetchone()
                if old is None or old[0]!=canonical(value): changed[identity]=[json.loads(old[0]) if old else None,value]
                yield identity,value
        # derive observes changed as a live set while consuming rows.
        result = derive(rows(),source,repository,changed,(settlements.stored(db),current))
        # Removed rows matter for clearing overlays/save field changes too.
        current = set(result['changedTiles'])
        for (identity,) in db.execute("SELECT identity FROM objects WHERE kind='tile'"):
            if identity not in positions: current.add(identity)
        result['changedTiles'] = sorted(current)
        return result
    finally: db.close()


def verify(previous_inventory,current_inventory,previous,candidate,source,repository):
    counts,changed = tile_changes(previous_inventory,current_inventory)
    catalog = SourceTerrain(source); old = RuntimeTiles(previous,16384); new = RuntimeTiles(candidate,16384)
    rows = inventory_tiles(current_inventory); expected_chunks=set()
    # Pixel equality also checks unchanged art after atlas repacking.
    checked_images = catalog.verify_images(candidate)
    for identity,value in inventory_tiles(current_inventory):
        position = tuple(map(int,identity.split(',')))
        expected_chunks.add(f'{position[0]//32},{position[1]//32},{position[2]}')
        expected = catalog.tile(value,position) if identity in changed else old.value(*position)
        if new.value(*position)!=expected: raise ValueError('Terrain/art/collision projection differs: '+identity)
    if set(candidate['chunks'])!=expected_chunks: raise ValueError('Runtime chunks differ from source geometry')
    if sum(1 for _ in new.cells())!=counts.get('checkedTiles',0): raise ValueError('Exported tile count differs from inventory')
    def profiles(path):
        from contextlib import closing
        with closing(sqlite3.connect(Path(path).resolve().as_uri()+'?mode=ro',uri=True)) as db:
            return settlements.stored(db)
    expected = derive(rows,catalog,repository,changed,(profiles(previous_inventory),profiles(current_inventory)))
    places = expected['settlements']
    if candidate.get('studioWorld')!=expected:
        actual=candidate.get('studioWorld',{})
        fields=[k for k in actual.keys()|expected.keys() if actual.get(k)!=expected.get(k)]
        raise ValueError('Authored UID/stair/service bindings disagree with exact source: '+', '.join(sorted(fields)))
    if candidate['specials']!=expected['specials']: raise ValueError('Authored item UID/AID metadata differs from source')
    if candidate['transitions']!=expected['transitions']: raise ValueError('Authored transition export differs from source')
    from .terrain_routes import audit
    from .export_support import reference_data
    rules=json.loads((Path(repository)/'assets/source-rules.json').read_text(encoding='utf8'))
    route_proof=audit(previous,candidate,contents(repository),rules['tiles'],reference_data(repository)['start'])
    return dict(checkedTowns=len(places["towns"]),checkedHouses=len(places["houses"]),
                checkedHouseTiles=sum(len(h["tiles"]) for h in places["houses"]),**route_proof,**{k:counts.get(k,0) for k in ('baselineTiles','checkedTiles','addedTiles','removedTiles','modifiedTiles')},
                checkedTerrainImages=checked_images,checkedWorldBindings=len(expected['mapItems']),
                changedTiles=len(changed),warnings=expected['warnings'])
