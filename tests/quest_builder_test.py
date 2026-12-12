import copy
import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from map_sync.quest_builder import (template,validate_document,review_map,strict_json,load_catalogue,authoring_choices)
from map_sync.region_catalog import sha_file,digest
from map_sync.quest_candidate import prepare_candidate
from smart_region_test import node,tile,item,area,string


class QuestBuilderTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        self.map=self.root/'world.otbm'
        self.map.write_bytes(b'OTBM'+node(b'\0'+struct.pack('<IHHII',2,1024,1024,2,22),[
            node(b'\x02'+string(11,'spawn.xml'),[
                area(5,[tile(0,0,[item(100)]),tile(1,0,[item(100)]),tile(2,0,[item(100)])])])]))
        self.map.with_name('spawn.xml').write_text(
            '<spawns><spawn centerx="100" centery="200" centerz="5" radius="4">'
            '<npc name="Mark" x="0" y="0" z="5"/>'
            '<npc name="Nurse Joy" x="1" y="0" z="5"/>'
            '<monster name="Pikachu 10-20" x="2" y="0" z="5"/>'
            '</spawn></spawns>',encoding='utf-8')
        self.catalogue={'species':{'pikachu':'Pikachu'},
                        'items':{'1294':{'name':'Stone','kind':'material'},
                                 '2147':{'name':'Pokéball','kind':'ball'}}}

    def draft(self):
        doc=template('hunt')
        q=doc['quests'][0]
        q['key']='bbtk.custom.danger-room'
        q['title']='Thử thách Danger Room'
        q['start']={'npcName':'Mark','position':[100,200,5]}
        q['turnIn']={'npcName':'Nurse Joy','position':[101,200,5]}
        q['objectives'][0]['region']={'rect':[100,200,103,201],'floor':5}
        q['objectives'][0]['minimumWildLevel']=10
        for kind in ('catch','collect','boss'):
            obj=template(kind)['quests'][0]['objectives'][0]
            obj['key']=kind
            if kind=='boss':
                obj['arena']={'rect':[100,200,103,201],'floor':5}
                obj['entry']=[102,200,5]
            q['objectives'].append(obj)
        q['reward']={'trainerXp':50000,'coins':1000,'items':[{'itemId':2147,'count':10}]}
        return doc

    def candidate_fixture(self):
        doc=self.draft()
        report=review_map(doc,self.map,self.catalogue)
        source={k:row['sha256'] for k,row in report['map']['sidecars'].items()}
        source['map']=report['map']['map']['sha256']
        world={'studioActors':True,'studioWorld':{},'report':{'source_sha256':{
            'data/world/poke.otbm':source['map'],'data/world/spawn.xml':source['spawn']}},
            'npcs':[{'id':'mark','name':'Mark','x':100,'y':200,'z':5},
                    {'id':'joy','name':'Nurse Joy','x':101,'y':200,'z':5}],
            'spawns':[{'name':'pikachu','x':102,'y':200,'z':5}]}
        cert={'schema':1,'policy':'studio-world-v3','worldSha256':'a'*64,'candidateSource':source}
        kwargs=dict(world_sha='a'*64,data_sha='b'*64,items_sha='c'*64,item_rows=self.catalogue['items'],
                    expected_review_sha=report['reviewSha256'],confirm_test_only=True)
        return doc,world,cert,kwargs

    def test_export_reviewed_candidate_and_hash_binding(self):
        import hashlib
        doc,world,cert,kwargs=self.candidate_fixture()
        before={p:sha_file(p) for p in self.root.iterdir() if p.is_file()}
        result=prepare_candidate(doc,self.map,self.catalogue,world,cert,**kwargs)
        self.assertEqual(result,prepare_candidate(doc,self.map,self.catalogue,world,cert,**kwargs))
        self.assertEqual(result['payloadSha256'],hashlib.sha256(result['payloadJson'].encode()).hexdigest())
        payload=json.loads(result['payloadJson'])
        self.assertFalse(payload['readyToActivate'])
        self.assertEqual(payload['status'],'TEST_ONLY')
        self.assertEqual(payload['runtime']['activation'],'REVIEWED_CANDIDATE')
        self.assertEqual(payload['runtime']['quests'],doc['quests'])
        self.assertEqual(payload['bindings'][0]['anchors']['start']['id'],'mark')
        self.assertEqual(payload['bindings'][0]['objectives'][0]['exportedPlacementCount'],1)
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_candidate_blocks_stale_map_review_and_unavailable_runtime_choices(self):
        doc,world,cert,kwargs=self.candidate_fixture()
        args=(doc,self.map,self.catalogue,world,cert)
        def run(**changes):
            return prepare_candidate(*args,**(kwargs|changes))
        with self.assertRaisesRegex(ValueError,'confirmation'):
            run(confirm_test_only=False)
        with self.assertRaisesRegex(ValueError,'review changed'):
            run(expected_review_sha='d'*64)
        bad=copy.deepcopy(cert)
        bad['candidateSource']['map']='f'*64
        with self.assertRaisesRegex(ValueError,'exact exported world'):
            prepare_candidate(doc,self.map,self.catalogue,world,bad,**kwargs)
        badworld=copy.deepcopy(world)
        badworld['npcs'][0]['name']='Mark alias'
        with self.assertRaisesRegex(ValueError,'exported NPC'):
            prepare_candidate(doc,self.map,self.catalogue,badworld,cert,**kwargs)
        badworld=copy.deepcopy(world)
        badworld['spawns']=[]
        with self.assertRaisesRegex(ValueError,'exported matching wild'):
            prepare_candidate(doc,self.map,self.catalogue,badworld,cert,**kwargs)
        restricted=copy.deepcopy(self.catalogue['items'])
        restricted['2147']['unlockStorage']=55000
        with self.assertRaisesRegex(ValueError,'Unsupported runtime quest item'):
            run(item_rows=restricted)
        doc['quests'][0]['title']='Changed after approval'
        with self.assertRaisesRegex(ValueError,'review changed'):
            run()
        doc,world,cert,kwargs=self.candidate_fixture()
        doc['quests'][0]['objectives'][-1]['arena']['rect']=[0,0,103,201]
        kwargs['expected_review_sha']=review_map(doc,self.map,self.catalogue)['reviewSha256']
        with self.assertRaisesRegex(ValueError,'10 tiles'):
            prepare_candidate(doc,self.map,self.catalogue,world,cert,**kwargs)

    def test_ordered_draft_and_exact_map_evidence(self):
        doc=self.draft()
        before={p:sha_file(p) for p in self.root.iterdir() if p.is_file()}
        report=review_map(doc,self.map,self.catalogue)
        self.assertEqual(report,review_map(doc,self.map,self.catalogue))
        self.assertFalse(report['readyToActivate'])
        self.assertEqual(report['counts'],{'quests':1,'objectives':4,'missingNpcAnchors':0})
        row=report['reviews'][0]
        self.assertEqual([o['type'] for o in row['objectives']],['hunt','catch','collect','boss'])
        self.assertEqual(row['objectives'][0]['evidence']['matchingSourceNamePlacements'],1)
        self.assertEqual(row['objectives'][0]['evidence']['explicitLevelRangeCandidates'],1)
        self.assertTrue(row['objectives'][2]['evidence']['consumeAtTurnIn'])
        self.assertEqual(row['objectives'][3]['evidence']['encounterKey'],'bbtk.custom.danger-room.boss')
        self.assertTrue(row['objectives'][3]['evidence']['entryTilePresent'])
        self.assertIn('QUEST_RUNTIME_NOT_IMPLEMENTED',row['blockers'])
        self.assertEqual(report['reviewSha256'],digest({k:v for k,v in report.items() if k!='reviewSha256'}))
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_unknown_id_limits_and_live_fields_rejected(self):
        cases=[
            (lambda d:d.update(activation='ACTIVE'),'inert'),
            (lambda d:d['quests'][0].update(uid=55000),'unsupported fields'),
            (lambda d:d['quests'][0]['objectives'][0].update(species='invented'),'Unknown base species'),
            (lambda d:d['quests'][0]['objectives'][2].update(itemId=65535),'Unknown or unsupported'),
            (lambda d:d['quests'][0]['reward'].update(coins=1000000),'Wallet coin reward'),
            (lambda d:d['quests'][0]['reward']['items'][0].update(count=10000),'Item quantity'),
            (lambda d:d['quests'][0]['objectives'][3].update(entry=[100,200,6]),'inside'),
            (lambda d:d['quests'][0].update(repeatPolicy='daily'),'one-time'),
            (lambda d:d['quests'][0]['objectives'].append(copy.deepcopy(d['quests'][0]['objectives'][2])),'duplicate objective'),
        ]
        for change,message in cases:
            with self.subTest(message=message):
                draft=self.draft()
                change(draft)
                with self.assertRaisesRegex(ValueError,message):
                    validate_document(draft,self.catalogue)

    def test_prerequisites_and_reference_are_inert(self):
        doc=self.draft()
        second=copy.deepcopy(doc['quests'][0])
        second['key']='bbtk.custom.follow-up'
        second['prerequisites']=[doc['quests'][0]['key']]
        second['referenceId']='qref-'+'a'*24
        doc['quests'].append(second)
        report=review_map(doc,self.map,self.catalogue)
        self.assertIn('SOURCE_REFERENCE_ASSOCIATION_UNVERIFIED',report['reviews'][1]['blockers'])
        doc['quests'][0]['prerequisites']=[second['key']]
        with self.assertRaisesRegex(ValueError,'cycle'):
            validate_document(doc,self.catalogue)
        doc['quests'][0]['prerequisites']=['bbtk.custom.missing']
        with self.assertRaisesRegex(ValueError,'current draft bundle'):
            validate_document(doc,self.catalogue)

    def test_missing_npc_spawn_and_boss_entry_remain_blocked(self):
        doc=self.draft()
        q=doc['quests'][0]
        q['start']['npcName']='Unverified NPC'
        q['objectives'][0]['region']={'rect':[300,400,301,401],'floor':5}
        q['objectives'][3]['arena']={'rect':[300,400,301,401],'floor':5}
        q['objectives'][3]['entry']=[300,400,5]
        report=review_map(doc,self.map,self.catalogue)
        row=report['reviews'][0]
        self.assertIn('NPC_EXACT_PLACEMENT_REQUIRED',row['start']['blockers'])
        self.assertIn('NO_MATCHING_WILD_PLACEMENT_EVIDENCE',row['objectives'][0]['blockers'])
        self.assertIn('ARENA_ENTRY_TILE_MISSING_OR_OPAQUE',row['objectives'][3]['blockers'])
        self.assertFalse(report['readyToActivate'])

    def test_strict_draft_file_and_templates(self):
        path=self.root/'draft.json'
        path.write_text('{"schema":1,"schema":2}',encoding='utf-8')
        with self.assertRaisesRegex(ValueError,'Duplicate JSON key'):
            strict_json(path)
        path.write_text('{"number":NaN}',encoding='utf-8')
        with self.assertRaisesRegex(ValueError,'Non-finite'):
            strict_json(path)
        for kind in ('hunt','catch','collect','boss'):
            doc=template(kind)
            self.assertEqual(doc['activation'],'NONE')
            self.assertEqual(doc['quests'][0]['objectives'][0]['type'],kind)
            validate_document(doc,self.catalogue)

    def test_authoring_choices_and_conflicting_anchors(self):
        result=authoring_choices(self.map,self.catalogue)
        self.assertFalse(result['readyToActivate'])
        self.assertEqual(result['phase'],'quest-builder-choices')
        self.assertEqual(result['npc'],[{'npcName':'Mark','position':[100,200,5]},
                                        {'npcName':'Nurse Joy','position':[101,200,5]}])
        self.assertEqual(result['omittedNpcPlacements'],0)
        self.assertEqual(result['catalogueSha256'],digest(self.catalogue))
        sidecar=self.map.with_name('spawn.xml')
        sidecar.write_text(sidecar.read_text(encoding='utf-8').replace(
            '</spawn>','<npc name="Unplaced" x="3" y="0" z="5"/>'
            '<monster name="Pikachu" x="0" y="0" z="5"/></spawn>'),encoding='utf-8')
        result=authoring_choices(self.map,self.catalogue)
        self.assertEqual(result['npc'],[{'npcName':'Nurse Joy','position':[101,200,5]}])
        self.assertEqual(result['omittedNpcPlacements'],2)
        self.assertEqual(result['map'],review_map(self.draft(),self.map,self.catalogue)['map'])

    def test_tracked_base_catalogue_and_cli(self):
        repo=Path(__file__).resolve().parents[1]
        catalogue=load_catalogue(repo)
        self.assertIn('pikachu',catalogue['species'])
        self.assertIn('1294',catalogue['items'])
        script=repo/'tools/quest-builder.py'
        output=subprocess.run([sys.executable,'-B',str(script),'--template','boss'],
                              capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(output.stdout)['activation'],'NONE')
        path=self.root/'draft.json'
        path.write_text(json.dumps(self.draft(),ensure_ascii=False),encoding='utf-8')
        output=subprocess.run([sys.executable,'-B',str(script),'--validate',str(path),'--map',str(self.map)],
                              capture_output=True,text=True,check=True)
        result=json.loads(output.stdout)
        self.assertEqual(result['phase'],'quest-builder-draft-review')
        self.assertFalse(result['readyToActivate'])
        choices=subprocess.run([sys.executable,'-B',str(script),'--choices','--map',str(self.map)],
                               capture_output=True,text=True,check=True)
        choices=json.loads(choices.stdout)
        self.assertEqual(choices['map'],result['map'])
        self.assertEqual(choices['catalogueSha256'],result['catalogueSha256'])
        self.assertEqual(choices['npc'][0]['npcName'],'Mark')
