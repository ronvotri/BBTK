import json
import base64
import io
from PIL import Image
from pathlib import Path
import struct
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from map_sync.region_catalog import Catalogue, compare, profile, sha_file
from map_sync.smart_region import Selection, analyze, scan
from map_sync.region_preview import preview
from map_sync.region_package import build_package, compact, read_package, verify_package
from map_sync.region_paste_plan import plan_paste
from map_sync.region_metadata import plan_metadata, allocate_ids
from map_sync.region_quest_reference import quest_reference
from map_sync.region_house_transaction import stage_house_town
from map_sync.inventory import xml
from map_sync.region_transaction import commit_geometry, rollback_geometry, legacy_layout
from map_sync.region_remap import existing_remap, ensure_static
from map_sync.region_asset_sync import plan_asset_sync, stage_asset_sync, append_sprites, append_xml
from map_sync.otbm import records
from unittest.mock import patch
from map_sync.region_catalog import digest
import copy
import subprocess


def node(raw, children=()):
    return b'\xfe' + b''.join(bytes([253,n]) if n in (253,254,255) else bytes([n]) for n in raw) + b''.join(children) + b'\xff'


def string(tag, value):
    raw = value.encode('utf-8')
    return bytes([tag]) + struct.pack('<H', len(raw)) + raw


def item(sid, attrs=b'', children=()):
    return node(b'\x06' + struct.pack('<H', sid) + attrs, children)


def tile(dx, dy, items, house=None):
    raw = bytes([5 if house is None else 14, dx, dy])
    if house is not None:
        raw += struct.pack('<I', house)
    return node(raw, items)


def area(z, tiles):
    return node(b'\x04' + struct.pack('<HHB', 100, 200, z), tiles)


def write_map(path):
    text = string(6, 'Đảo hóa thạch\nXin chào!')
    quest = b'\x04' + struct.pack('<H', 20) + b'\x05' + struct.pack('<H', 55000)
    dest = b'\x08' + struct.pack('<HHB', 100, 200, 7)
    external = b'\x08' + struct.pack('<HHB', 500, 600, 7)
    town = node(b'\x0d' + struct.pack('<I', 3) + struct.pack('<H', 4) + b'Town' + struct.pack('<HHB', 101, 200, 6))
    metadata = b'\x02' + string(11, 'spawn.xml') + string(13, 'houses.xml')
    path.write_bytes(b'OTBM' + node(b'\x00', [node(metadata, [
        area(5, [tile(0, 0, [item(100), item(101, text), item(102, quest, [item(103)])], 8)]),
        area(6, [tile(0, 0, [item(100), item(104, dest), item(104, external)], 8),
                 tile(1, 0, [item(100)], 8)]),
        area(7, [tile(0, 0, [item(100)], 8)]),
        area(8, [tile(0, 0, [item(999)])]),
        node(b'\x0c', [town])])]))
    path.with_name('spawn.xml').write_text(
        '<spawns><spawn centerx="100" centery="200" centerz="5" radius="2">'
        '<npc name="Nurse" x="0" y="0" z="5"/>'
        '<monster name="Pikachu" x="1" y="0" z="5"/></spawn></spawns>', encoding='utf-8')
    path.with_name('houses.xml').write_text(
        '<houses><house houseid="8" townid="3" name="House" rent="0" entryx="101" entryy="200" entryz="6" owner="secret"/></houses>',
        encoding='utf-8')


def write_profile(root, rows, colors):
    """rows = (sid, cid, sprite ID, OTB flags, DAT attr bytes, name)."""
    root.mkdir()
    items, dat = [], struct.pack('<I4H', 0, max(row[1] for row in rows), 0, 0, 0)
    by_cid = {r[1]: r for r in rows}
    xml_rows = []
    for sid, cid, sprite, flags, attrs, name in rows:
        props = struct.pack('<BHH', 16, 2, sid) + struct.pack('<BHH', 17, 2, cid)
        items.append(node(b'\x00' + struct.pack('<I', flags) + props))
        xml_rows.append(f'<item id="{sid}" name="{name}"/>')
    for cid in range(100, max(by_cid) + 1):
        row = by_cid[cid]
        dat += row[4] + b'\xff' + bytes([1,1,1,1,1,1,1]) + struct.pack('<H', row[2])
    (root/'items.otb').write_bytes(b'\0'*4 + node(b'\0', items))
    (root/'items.xml').write_text('<items>' + ''.join(xml_rows) + '</items>', encoding='utf-8')
    (root/'client.dat').write_bytes(dat)
    offset = 6 + 4*len(colors)
    pointers, blocks = [], []
    for rgb in colors:
        data = struct.pack('<HH', 0, 1024) + bytes(rgb)*1024
        block = b'\0'*3 + struct.pack('<H', len(data)) + data
        pointers.append(offset)
        blocks.append(block)
        offset += len(block)
    (root/'client.spr').write_bytes(struct.pack('<IH', 0, len(colors)) +
                                  b''.join(struct.pack('<I', n) for n in pointers) + b''.join(blocks))
    p = root/'profile.json'
    p.write_text(json.dumps({'format': 'legacy-854-rgb16', 'dat':'client.dat',
                             'spr':'client.spr','otb':'items.otb','xml':'items.xml'}), encoding='utf-8')
    return p


class RegionTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.map = self.root/'source.otbm'
        write_map(self.map)
        self.source = write_profile(self.root/'source', [
            (100,100,1,0,b'\0\x64\0','ground'),
            (101,101,2,0,b'','sign'),
            (102,102,3,1,b'\x0d','wall'),
            (103,103,9,0,b'','missing'),
            (104,104,2,0,b'','teleport')],
            [(0,100,0),(220,20,20),(80,80,80)])
        self.target = write_profile(self.root/'target', [
            (100,100,2,0,b'\0\x64\0','ground'),
            (201,101,1,0,b'','sign'),
            (102,102,3,0,b'\x0d','wall'),
            (202,103,1,0,b'','teleport')],
            [(220,20,20),(0,100,0),(80,80,80)])

    def test_read_only_analysis(self):
        paths = sorted(p for p in self.root.rglob('*') if p.is_file())
        before = {p: sha_file(p) for p in paths}
        report = analyze(self.map, Selection((100,200,100,200),(5,6)), self.source, self.target)
        self.assertFalse(report['readyToImport'])
        self.assertEqual(report['region']['counts']['tiles'], 2)
        self.assertEqual(report['region']['counts']['nestedItems'], 1)
        self.assertEqual(report['region']['counts']['textItems'], 1)
        self.assertEqual(report['region']['counts']['npc'], 1)
        self.assertTrue(report['region']['houses'][0]['partial'])
        self.assertEqual(report['region']['houses'][0]['totalTiles'], 4)
        self.assertNotIn('owner', report['region']['houses'][0]['metadata'])
        self.assertEqual(report['region']['towns'][0]['name'], 'Town')
        self.assertEqual(report['region']['quests'][0]['uid'], 55000)
        self.assertTrue(all(r['classification']=='EXTERNAL' for r in report['region']['teleports']))
        statuses = {r['serverId']: r['status'] for r in report['assets']}
        self.assertEqual(statuses, {100:'EXACT_MATCH',101:'EQUIVALENT_REMAP',102:'ID_CONFLICT',
                                    103:'MISSING_DEPENDENCY',104:'EQUIVALENT_REMAP'})
        self.assertEqual(before, {p: sha_file(p) for p in sorted(q for q in self.root.rglob('*') if q.is_file())})

    def test_floor_range_and_internal_link(self):
        report = scan(self.map, Selection((100,200,101,200),(5,6,7)))
        self.assertEqual(report['counts']['tiles'], 4)
        self.assertEqual(report['selection']['tilesPerFloor'], {5:1,6:2,7:1})
        self.assertFalse(report['houses'][0]['partial'])
        self.assertEqual({r['classification'] for r in report['teleports']}, {'INTERNAL_PRESENT','EXTERNAL'})
        disjoint = scan(self.map, Selection((100,200,101,200),(5,7)))
        self.assertEqual(disjoint['counts']['tiles'], 2)

    def test_source_preview(self):
        paths = sorted(p for p in self.root.rglob('*') if p.is_file())
        before = {p:sha_file(p) for p in paths}
        report = preview(self.map, Selection((100,200,101,201),(6,)), self.source)
        self.assertFalse(report['readyToImport'])
        self.assertEqual(report['visibleTiles'],2)
        self.assertEqual(report['floorBounds'],[100,200,101,200])
        self.assertEqual(report['towns'][0]['name'],'Town')
        self.assertEqual(report['missingServerIds'],[])
        im = Image.open(io.BytesIO(base64.b64decode(report['pngBase64'])))
        self.assertEqual(im.size,(32,32))
        # Top teleport art and ground use the source catalogue, not target IDs.
        self.assertEqual(im.getpixel((8,8)),(220,20,20,255))
        self.assertEqual(im.getpixel((24,8)),(0,100,0,255))
        self.assertEqual(im.getpixel((24,24)),(26,30,34,255))
        bad = preview(self.map, Selection((100,200,100,200),(8,)), self.source)
        self.assertEqual(bad['missingServerIds'],[999])
        self.assertEqual(bad['warningTiles'],1)
        self.assertEqual(before,{p:sha_file(p) for p in sorted(q for q in self.root.rglob('*') if q.is_file())})
        with self.assertRaisesRegex(ValueError,'one floor'):
            preview(self.map,Selection((100,200,101,201),(5,6)),self.source)
        with self.assertRaisesRegex(ValueError,'64 x 64'):
            preview(self.map,Selection((0,0,64,1),(6,)),self.source)

    def test_smart_copy_package(self):
        selection=Selection((100,200,101,200),(5,7))
        files=sorted(p for p in self.root.rglob('*') if p.is_file())
        before={p:sha_file(p) for p in files}
        package=build_package(self.map,selection,self.source)
        self.assertEqual(package,build_package(self.map,selection,self.source))
        p=package['payload']
        self.assertEqual(p['selection']['anchor'],[100,200,5])
        self.assertEqual([r['offset'] for r in p['sourceTiles']],[[0,0,0],[0,0,2]])
        self.assertEqual(p['sourceTiles'][0]['sourceTile'][3][1][2]['6'],
                         'Đảo hóa thạch\nXin chào!'.encode().hex())
        self.assertEqual(p['sourceTiles'][0]['sourceTile'][3][2][3][0][1],103)
        self.assertEqual(p['pendingMetadata']['quests'][0]['uid'],55000)
        self.assertEqual(p['pendingMetadata']['npc'][0]['name'],'Nurse')
        self.assertTrue(p['pendingMetadata']['houses'][0]['partial'])
        self.assertNotIn('owner',p['pendingMetadata']['houses'][0]['metadata'])
        self.assertFalse(p['readyToImport'])
        self.assertEqual(p['policy']['requestedLayers'],{
            'ground':True,'objects':True,'collision':True,'floorchange':True,
            'protectionZone':True,'arenaZone':True,'npc':True,'houseTown':False,
            'questMetadata':True,'pokemonSpawn':False,'teleport':False})
        # Disabled House/Town stays visible as source evidence, not an
        # instruction to silently drop or activate metadata.
        self.assertTrue(p['pendingMetadata']['houses'])
        self.assertTrue(p['pendingMetadata']['quests'])
        self.assertEqual(p['policy']['activation'],'NONE')
        self.assertFalse(p['policy']['requestedLayers']['pokemonSpawn'])
        self.assertFalse(p['policy']['requestedLayers']['teleport'])
        self.assertEqual(verify_package(package)['unresolvedAssets'],1)
        self.assertEqual(before,{p:sha_file(p) for p in files})
        self.assertEqual(files,sorted(p for p in self.root.rglob('*') if p.is_file()))
        # Disabled teleport links remain inert source evidence; Pokémon actor
        # metadata is not included even where that actor falls in the selection.
        complete=build_package(self.map,Selection((100,200,101,200),(5,6,7)),self.source)
        self.assertEqual(complete['payload']['excludedCounts'],{'pokemonSpawnActors':1,'teleportLinks':2})
        self.assertNotIn('Pikachu',compact(complete))
        self.assertEqual(complete['payload']['pendingMetadata']['teleportEvidence'][0]['classification'],'INTERNAL_PRESENT')
        self.assertEqual(complete['payload']['pendingMetadata']['teleportEvidence'][1]['classification'],'EXTERNAL')

    def test_package_validation(self):
        package=build_package(self.map,Selection((100,200,101,200),(5,7)),self.source)
        path=self.root/'region.json'
        path.write_text(compact(package),encoding='utf-8')
        self.assertEqual(read_package(path)['sha256'],package['sha256'])
        tampered=copy.deepcopy(package)
        tampered['payload']['sourceTiles'][0]['offset'][0]=1
        with self.assertRaisesRegex(ValueError,'checksum'):
            verify_package(tampered)
        for edit in (
            lambda p:p['sourceTiles'][0].update(offset=[0,0,1]),
            lambda p:p['sourceTiles'].append(copy.deepcopy(p['sourceTiles'][0])),
            lambda p:p['assets'][0].update(occurrences=123),
            lambda p:p.update(readyToImport=True),
            lambda p:p['sourceTiles'][0].update(sourceTile=['opaque-tile',5,'',[]]),
        ):
            invalid=copy.deepcopy(package)
            edit(invalid['payload'])
            invalid['sha256']=digest(invalid['payload'])
            with self.assertRaises(ValueError):
                verify_package(invalid)
        path.write_text('{"phase":"one","phase":"two"}',encoding='utf-8')
        with self.assertRaisesRegex(ValueError,'Duplicate JSON'):
            read_package(path)

    def test_package_cli_and_empty_or_opaque(self):
        script=Path(__file__).resolve().parents[1]/'tools'/'smart-region-scan.py'
        result=subprocess.run([sys.executable,'-B',str(script),'--package','--map',str(self.map),
            '--source-profile',str(self.source),'--rect','100','200','101','200',
            '--floors','5','7'],capture_output=True,text=True,check=True)
        package=json.loads(result.stdout)
        self.assertEqual(package['phase'],'smart-copy-package')
        path=self.root/'clipboard.json'
        path.write_text(result.stdout,encoding='utf-8')
        checked=subprocess.run([sys.executable,'-B',str(script),'--verify-package',str(path)],
                               capture_output=True,text=True,check=True)
        self.assertFalse(json.loads(checked.stdout)['readyToImport'])
        with self.assertRaisesRegex(ValueError,'no tiles'):
            build_package(self.map,Selection((0,0,1,1),(5,)),self.source)
        opaque=self.root/'opaque.otbm'
        opaque.write_bytes(b'OTBM'+node(b'\x00',[node(b'\x02',[
            area(5,[tile(0,0,[item(100,b'\x99')])])])]))
        with self.assertRaisesRegex(ValueError,'Opaque'):
            build_package(opaque,Selection((100,200,100,200),(5,)),self.source)

    def make_paste_target(self):
        root=self.root/'destination'
        root.mkdir()
        path=root/'target.otbm'
        metadata=b'\x02'+string(11,'spawn.xml')
        def at(x,y,z,tiles):
            return node(b'\x04'+struct.pack('<HHB',x,y,z),tiles)
        uid=b'\x05'+struct.pack('<H',55000)
        path.write_bytes(b'OTBM'+node(b'\x00',[node(metadata,[
            at(300,400,3,[tile(0,0,[item(100)])]),
            at(300,400,4,[tile(1,0,[item(100)])]),
            at(900,900,7,[tile(0,0,[item(100,uid)])]),
        ])]))
        path.with_name('spawn.xml').write_text(
            '<spawns><spawn centerx="299" centery="400" centerz="3" radius="2">'
            '<npc name="TargetNPC" x="1" y="0" z="3"/></spawn></spawns>',encoding='utf-8')
        return path

    def test_paste_plan_overlap_ids_and_gaps(self):
        dest=self.make_paste_target()
        package=build_package(self.map,Selection((100,200,101,200),(5,7)),self.source)
        before={p:sha_file(p) for p in self.root.rglob('*') if p.is_file()}
        plan=plan_paste(package,self.map,self.source,dest,self.target,(300,400,3))
        self.assertFalse(plan['readyToImport'])
        self.assertEqual(plan['status'],'BLOCKED')
        self.assertEqual(plan['placement']['delta'],[200,200,-2])
        self.assertEqual(plan['placement']['floors'],[3,5])
        self.assertEqual(plan['placement']['selectedTiles'],2)
        self.assertEqual(plan['placement']['occupiedTiles'],1)
        self.assertEqual(plan['placement']['unoccupiedTilePositions'],1)
        self.assertEqual(plan['destinationAudit']['actorOverlaps']['count'],1)
        self.assertEqual(plan['destinationAudit']['spawnEnvelopeWarnings']['count'],1)
        self.assertEqual(plan['destinationAudit']['globalIdCollisionEvidence']['samples'][0]['position'],(900,900,7))
        self.assertIn('SOURCE_METADATA_ID_CONFLICT',plan['blockers'])
        self.assertEqual(plan['assetSummary'],{'EXACT_MATCH':1,'EQUIVALENT_REMAP':1,'ID_CONFLICT':1,'MISSING_DEPENDENCY':1})
        self.assertEqual(plan['unresolvedAssets'],2)
        self.assertEqual(plan['assetCandidates']['samples'][1]['preferredCandidate']['serverId'],201)
        self.assertEqual(plan['assetCandidates']['samples'][2]['preferredCandidate'],None)
        self.assertEqual(plan['planSha256'],digest({k:v for k,v in plan.items() if k!='planSha256'}))
        self.assertEqual(plan,plan_paste(package,self.map,self.source,dest,self.target,(300,400,3)))
        self.assertEqual(before,{p:sha_file(p) for p in self.root.rglob('*') if p.is_file()})

    def test_paste_plan_teleports_empty_and_bounds(self):
        dest=self.make_paste_target()
        package=build_package(self.map,Selection((100,200,101,200),(5,6,7)),self.source)
        plan=plan_paste(package,self.map,self.source,dest,self.target,(500,600,10))
        self.assertEqual(plan['placement']['occupiedTiles'],0)
        self.assertEqual(plan['placement']['unoccupiedTilePositions'],4)
        links=plan['teleportPreview']['samples']
        self.assertEqual(links[0]['candidateInternalLink'],(500,600,12))
        self.assertIsNone(links[1]['candidateInternalLink'])
        self.assertTrue(all(r['activation']=='DISABLED_PENDING_POLICY' for r in links))
        self.assertIn('PASTE_TRANSACTION_NOT_IMPLEMENTED',plan['blockers'])
        for anchor in ((65535,600,10),(500,600,14),(-1,0,0)):
            with self.subTest(anchor=anchor),self.assertRaisesRegex(ValueError,'bounds|anchor'):
                plan_paste(package,self.map,self.source,dest,self.target,anchor)

    def test_paste_plan_rejects_rehashed_or_stale_package(self):
        dest=self.make_paste_target()
        package=build_package(self.map,Selection((100,200,101,200),(5,7)),self.source)
        fake=copy.deepcopy(package)
        fake['payload']['pendingMetadata']['npc'][0]['name']='OtherNPC'
        fake['sha256']=digest(fake['payload'])
        with self.assertRaisesRegex(ValueError,'no longer matches'):
            plan_paste(fake,self.map,self.source,dest,self.target,(300,400,3))
        spawn=self.map.with_name('spawn.xml')
        spawn.write_text(spawn.read_text().replace('Nurse','Changed'),encoding='utf-8')
        with self.assertRaisesRegex(ValueError,'no longer matches'):
            plan_paste(package,self.map,self.source,dest,self.target,(300,400,3))

    def test_paste_plan_cli(self):
        dest=self.make_paste_target()
        package=build_package(self.map,Selection((100,200,101,200),(5,7)),self.source)
        path=self.root/'region.json'
        path.write_text(compact(package),encoding='utf-8')
        script=Path(__file__).resolve().parents[1]/'tools'/'smart-region-scan.py'
        result=subprocess.run([sys.executable,'-B',str(script),'--plan-paste',str(path),
            '--map',str(self.map),'--source-profile',str(self.source),'--target-map',str(dest),
            '--target-profile',str(self.target),'--anchor','300','400','3'],
            capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(result.stdout)['phase'],'read-only-paste-plan')

    def geometry_fixture(self):
        source_dir=self.root/'geometry-source'
        dest_dir=self.root/'geometry-target'
        scratch=self.root/'scratch'
        for p in (source_dir,dest_dir,scratch):
            p.mkdir()
        source=source_dir/'source.otbm'
        dest=dest_dir/'target.otbm'
        prof=write_profile(self.root/'geometry-catalogue',[
            (100,100,1,0,b'\0\x64\0','ground'),
            (254,101,2,0,b'','wall')],[(0,100,0),(80,80,80)])
        # A legacy ground has both OTB group 1 and DAT ground attribute.
        otb=prof.parent/'items.otb'
        def otb_row(sid,cid,group):
            props=struct.pack('<BHH',16,2,sid)+struct.pack('<BHH',17,2,cid)
            return node(bytes([group])+struct.pack('<I',0)+props)
        otb.write_bytes(b'\0'*4+node(b'\0',[otb_row(100,100,1),otb_row(254,101,0)]))
        header=b'\0'+struct.pack('<IHHII',2,1024,1024,2,22)
        def at(x,y,z,tiles):
            return node(b'\x04'+struct.pack('<HHB',x,y,z),tiles)
        source.write_bytes(b'OTBM'+node(header,[node(b'\x02',[
            at(100,200,5,[tile(0,0,[item(100),item(254)])]),
            at(100,200,7,[tile(1,0,[item(100)])])])]))
        town=node(b'\x0d'+struct.pack('<I',9)+struct.pack('<H',4)+b'Town'+struct.pack('<HHB',900,900,7))
        dest.write_bytes(b'\0'*4+node(header,[node(b'\x02'+string(11,'spawn.xml'),[
            at(900,900,7,[tile(0,0,[item(100)])]),node(b'\x0c',[town])])]))
        dest.with_name('spawn.xml').write_text('<spawns/>',encoding='utf-8')
        package=build_package(source,Selection((100,200,101,200),(5,7)),prof)
        anchor=(300,400,3)
        plan=plan_paste(package,source,prof,dest,prof,anchor)
        return source,dest,prof,scratch,package,anchor,plan

    def test_geometry_transaction_and_restored_copy(self):
        source,dest,prof,scratch,package,anchor,plan=self.geometry_fixture()
        before={p:sha_file(p) for p in self.root.rglob('*') if p.is_file()}
        args=(package,source,prof,dest,prof,anchor,scratch,plan['planSha256'])
        with self.assertRaisesRegex(ValueError,'confirmation'):
            commit_geometry(*args)
        receipt=commit_geometry(*args,confirm_geometry_only=True)
        tx=Path(receipt['directory'])
        self.assertEqual(receipt['addedTiles'],2)
        self.assertFalse(receipt['readyToActivate'])
        self.assertEqual((tx/'backup'/dest.name).read_bytes(),dest.read_bytes())
        self.assertEqual((tx/'candidate'/'spawn.xml').read_bytes(),dest.with_name('spawn.xml').read_bytes())
        original=dest.read_bytes()
        candidate=(tx/'candidate'/dest.name).read_bytes()
        _,insertion=legacy_layout(original)
        self.assertEqual(candidate[:insertion]+candidate[insertion+len(candidate)-len(original):],original)
        rows={key:value for kind,key,value in records(tx/'candidate'/dest.name) if kind=='tile'}
        self.assertEqual(set(rows),{'900,900,7','300,400,3','301,400,5'})
        self.assertEqual(rows['300,400,3'][3][1][1],254)
        restored=rollback_geometry(tx,scratch)
        restored_dir=Path(restored['directory'])
        disk=json.loads((restored_dir/'rollback.json').read_text(encoding='utf-8'))
        self.assertEqual(disk,{k:v for k,v in restored.items() if k!='directory'})
        self.assertEqual(restored['sha256'],digest({k:v for k,v in disk.items() if k!='sha256'}))
        # Exercise the actual CLI contract required by the native editor,
        # not a mocked receipt that might accidentally include extra fields.
        cli=Path(__file__).resolve().parents[1]/'tools/smart-region-scan.py'
        proc=subprocess.run([sys.executable,'-B',str(cli),'--restore-geometry',str(tx),'--scratch-root',str(scratch)],capture_output=True,text=True,check=True)
        cli_receipt=json.loads(proc.stdout)
        cli_dir=Path(cli_receipt['directory'])
        self.assertEqual(json.loads((cli_dir/'rollback.json').read_text(encoding='utf-8')),
                         {k:v for k,v in cli_receipt.items() if k!='directory'})
        self.assertEqual(cli_receipt['sha256'],restored['sha256'])
        self.assertEqual((cli_dir/'restored'/dest.name).read_bytes(),original)
        self.assertEqual((restored_dir/'restored'/dest.name).read_bytes(),original)
        self.assertEqual((restored_dir/'restored'/'spawn.xml').read_bytes(),dest.with_name('spawn.xml').read_bytes())
        self.assertEqual((tx/'candidate'/dest.name).read_bytes(),candidate)
        self.assertEqual(before,{p:sha_file(p) for p in before})
        self.assertFalse(any(p.name.startswith('.bbtk-region-') for p in scratch.iterdir()))
        # Tampering must be rejected by hash before attempting to parse
        # the deliberately invalid OTBM or creating any restored output.
        existing=set(scratch.iterdir())
        (tx/'backup'/dest.name).write_bytes(b'tampered')
        with self.assertRaisesRegex(ValueError,'changed'):
            rollback_geometry(tx,scratch)
        self.assertEqual(set(scratch.iterdir()),existing)
        (tx/'backup'/dest.name).write_bytes(original)
        (tx/'candidate'/'spawn.xml').unlink()
        with self.assertRaisesRegex(ValueError,'changed'):
            rollback_geometry(tx,scratch)
        self.assertEqual(set(scratch.iterdir()),existing)

    def test_geometry_rejects_stale_overlap_cross_profile_and_protected_root(self):
        source,dest,prof,scratch,package,anchor,plan=self.geometry_fixture()
        def run(p=plan,xy=anchor,out=scratch,target_profile=prof):
            return commit_geometry(package,source,prof,dest,target_profile,xy,out,p['planSha256'],
                                   confirm_geometry_only=True)
        with self.assertRaisesRegex(ValueError,'stale'):
            run({'planSha256':'0'*64})
        overlap=(900,900,7)
        blocked=plan_paste(package,source,prof,dest,prof,overlap)
        with self.assertRaisesRegex(ValueError,'Blocked'):
            run(blocked,overlap)
        with self.assertRaisesRegex(ValueError,'Scratch root'):
            run(out=dest.parent)
        different=write_profile(self.root/'different-geometry',[
            (100,100,1,0,b'\0\x64\0','ground'),(254,101,2,0,b'','wall')],
            [(0,100,0),(80,80,80)])
        # Copy OTB so item fingerprints match, but change otherwise-unused
        # SPR signature: same pixels are not identical profile bytes.
        (different.parent/'items.otb').write_bytes((prof.parent/'items.otb').read_bytes())
        spr=different.parent/'client.spr'
        spr.write_bytes(b'\x01'+spr.read_bytes()[1:])
        cross=plan_paste(package,source,prof,dest,different,anchor)
        with self.assertRaisesRegex(ValueError,'identical'):
            run(cross,target_profile=different)
        self.assertEqual(list(scratch.iterdir()),[])

    def test_geometry_rollback_on_staging_error(self):
        source,dest,prof,scratch,package,anchor,plan=self.geometry_fixture()
        before={p:sha_file(p) for p in self.root.rglob('*') if p.is_file()}
        with patch('map_sync.region_transaction.map_inventory',side_effect=OSError('injected validation failure')):
            with self.assertRaisesRegex(OSError,'injected'):
                commit_geometry(package,source,prof,dest,prof,anchor,scratch,plan['planSha256'],
                                confirm_geometry_only=True)
        self.assertEqual(list(scratch.iterdir()),[])
        self.assertEqual(before,{p:sha_file(p) for p in self.root.rglob('*') if p.is_file()})

    def make_remap_profile(self,root,*,ambiguous=False,wall_flags=1,wall_xml=None):
        # Source ground SID100/CID100/sprite1 -> target SID300/CID101/sprite2.
        # Source wall SID254/CID101/sprite2 -> target SID301/CID102/sprite1.
        # Old source SID100 already means something else in target.
        rows=[(100,100,3,0,b'','other'),(300,101,2,0,b'\0\x64\0','ground'),
              (301,102,1,wall_flags,b'','wall')]
        if ambiguous:
            rows.append((302,103,1,wall_flags,b'','wall'))
        prof=write_profile(root,rows,[(80,80,80),(0,100,0),(220,20,20)])
        otb=prof.parent/'items.otb'
        def otb_row(sid,cid,group,flags):
            props=struct.pack('<BHH',16,2,sid)+struct.pack('<BHH',17,2,cid)
            return node(bytes([group])+struct.pack('<I',flags)+props)
        otb.write_bytes(b'\0'*4+node(b'\0',[otb_row(r[0],r[1],1 if r[0]==300 else 0,r[3]) for r in rows]))
        if wall_xml is not None:
            xml=prof.parent/'items.xml'
            xml.write_text(xml.read_text(encoding='utf-8').replace('<item id="301" name="wall"/>',wall_xml),encoding='utf-8')
        return prof

    def test_cross_profile_geometry_remap_and_rollback(self):
        source,dest,prof,scratch,package,anchor,_=self.geometry_fixture()
        target=self.make_remap_profile(self.root/'cross-catalogue',wall_flags=0)
        # Target's existing tile uses SID100 for a different object. Its
        # raw bytes must remain intact; only inserted tile stacks are remapped.
        plan=plan_paste(package,source,prof,dest,target,anchor)
        self.assertEqual(plan['assetSummary'],{'EQUIVALENT_REMAP':2})
        before={p:sha_file(p) for p in self.root.rglob('*') if p.is_file()}
        args=(package,source,prof,dest,target,anchor,scratch,plan['planSha256'])
        with self.assertRaisesRegex(ValueError,'explicit opt-in'):
            commit_geometry(*args,confirm_geometry_only=True)
        receipt=commit_geometry(*args,confirm_geometry_only=True,allow_equivalent_remap=True)
        self.assertFalse(receipt['readyToActivate'])
        self.assertEqual(receipt['assetPolicy'],'REUSE_EXISTING_STATIC')
        mapping=receipt['assetMapping']
        self.assertEqual([(r['sourceServerId'],r['targetServerId']) for r in mapping],[(100,300),(254,301)])
        self.assertEqual(mapping[0]['sourceSpriteIds'],[1])
        self.assertEqual(mapping[0]['targetSpriteIds'],[2])
        self.assertEqual(mapping[0]['targetClientId'],101)
        self.assertEqual(receipt['assetMappingSha256'],digest(mapping))
        tx=Path(receipt['directory'])
        rows={key:value for kind,key,value in records(tx/'candidate'/dest.name) if kind=='tile'}
        self.assertEqual([i[1] for i in rows['300,400,3'][3]],[300,301])
        self.assertEqual([i[1] for i in rows['301,400,5'][3]],[300])
        self.assertEqual([i[1] for i in rows['900,900,7'][3]],[100])
        self.assertEqual(set(rows),{'300,400,3','301,400,5','900,900,7'})
        restored=rollback_geometry(tx,scratch)
        self.assertEqual((Path(restored['directory'])/'restored'/dest.name).read_bytes(),dest.read_bytes())
        self.assertEqual(before,{p:sha_file(p) for p in before})
        repeat=commit_geometry(*args,confirm_geometry_only=True,allow_equivalent_remap=True)
        self.assertEqual(repeat['assetMapping'],mapping)
        self.assertEqual(repeat['candidateFiles'],receipt['candidateFiles'])

    def test_cross_profile_rejects_ambiguity_and_semantic_difference(self):
        source,dest,prof,scratch,package,anchor,_=self.geometry_fixture()
        for name,options in [('ambiguous',{'ambiguous':True,'wall_flags':0}),
                             ('collision',{'wall_flags':1}),
                             ('reference',{'wall_flags':0,'wall_xml':'<item id="301" name="wall"><attribute key="transformto" value="100"/></item>'})]:
            target=self.make_remap_profile(self.root/name,**options)
            plan=plan_paste(package,source,prof,dest,target,anchor)
            with self.subTest(name=name),self.assertRaisesRegex(ValueError,'Blocked'):
                commit_geometry(package,source,prof,dest,target,anchor,scratch,plan['planSha256'],
                                confirm_geometry_only=True,allow_equivalent_remap=True)
        self.assertEqual(list(scratch.iterdir()),[])

    def test_cross_profile_rejects_identical_dynamic_metadata(self):
        source,dest,prof,scratch,package,anchor,_=self.geometry_fixture()
        target=self.make_remap_profile(self.root/'dynamic',wall_flags=0,
            wall_xml='<item id="301" name="wall"><attribute key="transformto" value="100"/></item>')
        xml=prof.parent/'items.xml'
        xml.write_text(xml.read_text(encoding='utf-8').replace('<item id="254" name="wall"/>',
            '<item id="254" name="wall"><attribute key="transformto" value="100"/></item>'),encoding='utf-8')
        package=build_package(source,Selection((100,200,101,200),(5,7)),prof)
        plan=plan_paste(package,source,prof,dest,target,anchor)
        self.assertEqual(plan['unresolvedAssets'],0)
        with self.assertRaisesRegex(ValueError,'unsupported behavior or references'):
            commit_geometry(package,source,prof,dest,target,anchor,scratch,plan['planSha256'],
                            confirm_geometry_only=True,allow_equivalent_remap=True)
        self.assertEqual(list(scratch.iterdir()),[])

    def asset_sync_fixture(self,*,reuse_sprite=False):
        source,dest,prof,scratch,package,anchor,_=self.geometry_fixture()
        # Target has equivalent ground (new SID/CID), but its SID254 is
        # unrelated to the source wall. Reserve another SID via XML only.
        colors=[(220,20,20),(0,100,0)]
        if reuse_sprite:
            colors.append((80,80,80))  # existing unreferenced sprite
        target=write_profile(self.root/'asset-target',[
            (100,100,1,0,b'','old target object'),
            (300,101,2,0,b'\0\x64\0','ground'),
            (254,102,1,0,b'','other target wall')],colors)
        otb=target.parent/'items.otb'
        def otb_row(sid,cid,group):
            props=struct.pack('<BHH',16,2,sid)+struct.pack('<BHH',17,2,cid)
            return node(bytes([group])+struct.pack('<I',0)+props)
        otb.write_bytes(b'\0'*4+node(b'\0',[otb_row(100,100,0),otb_row(300,101,1),otb_row(254,102,0)]))
        xp=target.parent/'items.xml'
        xp.write_bytes(xp.read_bytes().replace(b'</items>',b'<item id="600" name="reserved"/><!-- keep me --></items>'))
        # Other categories follow the item section. The writer must leave
        # their header counts and exact bytes alone (item-only validation).
        dp=target.parent/'client.dat'
        raw=bytearray(dp.read_bytes())
        struct.pack_into('<H',raw,6,1)
        tail=b'\xff'+bytes([1,1,1,1,1,1,1])+struct.pack('<H',1)
        dp.write_bytes(bytes(raw)+tail)
        return source,dest,prof,target,scratch,package,anchor,tail

    def test_asset_sync_append_and_remap(self):
        source,dest,prof,target,scratch,package,anchor,tail=self.asset_sync_fixture()
        before={p:sha_file(p) for p in self.root.rglob('*') if p.is_file()}
        args=(package,source,prof,dest,target)
        plan=plan_asset_sync(*args)
        self.assertEqual(plan,plan_asset_sync(*args))
        self.assertEqual(plan['newItems'],1)
        self.assertEqual(plan['newSprites'],1)
        self.assertEqual(plan['reusedItems'],1)
        self.assertEqual([(r['sourceServerId'],r['targetServerId']) for r in plan['assetMapping']],[(100,300),(254,601)])
        self.assertFalse(plan['readyToActivate'])
        self.assertEqual(list(scratch.iterdir()),[])
        with self.assertRaisesRegex(ValueError,'confirmation'):
            stage_asset_sync(*args,scratch,plan['planSha256'])
        with self.assertRaisesRegex(ValueError,'stale'):
            stage_asset_sync(*args,scratch,'0'*64,confirm_asset_sync=True)
        self.assertEqual(list(scratch.iterdir()),[])
        receipt=stage_asset_sync(*args,scratch,plan['planSha256'],confirm_asset_sync=True)
        tx=Path(receipt['directory'])
        new=tx/'candidate'/'profile.json'
        old=Catalogue(profile(target))
        cat=Catalogue(profile(new))
        self.assertEqual(cat.fingerprint(601)['fingerprint'],Catalogue(profile(prof)).fingerprint(254)['fingerprint'])
        self.assertEqual(cat.items[254],old.items[254])
        self.assertEqual(cat.dat[102],old.dat[102])
        self.assertEqual(cat.count,3)
        self.assertTrue((new.parent/'client.dat').read_bytes().endswith(tail))
        self.assertEqual((new.parent/'client.dat').read_bytes()[6:12],(target.parent/'client.dat').read_bytes()[6:12])
        self.assertIn(b'<!-- keep me -->',(new.parent/'items.xml').read_bytes())
        self.assertEqual(Catalogue(profile(tx/'backup'/'profile.json')).hashes,old.hashes)
        self.assertEqual(before,{p:sha_file(p) for p in before})
        self.assertFalse(any(p.suffix=='.otbm' for p in tx.rglob('*')))
        # Replanning against the extended candidate adds nothing.
        repeat=plan_asset_sync(package,source,prof,dest,new)
        self.assertEqual(repeat['newItems'],0)
        self.assertEqual(repeat['newSprites'],0)
        self.assertEqual([(r['sourceServerId'],r['targetServerId']) for r in repeat['assetMapping']],[(100,300),(254,601)])
        # Independent existing remap transaction can use the extended
        # catalogue to make a separate disposable map candidate.
        plan2=plan_paste(package,source,prof,dest,new,anchor)
        self.assertEqual(plan2['unresolvedAssets'],0)
        # The new profile is an input: keep map staging in a sibling
        # scratch root, never an ancestor of the candidate asset catalogue.
        map_scratch=self.root/'map-scratch'
        map_scratch.mkdir()
        staged=commit_geometry(package,source,prof,dest,new,anchor,map_scratch,plan2['planSha256'],
                               confirm_geometry_only=True,allow_equivalent_remap=True)
        rows={key:value for kind,key,value in records(Path(staged['directory'])/'candidate'/dest.name) if kind=='tile'}
        self.assertEqual([i[1] for i in rows['300,400,3'][3]],[300,601])
        self.assertEqual([i[1] for i in rows['900,900,7'][3]],[100])
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_asset_sync_reuses_unreferenced_sprite(self):
        source,dest,prof,target,scratch,package,anchor,_=self.asset_sync_fixture(reuse_sprite=True)
        args=(package,source,prof,dest,target)
        plan=plan_asset_sync(*args)
        self.assertEqual(plan['newItems'],1)
        self.assertEqual(plan['newSprites'],0)
        receipt=stage_asset_sync(*args,scratch,plan['planSha256'],confirm_asset_sync=True)
        world=Path(receipt['directory'])/'candidate'
        self.assertEqual((world/'client.spr').read_bytes(),(target.parent/'client.spr').read_bytes())
        self.assertEqual(plan['assetMapping'][1]['targetSpriteIds'],[3])

    def test_asset_sync_rejects_unsafe_and_failed_staging(self):
        source,dest,prof,target,scratch,package,anchor,_=self.asset_sync_fixture()
        args=(package,source,prof,dest,target)
        plan=plan_asset_sync(*args)
        before={p:sha_file(p) for p in self.root.rglob('*') if p.is_file()}
        with patch('map_sync.region_asset_sync.verify_candidate',side_effect=OSError('injected asset validation failure')):
            with self.assertRaisesRegex(OSError,'injected'):
                stage_asset_sync(*args,scratch,plan['planSha256'],confirm_asset_sync=True)
        self.assertEqual(list(scratch.iterdir()),[])
        self.assertEqual(before,{p:sha_file(p) for p in before})
        with self.assertRaisesRegex(ValueError,'Scratch root'):
            stage_asset_sync(*args,target.parent,plan['planSha256'],confirm_asset_sync=True)
        xml=prof.parent/'items.xml'
        xml.write_text(xml.read_text(encoding='utf-8').replace('<item id="254" name="wall"/>',
            '<item id="254" name="wall"><attribute key="transformto" value="100"/></item>'),encoding='utf-8')
        package=build_package(source,Selection((100,200,101,200),(5,7)),prof)
        with self.assertRaisesRegex(ValueError,'unsupported behavior'):
            plan_asset_sync(package,source,prof,dest,target)
        self.assertEqual(list(scratch.iterdir()),[])

    def test_asset_sync_cli(self):
        source,dest,prof,target,scratch,package,anchor,_=self.asset_sync_fixture()
        path=self.root/'asset-package.json'
        path.write_text(compact(package),encoding='utf-8')
        cli=Path(__file__).resolve().parents[1]/'tools'/'smart-region-assets.py'
        cmd=[sys.executable,'-B',str(cli),'--package',str(path),'--map',str(source),
             '--source-profile',str(prof),'--target-map',str(dest),'--target-profile',str(target)]
        plan=json.loads(subprocess.run(cmd+['--plan'],capture_output=True,text=True,check=True).stdout)
        result=json.loads(subprocess.run(cmd+['--stage','--scratch-root',str(scratch),
            '--expected-plan-sha',plan['planSha256'],'--confirm-asset-sync'],
            capture_output=True,text=True,check=True).stdout)
        self.assertEqual(result['phase'],'disposable-asset-candidate')
        self.assertFalse(result['readyToActivate'])

    def metadata_fixture(self,*,partial=False,external=False,duplicate_door=False,npc_conflict=False):
        source,dest,prof,scratch,_,anchor,_=self.geometry_fixture()
        header=b'\0'+struct.pack('<IHHII',2,1024,1024,2,22)
        def at(x,y,z,tiles):
            return node(b'\x04'+struct.pack('<HHB',x,y,z),tiles)
        def town(tid,name,pos):
            raw=name.encode('utf-8')
            return node(b'\x0d'+struct.pack('<IH',tid,len(raw))+raw+struct.pack('<HHB',*pos))
        door=b'\x0e\x01'
        metadata=b'\x02'+string(11,'spawn.xml')+string(13,'houses.xml')
        source.write_bytes(b'OTBM'+node(header,[node(metadata,[
            at(100,200,5,[tile(0,0,[item(100),item(254,door)],8)]),
            at(100,200,7,[tile(1,0,[item(100),item(254,b'\x0e'+bytes([1 if duplicate_door else 2]))],8)]),
            node(b'\x0c',[town(9,'Đảo mới',(900,900,7) if external else (101,200,7))])])]))
        source.with_name('houses.xml').write_text('<houses><house houseid="8" name="Nhà mới" townid="9" rent="500" entryx="100" entryy="200" entryz="5" owner="PRIVATE_OWNER"/></houses>',encoding='utf-8')
        source.with_name('spawn.xml').write_text('<spawns><spawn centerx="100" centery="200" centerz="5" radius="2"><npc name="Mark" x="0" y="0" z="5"/>'+('<npc name="Fake" x="0" y="0" z="5"/>' if npc_conflict else '')+'<monster name="PrivatePokemon" x="1" y="0" z="5"/></spawn></spawns>',encoding='utf-8')
        dest.write_bytes(b'\0'*4+node(header,[node(metadata,[
            at(900,900,7,[tile(0,0,[item(100)],8)]),
            node(b'\x0c',[town(9,'Existing Town',(900,900,7))])])]))
        dest.with_name('houses.xml').write_text('<houses><house houseid="8" name="Existing" townid="9"/><house houseid="12" name="Reserved" townid="9"/></houses>',encoding='utf-8')
        package=build_package(source,Selection((100,200,101,200),(5,) if partial else (5,7)),prof)
        return source,dest,prof,scratch,package,anchor

    def test_metadata_id_remap_and_translated_anchors(self):
        source,dest,prof,scratch,package,anchor=self.metadata_fixture()
        before={p:sha_file(p) for p in self.root.rglob('*') if p.is_file()}
        report=plan_metadata(package,source,prof,dest,prof,anchor)
        self.assertEqual(report,plan_metadata(package,source,prof,dest,prof,anchor))
        self.assertFalse(report['readyToImport'])
        self.assertEqual(report['counts'],{'houses':1,'towns':1,'npc':1,'doors':2,'orphanDoors':0})
        house,town,npc=report['houses'][0],report['towns'][0],report['npc'][0]
        self.assertEqual((house['sourceHouseId'],house['targetHouseId']),(8,13))
        self.assertEqual((town['sourceTownId'],town['targetTownId']),(9,10))
        self.assertEqual(house['targetTownId'],10)
        self.assertEqual(house['targetEntry'],[300,400,3])
        self.assertEqual(town['targetTemple'],[301,400,5])
        self.assertEqual(house['targetFloors'],[3,5])
        self.assertEqual([d['targetDoorId'] for d in house['doors']],[1,2])
        self.assertEqual(house['doors'][1]['targetPosition'],[301,400,5])
        self.assertEqual(house['status'],'PENDING_REVIEW')
        self.assertEqual(npc['serviceHint']['service'],'shop')
        self.assertEqual(npc['activation'],'NONE')
        self.assertEqual(npc['targetPosition'],[300,400,3])
        self.assertNotIn('PRIVATE_OWNER',compact(report))
        self.assertNotIn('PrivatePokemon',compact(report))
        self.assertEqual(report['metadataPlanSha256'],digest({k:v for k,v in report.items() if k!='metadataPlanSha256'}))
        self.assertEqual(before,{p:sha_file(p) for p in before})
        self.assertEqual(list(scratch.iterdir()),[])

    def test_metadata_partial_house_external_temple_and_duplicate_door(self):
        for options,code in [({'partial':True},'PARTIAL_HOUSE'),({'external':True},'HOUSE_TOWN_REQUIRES_REVIEW'),
                             ({'duplicate_door':True},'HOUSE_DOOR_CONFLICT')]:
            with self.subTest(options=options),tempfile.TemporaryDirectory() as folder:
                old=self.root
                try:
                    self.root=Path(folder)
                    source,dest,prof,scratch,package,anchor=self.metadata_fixture(**options)
                    report=plan_metadata(package,source,prof,dest,prof,anchor)
                    self.assertIn(code,report['houses'][0]['blockers'])
                    self.assertEqual(report['houses'][0]['status'],'BLOCKED')
                    if options.get('external'):
                        self.assertIsNone(report['towns'][0]['targetTemple'])
                finally:
                    self.root=old

    def test_metadata_npc_conflict_and_stale_source(self):
        source,dest,prof,scratch,package,anchor=self.metadata_fixture(npc_conflict=True)
        report=plan_metadata(package,source,prof,dest,prof,anchor)
        self.assertTrue(all(n['activation']=='NONE' and 'SOURCE_ACTOR_POSITION_CONFLICT' in n['blockers']
                            for n in report['npc']))
        self.assertIsNone(report['npc'][1]['serviceHint'])
        xp=source.with_name('houses.xml')
        xp.write_text(xp.read_text(encoding='utf-8').replace('500','600'),encoding='utf-8')
        with self.assertRaisesRegex(ValueError,'no longer matches'):
            plan_metadata(package,source,prof,dest,prof,anchor)
        self.assertEqual(list(scratch.iterdir()),[])

    def test_metadata_allocator_and_cli(self):
        self.assertEqual(allocate_ids({2,3,5},{2,4},'House'),{2:6,3:3,5:5})
        with self.assertRaisesRegex(ValueError,'exhausted'):
            allocate_ids({2**32-1},{2**32-1},'House')
        source,dest,prof,scratch,package,anchor=self.metadata_fixture()
        path=self.root/'metadata-package.json'
        path.write_text(compact(package),encoding='utf-8')
        script=Path(__file__).resolve().parents[1]/'tools'/'smart-region-scan.py'
        output=subprocess.run([sys.executable,'-B',str(script),'--plan-metadata',str(path),
            '--map',str(source),'--source-profile',str(prof),'--target-map',str(dest),
            '--target-profile',str(prof),'--anchor','300','400','3'],capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(output.stdout)['phase'],'read-only-metadata-plan')

    def test_house_town_stage_and_rollback(self):
        source,dest,prof,scratch,package,anchor=self.metadata_fixture()
        # Reserve a Town ID by an orphan target house reference. The
        # imported town must not accidentally resolve that old reference.
        house=dest.with_name('houses.xml')
        house.write_text(house.read_text(encoding='utf-8').replace('</houses>',
            '<house houseid="15" townid="10" name="Orphan"/><!-- unchanged --></houses>'),encoding='utf-8')
        report=plan_metadata(package,source,prof,dest,prof,anchor)
        self.assertEqual(report['towns'][0]['targetTownId'],11)
        self.assertEqual(report['houses'][0]['targetHouseId'],16)
        before={p:sha_file(p) for p in self.root.rglob('*') if p.is_file()}
        args=(package,source,prof,dest,prof,anchor,scratch,report['metadataPlanSha256'])
        with self.assertRaisesRegex(ValueError,'confirmation'):
            stage_house_town(*args)
        receipt=stage_house_town(*args,confirm_house_town_only=True)
        self.assertFalse(receipt['readyToActivate'])
        self.assertEqual(receipt['transactionKind'],'HOUSE_TOWN')
        self.assertEqual((receipt['addedTiles'],receipt['addedHouses'],receipt['addedTowns']),(2,1,1))
        self.assertEqual(receipt['pendingNpc'][0]['name'],'Mark')
        self.assertEqual(receipt['pendingNpc'][0]['activation'],'NONE')
        tx=Path(receipt['directory'])
        world=tx/'candidate'
        rows={key:value for kind,key,value in records(world/dest.name) if kind=='tile'}
        self.assertEqual(set(rows),{'900,900,7','300,400,3','301,400,5'})
        self.assertEqual(rows['900,900,7'][1],8)
        self.assertEqual(rows['300,400,3'][1],16)
        self.assertEqual(rows['301,400,5'][1],16)
        self.assertEqual(rows['300,400,3'][3][1][2],{'14':'01'})
        self.assertEqual(rows['301,400,5'][3][1][2],{'14':'02'})
        towns={key:value for kind,key,value in records(world/dest.name) if kind=='town'}
        self.assertEqual(set(towns),{'9','11'})
        self.assertEqual(towns['11']['name'],'Đảo mới')
        self.assertEqual([towns['11'][k] for k in ('x','y','z')],[301,400,5])
        houses={r.attrib['houseid']:r.attrib for r in xml(world/'houses.xml')}
        self.assertEqual(houses['16'],{'houseid':'16','name':'Nhà mới','townid':'11','rent':'500',
                                      'entryx':'300','entryy':'400','entryz':'3'})
        self.assertIn(b'<!-- unchanged -->',(world/'houses.xml').read_bytes())
        self.assertNotIn(b'PRIVATE_OWNER',(world/'houses.xml').read_bytes())
        self.assertEqual((world/'spawn.xml').read_bytes(),dest.with_name('spawn.xml').read_bytes())
        self.assertEqual((tx/'backup'/'houses.xml').read_bytes(),house.read_bytes())
        restored=rollback_geometry(tx,scratch)
        restored_dir=Path(restored['directory'])/'restored'
        disk=json.loads((restored_dir.parent/'rollback.json').read_text(encoding='utf-8'))
        self.assertEqual(disk,{k:v for k,v in restored.items() if k!='directory'})
        self.assertEqual(disk['sha256'],digest({k:v for k,v in disk.items() if k!='sha256'}))
        self.assertEqual((restored_dir/dest.name).read_bytes(),dest.read_bytes())
        self.assertEqual((restored_dir/'houses.xml').read_bytes(),house.read_bytes())
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_house_town_rejects_partial_and_stale(self):
        source,dest,prof,scratch,package,anchor=self.metadata_fixture(partial=True)
        report=plan_metadata(package,source,prof,dest,prof,anchor)
        args=(package,source,prof,dest,prof,anchor,scratch,report['metadataPlanSha256'])
        with self.assertRaisesRegex(ValueError,'Blocked House/Town metadata'):
            stage_house_town(*args,confirm_house_town_only=True)
        with self.assertRaisesRegex(ValueError,'stale'):
            stage_house_town(*args[:-1],'0'*64,confirm_house_town_only=True)
        self.assertEqual(list(scratch.iterdir()),[])

    def test_house_town_stage_failure_cleans_scratch(self):
        source,dest,prof,scratch,package,anchor=self.metadata_fixture()
        report=plan_metadata(package,source,prof,dest,prof,anchor)
        before={p:sha_file(p) for p in self.root.rglob('*') if p.is_file()}
        with patch('map_sync.region_house_transaction.map_inventory',side_effect=OSError('injected map validation error')):
            with self.assertRaisesRegex(OSError,'injected'):
                stage_house_town(package,source,prof,dest,prof,anchor,scratch,report['metadataPlanSha256'],
                                 confirm_house_town_only=True)
        self.assertEqual(list(scratch.iterdir()),[])
        self.assertEqual(before,{p:sha_file(p) for p in before})

    def test_house_town_cli(self):
        source,dest,prof,scratch,package,anchor=self.metadata_fixture()
        report=plan_metadata(package,source,prof,dest,prof,anchor)
        path=self.root/'house-package.json'
        path.write_text(compact(package),encoding='utf-8')
        script=Path(__file__).resolve().parents[1]/'tools'/'smart-region-scan.py'
        result=subprocess.run([sys.executable,'-B',str(script),'--stage-house-town',str(path),
            '--map',str(source),'--source-profile',str(prof),'--target-map',str(dest),
            '--target-profile',str(prof),'--anchor','300','400','3','--scratch-root',str(scratch),
            '--expected-metadata-sha',report['metadataPlanSha256'],'--confirm-house-town-only'],
            capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(result.stdout)['transactionKind'],'HOUSE_TOWN')

    def quest_reference_fixture(self):
        source,dest,prof,scratch,_,anchor,_=self.geometry_fixture()
        header=b'\0'+struct.pack('<IHHII',2,1024,1024,2,22)
        uid=b'\x05'+struct.pack('<H',55000)
        aid=b'\x04'+struct.pack('<H',20)
        def at(x,y,z,tiles):
            return node(b'\x04'+struct.pack('<HHB',x,y,z),tiles)
        # Include a second occurrence of the same UID outside selection,
        # plus a nested reference. No numeric ID gets automatically assigned.
        source.write_bytes(b'OTBM'+node(header,[node(b'\x02',[
            at(100,200,5,[tile(0,0,[item(100),item(254,aid+uid,[item(254,aid)])])]),
            at(900,900,7,[tile(0,0,[item(100),item(254,uid)])])])]))
        dest.write_bytes(b'OTBM'+node(header,[node(b'\x02',[
            at(900,900,7,[tile(0,0,[item(100),item(254,uid),item(254,aid)])])])]))
        sr=self.root/'reference-source'; tr=self.root/'reference-target'
        for folder in (sr,tr):
            (folder/'data/actions/scripts/quest').mkdir(parents=True)
            (folder/'data/XML').mkdir()
        (sr/'data/actions/actions.xml').write_text(
            '<actions><action uniqueid="55000" event="script" value="quest/demo.lua"/>'
            '<action fromaid="20" toaid="22" script="../outside.lua"/></actions>',encoding='utf-8')
        (sr/'data/actions/scripts/quest/demo.lua').write_text(
            'doPlayerSetStorageValue(cid, 50005, 2)\n-- PRIVATE_SCRIPT_TEXT',encoding='utf-8')
        (sr/'data/XML/quests.xml').write_text(
            '<quests><quest name="Danger Room"><mission name="Thử thách" storageid="50005" startvalue="1" endvalue="2">'
            '<missionstate id="1" description="Vào phòng"/><missionstate id="2" description="Hoàn thành"/>'
            '</mission><mission name="Numeric only" storageid="55000" startvalue="0" endvalue="1"/></quest></quests>',encoding='utf-8')
        (tr/'data/actions/actions.xml').write_text(
            '<actions><action fromuid="54990" touid="55010" script="existing.lua"/>'
            '<action actionid="20;21" script="existing.lua"/></actions>',encoding='utf-8')
        package=build_package(source,Selection((100,200,100,200),(5,)),prof)
        return source,dest,prof,scratch,package,anchor,sr,tr

    def test_quest_reference_full_collisions_and_journal_evidence(self):
        source,dest,prof,scratch,p,anchor,sr,tr=self.quest_reference_fixture()
        before={path:sha_file(path) for path in self.root.rglob('*') if path.is_file()}
        args=(p,source,prof,dest,prof,anchor)
        report=quest_reference(*args,source_root=sr,target_root=tr)
        self.assertEqual(report,quest_reference(*args,source_root=sr,target_root=tr))
        self.assertEqual(report['counts']['references'],2)
        self.assertFalse(report['readyToImport'])
        row,nested=report['references']
        self.assertEqual(row['candidatePosition'],[300,400,3])
        self.assertEqual(row['sourceUid'],55000)
        self.assertEqual(row['sourceOccurrences']['UID']['count'],2)
        self.assertEqual(row['targetCollisions']['UID']['count'],1)
        self.assertEqual(row['targetCollisions']['UID']['samples'][0]['position'],[900,900,7])
        self.assertEqual(row['targetActions']['count'],2)
        self.assertEqual(row['sourceActions']['count'],2)
        self.assertIn('BBTK_EXISTING_ONE_TIME_UID',row['blockers'])
        self.assertIn('DUPLICATE_SOURCE_UID',row['blockers'])
        self.assertEqual([m['association'] for m in row['questJournal']['samples']],
                         ['LEXICAL_SCRIPT_HINT','NUMERIC_MATCH_ONLY'])
        self.assertEqual(row['questJournal']['samples'][0]['states'][0]['description'],'Vào phòng')
        self.assertEqual(row['sourceActions']['samples'][1]['handler']['status'],'UNSUPPORTED_SCRIPT_PATH')
        self.assertEqual(nested['slot'],[1,0])
        self.assertIsNone(row['rewards'])
        self.assertIsNone(row['conditions'])
        self.assertEqual(row['activation'],'NONE')
        self.assertNotIn('PRIVATE_SCRIPT_TEXT',compact(report))
        self.assertEqual(report['referenceSha256'],digest({k:v for k,v in report.items() if k!='referenceSha256'}))
        self.assertEqual(before,{path:sha_file(path) for path in before})
        self.assertEqual(list(scratch.iterdir()),[])

    def test_quest_reference_missing_registry_and_stable_id(self):
        source,dest,prof,scratch,p,anchor,sr,tr=self.quest_reference_fixture()
        one=quest_reference(p,source,prof,dest,prof,anchor)
        two=quest_reference(p,source,prof,dest,prof,(500,600,8))
        self.assertEqual([r['referenceId'] for r in one['references']],
                         [r['referenceId'] for r in two['references']])
        self.assertIn('SOURCE_REGISTRY_UNAVAILABLE',one['references'][0]['blockers'])
        self.assertIn('TARGET_RESERVATIONS_INCOMPLETE',one['references'][0]['blockers'])
        (sr/'data/actions/actions.xml').write_text('<!DOCTYPE actions><actions/>',encoding='utf-8')
        with self.assertRaisesRegex(ValueError,'DTD'):
            quest_reference(p,source,prof,dest,prof,anchor,source_root=sr)
        self.assertEqual(list(scratch.iterdir()),[])

    def test_quest_reference_cli(self):
        source,dest,prof,scratch,p,anchor,sr,tr=self.quest_reference_fixture()
        path=self.root/'quest-reference-package.json'
        path.write_text(compact(p),encoding='utf-8')
        script=Path(__file__).resolve().parents[1]/'tools'/'smart-region-scan.py'
        output=subprocess.run([sys.executable,'-B',str(script),'--quest-reference',str(path),
            '--map',str(source),'--source-profile',str(prof),'--target-map',str(dest),
            '--target-profile',str(prof),'--anchor','300','400','3','--source-root',str(sr),
            '--target-root',str(tr)],capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(output.stdout)['phase'],'quest-reference-library')

    def test_invalid_selection(self):
        for rect, floors in [((2,1,1,2),(5,)),((0,0,65535,65535),(5,)),((0,0,1,1),(16,)),
                             ((0,0,1,1),(5,5)),((0,0,1,1),())]:
            with self.subTest(rect=rect, floors=floors), self.assertRaises(ValueError):
                Selection(rect,floors)

    def test_ambiguous_matches_and_new_asset(self):
        another = write_profile(self.root/'ambiguous', [
            (200,100,1,0,b'','sign'),(201,101,1,0,b'','sign')],
            [(220,20,20)])
        rows, _ = compare(Catalogue(profile(self.source)), Catalogue(profile(another)), {101:1,100:1})
        self.assertEqual([r['status'] for r in rows], ['MISSING_ASSET','AMBIGUOUS_MATCH'])

    def test_bad_profile_and_truncated_sprite(self):
        p = self.root/'bad.json'
        p.write_text('{"format":"unknown"}')
        with self.assertRaisesRegex(ValueError, 'Unsupported profile'):
            profile(p)
        spr = self.source.parent/'client.spr'
        spr.write_bytes(spr.read_bytes()[:-1])
        catalogue = Catalogue(profile(self.source))
        with self.assertRaisesRegex(ValueError,'Truncated SPR'):
            catalogue.fingerprint(102)

    def test_missing_sidecar_fails_closed(self):
        self.map.with_name('spawn.xml').unlink()
        with self.assertRaisesRegex(ValueError,'Referenced sidecar is missing'):
            scan(self.map, Selection((100,200,100,200),(5,)))


if __name__ == '__main__':
    unittest.main()
