import importlib.util
import pathlib
import unittest
p=pathlib.Path(__file__).resolve().parents[1]/"tools"/"stage-audio-intake.py"
spec=importlib.util.spec_from_file_location("intake",p)
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
class Locate(unittest.TestCase):
    page="https://opengameart.org/content/example"
    def html(self,links,author="Kenney",license="CC0"):
        return ("<div>Author: <a href='/users/kenney'>"+author+"</a></div><div>License(s): <a>"+license+"</a></div>"+links).encode()
    def test_exact_and_drupal_suffix(self):
        raw=self.html("<a href='/sites/default/files/test_0.zip'>test.zip</a>")
        self.assertEqual(mod.locate(self.page,raw,"test.zip","Kenney"),"https://opengameart.org/sites/default/files/test_0.zip")
    def test_wrong_author_and_license(self):
        for raw in (self.html("<a href='/sites/default/files/test.zip'>test.zip</a>",author="other"),self.html("<p>CC0</p><a href='/sites/default/files/test.zip'>test.zip</a>",license="CC BY")):
            with self.assertRaises(ValueError): mod.locate(self.page,raw,"test.zip","Kenney")
    def test_bad_host_and_ambiguous(self):
        for links in ("<a href='https://evil.invalid/sites/default/files/test.zip'>test.zip</a>","<a href='/sites/default/files/test.zip'>test.zip</a><a href='/sites/default/files/test_1.zip'>test.zip</a>","<a href='/sites/default/files/test.exe'>test.zip</a>"):
            with self.assertRaises(ValueError):mod.locate(self.page,self.html(links),"test.zip","Kenney")
if __name__=="__main__":unittest.main()
