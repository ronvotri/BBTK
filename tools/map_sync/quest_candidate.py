"""Explicit test-only quest export; no build, map, registry or save writes.

The operator confirms a fresh review hash. The exported envelope is an
integrity-bound candidate, not a signature or proof of gameplay readiness.
Actual build admission independently verifies the bytes and map certificate.
"""
import hashlib
import json
from pathlib import Path
import re

from .export_support import reference_world
from .quest_builder import review_map, load_catalogue
from .region_catalog import digest, sha_file
from .region_package import compact
from .region_paste_plan import snapshot

SCHEMA='bbtk-quest-candidate-envelope-v1'
RUNTIME_SCHEMA='bbtk-custom-quests-runtime-v1'
HASH=re.compile(r'[0-9a-f]{64}\Z')
MAX_BYTES=4*1024*1024
ORDINARY={'material','ball','potion','revive','medicine'}


def check(value,message):
    if not value:
        raise ValueError(message)


def good_hash(value):
    return isinstance(value,str) and HASH.fullmatch(value) is not None


def exact_actor(rows,name,pos):
    return [r for r in rows if r.get('name')==name and
            [r.get(k) for k in ('x','y','z')]==pos]


def prepare_candidate(document,map_path,catalogue,world,certificate,
                      *,world_sha,data_sha,items_sha,item_rows,expected_review_sha,
                      confirm_test_only=False):
    check(confirm_test_only is True,'Explicit test-only confirmation required')
    check(all(good_hash(h) for h in (world_sha,data_sha,items_sha,expected_review_sha)),
          'Invalid expected SHA-256')
    report=review_map(document,map_path,catalogue)
    check(report['reviewSha256']==expected_review_sha,
          'Quest review changed; review the current draft and saved map again')
    source=report['map']
    check(certificate.get('schema')==1 and certificate.get('policy')=='studio-world-v3'
          and certificate.get('worldSha256')==world_sha and world.get('studioActors') is True
          and isinstance(world.get('studioWorld'),dict),
          'Exact Studio World v3 export required')
    lineage=certificate.get('candidateSource',{})
    hashes={k.replace('\\','/'):v for k,v in world.get('report',{}).get('source_sha256',{}).items()}
    for kind,key in (('map','data/world/poke.otbm'),('spawn','data/world/spawn.xml')):
        row=source['map'] if kind=='map' else source['sidecars'].get(kind,{})
        sha=row.get('sha256')
        check(good_hash(sha) and lineage.get(kind)==sha and hashes.get(key)==sha,
              'Saved '+kind+' does not match exact exported world; export/certify map first')
    # House metadata, when present, also has to match the certified source.
    if 'house' in source['sidecars'] or 'house' in lineage:
        check(source['sidecars'].get('house',{}).get('sha256')==lineage.get('house'),
              'Saved house sidecar does not match certified source')
    npcs=world.get('npcs',[])
    spawn_rows=world.get('spawns',[])
    check(isinstance(npcs,list) and isinstance(spawn_rows,list),'Missing exported actors')
    bound=[]
    def item(id):
        row=item_rows.get(str(id),{})
        check(row.get('kind') in ORDINARY and not row.get('unresolvedSourceLoot')
              and row.get('offlineFieldTool') is not True and row.get('unlockStorage') is None,
              'Unsupported runtime quest item: '+str(id))
    for q,r in zip(document['quests'],report['reviews']):
        anchors={}
        for kind in ('start','turnIn'):
            check(not r[kind]['blockers'],'Missing or ambiguous saved NPC: '+q[kind]['npcName'])
            anchor=q[kind]
            matches=exact_actor(npcs,anchor['npcName'],anchor['position'])
            check(len(matches)==1 and isinstance(matches[0].get('id'),str)
                  and bool(matches[0]['id']) and sum(n.get('id')==matches[0]['id'] for n in npcs)==1,
                  'Missing or ambiguous exported NPC: '+anchor['npcName'])
            anchors[kind]={'id':matches[0]['id'],**anchor}
        steps=[]
        for o,e in zip(q['objectives'],r['objectives']):
            kind=o['type']
            if kind in ('hunt','catch'):
                check(e['evidence']['matchingSourceNamePlacements']>0,
                      'No saved matching wild placement: '+q['key']+'/'+o['key'])
                rows=[s for s in spawn_rows if s.get('name')==o['species']]
                if o['region'] is not None:
                    x1,y1,x2,y2=o['region']['rect']
                    z=o['region']['floor']
                    rows=[s for s in rows if s.get('z')==z and type(s.get('x')) is int
                          and type(s.get('y')) is int and x1<=s['x']<=x2 and y1<=s['y']<=y2]
                check(bool(rows),'No exported matching wild placement: '+q['key']+'/'+o['key'])
                steps.append({'key':o['key'],'type':kind,'exportedPlacementCount':len(rows)})
            elif kind=='collect':
                item(o['itemId'])
                steps.append({'key':o['key'],'type':kind})
            else:
                check(e['evidence']['entryTilePresent'],'Missing boss entry tile')
                x1,y1,x2,y2=o['arena']['rect']
                x,y,z=o['entry']
                check(max(x-x1,x2-x,y-y1,y2-y)<=10,'Boss arena must fit within 10 tiles of entry')
                check(not any([n.get(k) for k in ('x','y','z')]==o['entry'] for n in npcs),
                      'Boss entry is occupied by an exported NPC')
                steps.append({'key':o['key'],'type':'boss','entry':o['entry']})
        for row in q['reward']['items']:
            item(row['itemId'])
        bound.append({'key':q['key'],'anchors':anchors,'objectives':steps})
    if snapshot(map_path)[0]!=source:
        raise ValueError('Map or sidecar changed during candidate export')
    payload={'schema':SCHEMA,'status':'TEST_ONLY','readyToActivate':False,
             'worldSha256':world_sha,'baseDataSha256':data_sha,'baseItemsSha256':items_sha,
             'source':source,'reviewSha256':expected_review_sha,'draftSha256':report['draftSha256'],
             'catalogueSha256':report['catalogueSha256'],
             'bindings':bound,'runtime':{'schema':RUNTIME_SCHEMA,'activation':'REVIEWED_CANDIDATE',
                                         'quests':document['quests']},
             'pending':['NATIVE_MAP_AND_ROUTE_QA','NPC_RUNTIME_INTERACTION_QA','WILD_LEVEL_AND_CATCH_QA',
                        'BOSS_ROOM_RUNTIME_QA','REWARD_BALANCE_AND_SAVE_QA','TEST_BUILD_ADMISSION']}
    # Hash the exact UTF-8 payload string, not a language-dependent
    # reserialization of the nested JSON object.
    raw=compact(payload)
    envelope={'schema':SCHEMA,'payloadJson':raw,'payloadSha256':hashlib.sha256(raw.encode('utf-8')).hexdigest()}
    check(len(compact(envelope).encode('ascii'))<=MAX_BYTES,'Candidate envelope exceeds output budget')
    return envelope


def export_candidate(document,map_path,repository,*,expected_review_sha,confirm_test_only):
    check(confirm_test_only is True,'Explicit test-only confirmation required')
    repository=Path(repository).resolve(strict=True)
    files={k:repository/'assets'/name for k,name in {
        'world':'world-parts.json','data':'data-parts.json','items':'items.json',
        'certificate':'map-import-lineage.json'}.items()}
    before={k:sha_file(p) for k,p in files.items()}
    world_manifest=json.loads(files['world'].read_text(encoding='utf-8'))
    data_manifest=json.loads(files['data'].read_text(encoding='utf-8'))
    certificate=json.loads(files['certificate'].read_text(encoding='utf-8'))
    items=json.loads(files['items'].read_text(encoding='utf-8'))
    catalogue=load_catalogue(repository)
    world=reference_world(repository)
    result=prepare_candidate(document,map_path,catalogue,world,certificate,
        world_sha=world_manifest['sha256'],data_sha=data_manifest['sha256'],items_sha=before['items'],
        item_rows=items,expected_review_sha=expected_review_sha,confirm_test_only=confirm_test_only)
    check(before=={k:sha_file(p) for k,p in files.items()},
          'Exported world or catalogue manifest changed during candidate export')
    return result
