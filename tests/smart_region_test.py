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
