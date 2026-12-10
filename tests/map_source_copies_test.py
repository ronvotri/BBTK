import copy
import hashlib
import json
from pathlib import Path
import sqlite3
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from map_sync.reconcile import check_source_copies


class SourceCopies(unittest.TestCase):
    def setUp(self):
        self.old=sqlite3.connect(':memory:');self.new=sqlite3.connect(':memory:')
        self.addCleanup(self.old.close);self.addCleanup(self.new.close)
        for db in (self.old,self.new):db.execute('CREATE TABLE objects(kind TEXT,identity TEXT,payload TEXT,digest TEXT)')
        self.monster=dict(tag='monster',owner='10,10,7',radius=1,respawn=60,x=10,y=10,z=7,
            attributes=dict(name='Mr.Mime 75-85',spawntime='60',x='0',y='0',z='7'),children=[],text='',tail='')
        self.put(self.old,'monster','10,10,7/10,10,7',self.monster)
        for radius in (1,5):self.put(self.old,'spawn',str(radius),dict(tag='spawn',attributes=dict(centerx='10',centery='10',centerz='7',radius=str(radius))))

    def put(self,db,kind,identity,value):
        raw=json.dumps(value,sort_keys=True);db.execute('INSERT INTO objects VALUES(?,?,?,?)',(kind,identity,raw,hashlib.sha256(raw.encode()).hexdigest()))

    def current(self):
        value=copy.deepcopy(self.monster);value.update(owner='20,20,6',radius=5,x=21,y=21,z=6)
        value['attributes'].update(name='mr.mime 75-85',x='1',y='1',z='6')
        return value

    def test_copy_known_level_timer_metadata_to_valid_parent_and_floor(self):
        for x in (21,22):
            v=self.current();v['x']=x;v['attributes']['x']=str(x-20)
            self.put(self.new,'monster',str(x),v)
        self.put(self.new,'spawn','20,20,6',dict(tag='spawn',attributes=dict(centerx='20',centery='20',centerz='6',radius='5')))
        check_source_copies(self.old,self.new)

    def test_removal_is_allowed_without_inventing_replacement(self):
        check_source_copies(self.old,self.new)

    def test_new_level_timer_or_metadata_without_source_prototype_rejected(self):
        for field,value in [('name','Mr.Mime 100-110'),('spawntime','10'),('extra','invented')]:
            self.new.execute('DELETE FROM objects');v=self.current();v['attributes'][field]=value
            self.put(self.new,'monster','new',v)
            with self.assertRaises(ValueError):check_source_copies(self.old,self.new)

    def test_outside_parent_and_unknown_radius_rejected(self):
        v=self.current();v['x']=30;v['attributes']['x']='10';self.put(self.new,'monster','new',v)
        with self.assertRaisesRegex(ValueError,'inside'):check_source_copies(self.old,self.new)
        self.new.execute('DELETE FROM objects')
        self.put(self.new,'spawn','20,20,6',dict(tag='spawn',attributes=dict(centerx='20',centery='20',centerz='6',radius='9')))
        with self.assertRaisesRegex(ValueError,'Unsupported'):check_source_copies(self.old,self.new)

    def test_tampered_prototype_inventory_rejected(self):
        self.old.execute("UPDATE objects SET digest='bad' WHERE kind='spawn'")
        with self.assertRaisesRegex(ValueError,'checksum'):check_source_copies(self.old,self.new)


if __name__=='__main__':unittest.main()
