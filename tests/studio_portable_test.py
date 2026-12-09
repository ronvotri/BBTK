import copy
import hashlib
import json
from pathlib import Path
import shutil
import sqlite3
import sys
import tempfile
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from map_sync.authored_actors import check_authored
from map_sync.source_variants import variant_plan, signature, source_hashes, verify_source
from map_sync.studio_support import build_lock, load_config


class StudioPortable(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)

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
