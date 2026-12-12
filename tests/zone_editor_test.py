import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from map_sync.zone_editor import zone_review
from map_sync.zone_transaction import stage_protection
from map_sync.otbm import records
from map_sync.region_transaction import rollback_geometry
from map_sync.smart_region import Selection
from map_sync.region_catalog import digest,sha_file
from smart_region_test import node,tile,item,area,string


class ZoneEditorTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        self.map=self.root/'world.otbm'
        def flagged(dx,flags):
            return node(bytes((5,dx,0,3))+struct.pack('<I',flags),[item(100)])
        self.tiles=[
            area(5,[tile(0,0,[item(100)]),flagged(1,1),flagged(2,3),
                    tile(3,0,[item(100)],house=8),
                    node(bytes((5,4,0,99)),[item(100)]),
                    tile(5,0,[item(100),item(254,b'\x63')])]),
            area(7,[tile(0,0,[item(100)]),tile(1,0,[item(100)]),tile(2,0,[])])]
        self.write_map()
        self.selection=Selection((100,200,106,200),(5,7))

    def write_map(self):
        self.map.write_bytes(b'OTBM'+node(b'\0'+struct.pack('<IHHII',2,1024,1024,2,22),[
            node(b'\x02'+string(11,'spawn.xml'),self.tiles)]))
        self.map.with_name('spawn.xml').write_text('<spawns/>',encoding='utf-8')

    def review(self,kind=None,operation=None,selection=None):
        return zone_review(self.map,selection or self.selection,kind=kind,operation=operation,
                           zone_key='test-room' if kind else None)

    def test_native_scan_has_exact_floor_and_void_evidence(self):
        before={p:sha_file(p) for p in self.root.iterdir()}
        report=self.review()
        self.assertFalse(report['readyToActivate'])
        self.assertIsNone(report['draft'])
        self.assertEqual(report['counts']['cells'],14)
        self.assertEqual(report['counts']['presentTiles'],9)
        self.assertEqual(report['counts']['states'],{
            'PLAIN':3,'PROTECTION':1,'UNSUPPORTED_TILE_FLAGS_OR_ATTRIBUTES':1,'HOUSE_TILE_REVIEW':1,
            'OPAQUE_TILE':1,'OPAQUE_ITEM':1,'EMPTY_TILE':1,'MISSING':5})
        self.assertEqual(sum(r['x2']-r['x1']+1 for r in report['runs']),14)
        self.assertEqual([f['z'] for f in report['floorCounts']],[5,7])
        self.assertEqual(report['reviewSha256'],digest({k:v for k,v in report.items() if k!='reviewSha256'}))
        self.assertEqual(report,self.review())
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_pz_only_known_bit_can_change(self):
        add=self.review('protection','add')
        self.assertEqual(add['counts']['decisions']['SET_PZ_BIT'],3)
        self.assertEqual(add['counts']['decisions']['UNCHANGED'],1)
        self.assertEqual(add['counts']['decisions']['BLOCKED'],10)
        remove=self.review('protection','remove')
        self.assertEqual(remove['counts']['decisions']['CLEAR_PZ_BIT'],1)
        self.assertEqual(remove['counts']['decisions']['UNCHANGED'],3)
        self.assertEqual(remove['blockingTiles']['UNSUPPORTED_TILE_FLAGS_OR_ATTRIBUTES'],1)
        self.assertFalse(remove['readyToActivate'])
        self.assertEqual(remove['draft']['activation'],'NONE')

    def test_arena_does_not_clear_pz_and_no_landing_is_separate(self):
        arena=self.review('arena','add')
        self.assertEqual(arena['blockingTiles']['ARENA_CONFLICTS_WITH_NATIVE_PZ'],1)
        self.assertEqual(arena['counts']['decisions']['OVERLAY_CANDIDATE'],3)
        flight=self.review('no-landing','add')
        self.assertEqual(flight['counts']['decisions']['OVERLAY_VOID'],5)
        self.assertEqual(flight['counts']['decisions']['OVERLAY_CANDIDATE'],4)
        self.assertEqual(flight['draft']['policy'],'BLOCK_FLY_LANDING_ONLY')
        self.assertFalse(flight['readyToActivate'])
        with self.assertRaisesRegex(ValueError,'existing-zone library'):
            self.review('arena','remove')

    def test_validation_budget_extent_duplicates_and_legacy_header(self):
        with self.assertRaisesRegex(ValueError,'65536 cells'):
            self.review(selection=Selection((0,0,300,300),(5,)))
        with self.assertRaisesRegex(ValueError,'extent'):
            self.review(selection=Selection((1024,200,1024,200),(5,)))
        with self.assertRaisesRegex(ValueError,'explicit|Explicit'):
            self.review('protection')
        with self.assertRaisesRegex(ValueError,'slug'):
            zone_review(self.map,self.selection,kind='arena',operation='add',zone_key='../room')
        self.tiles.append(area(5,[tile(0,0,[item(100)])]))
        self.write_map()
        with self.assertRaisesRegex(ValueError,'Duplicate selected'):
            self.review()

    def test_real_cli_is_read_only_and_explicit(self):
        cli=Path(__file__).resolve().parents[1]/'tools/zone-editor.py'
        cmd=[sys.executable,'-B',str(cli),'--map',str(self.map),'--rect','100','200','101','200','--floors','5']
        before={p:sha_file(p) for p in self.root.iterdir()}
        result=subprocess.run(cmd+['--review','no-landing','--operation','add','--key','gate'],
                              capture_output=True,text=True,check=True)
        r=json.loads(result.stdout)
        self.assertEqual(r['draft']['key'],'bbtk.zone.gate')
        self.assertEqual(r['counts']['decisions'],{'OVERLAY_CANDIDATE':2})
        self.assertFalse(r['readyToActivate'])
        result=subprocess.run(cmd+['--review','protection'],capture_output=True,text=True)
        self.assertNotEqual(result.returncode,0)
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_stage_add_and_remove_exact_selected_floors_and_rollback(self):
        with tempfile.TemporaryDirectory() as scratch:
            selection=Selection((100,200,101,200),(5,7))
            before={p:sha_file(p) for p in self.root.iterdir()}
            report=self.review('protection','add',selection)
            tx=stage_protection(self.map,selection,'add','test-room',scratch,report['reviewSha256'],
                                confirm_protection_only=True)
            self.assertFalse(tx['readyToActivate'])
            self.assertEqual(tx['transactionKind'],'PROTECTION_ZONE')
            self.assertEqual(tx['changedTiles'],3)
            self.assertEqual(tx['unchangedTiles'],1)
            folder=Path(tx['directory'])
            candidate=folder/'candidate'/self.map.name
            backup=folder/'backup'/self.map.name
            self.assertEqual(backup.read_bytes(),self.map.read_bytes())
            self.assertEqual((candidate.parent/'spawn.xml').read_bytes(),self.map.with_name('spawn.xml').read_bytes())
            self.assertEqual(json.loads((folder/'transaction.json').read_text()),{k:v for k,v in tx.items() if k!='directory'})
            a={(k,p):v for k,p,v in records(self.map)}
            b={(k,p):v for k,p,v in records(candidate)}
            self.assertEqual(a.keys(),b.keys())
            for (kind,key),v in a.items():
                if kind=='tile' and selection.contains(tuple(map(int,key.split(',')))):
                    self.assertEqual(b[(kind,key)],['tile',v[1],{'3':'01000000'},v[3]])
                else:
                    self.assertEqual(b[(kind,key)],v)
            self.assertEqual(before,{p:sha_file(p) for p in before})
            restored=rollback_geometry(folder,scratch)
            self.assertEqual((Path(restored['directory'])/'restored'/self.map.name).read_bytes(),self.map.read_bytes())
            self.assertEqual(restored['sha256'],json.loads((Path(restored['directory'])/'rollback.json').read_text())['sha256'])
            # Remove an original native PZ from a separate clean source.
            clear=Selection((101,200,101,200),(5,))
            review=self.review('protection','remove',clear)
            tx2=stage_protection(self.map,clear,'remove','test-room',scratch,review['reviewSha256'],
                                 confirm_protection_only=True)
            c=Path(tx2['directory'])/'candidate'/self.map.name
            r=zone_review(c,clear,kind='protection',operation='remove',zone_key='test-room')
            self.assertEqual(r['counts']['decisions'],{'UNCHANGED':1})
            self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_patch_preserves_inline_ground_escaped_items_and_other_floors(self):
        # Inline ground ID 254 uses an escape, plus a nested item carrying
        # a known text attribute containing a Unicode character.
        child=item(255,string(6,'unchanged'))
        inline=node(b'\x05\x00\x00\x09'+struct.pack('<H',254),[child])
        zero=node(b'\x05\x01\x00\x03'+b'\0'*4+b'\x09'+struct.pack('<H',254),[child])
        other=node(b'\x05\x00\x00\x03'+struct.pack('<I',3),[item(100)])
        self.tiles=[area(5,[inline,zero]),area(6,[other])]
        self.write_map()
        before=self.map.read_bytes()
        selected=Selection((100,200,101,200),(5,))
        report=self.review('protection','add',selected)
        with tempfile.TemporaryDirectory() as scratch:
            tx=stage_protection(self.map,selected,'add','test-room',scratch,report['reviewSha256'],
                                confirm_protection_only=True)
            candidate=Path(tx['directory'])/'candidate'/self.map.name
            expected=before.replace(inline,node(b'\x05\x00\x00\x09'+struct.pack('<H',254)+b'\x03'+struct.pack('<I',1),[child]),1)
            expected=expected.replace(zero,node(b'\x05\x01\x00\x03'+struct.pack('<I',1)+b'\x09'+struct.pack('<H',254),[child]),1)
            self.assertEqual(candidate.read_bytes(),expected)
            self.assertEqual(self.map.read_bytes(),before)

    def test_stage_rejects_conflicts_stale_noop_and_tampered_rollback(self):
        with tempfile.TemporaryDirectory() as scratch:
            report=self.review('protection','add')
            def stage(selection,operation,sha,**kw):
                return stage_protection(self.map,selection,operation,'test-room',scratch,sha,**kw)
            yes={'confirm_protection_only':True}
            with self.assertRaisesRegex(ValueError,'confirmation'):
                stage(self.selection,'add',report['reviewSha256'])
            with self.assertRaisesRegex(ValueError,'Blocked zone'):
                stage(self.selection,'add',report['reviewSha256'],**yes)
            selected=Selection((100,200,100,200),(5,))
            review=self.review('protection','add',selected)
            with self.assertRaisesRegex(ValueError,'stale'):
                stage(selected,'add','f'*64,**yes)
            with self.assertRaisesRegex(ValueError,'outside repository'):
                stage_protection(self.map,selected,'add','test-room',self.root,review['reviewSha256'],**yes)
            noop=self.review('protection','remove',selected)
            with self.assertRaisesRegex(ValueError,'No PZ changes'):
                stage(selected,'remove',noop['reviewSha256'],**yes)
            self.assertEqual(list(Path(scratch).iterdir()),[])
            self.map.with_name('spawn.xml').write_text('<spawns> </spawns>')
            with self.assertRaisesRegex(ValueError,'stale'):
                stage(selected,'add',review['reviewSha256'],**yes)
            fresh=self.review('protection','add',selected)
            tx=stage(selected,'add',fresh['reviewSha256'],**yes)
            folder=Path(tx['directory'])
            (folder/'candidate'/'spawn.xml').write_text('<spawns changed="yes"/>')
            with self.assertRaisesRegex(ValueError,'changed'):
                rollback_geometry(folder,scratch)

    def test_protection_cli_explicit_stage_and_restore(self):
        cli=Path(__file__).resolve().parents[1]/'tools/zone-editor.py'
        selected=Selection((100,200,100,200),(5,))
        review=self.review('protection','add',selected)
        with tempfile.TemporaryDirectory() as scratch:
            cmd=[sys.executable,'-B',str(cli),'--stage-protection','--map',str(self.map),
                 '--rect','100','200','100','200','--floors','5','--operation','add','--key','test-room',
                 '--scratch-root',scratch,'--expected-review-sha',review['reviewSha256']]
            self.assertNotEqual(subprocess.run(cmd,capture_output=True).returncode,0)
            tx=json.loads(subprocess.run(cmd+['--confirm-protection-only'],capture_output=True,text=True,check=True).stdout)
            restore=[sys.executable,'-B',str(cli),'--restore-protection',tx['directory'],
                     '--scratch-root',scratch,'--confirm-protection-only']
            r=json.loads(subprocess.run(restore,capture_output=True,text=True,check=True).stdout)
            self.assertEqual((Path(r['directory'])/'restored'/self.map.name).read_bytes(),self.map.read_bytes())

    def test_overlay_library_add_remove_and_exact_floors(self):
        from map_sync.zone_library import edit_library, validate_library
        from map_sync.region_paste_plan import snapshot
        before={p:sha_file(p) for p in self.root.iterdir()}
        def add(key,kind,selection,previous=None):
            report=zone_review(self.map,selection,kind=kind,operation='add',zone_key=key)
            return edit_library(self.map,operation='add',key=key,kind=kind,selection=selection,
                previous=previous,expected_library_sha=previous['librarySha256'] if previous else None,
                expected_review_sha=report['reviewSha256'],confirm=True)
        a=add('gate','no-landing',Selection((100,200,101,200),(5,7)))
        b=add('arena-a','arena',Selection((100,200,100,200),(7,)),a)
        c=add('arena-b','arena',Selection((100,200,100,200),(5,)),b)
        self.assertEqual([row['key'] for row in c['zones']],
                         ['bbtk.zone.arena-a','bbtk.zone.arena-b','bbtk.zone.gate'])
        self.assertEqual(c['zones'][2]['floors'],[5,7])
        self.assertFalse(c['readyToActivate'])
        self.assertEqual(c,validate_library(c,snapshot(self.map)[0]))
        with self.assertRaisesRegex(ValueError,'Conflicting Arena'):
            add('arena-c','arena',Selection((100,200,100,200),(7,)),c)
        with self.assertRaisesRegex(ValueError,'already exists'):
            add('gate','no-landing',Selection((100,200,100,200),(5,)),c)
        with self.assertRaisesRegex(ValueError,'Blocked'):
            add('unsafe','arena',Selection((101,200,101,200),(5,)),c)
        with self.assertRaisesRegex(ValueError,'all-void'):
            add('void','no-landing',Selection((106,200,106,200),(5,)),c)
        d=edit_library(self.map,operation='remove',key='gate',previous=c,
            expected_library_sha=c['librarySha256'],confirm=True)
        self.assertEqual(len(d['zones']),2)
        self.assertEqual(len(c['zones']),3)
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_overlay_library_refuses_stale_tampered_or_unconfirmed_changes(self):
        from copy import deepcopy
        from map_sync.zone_library import edit_library, validate_library
        from map_sync.region_paste_plan import snapshot
        s=Selection((100,200,100,200),(5,))
        report=zone_review(self.map,s,kind='no-landing',operation='add',zone_key='gate')
        args=dict(operation='add',key='gate',kind='no-landing',selection=s,
                  expected_review_sha=report['reviewSha256'])
        with self.assertRaisesRegex(ValueError,'confirmation'):
            edit_library(self.map,**args)
        with self.assertRaisesRegex(ValueError,'Stale overlay'):
            edit_library(self.map,**{**args,'expected_review_sha':'a'*64},confirm=True)
        a=edit_library(self.map,**args,confirm=True)
        with self.assertRaisesRegex(ValueError,'Stale expected'):
            edit_library(self.map,operation='remove',key='gate',previous=a,
                expected_library_sha='a'*64,confirm=True)
        bad=deepcopy(a)
        bad['zones'][0]['rect'][0]+=1
        with self.assertRaisesRegex(ValueError,'integrity'):
            validate_library(bad,snapshot(self.map)[0])
        self.map.with_name('spawn.xml').write_text('<spawns> </spawns>')
        with self.assertRaisesRegex(ValueError,'different saved map'):
            edit_library(self.map,operation='remove',key='gate',previous=a,
                expected_library_sha=a['librarySha256'],confirm=True)

    def test_overlay_library_cli_round_trip_no_map_writes(self):
        cli=Path(__file__).resolve().parents[1]/'tools/zone-library.py'
        s=Selection((100,200,100,200),(5,))
        r=zone_review(self.map,s,kind='no-landing',operation='add',zone_key='gate')
        cmd=[sys.executable,'-B',str(cli),'--map',str(self.map)]
        add=cmd+['--add','no-landing','--key','gate','--rect','100','200','100','200',
                 '--floors','5','--expected-review-sha',r['reviewSha256']]
        self.assertNotEqual(subprocess.run(add,capture_output=True).returncode,0)
        raw=subprocess.run(add+['--confirm-candidate-only'],capture_output=True,text=True,check=True).stdout
        saved=self.root/'zones.json'
        saved.write_text(raw,encoding='utf-8')
        before={p:sha_file(p) for p in self.root.iterdir()}
        a=json.loads(raw)
        b=json.loads(subprocess.run(cmd+['--inspect','--library',str(saved)],
            capture_output=True,text=True,check=True).stdout)
        self.assertEqual(a,b)
        c=json.loads(subprocess.run(cmd+['--remove','--key','gate','--library',str(saved),
            '--expected-library-sha',a['librarySha256'],'--confirm-candidate-only'],
            capture_output=True,text=True,check=True).stdout)
        self.assertEqual(c['zones'],[])
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_no_landing_export_is_map_bound_and_arena_inert(self):
        from map_sync.zone_candidate import prepare_candidate
        from map_sync.zone_library import edit_library, seal
        from map_sync.region_paste_plan import snapshot
        import hashlib
        def add(key,kind,selection,previous=None):
            r=zone_review(self.map,selection,kind=kind,operation='add',zone_key=key)
            return edit_library(self.map,operation='add',key=key,kind=kind,selection=selection,
                previous=previous,expected_library_sha=previous['librarySha256'] if previous else None,
                expected_review_sha=r['reviewSha256'],confirm=True)
        s=Selection((100,200,100,200),(5,7))
        doc=add('boss-roof','no-landing',s)
        doc=add('arena','arena',Selection((100,200,100,200),(7,)),doc)
        source=snapshot(self.map)[0]
        hashes={'data/world/poke.otbm':source['map']['sha256'],
                'data/world/spawn.xml':source['sidecars']['spawn']['sha256']}
        world={'studioActors':True,'studioWorld':{},'report':{'source_sha256':hashes}}
        cert={'schema':1,'policy':'studio-world-v3','worldSha256':'f'*64,
              'candidateSource':{'map':hashes['data/world/poke.otbm'],'spawn':hashes['data/world/spawn.xml']}}
        def export(d=doc,c=cert,confirm=True,include_arena=False):
            return prepare_candidate(d,self.map,world,c,world_sha='f'*64,
                expected_library_sha=d['librarySha256'],confirm_test_only=confirm,include_arena=include_arena)
        before={p:sha_file(p) for p in self.root.iterdir()}
        e=export()
        p=json.loads(e['payloadJson'])
        self.assertFalse(p['readyToActivate'])
        self.assertEqual(p['runtime']['zones'],[{'key':'bbtk.zone.boss-roof','rect':[100,200,100,200],'floors':[5,7]}])
        self.assertEqual(p['excludedArenaKeys'],['bbtk.zone.arena'])
        both=json.loads(export(include_arena=True)['payloadJson'])
        self.assertEqual(both['runtime']['schema'],'bbtk-zone-runtime-v2')
        self.assertEqual(both['runtime']['zones'],p['runtime']['zones'])
        self.assertEqual(both['runtime']['arenas'],[{'key':'bbtk.zone.arena','rect':[100,200,100,200],'floors':[7]}])
        self.assertEqual(both['excludedArenaKeys'],[])
        self.assertIn('ARENA_PRACTICE_QA',both['pending'])
        only_arena=seal(source,[r for r in doc['zones'] if r['kind']=='arena'])
        self.assertEqual(json.loads(export(d=only_arena,include_arena=True)['payloadJson'])['runtime']['zones'],[])
        stale_arena=seal(source,[{**r,'reviewSha256':'a'*64} if r['kind']=='arena' else r for r in doc['zones']])
        with self.assertRaisesRegex(ValueError,'arena review no longer matches'):
            export(d=stale_arena,include_arena=True)
        self.assertEqual(e['payloadSha256'],hashlib.sha256(e['payloadJson'].encode()).hexdigest())
        with self.assertRaisesRegex(ValueError,'confirmation'):
            export(confirm=False)
        with self.assertRaisesRegex(ValueError,'exact exported world'):
            export(c={**cert,'candidateSource':{**cert['candidateSource'],'map':'a'*64}})
        tampered=[{**r,'reviewSha256':'a'*64} if r['kind']=='no-landing' else r for r in doc['zones']]
        with self.assertRaisesRegex(ValueError,'review no longer matches'):
            export(d=seal(source,tampered))
        with self.assertRaisesRegex(ValueError,'No reviewed'):
            export(d=seal(source,[r for r in doc['zones'] if r['kind']=='arena']))
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_brush_exact_cells_pz_apply_and_undo(self):
        from map_sync.zone_editor import BrushSelection, selection_from_cli
        from map_sync.zone_transaction import stage_protection
        from map_sync.region_transaction import rollback_geometry
        from map_sync.otbm import records
        s=selection_from_cli([100,200,101,200],[5,7],'5,200,100,100;7,200,101,101')
        r=zone_review(self.map,s,kind='protection',operation='add',zone_key='brush-test')
        # The exact selected cells may include a fixture obstacle; use the
        # known plain tiles on independent floors to test transactional apply.
        s=BrushSelection((100,200,100,200),(5,7),((5,200,100,100),(7,200,100,100)))
        r=zone_review(self.map,s,kind='protection',operation='add',zone_key='brush-test')
        self.assertEqual(r['counts']['cells'],2)
        self.assertEqual(r['selection']['brushRuns'],[[5,200,100,100],[7,200,100,100]])
        before=self.map.read_bytes()
        with tempfile.TemporaryDirectory() as scratch:
            tx=stage_protection(self.map,s,'add','brush-test',scratch,r['reviewSha256'],confirm_protection_only=True)
            self.assertEqual(tx['selection'],r['selection'])
            staged=Path(tx['directory'])/'candidate'/self.map.name
            other=Selection((101,200,101,200),(5,))
            self.assertEqual(zone_review(staged,other)['runs'],zone_review(self.map,other)['runs'])
            back=rollback_geometry(tx['directory'],scratch)
            self.assertEqual((Path(back['directory'])/'restored'/self.map.name).read_bytes(),before)
        self.assertEqual(self.map.read_bytes(),before)
        arena=zone_review(self.map,s,kind='arena',operation='add',zone_key='brush-test')
        self.assertEqual(arena['counts']['cells'],2)

    def test_brush_gaps_not_filled_and_invalid_geometry_refused(self):
        from map_sync.zone_editor import selection_from_cli
        s=selection_from_cli([100,200,102,200],[5],'5,200,100,100;5,200,102,102')
        r=zone_review(self.map,s)
        self.assertEqual(r['counts']['cells'],2)
        self.assertEqual([(a['x1'],a['x2']) for a in r['runs']],[(100,100),(102,102)])
        for mask in ['5,200,100,100;5,200,101,102','5,200,102,102;5,200,100,100',
                     '5,200,100,102;5,200,102,102','6,200,100,102','5,200,100,101','5,200,99,102']:
            with self.assertRaises(ValueError):
                selection_from_cli([100,200,102,200],[5],mask)

    def test_brushed_overlay_library_round_trip_and_exact_overlap(self):
        from map_sync.zone_editor import selection_from_cli
        from map_sync.zone_library import edit_library, selection_of, overlaps
        from map_sync.zone_candidate import prepare_candidate
        from map_sync.region_paste_plan import snapshot
        s=selection_from_cli([100,200,101,200],[5,7],'5,200,100,100;7,200,101,101')
        r=zone_review(self.map,s,kind='no-landing',operation='add',zone_key='painted')
        # Existing fixture may have opaque/blocked at 101,200,7. Use a
        # known plain cell and another known floor; preserve the exact mask.
        s=selection_from_cli([100,200,100,200],[5,7],'5,200,100,100;7,200,100,100')
        r=zone_review(self.map,s,kind='no-landing',operation='add',zone_key='painted')
        doc=edit_library(self.map,operation='add',key='painted',kind='no-landing',selection=s,
                         expected_review_sha=r['reviewSha256'],confirm=True)
        self.assertEqual(doc['schema'],'bbtk-zone-library-v2')
        self.assertEqual(selection_of(doc['zones'][0]),s)
        self.assertEqual(doc['zones'][0]['brushRuns'],r['selection']['brushRuns'])
        source=snapshot(self.map)[0]
        hashes={'data/world/poke.otbm':source['map']['sha256'],'data/world/spawn.xml':source['sidecars']['spawn']['sha256']}
        world={'studioActors':True,'studioWorld':{},'report':{'source_sha256':hashes}}
        cert={'schema':1,'policy':'studio-world-v3','worldSha256':'f'*64,'candidateSource':{'map':hashes['data/world/poke.otbm'],'spawn':hashes['data/world/spawn.xml']}}
        payload=json.loads(prepare_candidate(doc,self.map,world,cert,world_sha='f'*64,
                    expected_library_sha=doc['librarySha256'],confirm_test_only=True)['payloadJson'])
        self.assertEqual(payload['runtime']['schema'],'bbtk-zone-runtime-v3')
        self.assertEqual(payload['runtime']['zones'][0]['brushRuns'],r['selection']['brushRuns'])
        a={'rect':[100,200,102,200],'floors':[5],'brushRuns':[[5,200,100,100],[5,200,102,102]]}
        self.assertFalse(overlaps(a,{'rect':[101,200,101,200],'floors':[5]}))
        self.assertTrue(overlaps(a,{'rect':[102,200,102,200],'floors':[5]}))
        self.assertFalse(overlaps(a,{'rect':[102,200,102,200],'floors':[7]}))
