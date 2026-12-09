import copy
import hashlib
import json
from pathlib import Path
import shutil
import sqlite3
import sys
import tempfile
import unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from map_sync.authored_actors import check_authored
from map_sync.source_variants import variant_plan, signature, source_hashes, verify_source, create_missing_variants, repair_registry
from map_sync.studio_support import build_lock, load_config
from map_sync.managed_runtime import init_runtime, relocate_runtime, _load


class StudioPortable(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name).resolve()

    def source(self):
        root=self.root/'Source';folder=root/'data/monster';folder.mkdir(parents=True)
        (root/'data/npc').mkdir()
        (folder/'monsters.xml').write_text('<monsters><monster name="Chansey 60-70" file="old.xml"/></monsters>')
        body='<monster name="Chansey {level}"><look type="4" legs="{low}" feet="{high}"/><attacks><attack name="sing"/></attacks><loot><item id="1"/></loot></monster>'
        (folder/'old.xml').write_text(body.format(level='60-70',low=60,high=70))
        (folder/'new.xml').write_text(body.format(level='65-75',low=65,high=75))
        return root,folder

    def test_only_unambiguous_exact_variant_registration_planned(self):
        root,folder=self.source();before=(folder/'monsters.xml').read_bytes()
        plans,repairs=variant_plan(root,['chansey 65-75'])
        self.assertEqual(plans['chansey 65-75']['prototype'],'chansey 60-70')
        self.assertEqual(repairs,[{'name':'Chansey 65-75','file':'new.xml'}])
        self.assertEqual((folder/'monsters.xml').read_bytes(),before)
        shutil.copyfile(folder/'new.xml',folder/'duplicate.xml')
        with self.assertRaisesRegex(ValueError,'ambiguous'):variant_plan(root,['chansey 65-75'])

    def test_different_stats_or_art_are_not_inferred_as_level_variant(self):
        root,folder=self.source()
        for replacement in ('type="5"','type="4" health="999"'):
            raw=(folder/'new.xml').read_text();(folder/'new.xml').write_text(raw.replace('type="4"',replacement))
            with self.assertRaisesRegex(ValueError,'changes source'):variant_plan(root,['chansey 65-75'])
            (folder/'new.xml').write_text(raw)

    def test_source_change_after_build_or_new_file_is_detected(self):
        root,folder=self.source();receipt=dict(sourceRoot=str(root),sourceFiles=source_hashes(root))
        verify_source(receipt)
        (folder/'new.xml').write_text('<bad>')
        with self.assertRaisesRegex(ValueError,'changed after'):verify_source(receipt)

    def test_missing_variant_clones_only_source_level_and_keeps_backup(self):
        root,folder=self.source();before=(folder/'old.xml').read_bytes()
        create_missing_variants(root,['Chansey 80-90'],self.root/'backups')
        new=folder/'level/Chansey 80-90.xml'
        self.assertTrue(new.is_file())
        plans,repairs=variant_plan(root,['Chansey 80-90'])
        self.assertEqual(plans['chansey 80-90']['levels'],[80,90])
        self.assertEqual((folder/'old.xml').read_bytes(),before)
        self.assertTrue(list((self.root/'backups').glob('*/prototype.xml')))
        raw=new.read_bytes();create_missing_variants(root,['Chansey 80-90'],self.root/'backups')
        self.assertEqual(new.read_bytes(),raw)

    def test_existing_malformed_definition_is_never_overwritten(self):
        root,folder=self.source();(folder/'level').mkdir()
        path=folder/'level/Chansey 80-90.xml';path.write_bytes(b'<monster')
        with self.assertRaisesRegex(ValueError,'cannot be overwritten'):
            create_missing_variants(root,['Chansey 80-90'],self.root/'backups')
        self.assertEqual(path.read_bytes(),b'<monster')

    def test_registry_repair_is_backed_up_and_idempotent(self):
        root,folder=self.source();before=(folder/'monsters.xml').read_bytes()
        (root/'.bbtk-editable-source.json').write_text('{"schema":1,"editableSource":true}')
        with patch('map_sync.source_variants.sidecars',return_value={'spawn':'spawn.xml'}), \
             patch('map_sync.source_variants.resolve_sidecar',return_value=self.root/'spawn.xml'), \
             patch('map_sync.source_variants.spawn_records',return_value=[('monster',{'sourceName':'Chansey 65-75'})]):
            result=repair_registry(root,self.root/'map.otbm',self.root/'backups')
            self.assertEqual(len(result['added']),1)
            self.assertEqual((Path(result['backup'])/'monsters.xml').read_bytes(),before)
            registered=(folder/'monsters.xml').read_bytes()
            self.assertEqual(repair_registry(root,self.root/'map.otbm',self.root/'backups')['added'],[])
            self.assertEqual((folder/'monsters.xml').read_bytes(),registered)

    def test_registry_repair_refuses_an_unmarked_original_source(self):
        root,folder=self.source();before=(folder/'monsters.xml').read_bytes()
        with self.assertRaisesRegex(ValueError,'Original Source remains read-only'):
            repair_registry(root,self.root/'not-needed.otbm',self.root/'backups')
        self.assertEqual((folder/'monsters.xml').read_bytes(),before)

    def test_malformed_used_xml_is_not_repaired(self):
        root,folder=self.source();(folder/'new.xml').write_text('<monster')
        with self.assertRaisesRegex(ValueError,'Missing'):variant_plan(root,['chansey 65-75'])

    def test_portable_relative_paths_follow_a_copied_folder(self):
        original=self.root/'original';original.mkdir()
        (original/'studio-config.json').write_text(json.dumps(dict(repository='Source/BBTK',map='Working-World/poke.otbm')))
        moved=self.root/'other disk'/'studio';shutil.copytree(original,moved)
        config=load_config(moved)
        self.assertEqual(Path(config['repository']),moved/'Source/BBTK')
        self.assertEqual(Path(config['map']),moved/'Working-World/poke.otbm')

    def test_copied_runtime_rebinds_only_verified_ownership_marker(self):
        source=self.root/'source';source.mkdir()
        original=self.root/'old-runtime';init_runtime(original,source)
        moved=self.root/'new-disk'/'runtime';shutil.copytree(original,moved)
        state=(moved/'runtime-state.json').read_bytes()
        self.assertTrue(relocate_runtime(moved,source))
        self.assertEqual((moved/'runtime-state.json').read_bytes(),state)
        self.assertEqual(_load(moved)[0],moved)
        self.assertFalse(relocate_runtime(moved,source))
        self.assertEqual(json.loads((original/'.bbtk-runtime.json').read_text())['root'],str(original))

    def test_copied_runtime_with_pending_transaction_is_preserved(self):
        source=self.root/'source';source.mkdir()
        original=self.root/'old-runtime';init_runtime(original,source)
        moved=self.root/'new-runtime';shutil.copytree(original,moved)
        (moved/'transaction.json').write_text('{}')
        before=(moved/'.bbtk-runtime.json').read_bytes()
        with self.assertRaisesRegex(ValueError,'transaction'):relocate_runtime(moved,source)
        self.assertEqual((moved/'.bbtk-runtime.json').read_bytes(),before)

    def test_build_lock_blocks_concurrent_writer_and_releases_on_exit(self):
        with build_lock(self.root):
            with self.assertRaises(ValueError):
                with build_lock(self.root):pass
        with build_lock(self.root):pass

    def test_actor_parameters_are_explicit_but_unknown_metadata_blocked(self):
        old=sqlite3.connect(':memory:');new=sqlite3.connect(':memory:')
        self.addCleanup(old.close);self.addCleanup(new.close)
        for db in (old,new):db.execute('CREATE TABLE objects(kind,identity,payload,digest)')
        def put(db,v):
            raw=json.dumps(v);db.execute('INSERT INTO objects VALUES(?,?,?,?)',(v['tag'],'id',raw,hashlib.sha256(raw.encode()).hexdigest()))
        value=dict(tag='monster',owner='10,10,7',radius=5,x=10,y=10,z=7,respawn=60,attributes=dict(name='Chansey 60-70',x='0',y='0',z='7',spawntime='60'),children=[],text='',tail='')
        put(old,value);current=copy.deepcopy(value);current['attributes'].update(name='Chansey 65-75',spawntime='100');current.update(respawn=100,radius=8);put(new,current)
        check_authored(old,new)
        new.execute('DELETE FROM objects');current['attributes']['invented']='1';put(new,current)
        with self.assertRaisesRegex(ValueError,'metadata'):check_authored(old,new)


if __name__=='__main__':unittest.main()
