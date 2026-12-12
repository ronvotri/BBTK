import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from map_sync.zone_editor import zone_review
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
