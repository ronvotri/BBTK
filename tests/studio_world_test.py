import base64
from contextlib import closing
import gzip
import hashlib
import io
import json
from pathlib import Path
import sqlite3
import struct
import sys
import tempfile
import unittest
from PIL import Image

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from map_sync.terrain_source import SourceTerrain
from map_sync.terrain_world import derive,tile_changes
from map_sync.terrain_routes import audit
from map_sync.validate import validate


def node(raw,children=()):
    escaped=b''.join(bytes([253,n]) if n in (253,254,255) else bytes([n]) for n in raw)
    return b'\xfe'+escaped+b''.join(children)+b'\xff'


def tile(*sids,uid=None,destination=None):
    items=[['item',s,{},[]] for s in sids]
    if uid is not None:items[-1][2]['5']=struct.pack('<H',uid).hex()
    if destination is not None:items[-1][2]['8']=struct.pack('<HHB',*destination).hex()
    return ['tile',None,{},items]


def database(path,rows):
    with closing(sqlite3.connect(path)) as db:
        db.execute('CREATE TABLE objects(kind,identity,payload,digest)')
        for k,value in rows:
            raw=json.dumps(value,separators=(',',':'),sort_keys=True)
            db.execute('INSERT INTO objects VALUES(?,?,?,?)',('tile',k,raw,hashlib.sha256(raw.encode()).hexdigest()))
        db.commit()
    return path


class WorldSourceTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name);self.source=self.root/'source';self.repo=self.root/'repo'
        for p in ['data/items','data/lib','OTClient/data/things/854']:(self.source/p).mkdir(parents=True)
        (self.repo/'assets/map-chests-036').mkdir(parents=True)
        ids=[100,101,102,1386,1385,1748,2589,2631,104]
        children=[];dat=struct.pack('<I4H',0,108,0,0,0)
        for cid,sid in enumerate(ids,100):
            flags=1 if sid in (101,104) else 0
            group=1 if sid==100 else 2 if sid in (1748,2589) else 0
            props=struct.pack('<BHH',16,2,sid)+struct.pack('<BHH',17,2,cid)
            children.append(node(bytes([group])+struct.pack('<I',flags)+props))
            attrs=b'\0\x64\0' if sid==100 else b'\x0d\x0f' if sid==101 else b''
            dat+=attrs+b'\xff'+bytes([1,1,1,1,1,1,1])+struct.pack('<H',1)
        (self.source/'data/items/items.otb').write_bytes(b'\0'*4+node(b'\0',children))
        (self.source/'data/items/items.xml').write_text('<items><item id="102"><attribute key="floorchange" value="down"/></item><item id="1385"><attribute key="floorchange" value="north"/></item></items>')
        (self.source/'data/lib/000-constant.lua').write_text('doors = {}\n')
        (self.source/'OTClient/data/things/854/tibia.dat').write_bytes(dat)
        pixels=struct.pack('<HH',0,1024)+b'\xff\0\0'*1024
        (self.source/'OTClient/data/things/854/tibia.spr').write_bytes(struct.pack('<IHI',0,1,10)+b'\0'*3+struct.pack('<H',len(pixels))+pixels)
        actions=[dict(itemid=[1386],uniqueid=[],actionid=[],value='ladder stair.lua'),
                 dict(itemid=[],uniqueid=[55000],actionid=[],value='quest/pewter.lua'),
                 dict(itemid=[],uniqueid=[1000],actionid=[],value='quest/000.lua'),
                 dict(itemid=[2631],uniqueid=[],actionid=[],value='computer.lua')]
        (self.repo/'assets/content.json.gz.b64').write_bytes(base64.b64encode(gzip.compress(json.dumps(dict(actions=actions,mapItems={})).encode())))
        for name,value in [('field-actions.json',dict(actions={})),('map-chests-036/chests.json',dict(containers=[])),('services.json',dict(pcs=[]))]:
            (self.repo/'assets'/name).write_text(json.dumps(value))
        self.catalog=SourceTerrain(self.source)

    def derive(self,rows,changed=None):
        return derive(iter(rows),self.catalog,self.repo,set(k for k,_ in rows) if changed is None else changed)

    def test_rooms_native_blocking_and_depot_pc_are_map_authored(self):
        rows=[('10,10,7',tile(100)),('11,10,7',tile(100,104)),('12,10,7',tile(100,2589)),('13,10,7',tile(100,2631))]
        result=self.derive(rows)
        self.assertEqual(result['blocked'],{'11,10,7':0})
        self.assertEqual(result['depots'][0]['pos'],[12,10,7])
        self.assertEqual(result['pcs'][0]['x'],13)
        self.assertFalse(any(c['sid']==2589 for c in result['containers']))
        self.assertTrue(self.catalog.tile(tile(100,104),(11,10,7))[1]&1)
        self.assertFalse(self.catalog.tile(tile(100,104),(11,10,7),True)[1]&1)

    def test_auto_stair_manual_ladder_and_explicit_teleport(self):
        rows=[('10,10,7',tile(100,102)),('10,10,8',tile(100)),
              ('11,10,8',tile(100,1386)),('11,11,7',tile(100)),
              ('12,10,7',tile(100,1748,destination=(10,10,8)))]
        result=self.derive(rows)
        self.assertEqual(result['transitions']['10,10,7'],[10,10,8])
        self.assertEqual(result['stairs']['11,10,8']['destination'],[11,11,7])
        self.assertEqual(result['transitions']['12,10,7'],[10,10,8])

    def test_new_stair_or_teleport_without_walkable_landing_blocks(self):
        for value in [tile(100,102),tile(100,1386),tile(100,1748,destination=(1,2,8))]:
            with self.assertRaises(ValueError):self.derive([('10,10,7',value)])

    def test_existing_unresolved_stair_is_honest_warning(self):
        result=self.derive([('10,10,7',tile(100,102))],set())
        self.assertEqual(result['warnings'][0]['code'],'INHERITED_STAIR_WITHOUT_LANDING')

    def test_uid_moved_by_identity_and_never_duplicated_or_invented(self):
        result=self.derive([('20,30,8',tile(100,1748,uid=55000))])
        self.assertEqual(result['mapItems']['20,30,8'][-1]['uid'],55000)
        self.assertEqual(result['containers'][0]['script'],'quest/pewter.lua')
        with self.assertRaisesRegex(ValueError,'trùng'):
            self.derive([('20,30,8',tile(100,1748,uid=55000)),('21,30,8',tile(100,1748,uid=55000))])
        with self.assertRaisesRegex(ValueError,'chưa đăng ký'):
            self.derive([('20,30,8',tile(100,1748,uid=12345))])
        with self.assertRaisesRegex(ValueError,'thưởng đầy đủ'):
            self.derive([('20,30,8',tile(100,1748,uid=1000))])

    def test_playable_quest_uid_must_be_relocated_instead_of_deleted(self):
        old=tile(100,1748,uid=55000); new=tile(100)
        with self.assertRaisesRegex(ValueError,'55000'):
            self.derive([('10,10,7',new)],{'10,10,7':(old,new)})
        moved=tile(100,1748,uid=55000)
        result=self.derive([('10,10,7',new),('20,20,7',moved)],
                           {'10,10,7':(old,new),'20,20,7':(None,moved)})
        self.assertEqual(result['mapItems']['20,20,7'][-1]['uid'],55000)

    def test_owner_confirmed_venom_requires_explicit_uid_when_relocated(self):
        old=tile(100,1748); new=tile(100)
        with self.assertRaisesRegex(ValueError,'55003'):
            self.derive([('1273,964,9',new)],{'1273,964,9':(old,new)})

    def test_missing_native_item_art_and_opaque_edits_do_not_pass(self):
        with self.assertRaisesRegex(ValueError,'missing'):self.catalog.tile(tile(999),(10,10,7))
        with self.assertRaises(ValueError):self.catalog.tile(['opaque-tile'],(10,10,7))

    def test_native_atlas_pixels_and_displacement_verified_independently(self):
        atlas=Image.new('RGBA',(32,32),(255,0,0,255));out=io.BytesIO();atlas.save(out,format='PNG')
        pack=dict(atlases=['data:image/png;base64,'+base64.b64encode(out.getvalue()).decode()],images={'0:100:0:0':dict(w=32,h=32,dx=0,dy=0,ground=True,atlas=0,x=0,y=0)})
        self.assertEqual(self.catalog.verify_images(pack),1)
        atlas.putpixel((3,4),(0,0,0,0));out=io.BytesIO();atlas.save(out,format='PNG');pack['atlases'][0]='data:image/png;base64,'+base64.b64encode(out.getvalue()).decode()
        with self.assertRaisesRegex(ValueError,'pixels differ'):self.catalog.verify_images(pack)

    def test_added_removed_modified_terrain_and_digest_tampering(self):
        old=database(self.root/'old.sqlite',[('1,1,7',tile(100)),('2,1,7',tile(100))])
        new=database(self.root/'new.sqlite',[('1,1,7',tile(100,101)),('3,1,7',tile(100))])
        counts,changes=tile_changes(old,new)
        self.assertEqual((counts['modifiedTiles'],counts['addedTiles'],counts['removedTiles']),(1,1,1))
        self.assertEqual(len(changes),3)
        with closing(sqlite3.connect(new)) as db:
            db.execute("UPDATE objects SET digest='forged'");db.commit()
        with self.assertRaisesRegex(ValueError,'checksum'):tile_changes(old,new)

    def test_uid_removal_is_explicit_warning_only_in_new_policy(self):
        old=database(self.root/'old.sqlite',[('1,1,7',tile(100,1748,uid=55000))])
        new=database(self.root/'new.sqlite',[('1,1,7',tile(100))])
        self.assertEqual(validate(old,new)['status'],'BLOCKED')
        result=validate(old,new,allow_uid_removal=True)
        self.assertEqual(result['status'],'WARNING')
        self.assertEqual(result['findings'][0]['code'],'UID_REMOVED_REQUIRES_REVIEW')


def route_pack(cells,transitions=None):
    flat=[v for row in cells for v in row]
    return dict(chunkSize=32,chunks={'0,0,7':base64.b64encode(gzip.compress(json.dumps(flat).encode())).decode()},
                palette=[[['0:100:0:0'],1],[['0:101:0:0'],0]],npcs=[],
                transitions=transitions or {},specials={'4,0,7':{'items':[{'sid':1748,'uid':55000}]}})


class RouteTests(unittest.TestCase):
    def test_new_wall_cannot_cut_off_previously_reachable_uid(self):
        old=route_pack([(0,0),(1,0),(2,0),(3,0),(4,1)])
        new=route_pack([(0,0),(1,1),(2,0),(3,0),(4,1)])
        new['studioWorld']=dict(blocked={},stairs={},mapItems={'4,0,7':[{'sid':1748,'uid':55000}]})
        with self.assertRaisesRegex(ValueError,'Mất lối đi'):audit(old,new,{}, {},[0,0,7])

    def test_new_one_way_portal_cannot_remove_quest_return_path(self):
        old=route_pack([(0,0),(3,0),(4,1)],{'0,0,7':[3,0,7],'3,0,7':[0,0,7]})
        new=route_pack([(0,0),(3,0),(4,1)],{'0,0,7':[3,0,7]})
        new['studioWorld']=dict(blocked={},stairs={},mapItems={'4,0,7':[{'sid':1748,'uid':55000}]})
        with self.assertRaisesRegex(ValueError,'quay về'):audit(old,new,{}, {},[0,0,7])


if __name__=='__main__':unittest.main()
