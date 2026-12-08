import hashlib
import json
from pathlib import Path
import sqlite3
import subprocess
import struct
import sys
import tempfile
import unittest
import os
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from map_sync.inventory import inventory, diff
from map_sync.otbm import records, sidecars
from map_sync.backup import backup, restore_copy
from map_sync.export_support import runtime_attributes, spawn_records, prepare_staging, StableNpcIds
from map_sync.export_support import preserve_actor_order
from map_sync.analyze import analyze
from map_sync.validate import validate
from map_sync.definitions import SourceDefinitions
from map_sync.bindings import check_bindings
from map_sync.reconcile import equivalence, metadata, runtime_projection
from map_sync.runtime_validation import validate_runtime, RuntimeTiles
from map_sync.build_test import copy_runtime, build_environment
from map_sync.restore_build import restore_build
from map_sync.ground_extension import additions, verify_runtime as verify_ground, overlay_footprints


def node(raw, children=()):
    return b'\xfe' + b''.join(b'\xfd' + bytes([b]) if b >= 253 else bytes([b]) for b in raw) + b''.join(children) + b'\xff'


def string_attr(tag, text):
    data = text.encode()
    return bytes([tag]) + struct.pack('<H', len(data)) + data


class MapSyncInventoryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.world = self.root / 'world'
        self.world.mkdir()
        self.map = self.world / 'example.otbm'
        self.make_map()
        self.make_spawns()

    def tearDown(self):
        self.temp.cleanup()

    def make_map(self, tiles=(0,), opaque=b''):
        tile_nodes = [node(bytes([5, x, 0, 9]) + struct.pack('<H', 1000) + opaque,
                           [node(bytes([6]) + struct.pack('<H', 1001) + bytes([5]) + struct.pack('<H', 55003))]) for x in tiles]
        area = node(bytes([4]) + struct.pack('<HHB', 100, 200, 7), tile_nodes)
        metadata = node(bytes([2]) + string_attr(1, 'Saved with RME') + string_attr(1, 'BBTK map')
                        + string_attr(11, 'creatures-v2.xml'), [area])
        self.map.write_bytes(b'\0\0\0\0' + node(bytes([0]) + struct.pack('<IHHII', 2, 2048, 2048, 3, 854), [metadata]))

    def make_spawns(self, name='Abra 40-50', respawn=45, radius=3):
        (self.world / 'creatures-v2.xml').write_text(f'<spawns><spawn centerx="100" centery="200" centerz="7" radius="{radius}"><monster name="{name}" x="0" y="0" z="7" spawntime="{respawn}" custom="keep"/></spawn></spawns>', encoding='utf8')

    def test_ground_extension_semantic_guard(self):
        self.make_map(tiles=())
        before, _ = self.snapshot('ground-empty')
        self.make_map(tiles=(0,))  # Fixture includes a UID child: never ordinary ground.
        tagged, _ = self.snapshot('ground-tagged')
        with self.assertRaisesRegex(ValueError, 'bare ground'):
            additions(before, tagged)
        def ground(xs):
            area=node(bytes([4])+struct.pack('<HHB',100,200,7),
                      [node(bytes([5,x,0,9])+struct.pack('<H',1000)) for x in xs])
            self.map.write_bytes(b'\0'*4+node(bytes([0])+struct.pack('<IHHII',2,2048,2048,3,854),
                [node(bytes([2])+string_attr(11,'creatures-v2.xml'),[area])]))
        ground([0]); a,_=self.snapshot('ground-before')
        ground([0,1]); b,_=self.snapshot('ground-after')
        self.assertEqual(additions(a,b),(1,2,{(101,200,7)}))
        self.assertGreater(equivalence(a,b,'ground-extension-v1')[1],1)
        with self.assertRaises(ValueError): equivalence(a,b)
        path=self.world/'creatures-v2.xml'; original=path.read_text(encoding='utf8')
        path.write_text(original.replace('x="0" y="0"','x="1" y="0"'),encoding='utf8')
        combined,_=self.snapshot('ground-plus-monster')
        self.assertGreater(equivalence(a,combined,'ground-and-monsters-v1')[1],1)
        for policy in ('ground-extension-v1','monster-placement-v1'):
            with self.assertRaises(ValueError): equivalence(a,combined,policy)
        path.write_text(original.replace('spawntime="45"','spawntime="46"'),encoding='utf8')
        bad,_=self.snapshot('ground-plus-timer')
        with self.assertRaises(ValueError): equivalence(a,bad,'ground-and-monsters-v1')
        path.write_text(original,encoding='utf8')
        ground([1]); removed,_=self.snapshot('ground-removed')
        with self.assertRaisesRegex(ValueError,'removed'): additions(a,removed)

    def test_ground_extension_runtime_collision_art_and_overlay_guards(self):
        import gzip,base64
        def pack(rows,flags=1):
            return dict(chunkSize=32,chunks={'0,0,7':base64.b64encode(gzip.compress(json.dumps(rows).encode())).decode()},
                        palette=[[['ground'],flags]],report={'tiles':len(rows)//2})
        old,new=pack([33,0]),pack([33,0,34,0])
        verify_ground(old,new,1,2,{(2,1,7)},[])
        for changed in (pack([34,0,35,0]),pack([33,0,34,0],0),pack([33,0,34,0],5)):
            with self.assertRaises(ValueError): verify_ground(old,changed,1,2,{(2,1,7)},[])
        with self.assertRaisesRegex(ValueError,'overlay'):
            verify_ground(old,new,1,2,{(2,1,7)},[[2,1,7,25]])
        with self.assertRaises(ValueError): verify_ground(old,new,1,2,{(3,1,7)},[])
        bad=pack([33,0]);bad['chunks']['00,0,7']=bad['chunks'].pop('0,0,7')
        with self.assertRaisesRegex(ValueError,'Noncanonical'): list(RuntimeTiles(bad).cells())

    def test_ground_extension_reads_campaign_search_and_shop_footprints(self):
        repository=Path(__file__).resolve().parents[1]
        rows=overlay_footprints(repository,{'npcs':[{'name':'Mark','x':100,'y':200,'z':7}]})
        self.assertIn([936,587,3,25],rows)
        self.assertIn([1060,899,5,25],rows)
        self.assertIn([100,200,7,7],rows)
        self.assertIn([100,200,6,7],rows)

    def test_ground_extension_rejects_changed_overlay_algorithm(self):
        source=Path(__file__).resolve().parents[1]
        repo=self.root/'changed-overlay';(repo/'src').mkdir(parents=True)
        for name in ('world.js','campaign.js','town-services.js'):
            (repo/'src'/name).write_text((source/'src'/name).read_text(encoding='utf8')+'\n// unreviewed change\n',encoding='utf8')
        with self.assertRaisesRegex(ValueError,'footprint review'):
            overlay_footprints(repo,{'npcs':[]})

    def snapshot(self, name):
        path = self.root / (name + '.sqlite')
        return path, inventory(self.map, path)

    def test_exported_actor_collision_catalog_and_inherited_defects(self):
        import base64, gzip
        def pack(actors, flags=1):
            return dict(chunkSize=32, chunks={'0,0,7': base64.b64encode(gzip.compress(b'[33,0,34,0]')).decode()},
                        palette=[[[], flags]], spawns=actors, npcs=[])
        a=dict(x=1,y=1,z=7,name='abra',sourceName='Abra 40-50')
        self.assertEqual(validate_runtime(pack([a]),pack([a]),['abra'])['status'],'PASS')
        inherited=validate_runtime(pack([a],0),pack([a],0),['abra'])
        self.assertEqual(inherited['counts'],{'WARNING':1})
        blocked=validate_runtime(pack([a]),pack([a],0),['abra'])
        self.assertEqual(blocked['counts'],{'BLOCKED':1})
        self.assertEqual(blocked['findings'][0]['code'],'RUNTIME_ACTOR_FOOT_TILE_BLOCKED')
        unknown=dict(a,name='new-species',sourceName='Unmapped species')
        report=validate_runtime(pack([a]),pack([unknown]),['abra'])
        self.assertEqual(report['findings'][0]['code'],'RUNTIME_SPECIES_ADAPTER_MISSING')
        new=dict(a,x=3)
        self.assertEqual(validate_runtime(pack([a]),pack([new]),['abra'])['findings'][0]['code'],'RUNTIME_ACTOR_TILE_MISSING')
        self.assertEqual(validate_runtime(pack([a]),pack([a]),['abra'],{'1,1,7':0})['status'],'WARNING')
        capped=validate_runtime(pack([]),pack([a,dict(a,x=2)]),[],limit=1)
        self.assertEqual(capped['counts'],{'BLOCKED':2})
        self.assertTrue(capped['detailTruncated'])
        self.assertEqual(capped['checkedActors'],2)
        overlap=pack([a]);overlap['npcs']=[dict(a,name='Nurse',sourceName='Nurse')]
        report=validate_runtime(pack([a]),overlap,['abra'])
        self.assertEqual(report['findings'][0]['code'],'RUNTIME_ACTOR_POSITION_DUPLICATE')

    def test_runtime_tiles_reject_malformed_palette_or_duplicate_cells(self):
        import base64, gzip
        for rows in (b'[33]', b'[33,0,33,0]', b'[1024,0]', b'[33,1]'):
            pack=dict(chunkSize=32,chunks={'0,0,7':base64.b64encode(gzip.compress(rows)).decode()},palette=[[[],1]])
            with self.assertRaises(ValueError):
                RuntimeTiles(pack).flags(1,1,7)

    def test_xml_reordering_preserves_gameplay_actor_priority(self):
        a = dict(id='original-1', sourceName='Abra 40-50', x=100, y=200, z=7)
        b = dict(id='original-2', sourceName='Abra 40-50', x=101, y=200, z=7)
        new = dict(id='new-id', sourceName='Abra 40-50', x=102, y=200, z=7)
        for kind in ('npc', 'monster'):
            self.assertEqual(preserve_actor_order([a, b], [b, new, a], kind), [a, b, new])
            self.assertEqual(preserve_actor_order([a, b], [new, b], kind), [b, new])
            with self.assertRaisesRegex(ValueError, 'Ambiguous'):
                preserve_actor_order([a], [a, a], kind)

    def test_lossless_editor_metadata_policy_preserves_every_other_field(self):
        before, _ = self.snapshot('lossless-before')
        raw = self.map.read_bytes().replace(string_attr(1, 'Saved with RME'), string_attr(1, 'Saved with DME'))
        self.map.write_bytes(raw)
        after, _ = self.snapshot('lossless-after')
        manifests, count = equivalence(before, after)
        self.assertGreater(count, 1)
        self.assertNotEqual(manifests[0]['files']['map'], manifests[1]['files']['map'])
        self.make_spawns(respawn=44)
        changed, _ = self.snapshot('lossless-changed-actor')
        with self.assertRaisesRegex(ValueError, 'Map object changed'):
            equivalence(before, changed)
        self.make_spawns()
        self.make_map(tiles=(0, 1))
        changed, _ = self.snapshot('lossless-added-tile')
        with self.assertRaisesRegex(ValueError, 'added/removed'):
            equivalence(before, changed)

    def test_lossless_policy_rejects_stale_inventory_and_unknown_metadata(self):
        before, _ = self.snapshot('lossless-stale')
        with sqlite3.connect(before) as db:
            db.execute("UPDATE objects SET payload='{}' WHERE kind='monster'")
        db.close()
        with self.assertRaisesRegex(ValueError, 'checksum'):
            equivalence(before, before)
        import base64
        enc = lambda raw: base64.b64encode(raw).decode('ascii')
        root = lambda children: [enc(b'\x00header'), [[enc(b'\x02' + string_attr(1, 'DME') + string_attr(11, 'spawn.xml')), children]]]
        empty = root([])
        self.assertEqual(metadata(empty), metadata(root([[enc(b'\x0f'), []], [enc(b'\x0c'), []]])))
        self.assertNotEqual(metadata(empty), metadata(root([[enc(b'\x0fextra'), []]])))
        self.assertNotEqual(metadata(empty), metadata(root([[enc(b'\x0f'), [[enc(b'unknown'), []]]]])))
        changed = [enc(b'\x00different-header'), empty[1]]
        self.assertNotEqual(metadata(empty), metadata(changed))

    def test_monster_placement_policy_preserves_definitions_and_parent(self):
        before, _ = self.snapshot('placement-before')
        path = self.world / 'creatures-v2.xml'
        text = path.read_text(encoding='utf8')
        path.write_text(text.replace('x="0" y="0"', 'x="1" y="0"'), encoding='utf8')
        after, _ = self.snapshot('placement-after')
        with self.assertRaises(ValueError):
            equivalence(before, after)  # Default policy remains lossless only.
        self.assertGreater(equivalence(before, after, 'monster-placement-v1')[1], 1)
        for index, (old, new) in enumerate([
                ('spawntime="45"', 'spawntime="46"'), ('custom="keep"', 'custom="lost"'),
                ('Abra 40-50', 'Abra 50-60'), ('radius="3"', 'radius="4"'),
                ('z="7" spawntime', 'z="6" spawntime'), ('<monster ', '<npc ')]):
            path.write_text(text.replace(old, new), encoding='utf8')
            changed, _ = self.snapshot('placement-protected-' + str(index))
            with self.assertRaises(ValueError):
                equivalence(before, changed, 'monster-placement-v1')
        path.write_text(text.replace('x="0" y="0"', 'x="4" y="0"'), encoding='utf8')
        outside, _ = self.snapshot('placement-outside')
        with self.assertRaisesRegex(ValueError, 'inside its existing spawn'):
            equivalence(before, outside, 'monster-placement-v1')

    def test_monster_placement_policy_blocks_terrain_counts_and_unknown_policy(self):
        before, _ = self.snapshot('placement-count-before')
        path = self.world / 'creatures-v2.xml'
        text = path.read_text(encoding='utf8')
        path.write_text(text.replace('</spawn>', '<monster name="Abra 40-50" x="1" y="0" z="7" spawntime="45" custom="keep"/></spawn>'), encoding='utf8')
        added, _ = self.snapshot('placement-added')
        with self.assertRaisesRegex(ValueError, 'counts changed'):
            equivalence(before, added, 'monster-placement-v1')
        path.write_text(text, encoding='utf8')
        self.make_map(tiles=(0, 1))
        terrain, _ = self.snapshot('placement-terrain')
        with self.assertRaises(ValueError):
            equivalence(before, terrain, 'monster-placement-v1')
        with self.assertRaisesRegex(ValueError, 'Unknown'):
            equivalence(before, before, 'allow-any-edit')

    def test_monster_placement_policy_does_not_hide_inventory_tampering(self):
        before, _ = self.snapshot('placement-tamper')
        with sqlite3.connect(before) as db:
            db.execute("UPDATE objects SET payload='{}' WHERE kind='monster'")
        db.close()
        with self.assertRaisesRegex(ValueError, 'checksum'):
            equivalence(before, before, 'monster-placement-v1')

    def test_runtime_projection_checks_new_provenance_instead_of_ignoring_it(self):
        original, _ = self.snapshot('projection')
        actor = dict(x=100, y=200, z=7, name='abra', sourceName='Abra 40-50', spawnOwner='100,200,7',
                     spawnCenter=[100, 200, 7], spawnRadius=3, spawnTimeSeconds=45, sourceLevelRange=[40, 50],
                     sourceAttributes={'name': 'Abra 40-50', 'x': '0', 'y': '0', 'z': '7', 'spawntime': '45', 'custom': 'keep'})
        pack = dict(npcs=[], spawns=[actor], scripts={'a.lua': 'print("test")\r\r\n'},
                    specials={'100,200,7': {'items': [{'sid': 1001, 'uid': 55003, 'nativeAttributes': {'5': struct.pack('<H', 55003).hex()}}]}})
        projected = runtime_projection(pack, original)
        self.assertEqual(projected['spawns'], [dict(x=100, y=200, z=7, name='abra', sourceName='Abra 40-50')])
        self.assertEqual(runtime_projection(pack, original, require_provenance=True), projected)
        with self.assertRaisesRegex(ValueError, 'missing source provenance'):
            runtime_projection(dict(pack, spawns=projected['spawns']), original, require_provenance=True)
        with self.assertRaisesRegex(ValueError, 'no source owner'):
            runtime_projection(dict(pack, spawns=[dict(actor,x=101)]), original, require_provenance=True)
        self.assertEqual(projected['specials']['100,200,7']['items'][0], {'sid': 1001, 'uid': 55003})
        for key, value in [('spawnOwner', '101,200,7'), ('spawnRadius', 4), ('spawnTimeSeconds', 44), ('sourceLevelRange', [1, 99])]:
            changed = dict(pack, spawns=[dict(actor, **{key: value})])
            with self.assertRaisesRegex(ValueError, 'source|map|owner'):
                runtime_projection(changed, original)
        pack['specials']['100,200,7']['items'][0]['nativeAttributes'] = {'5': '0000'}
        with self.assertRaisesRegex(ValueError, 'attributes disagree'):
            runtime_projection(pack, original)

    def test_build_copy_uses_only_tracked_current_public_inputs(self):
        repo, destination = self.root / 'repo', self.root / 'isolated'
        repo.mkdir()
        subprocess.run(['git', 'init', '-q', str(repo)], check=True)
        (repo / 'code.js').write_text('old', encoding='utf8')
        (repo / 'assets/world-parts').mkdir(parents=True)
        (repo / 'assets/world-parts/part').write_text('old pack', encoding='utf8')
        subprocess.run(['git', '-C', str(repo), 'add', '.'], check=True)
        (repo / 'code.js').write_text('current modification', encoding='utf8')
        (repo / 'private-save.json').write_text('never copy', encoding='utf8')
        hashes = copy_runtime(repo, destination)
        self.assertEqual((destination / 'code.js').read_text(encoding='utf8'), 'current modification')
        self.assertEqual(set(hashes), {'code.js'})
        self.assertFalse((destination / 'private-save.json').exists())
        self.assertFalse((destination / 'assets/world-parts').exists())
        with self.assertRaises(FileExistsError):
            copy_runtime(repo, destination)

    def test_build_cache_reuse_does_not_share_runtime_or_mutate_environment(self):
        original={'BBTK_TEST_TAG':'kept'}
        first=build_environment(self.root/'candidate-one',original)
        second=build_environment(self.root/'candidate-two',original)
        self.assertEqual(first['npm_config_cache'],second['npm_config_cache'])
        self.assertEqual(first['PLAYWRIGHT_BROWSERS_PATH'],second['PLAYWRIGHT_BROWSERS_PATH'])
        self.assertEqual(first['PLAYWRIGHT_SKIP_BROWSER_GC'],'1')
        self.assertEqual(original,{'BBTK_TEST_TAG':'kept'})
        custom=build_environment(self.root/'candidate-three',{'PLAYWRIGHT_BROWSERS_PATH':'0'})
        self.assertEqual(custom['PLAYWRIGHT_BROWSERS_PATH'],'0')

    def test_build_cache_cannot_write_original_source_or_editable_world(self):
        protected=self.root/'original'
        with self.assertRaisesRegex(ValueError,'protected'):
            build_environment(self.root/'candidate',{'PLAYWRIGHT_BROWSERS_PATH':str(protected/'browser')},[protected])
        cache=self.root/'.bbtk-map-sync-cache'
        with self.assertRaisesRegex(ValueError,'protected'):
            build_environment(self.root/'candidate',{},[cache])

    def build_fixture(self):
        build = self.root / 'build'
        artifact = build / 'runtime/dist'
        artifact.mkdir(parents=True)
        files = {'index.html': '<html>game</html>', 'sw.js': 'offline'}
        for name, text in files.items():
            (artifact / name).write_text(text, encoding='utf8')
        receipt = dict(schema=1, status='PASS', existingRuntimeWritten=False, originalSourceWritten=False,
                       checks=[dict(label=label, exitCode=0) for label in ('npm-test', 'npm-test-browser', 'production-build')],
                       artifactFiles={name: hashlib.sha256(text.encode()).hexdigest() for name, text in files.items()})
        (build / 'build-test.json').write_text(json.dumps(receipt), encoding='utf8')
        return build, receipt

    def test_build_recovery_checks_hashes_and_never_replaces_existing_runtime(self):
        build, receipt = self.build_fixture()
        destination = self.root / 'recovered'
        result = restore_build(build, destination, self.root / 'original')
        self.assertEqual(result['status'], 'PASS')
        self.assertEqual((destination / 'index.html').read_text(encoding='utf8'), '<html>game</html>')
        with self.assertRaises(ValueError):
            restore_build(build, destination, self.root / 'original')
        (build / 'runtime/dist/index.html').write_text('tampered', encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'checksum'):
            restore_build(build, self.root / 'rejected', self.root / 'original')
        self.assertFalse((self.root / 'rejected').exists())

    def test_build_recovery_rejects_incomplete_failed_and_aliased_receipts(self):
        build, receipt = self.build_fixture()
        destination = self.root / 'not-created'
        marker = build / 'INCOMPLETE.txt'
        marker.write_text('running', encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            restore_build(build, destination, self.root / 'original')
        marker.unlink()
        for name in ('../outside', 'C:/outside', 'sub\\file', 'sub//file', './sw.js', 'SW.js'):
            changed = dict(receipt, artifactFiles={**receipt['artifactFiles'], name: 'a' * 64})
            (build / 'build-test.json').write_text(json.dumps(changed), encoding='utf8')
            with self.assertRaisesRegex(ValueError, 'Unsafe'):
                restore_build(build, destination, self.root / 'original')
        changed = dict(receipt, checks=[dict(label='npm-test', exitCode=1)])
        (build / 'build-test.json').write_text(json.dumps(changed), encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'receipt'):
            restore_build(build, destination, self.root / 'original')
        self.assertFalse(destination.exists())

    @unittest.skipUnless(os.name == 'nt', 'Windows worker/job-object cancellation')
    def test_force_killed_build_worker_does_not_leave_a_browser_child(self):
        import ctypes
        from ctypes import wintypes
        child = "import os,time;print(os.getpid(),flush=True);time.sleep(60)"
        script = ('import sys;sys.path.insert(0,' + repr(str(Path(__file__).resolve().parents[1] / 'tools')) + ');'
                  'from map_sync import process_guard;process_guard.install();'
                  'process_guard.run([sys.executable,"-c",' + repr(child) + '],".",sys.stdout)')
        worker = subprocess.Popen([sys.executable, '-c', script], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        api = ctypes.WinDLL('kernel32', use_last_error=True)
        api.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
        api.OpenProcess.restype = wintypes.HANDLE
        api.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
        api.CloseHandle.argtypes = [wintypes.HANDLE]
        handle = None
        try:
            line = worker.stdout.readline().strip()
            self.assertTrue(line.isdigit(), 'Guard worker failed to launch child')
            handle = api.OpenProcess(0x00100000, False, int(line))
            self.assertTrue(handle, 'Expected live test child')
            worker.kill()  # Same force-exit path as QProcess cancellation timeout.
            worker.communicate(timeout=5)
            self.assertEqual(api.WaitForSingleObject(handle, 5000), 0, 'Cancelled worker left a running child')
        finally:
            if worker.poll() is None:
                worker.kill()
            worker.communicate(timeout=5)
            if handle:
                api.CloseHandle(handle)

    def test_validation_distinguishes_inherited_from_new_defects(self):
        before, _ = self.snapshot('before-validation')
        # An unchanged legacy defect is visible, not silently forgiven or
        # incorrectly attributed to the user's edit.
        self.make_spawns(radius=0)
        path = self.world / 'creatures-v2.xml'
        path.write_text(path.read_text().replace('x="0"', 'x="3"'), encoding='utf8')
        after, _ = self.snapshot('after-validation')
        result = validate(before, after)
        self.assertEqual(result['status'], 'BLOCKED')
        self.assertEqual({r['code'] for r in result['findings']}, {'ACTOR_TILE_MISSING', 'ACTOR_OUTSIDE_PARENT'})
        same = validate(after, after)
        self.assertEqual(same['status'], 'WARNING')
        self.assertTrue(all(r['severity'] == 'WARNING' and r['provenance'] == 'baseline' for r in same['findings']))
        self.assertEqual(validate(after, before)['status'], 'PASS')
        self.assertEqual(validate(after, before)['resolvedBaselineFindings'], 2)

    def test_validation_uid_duplicates_removal_and_opaque_attributes(self):
        before, _ = self.snapshot('before-uid')
        self.make_map(tiles=(0, 1))
        duplicate, _ = self.snapshot('duplicate-uid')
        result = validate(before, duplicate)
        self.assertEqual(result['counts'], {'BLOCKED': 1})
        self.assertEqual(result['findings'][0]['code'], 'DUPLICATE_UID')
        self.assertEqual(len(result['findings'][0]['placements']), 2)
        self.make_map(tiles=())
        missing, _ = self.snapshot('missing-uid')
        self.assertIn('UID_REMOVED_REQUIRES_REVIEW', {r['code'] for r in validate(before, missing)['findings']})
        self.make_map(opaque=b'\x63\x01')
        opaque, _ = self.snapshot('opaque-validation')
        self.assertIn('UNSUPPORTED_TILE_PAYLOAD', {r['code'] for r in validate(before, opaque)['findings']})
        capped = validate(before, missing, limit=1)
        self.assertEqual(len(capped['findings']), 1)
        self.assertTrue(capped['detailTruncated'])

    def test_validation_teleport_destination_and_nested_uid(self):
        before, _ = self.snapshot('before-teleport')
        attrs = {'8': struct.pack('<HHB', 101, 200, 7).hex(), '5': struct.pack('<H', 55003).hex()}
        def edited_tile():
            db = sqlite3.connect(before)
            value = ['tile', None, {}, [['item', 1000, {}, []], ['item', 1001, attrs, []]]]
            db.execute("UPDATE objects SET payload=? WHERE kind='tile'", (json.dumps(value),))
            db.commit(); db.close()
        edited_tile()
        report = validate(before, before)
        self.assertEqual(report['findings'][0]['code'], 'TELEPORT_DESTINATION_MISSING')
        self.assertEqual(report['findings'][0]['destination'], [101, 200, 7])
        self.assertEqual(report['findings'][0]['severity'], 'WARNING')
        attrs['8'] = struct.pack('<HHB', 100, 200, 7).hex()
        edited_tile()
        self.assertEqual(validate(before, before)['status'], 'PASS')

    def make_definition_source(self):
        source = self.root / 'original-definitions'
        (source / 'data/monster/level').mkdir(parents=True)
        (source / 'data/npc').mkdir()
        (source / 'data/monster/monsters.xml').write_text('<monsters><monster name="Abra 40-50" file="level/abra.xml"/></monsters>', encoding='utf8')
        (source / 'data/monster/level/abra.xml').write_text('<monster name="Abra"><look type="123"/></monster>', encoding='utf8')
        (source / 'data/npc/Nurse.xml').write_text('<npc name="Nurse Joy"><look type="957"/></npc>', encoding='utf8')
        return source

    def test_source_definitions_use_exact_registry_and_npc_filename_alias(self):
        source = self.make_definition_source()
        before, _ = self.snapshot('definitions-before')
        result = validate(before, before, original_source=source)
        self.assertEqual(result['status'], 'PASS')
        self.assertEqual(result['sourceDefinitions']['checkedNames'], 1)
        self.assertIn('data/monster/level/abra.xml', result['sourceDefinitions']['files'])
        catalog = SourceDefinitions(source)
        self.assertIsNone(catalog.check('npc', 'nUrSe'))
        self.assertIsNone(catalog.check('npc', 'Nurse Joy'))
        self.assertEqual(catalog.check('monster', 'Abra'), 'SOURCE_MONSTER_NOT_REGISTERED')
        self.make_spawns(name='Missing Monster 20-30')
        after, _ = self.snapshot('definitions-after')
        introduced = validate(before, after, original_source=source)
        self.assertEqual(introduced['status'], 'BLOCKED')
        self.assertEqual(introduced['findings'][0]['sourceName'], 'Missing Monster 20-30')
        self.assertEqual(validate(after, after, original_source=source)['findings'][0]['provenance'], 'baseline')

    def test_source_definition_files_root_paths_and_read_only_hashes(self):
        source = self.make_definition_source()
        before, _ = self.snapshot('source-defects')
        definition = source / 'data/monster/level/abra.xml'
        definition.write_text('<npc name="Wrong type"/>', encoding='utf8')
        result = validate(before, before, original_source=source)
        self.assertEqual(result['findings'][0]['code'], 'SOURCE_DEFINITION_WRONG_ROOT')
        definition.unlink()
        self.assertEqual(validate(before, before, original_source=source)['findings'][0]['code'], 'SOURCE_DEFINITION_FILE_MISSING')
        registry = source / 'data/monster/monsters.xml'
        registry.write_text('<monsters><monster name="Abra 40-50" file="../../../outside.xml"/></monsters>', encoding='utf8')
        original_hash = hashlib.sha256(registry.read_bytes()).hexdigest()
        self.assertEqual(validate(before, before, original_source=source)['findings'][0]['code'], 'SOURCE_DEFINITION_UNSAFE_PATH')
        self.assertEqual(hashlib.sha256(registry.read_bytes()).hexdigest(), original_hash)
        unavailable = validate(before, before, original_source=self.root / 'no-source')
        self.assertEqual(unavailable['findings'][0]['provenance'], 'not-checked')
        self.assertFalse(unavailable['sourceDefinitions']['available'])

    def test_source_definition_race_is_blocked(self):
        source = self.make_definition_source()
        catalog = SourceDefinitions(source)
        self.assertIsNone(catalog.check('monster', 'Abra 40-50'))
        (source / 'data/monster/level/abra.xml').write_text('<monster name="changed"/>', encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'changed during validation'):
            catalog.verify()

    def make_runtime_bindings(self, fingerprint):
        repository = self.root / 'binding-repo'
        (repository / 'assets/map-chests-036').mkdir(parents=True)
        values = {'source-rules.json': {'source': {'data/world/poke.otbm': fingerprint}, 'tiles': {'100,200,7': 0}},
                  'depot-places-036.json': {'sourceMapSha256': fingerprint, 'depots': [{'pos': [100,200,7], 'sid': 2589}]},
                  'map-chests-036/chests.json': {'sourceMapSha256': fingerprint, 'containers': [{'pos': [100,200,7], 'sid': 1001}]},
                  'services.json': {'pcs': [{'id': 'pc-1', 'x':100, 'y':200, 'z':7}]}}
        for name, value in values.items():
            (repository / 'assets' / name).write_text(json.dumps(value), encoding='utf8')
        return repository

    def test_runtime_binding_guards_noop_rebase_and_protected_edits(self):
        before, manifest = self.snapshot('bindings-before')
        repository = self.make_runtime_bindings(manifest['files']['map']['sha256'])
        proof = {str(p): p.read_bytes() for p in repository.rglob('*.json')}
        self.assertEqual(check_bindings(before, before, repository)['status'], 'PASS')
        # Expanding elsewhere changes the file hash but preserves every bound
        # tile. Guards still need rebase; they are never removed or rewritten.
        self.make_map(tiles=(0, 1))
        expanded, _ = self.snapshot('bindings-expanded')
        result = check_bindings(before, expanded, repository)
        self.assertEqual(result['status'], 'WARNING')
        self.assertEqual(result['checkedAnchors'], 4)
        self.assertEqual({f['code'] for f in result['findings']}, {'BINDING_REBASE_REQUIRED'})
        self.make_map(tiles=(1,))
        removed, _ = self.snapshot('bindings-removed')
        result = check_bindings(before, removed, repository, limit=2)
        self.assertEqual(result['status'], 'BLOCKED')
        self.assertEqual(result['counts']['BLOCKED'], 4)
        self.assertTrue(result['detailTruncated'])
        self.assertFalse(result['runtimeWritten'])
        self.assertFalse(result['reconciled'])
        self.assertEqual({str(p): p.read_bytes() for p in repository.rglob('*.json')}, proof)

    def test_runtime_binding_stale_baseline_and_invalid_coordinates(self):
        before, _ = self.snapshot('stale-binding')
        repository = self.make_runtime_bindings('0' * 64)
        result = check_bindings(before, before, repository)
        self.assertEqual(result['status'], 'BLOCKED')
        self.assertEqual(result['counts']['BLOCKED'], 3)
        (repository / 'assets/services.json').write_text('{"pcs":[{"id":"pc-1","x":1,"y":2,"z":16}]}', encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'coordinate'):
            check_bindings(before, before, repository)

    def test_runtime_binding_finds_healer_manifest_map_and_spawn_proofs(self):
        before, manifest = self.snapshot('healer-binding')
        repository = self.make_runtime_bindings(manifest['files']['map']['sha256'])
        folder = repository / 'assets/source-movements-036'
        folder.mkdir()
        value = {'source': {'data/world/poke.otbm': {'sha256': manifest['files']['map']['sha256']},
                            'data/world/spawn.xml': {'sha256': manifest['files']['spawn']['sha256']}}}
        (folder / 'heal-repair-manifest.json').write_text(json.dumps(value), encoding='utf8')
        self.assertEqual(check_bindings(before, before, repository)['status'], 'PASS')
        self.make_spawns(respawn=120)
        after, _ = self.snapshot('healer-binding-after')
        result = check_bindings(before, after, repository)
        rows = [row for row in result['findings'] if row['source'].endswith('heal-repair-manifest.json')]
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['sourceKind'], 'spawn')
        self.assertEqual(rows[0]['code'], 'BINDING_REBASE_REQUIRED')
        self.assertEqual(result['checkedSourceProofs'], 5)

    def test_runtime_binding_rejects_new_monster_on_protected_service_tile(self):
        path = self.world / 'creatures-v2.xml'
        text = path.read_text(encoding='utf8')
        path.write_text(text.replace('x="0" y="0"', 'x="1" y="0"'), encoding='utf8')
        before, manifest = self.snapshot('bound-monster-before')
        repository = self.make_runtime_bindings(manifest['files']['map']['sha256'])
        path.write_text(text, encoding='utf8')
        after, _ = self.snapshot('bound-monster-after')
        result = check_bindings(before, after, repository)
        self.assertEqual(result['status'], 'BLOCKED')
        self.assertEqual(result['counts']['BLOCKED'], 4)
        self.assertEqual({row['code'] for row in result['findings']}, {'BOUND_TILE_NEW_MONSTER_REQUIRES_REVIEW'})
        self.assertEqual(check_bindings(after, after, repository)['status'], 'PASS')

    def test_runtime_binding_protects_restored_npc_fallback_square_and_proof(self):
        before, manifest = self.snapshot('restored-binding-before')
        repository = self.make_runtime_bindings(manifest['files']['map']['sha256'])
        restored = repository / 'assets/restored-npcs.json'
        restored.write_text('[{"id":"restored-test","x":104,"y":204,"z":7}]', encoding='utf8')
        result = check_bindings(before, before, repository)
        self.assertEqual(result['checkedAnchors'], 85)
        self.assertEqual(result['files']['assets/restored-npcs.json'], hashlib.sha256(restored.read_bytes()).hexdigest())
        path = self.world / 'creatures-v2.xml'
        text = path.read_text(encoding='utf8')
        path.write_text(text.replace('spawntime="45"', 'spawntime="46"'), encoding='utf8')
        after, _ = self.snapshot('restored-binding-after')
        findings = check_bindings(before, after, repository)['findings']
        self.assertTrue(any(r['source']=='assets/restored-npcs.json' and r['position']=='100,200,7'
                            and r['code']=='BOUND_TILE_NEW_MONSTER_REQUIRES_REVIEW' for r in findings))

    def test_export_preserves_spawn_owner_and_explicit_fields(self):
        rows = list(spawn_records(self.world / 'creatures-v2.xml'))
        kind, row = rows[0]
        self.assertEqual(kind, 'monster')
        self.assertEqual(row['sourceName'], 'Abra 40-50')
        self.assertEqual(row['sourceLevelRange'], [40, 50])
        self.assertEqual(row['spawnTimeSeconds'], 45)
        self.assertEqual(row['spawnCenter'], [100, 200, 7])
        self.assertEqual(row['spawnRadius'], 3)
        self.assertEqual(row['sourceAttributes']['custom'], 'keep')
        self.make_spawns(name='Abra 40\u201350')
        unicode_range = list(spawn_records(self.world / 'creatures-v2.xml'))[0][1]
        self.assertEqual(unicode_range['sourceLevelRange'], [40, 50])
        self.assertEqual(unicode_range['sourceName'], 'Abra 40\u201350')
        path = self.world / 'creatures-v2.xml'
        path.write_text('<spawns><spawn centerx="100" centery="200" centerz="7" radius="4"><monster name="Abra" x="1" y="2" z="8" spawntime="0"/></spawn></spawns>')
        row = list(spawn_records(path))[0][1]
        self.assertEqual((row['x'], row['y'], row['z']), (101, 202, 8))
        self.assertNotIn('sourceLevelRange', row)
        self.assertEqual(row['spawnTimeSeconds'], 0)
        # Duplicate placement is never silently merged, even under another owner.
        text = path.read_text().replace('</spawns>', '<spawn centerx="101" centery="202" centerz="8" radius="1"><monster name="Abra" x="0" y="0"/></spawn></spawns>')
        path.write_text(text)
        with self.assertRaisesRegex(ValueError, 'Multiple creature'):
            list(spawn_records(path))

    def test_export_attribute_widths_and_raw_evidence(self):
        raw = bytes([10]) + struct.pack('<H', 600) + bytes([14, 4, 15, 2, 16]) + struct.pack('<I', 65537)
        raw += string_attr(19, 'writer') + bytes([21]) + struct.pack('<I', 70000)
        raw += bytes([5]) + struct.pack('<H', 55003)
        result = runtime_attributes(raw)
        self.assertEqual(result['uid'], 55003)
        self.assertEqual(result['nativeAttributes']['10'], struct.pack('<H', 600).hex())
        self.assertEqual(result['nativeAttributes']['19'], b'writer'.hex())
        self.assertEqual(result['nativeAttributes']['21'], struct.pack('<I', 70000).hex())
        with self.assertRaises(ValueError):
            runtime_attributes(bytes([99, 1, 2, 3]))
        with self.assertRaises(ValueError):
            runtime_attributes(bytes([16, 1]))

    def test_staged_export_cannot_reuse_source_or_runtime(self):
        source, repo = self.root / 'source', self.root / 'repo'
        source.mkdir(); repo.mkdir()
        for destination in [source / 'candidate', self.world / 'candidate', repo, repo / 'assets' / 'new']:
            with self.assertRaises(ValueError):
                prepare_staging(destination, source, self.map, repo)
            self.assertFalse(destination.exists() and destination.name == 'candidate')
        stage = self.root / 'candidate'
        prepare_staging(stage, source, self.map, repo)
        self.assertTrue((stage / 'INCOMPLETE.txt').is_file())
        with self.assertRaises(FileExistsError):
            prepare_staging(stage, source, self.map, repo)

    def test_restore_only_to_new_copy_and_verify_backup(self):
        original = self.root / 'original'
        original.mkdir()
        result = backup(self.map, self.root / 'backups', original)
        folder = Path(result['backup'])
        destination = self.root / 'restored'
        restored = restore_copy(folder, destination, original)
        self.assertFalse(restored['runtimeWritten'])
        self.assertEqual((destination / self.map.name).read_bytes(), self.map.read_bytes())
        self.assertEqual((destination / 'creatures-v2.xml').read_bytes(), (self.world / 'creatures-v2.xml').read_bytes())
        for target in [destination, original / 'new', folder / 'new']:
            with self.assertRaises(ValueError):
                restore_copy(folder, target, original)
        (folder / 'creatures-v2.xml').write_text('damaged')
        with self.assertRaisesRegex(ValueError, 'damaged backup'):
            restore_copy(folder, self.root / 'damaged-result', original)
        self.assertFalse((self.root / 'damaged-result').exists())

    def test_restore_rejects_manifest_traversal(self):
        original = self.root / 'original'
        original.mkdir()
        result = backup(self.map, self.root / 'backups', original)
        folder = Path(result['backup'])
        manifest = json.loads((folder / 'backup.json').read_text())
        manifest['files']['../../escape'] = '0' * 64
        (folder / 'backup.json').write_text(json.dumps(manifest))
        with self.assertRaises(ValueError):
            restore_copy(folder, self.root / 'unsafe-result', original)
        self.assertFalse((self.root / 'unsafe-result').exists())

    def test_restore_rejects_windows_case_aliases_before_creating_destination(self):
        original = self.root / 'original'
        original.mkdir()
        result = backup(self.map, self.root / 'backups', original)
        folder = Path(result['backup'])
        manifest = json.loads((folder / 'backup.json').read_text(encoding='utf8'))
        lower = 'creatures-v2.xml'
        (folder / lower.upper()).write_bytes((folder / lower).read_bytes())
        manifest['files'][lower.upper()] = manifest['files'][lower]
        (folder / 'backup.json').write_text(json.dumps(manifest), encoding='utf8')
        destination = self.root / 'ambiguous-result'
        with self.assertRaisesRegex(ValueError, 'Ambiguous backup'):
            restore_copy(folder, destination, original)
        self.assertFalse(destination.exists())

    def test_one_action_analyze_uses_immutable_copy(self):
        original = self.root / 'original'
        original.mkdir()
        baseline = original / 'example.otbm'
        baseline.write_bytes(self.map.read_bytes())
        (original / 'creatures-v2.xml').write_bytes((self.world / 'creatures-v2.xml').read_bytes())
        self.make_spawns(respawn=120)
        source_hash = hashlib.sha256(self.map.read_bytes()).hexdigest()
        output = self.root / 'analysis'
        result = analyze(self.map, baseline, output, self.root / 'backups', original)
        self.assertEqual(result['summary'], {'monster:modified': 1})
        self.assertFalse(result['runtimeWritten'])
        self.assertFalse(result['runtimeReady'])
        self.assertTrue((output / 'changes.json').is_file())
        self.assertTrue((output / 'changes.txt').is_file())
        self.assertFalse((output / 'INCOMPLETE.txt').exists())
        self.assertEqual(hashlib.sha256(self.map.read_bytes()).hexdigest(), source_hash)
        self.assertTrue(Path(result['backup']).is_dir())
        with self.assertRaises(FileExistsError):
            analyze(self.map, baseline, output, self.root / 'backups', original)

    def test_analyze_cli_structured_result(self):
        original = self.root / 'original'
        original.mkdir()
        baseline = original / 'example.otbm'
        baseline.write_bytes(self.map.read_bytes())
        (original / 'creatures-v2.xml').write_bytes((self.world / 'creatures-v2.xml').read_bytes())
        result = subprocess.run([sys.executable, str(Path(__file__).resolve().parents[1] / 'tools/map-sync.py'),
            'analyze', '--map', str(self.map), '--baseline', str(baseline),
            '--output-directory', str(self.root / 'analysis cli'), '--backup-directory', str(self.root / 'backups'),
            '--original-source', str(original), '--repository', str(self.root / 'missing-runtime')], capture_output=True, text=True, encoding='utf8', timeout=20)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('Reading every tile', result.stderr)
        self.assertIn('Runtime has not been changed', result.stderr)
        payload = json.loads(result.stdout)
        self.assertEqual(payload['summary'], {})
        self.assertFalse(payload['runtimeReady'])
        self.assertTrue(Path(payload['report']).is_file())

    def test_npc_ids_survive_reorder_and_ambiguous_moves_are_not_guessed(self):
        prior = [{'id':'original-4','name':'Mark','x':100,'y':200,'z':7},
                 {'id':'original-9','name':'Mark','x':120,'y':220,'z':7}]
        ids = StableNpcIds(prior)
        self.assertEqual(ids.assign(dict(prior[1],sourceName='mArK')), 'original-9')
        self.assertEqual(ids.assign(dict(prior[0],sourceName='Mark')), 'original-4')
        new = {'sourceName':'Mark','x':130,'y':230,'z':7}
        assigned = ids.assign(new)
        self.assertTrue(assigned.startswith('mapnpc-'))
        self.assertEqual(StableNpcIds(prior).assign(new), assigned)
        self.assertEqual(ids.report()['retained'], 2)
        self.assertEqual(ids.report()['removedCount'], 0)
        self.assertFalse(ids.report()['movementInferred'])
        moved = StableNpcIds(prior)
        self.assertNotIn(moved.assign(dict(new,x=101,y=200)), {'original-4','original-9'})
        self.assertEqual(moved.report()['removedCount'], 2)
        with self.assertRaises(ValueError):
            ids.assign(new)
        with self.assertRaises(ValueError):
            StableNpcIds(prior + [prior[0]])
        aliases = StableNpcIds([{'id':'nurse-1','name':'Nurse Chansey','x':1,'y':2,'z':7}])
        self.assertEqual(aliases.assign({'name':'Nurse Chansey','sourceName':'Nurse','x':1,'y':2,'z':7}), 'nurse-1')

    def test_custom_sidecar_and_semantic_noop(self):
        before = hashlib.sha256(self.map.read_bytes()).hexdigest()
        a, report = self.snapshot('a')
        self.assertEqual(sidecars(self.map), {'spawn': 'creatures-v2.xml'})
        self.assertEqual(report['counts']['monster'], 1)
        self.make_spawns()
        b, _ = self.snapshot('b')
        self.assertEqual(diff(a, b)['summary'], {})
        self.assertEqual(hashlib.sha256(self.map.read_bytes()).hexdigest(), before)

    def test_level_respawn_radius_and_expansion(self):
        a, _ = self.snapshot('a')
        self.make_map((0, 1))
        self.make_spawns('Abra 60-65', 120, 6)
        b, _ = self.snapshot('b')
        changes = diff(a, b)
        self.assertEqual(changes['summary'], {'tile:added': 1, 'monster:modified': 1, 'spawn:modified': 1})
        monster = next(r['after'] for r in changes['changes'] if r['kind'] == 'monster')
        self.assertEqual(monster['attributes']['name'], 'Abra 60-65')
        self.assertEqual(monster['attributes']['custom'], 'keep')
        self.assertEqual(monster['respawn'], 120)

    def test_tile_order_is_not_a_change_and_opaque_attrs_survive(self):
        self.make_map((0, 1), b'\x80\xfd\xfe\xff')
        a, _ = self.snapshot('a')
        self.make_map((1, 0), b'\x80\xfd\xfe\xff')
        b, _ = self.snapshot('b')
        self.assertEqual(diff(a, b)['summary'], {})
        rows = list(records(self.map))
        self.assertEqual(len([r for r in rows if r[0] == 'tile']), 2)

    def test_unsafe_sidecar_and_partial_write_fail_closed(self):
        self.map.write_bytes(self.map.read_bytes()[:-1])
        with self.assertRaises(ValueError):
            self.snapshot('bad')
        self.assertFalse((self.root / 'bad.sqlite').exists())
        self.make_map()
        (self.world / 'creatures-v2.xml').unlink()
        with self.assertRaises(ValueError):
            self.snapshot('missing')

    def test_duplicate_tiles_do_not_replace_previous_snapshot(self):
        path, _ = self.snapshot('a')
        before = path.read_bytes()
        self.make_map((0, 0))
        with self.assertRaisesRegex(ValueError, 'Duplicate tile'):
            inventory(self.map, path)
        self.assertEqual(path.read_bytes(), before)

    def test_inline_ground_and_expanded_item_are_semantically_equal(self):
        a, _ = self.snapshot('a')
        ground = node(bytes([6]) + struct.pack('<H', 1000))
        item = node(bytes([6]) + struct.pack('<H', 1001) + bytes([5]) + struct.pack('<H', 55003))
        area = node(bytes([4]) + struct.pack('<HHB', 100, 200, 7), [node(bytes([5, 0, 0]), [ground, item])])
        metadata = node(bytes([2]) + string_attr(1, 'Saved with RME') + string_attr(1, 'BBTK map')
                        + string_attr(11, 'creatures-v2.xml'), [area])
        self.map.write_bytes(b'\0\0\0\0' + node(bytes([0]) + struct.pack('<IHHII', 2, 2048, 2048, 3, 854), [metadata]))
        b, _ = self.snapshot('b')
        self.assertEqual(diff(a, b)['summary'], {})

    def test_immutable_backup_and_original_source_guard(self):
        original = self.root / 'original-source'
        original.mkdir()
        first = backup(self.map, self.root / 'backups', original)
        second = backup(self.map, self.root / 'backups', original)
        self.assertNotEqual(first['backup'], second['backup'])
        self.assertEqual((Path(first['backup']) / self.map.name).read_bytes(), self.map.read_bytes())
        self.assertIn('creatures-v2.xml', first['files'])
        with self.assertRaises(ValueError):
            backup(self.map, original / 'backups', original)
        with self.assertRaises(ValueError):
            backup(self.map, self.world / 'backups', original)
        with self.assertRaises(ValueError):
            backup(self.map, self.root / 'backups', self.world)

    def test_town_and_waypoint_changes_have_their_own_identity(self):
        def write(x):
            town = node(bytes([13]) + struct.pack('<I', 1) + struct.pack('<H', 4) + b'Town' + struct.pack('<HHB', x, 200, 7))
            waypoint = node(bytes([16]) + struct.pack('<H', 4) + b'Gate' + struct.pack('<HHB', x, 200, 7))
            area = node(bytes([4]) + struct.pack('<HHB', 100, 200, 7), [node(bytes([5, 0, 0, 9]) + struct.pack('<H', 1000))])
            metadata = node(bytes([2]) + string_attr(11, 'creatures-v2.xml'), [area, node(bytes([12]), [town]), node(bytes([15]), [waypoint])])
            self.map.write_bytes(b'\0\0\0\0' + node(bytes([0]) + struct.pack('<IHHII', 2, 2048, 2048, 3, 854), [metadata]))
        write(100)
        a, report = self.snapshot('a')
        self.assertEqual(report['counts']['town'], 1)
        write(101)
        b, _ = self.snapshot('b')
        changes = diff(a, b)
        self.assertEqual(changes['summary'], {'town:modified': 1, 'waypoint:modified': 1})

    def test_save_race_during_sidecar_discovery_is_blocked(self):
        from map_sync import inventory as module
        original = module.sidecars
        def changing(path):
            refs = original(path)
            self.make_map((0, 1))
            return refs
        with patch.object(module, 'sidecars', changing):
            with self.assertRaisesRegex(ValueError, 'Map changed'):
                self.snapshot('raced')
        self.assertFalse((self.root / 'raced.sqlite').exists())

    def test_normalization_revision_cannot_fake_game_changes(self):
        a, _ = self.snapshot('a')
        b, _ = self.snapshot('b')
        db = sqlite3.connect(a)
        try:
            metadata = json.loads(db.execute('SELECT payload FROM manifest').fetchone()[0])
            metadata['normalization'] = 1
            db.execute('UPDATE manifest SET payload=?', (json.dumps(metadata),))
            db.commit()
        finally:
            db.close()
        with self.assertRaisesRegex(ValueError, 'rebuild both inventories'):
            diff(a, b)


if __name__ == '__main__':
    unittest.main()
