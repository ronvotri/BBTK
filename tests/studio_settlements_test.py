"""Studio v3 settlement checks for the map pipeline."""
import sys
import unittest
from pathlib import Path
from copy import deepcopy
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from map_sync.settlements import project


class SettlementTests(unittest.TestCase):
    def setUp(self):
        name='Thị Trấn Tan Chảy'
        town=dict(name=name,nameBytes=name.encode().hex(),x=1528,y=994,z=7,extra='',children=[])
        house=dict(tag='house',children=[],text='',tail='',attributes=dict(
            houseid='443',townid='9',entryx='0',entryy='0',entryz='0',name='Nhà TTTC1',size='2'))
        self.old=dict(town={},house={})
        self.new=dict(town={'9':town},house={'443':house})
        self.cells={'443':['1514,1016,7','1514,1016,6']}

    def run_projection(self):
        return project(self.old,self.new,self.cells,lambda p:p==(1528,994,7))

    def test_multifloor_no_implicit_entry(self):
        result=self.run_projection()
        self.assertEqual(result['towns'][0]['name'],'Thị Trấn Tan Chảy')
        self.assertEqual(result['houses'][0]['tiles'],sorted(self.cells['443']))
        self.assertIsNone(result['houses'][0]['entry'])
        self.assertEqual(result['warnings'][0]['code'],'HOUSE_WITHOUT_ENTRY')
        self.cells.clear()
        self.assertEqual(self.run_projection()['warnings'][0]['code'],'EMPTY_HOUSE')

    def test_wrong_town_or_entry(self):
        attrs=self.new['house']['443']['attributes']
        for key,value in [('townid','12'),('entryz','16'),('entryx','5'),('rent','-1')]:
            with self.subTest(key=key):
                prev=attrs.copy()
                attrs[key]=value
                with self.assertRaises(ValueError):self.run_projection()
                attrs.clear()
                attrs.update(prev)

    def test_reject_empty_name_blocked_town_and_opaque_data(self):
        for change in [dict(name='',nameBytes=''),dict(x=15),dict(extra='ab'),dict(children=[1])]:
            with self.subTest(change=change):
                before=deepcopy(self.new)
                self.new['town']['9'].update(change)
                with self.assertRaises(ValueError):self.run_projection()
                self.new=before

    def test_original_profiles_cannot_disappear(self):
        self.old=deepcopy(self.new)
        for kind in ('town','house'):
            self.new=deepcopy(self.old)
            self.new[kind].clear()
            with self.assertRaises(ValueError):self.run_projection()

    def test_orphan_rejected(self):
        self.cells['444']=['1,2,7']
        with self.assertRaises(ValueError):self.run_projection()


if __name__=='__main__':unittest.main()
