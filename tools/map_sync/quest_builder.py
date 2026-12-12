"""Quest Builder phase 1: inert authoring drafts and read-only validation.

The validator is NOT a quest runtime. It cannot grant a reward, reserve a
live AID/UID, edit a map, register a handler or mutate a player save.
"""
from collections import Counter, defaultdict
from pathlib import Path
import json
import re

from .export_support import reference_data, spawn_records
from .otbm import records
from .region_catalog import digest, sha_file
from .region_package import compact
from .region_paste_plan import snapshot
from .source_variants import level_name

SCHEMA='bbtk-quest-drafts-v1'
KEY=re.compile(r'bbtk\.custom\.[a-z0-9][a-z0-9-]{0,47}\Z')
STEP=re.compile(r'[a-z0-9][a-z0-9-]{0,31}\Z')
REFERENCE=re.compile(r'qref-[0-9a-f]{24}\Z')
MAX_BYTES=1024*1024
MAX_QUESTS=32
MAX_STEPS=16
KINDS=('hunt','catch','collect','boss')


def shape(value,keys,label):
    if not isinstance(value,dict) or set(value)!=set(keys):
        raise ValueError(label+' has missing or unsupported fields')
    return value


def integer(value,lo,hi,label):
    if type(value) is not int or not lo<=value<=hi:
        raise ValueError(label+' must be an integer in '+str(lo)+'..'+str(hi))
    return value


def text(value,limit,label):
    if (not isinstance(value,str) or not value.strip() or len(value)>limit
            or any(ord(c)<32 and c not in '\n\t' for c in value)):
        raise ValueError('Invalid '+label)
    return value


def position(value,label):
    if not isinstance(value,list) or len(value)!=3:
        raise ValueError(label+' requires X,Y,Z')
    return tuple(integer(v,0,m,label) for v,m in zip(value,(65535,65535,15)))


def rectangle(value,label):
    shape(value,('rect','floor'),label)
    r=value['rect']
    if not isinstance(r,list) or len(r)!=4:
        raise ValueError(label+' requires four rectangle coordinates')
    x1,y1,x2,y2=[integer(v,0,65535,label) for v in r]
    z=integer(value['floor'],0,15,label)
    if x2<x1 or y2<y1 or (x2-x1+1)*(y2-y1+1)>65536:
        raise ValueError(label+' has reversed bounds or exceeds 65536 cells')
    return (x1,y1,x2,y2,z)


def inside(pos,rect):
    x,y,z=pos
    x1,y1,x2,y2,floor=rect
    return z==floor and x1<=x<=x2 and y1<=y<=y2


def strict_json(path):
    p=Path(path)
    with p.open('rb') as stream:
        raw=stream.read(MAX_BYTES+1)
    if len(raw)>MAX_BYTES:
        raise ValueError('Quest draft exceeds 1 MiB')
    def pairs(rows):
        result={}
        for key,value in rows:
            if key in result:
                raise ValueError('Duplicate JSON key: '+key)
            result[key]=value
        return result
    def invalid(value):
        raise ValueError('Non-finite JSON value: '+value)
    return json.loads(raw.decode('utf-8-sig'),object_pairs_hook=pairs,parse_constant=invalid)


def load_catalogue(repository):
    """Conservative base choices from the existing tracked gameplay pack.

    Do not infer forms, special items, drops or catchability from names. The
    runtime adds many other entries; this first editor scope is a subset.
    """
    repository=Path(repository).resolve(strict=True)
    data=reference_data(repository)  # existing manifest/hash-checked decoder
    if not isinstance(data.get('species'),list):
        raise ValueError('Public gameplay species catalogue unavailable')
    species={}
    for row in data['species']:
        key=text(row['key'],128,'species key')
        name=text(row['name'],128,'species name')
        if key in species:
            raise ValueError('Duplicate base species key')
        species[key]=name
    # Only the explicit base item catalogue, with inventory art. Special
    # source-only grants and runtime-generated items require a later adapter.
    item_path=repository/'assets/items.json'
    before=sha_file(item_path)
    item_data=json.loads(item_path.read_text(encoding='utf-8'))
    items={}
    for key,row in item_data.items():
        sid=int(key)
        if not 1<=sid<=65535 or row.get('id')!=sid:
            raise ValueError('Invalid base item identity')
        if row.get('unresolvedSourceLoot') or not row.get('src'):
            continue
        items[str(sid)]={'name':text(row['name'],128,'item name'),
                         'kind':row.get('kind','material')}
    if sha_file(item_path)!=before:
        raise ValueError('Item catalogue changed during load')
    return {'species':species,'items':items}


def authoring_choices(map_path,catalogue):
    """Exact NPC placements from a saved target; not runtime bindings.

    Exclude ambiguous/opaque/missing anchors, and carry map/catalogue hashes
    so a subsequent draft review cannot silently use a stale choice list.
    """
    before,files=snapshot(map_path)
    actors=defaultdict(list)
    if 'spawn' in files:
        for kind,row in spawn_records(files['spawn']):
            actors[(row['x'],row['y'],row['z'])].append((kind,row['sourceName']))
    candidates={pos:rows[0][1] for pos,rows in actors.items()
                if len(rows)==1 and rows[0][0]=='npc'}
    if len(candidates)>20000:
        raise ValueError('NPC choice budget exceeded')
    present=set()
    seen=set()
    for kind,key,value in records(map_path):
        if kind!='tile':
            continue
        pos=tuple(map(int,key.split(',')))
        if pos not in candidates:
            continue
        if pos in seen:
            raise ValueError('Duplicate tile at NPC choice anchor')
        seen.add(pos)
        if value[0]=='tile' and value[3]:
            present.add(pos)
    rows=[{'npcName':text(candidates[pos],128,'NPC name'),'position':list(pos)}
          for pos in sorted(present,key=lambda pos:(candidates[pos].casefold(),pos))]
    if snapshot(map_path)[0]!=before:
        raise ValueError('Map or sidecar changed while listing NPC choices')
    result={'schema':1,'phase':'quest-builder-choices','readyToActivate':False,
            'map':before,'catalogueSha256':digest(catalogue),'catalogue':catalogue,
            'npc':rows,'omittedNpcPlacements':sum(1 for group in actors.values()
                for kind,_ in group if kind=='npc')-len(rows),
            'limits':['Saved spawn placements and nonempty normalized tiles only.',
                      'No proof of runtime NPC binding, interaction or walkability.',
                      'Base species/item catalogue subset; no runtime activation.']}
    if len(compact(result).encode('ascii'))>4*MAX_BYTES:
        raise ValueError('Quest choices exceed output budget')
    return result


def template(kind):
    if kind not in KINDS:
        raise ValueError('Unsupported quest template')
    common={'key':'objective-1','type':kind}
    if kind in ('hunt','catch'):
        objective={**common,'species':'pikachu','count':5,'minimumWildLevel':1,'region':None}
    elif kind=='collect':
        objective={**common,'itemId':1294,'count':5}
    else:
        objective={**common,'team':[{'species':'pikachu','level':10}],
                   'arena':{'rect':[0,0,0,0],'floor':7},'entry':[0,0,7],'durationSeconds':300}
    return {'schema':SCHEMA,'activation':'NONE','quests':[{
        'key':'bbtk.custom.new-quest','title':'New quest (edit me)',
        'referenceId':None,'minimumPartnerLevel':1,'prerequisites':[],
        'repeatPolicy':'once','start':{'npcName':'REPLACE_WITH_MAP_NPC','position':[0,0,7]},
        'turnIn':{'npcName':'REPLACE_WITH_MAP_NPC','position':[0,0,7]},
        'dialogue':{'offer':'Describe the task.','progress':'Describe the remaining task.',
                    'complete':'Describe the completed task.'},
        'objectives':[objective],'reward':{'trainerXp':0,'coins':0,'items':[]}
    }]}


def validate_document(document,catalogue):
    """Validate schema, referential integrity, bounds, ordered steps and DAG.

    The caller's catalogue is explicitly supplied evidence. CLI supplies the
    tracked base catalogue, not a claimed list of every runtime item/form.
    """
    shape(document,('schema','activation','quests'),'Draft document')
    if document['schema']!=SCHEMA or document['activation']!='NONE':
        raise ValueError('Only inert v1 Quest Builder drafts are supported')
    if len(compact(document).encode('ascii'))>MAX_BYTES:
        raise ValueError('Quest draft exceeds 1 MiB')
    quests=document['quests']
    if not isinstance(quests,list) or not 1<=len(quests)<=MAX_QUESTS:
        raise ValueError('Draft must contain 1..32 quests')
    species,items=catalogue['species'],catalogue['items']
    def species_key(value):
        if not isinstance(value,str) or value not in species:
            raise ValueError('Unknown base species: '+str(value))
        return value
    def item_id(value):
        sid=integer(value,1,65535,'Item ID')
        if str(sid) not in items:
            raise ValueError('Unknown or unsupported base item: '+str(sid))
        return sid
    def quantity(sid,n):
        return integer(n,1,9999 if sid==2147 else 999999,'Item quantity')
    keys=set()
    graph={}
    for q in quests:
        shape(q,('key','title','referenceId','minimumPartnerLevel','prerequisites',
                 'repeatPolicy','start','turnIn','dialogue','objectives','reward'),'Quest')
        key=q['key']
        if not isinstance(key,str) or not KEY.fullmatch(key) or key in keys:
            raise ValueError('Invalid or duplicate custom quest key')
        keys.add(key)
        text(q['title'],120,'quest title')
        ref=q['referenceId']
        if ref is not None and (not isinstance(ref,str) or not REFERENCE.fullmatch(ref)):
            raise ValueError('Invalid optional source reference ID')
        integer(q['minimumPartnerLevel'],1,100,'Minimum partner level')
        if q['repeatPolicy']!='once':
            raise ValueError('Only one-time quests supported in draft v1')
        prereq=q['prerequisites']
        if (not isinstance(prereq,list) or len(prereq)>MAX_QUESTS
                or any(not isinstance(p,str) or not KEY.fullmatch(p) for p in prereq)
                or len(set(prereq))!=len(prereq)):
            raise ValueError('Invalid prerequisite quest list')
        graph[key]=prereq
        for k in ('start','turnIn'):
            anchor=shape(q[k],('npcName','position'),k)
            text(anchor['npcName'],128,'NPC name')
            position(anchor['position'],k)
        dialogue=shape(q['dialogue'],('offer','progress','complete'),'Dialogue')
        for line in dialogue.values():
            text(line,2000,'dialogue')
        steps=q['objectives']
        if not isinstance(steps,list) or not 1<=len(steps)<=MAX_STEPS:
            raise ValueError('Quest requires 1..16 ordered objectives')
        step_keys=set()
        consumed=set()
        for obj in steps:
            if not isinstance(obj,dict):
                raise ValueError('Invalid objective')
            k=obj.get('key')
            if not isinstance(k,str) or not STEP.fullmatch(k) or k in step_keys:
                raise ValueError('Invalid or duplicate objective key')
            step_keys.add(k)
            kind=obj.get('type')
            if kind in ('hunt','catch'):
                shape(obj,('key','type','species','count','minimumWildLevel','region'),'Wild objective')
                species_key(obj['species'])
                integer(obj['count'],1,100000,'Wild objective count')
                integer(obj['minimumWildLevel'],1,100,'Minimum wild level')
                if obj['region'] is not None:
                    rectangle(obj['region'],'Wild region')
            elif kind=='collect':
                shape(obj,('key','type','itemId','count'),'Collect objective')
                sid=item_id(obj['itemId'])
                quantity(sid,obj['count'])
                if sid in consumed:
                    raise ValueError('Combine repeated collect objectives for one item')
                consumed.add(sid)
            elif kind=='boss':
                shape(obj,('key','type','team','arena','entry','durationSeconds'),'Boss objective')
                arena=rectangle(obj['arena'],'Arena')
                entry=position(obj['entry'],'Arena entry')
                if not inside(entry,arena):
                    raise ValueError('Arena entry must be inside its rectangle and floor')
                integer(obj['durationSeconds'],60,3600,'Boss duration seconds')
                if not isinstance(obj['team'],list) or not 1<=len(obj['team'])<=6:
                    raise ValueError('Boss team requires 1..6 opponents')
                for member in obj['team']:
                    shape(member,('species','level'),'Boss team member')
                    species_key(member['species'])
                    integer(member['level'],1,100,'Boss level')
            else:
                raise ValueError('Unsupported objective type: '+str(kind))
        reward=shape(q['reward'],('trainerXp','coins','items'),'Reward')
        integer(reward['trainerXp'],0,100000000,'Trainer EXP reward')
        integer(reward['coins'],0,999999,'Wallet coin reward')
        if not isinstance(reward['items'],list) or len(reward['items'])>32:
            raise ValueError('Reward item list exceeds 32 entries')
        rewarded=set()
        for row in reward['items']:
            shape(row,('itemId','count'),'Item reward')
            sid=item_id(row['itemId'])
            quantity(sid,row['count'])
            if sid in rewarded:
                raise ValueError('Combine repeated reward item IDs')
            rewarded.add(sid)
    if any(p not in keys for deps in graph.values() for p in deps):
        raise ValueError('Prerequisite must be another quest in the current draft bundle')
    visiting,done=set(),set()
    def visit(key):
        if key in visiting:
            raise ValueError('Quest prerequisite cycle')
        if key in done:
            return
        visiting.add(key)
        for dep in graph[key]:
            visit(dep)
        visiting.remove(key)
        done.add(key)
    for key in sorted(keys):
        visit(key)
    return document


def review_map(document,map_path,catalogue):
    """Read saved OTBM/spawn evidence, not a pathfinding or playability test."""
    validate_document(document,catalogue)
    before,files=snapshot(map_path)
    wanted=set()
    for q in document['quests']:
        wanted.update(tuple(q[k]['position']) for k in ('start','turnIn'))
        wanted.update(tuple(o['entry']) for o in q['objectives'] if o['type']=='boss')
    tiles={}
    for kind,key,value in records(map_path):
        if kind!='tile':
            continue
        pos=tuple(map(int,key.split(',')))
        if pos not in wanted:
            continue
        if pos in tiles:
            raise ValueError('Duplicate tile at quest anchor')
        tiles[pos]=value[0]=='tile' and bool(value[3])
    actors=defaultdict(list)
    wild=defaultdict(list)
    if 'spawn' in files:
        for kind,row in spawn_records(files['spawn']):
            pos=(row['x'],row['y'],row['z'])
            if kind=='npc':
                actors[pos].append(row['sourceName'])
            else:
                name,_=level_name(row['sourceName'])
                wild[name].append((pos,row.get('sourceLevelRange')))
    def npc(anchor):
        pos=tuple(anchor['position'])
        exact=actors[pos].count(anchor['npcName'])
        flags=[]
        if not tiles.get(pos):
            flags.append('NPC_ANCHOR_TILE_MISSING_OR_OPAQUE')
        if exact!=1 or len(actors[pos])!=1:
            flags.append('NPC_EXACT_PLACEMENT_REQUIRED')
        return {'npcName':anchor['npcName'],'position':list(pos),'exactPlacements':exact,
                'blockers':flags}
    reviews=[]
    for q in document['quests']:
        steps=[]
        for obj in q['objectives']:
            kind=obj['type']
            flags=[]
            evidence={}
            if kind in ('hunt','catch'):
                # Matching names in a spawn file are only placement hints.
                # Catch restrictions, actual level resolution and route QA
                # remain separate even when there is a matching spawn.
                names={obj['species'].casefold(),catalogue['species'][obj['species']].casefold()}
                region=rectangle(obj['region'],'Wild region') if obj['region'] is not None else None
                rows=[(p,levels) for name in names for p,levels in wild.get(name,[])
                      if region is None or inside(p,region)]
                qualifying=sum(bool(levels and levels[1]>=obj['minimumWildLevel']) for _,levels in rows)
                evidence={'matchingSourceNamePlacements':len(rows),
                          'explicitLevelRangeCandidates':qualifying,
                          'samples':[list(p) for p,_ in rows[:16]]}
                if not rows:
                    flags.append('NO_MATCHING_WILD_PLACEMENT_EVIDENCE')
                elif not qualifying:
                    flags.append('WILD_LEVEL_RESOLUTION_REVIEW')
                flags.append('WILD_RUNTIME_ELIGIBILITY_REVIEW')
            elif kind=='collect':
                evidence={'item':catalogue['items'][str(obj['itemId'])],
                          'required':obj['count'],'consumeAtTurnIn':True}
                flags.append('ITEM_ACQUISITION_AND_ATOMIC_CONSUMPTION_REVIEW')
            else:
                entry=tuple(obj['entry'])
                evidence={'encounterKey':q['key']+'.'+obj['key'],'entryTilePresent':bool(tiles.get(entry))}
                if not tiles.get(entry):
                    flags.append('ARENA_ENTRY_TILE_MISSING_OR_OPAQUE')
                flags.append('BOSS_ENCOUNTER_AND_ARENA_RUNTIME_REQUIRED')
            steps.append({'key':obj['key'],'type':kind,'evidence':evidence,'blockers':flags})
        start,end=npc(q['start']),npc(q['turnIn'])
        reviews.append({'key':q['key'],'title':q['title'],'start':start,'turnIn':end,
                        'objectives':steps,'status':'DRAFT_ONLY','blockers':[
                            'QUEST_RUNTIME_NOT_IMPLEMENTED','ROUTE_AND_INTERACTION_QA_REQUIRED',
                            'SAVE_COMPATIBILITY_AND_ATOMIC_CLAIM_QA_REQUIRED',
                            *(['SOURCE_REFERENCE_ASSOCIATION_UNVERIFIED'] if q['referenceId'] else [])]})
    if snapshot(map_path)[0]!=before:
        raise ValueError('Map or sidecar changed during quest draft review')
    report={'schema':1,'phase':'quest-builder-draft-review','readyToActivate':False,
            'draftSha256':digest(document),'map':before,'catalogueSha256':digest(catalogue),
            'draft':document,'reviews':reviews,
            'counts':{'quests':len(reviews),'objectives':sum(len(q['objectives']) for q in reviews),
                      'missingNpcAnchors':sum(bool(q[k]['blockers']) for q in reviews for k in ('start','turnIn'))},
            'limits':['Base catalogue subset; not all forms, special items, rewards or runtime availability.',
                      'Ordered objectives; collect stock verified and consumed only at atomic final turn-in.',
                      'Future hunt/catch count new eligible actions after accepting, not old ownership or practice wins.',
                      'Boss requires a trusted encounter-session result; ordinary wins must not count.',
                      'Namespaced custom keys are draft-only; no AID/UID, storage or live handler allocation.',
                      'No map, script, quest registry, runtime or save writes. No activation or route certification.']}
    report['reviewSha256']=digest(report)
    if len(compact(report).encode('ascii'))>4*MAX_BYTES:
        raise ValueError('Quest review exceeds output budget')
    return report
