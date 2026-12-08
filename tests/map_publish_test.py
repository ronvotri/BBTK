import base64
import gzip
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from map_sync import publish
from map_sync.export_support import reference_data


class PublicationTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name).resolve(); self.repo=self.root/'repo';self.repo.mkdir()
        self.git('init','-b','main');self.git('config','user.name','Fixture');self.git('config','user.email','fixture@example.invalid')
        for name,raw in {'src/core.js':b'core','src/app.js':b'app','tools/build.mjs':b'build','package.json':b'{}',
                         '.github/workflows/map-preview.yml':b'fixture','assets/world-parts.json':b'old',
                         'assets/world-parts/old.b64':b'old','assets/binding.json':b'{}'}.items():
            p=self.repo/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(raw)
        self.git('add','.');self.git('commit','-m','baseline');self.git('remote','add','origin',publish.REMOTE)
        self.build=self.root/'build';site=self.build/'runtime/dist';site.mkdir(parents=True)
        artifact={}
        for name,raw in {'index.html':b'game','sw.js':b'worker'}.items():
            (site/name).write_bytes(raw);artifact[name]=hashlib.sha256(raw).hexdigest()
        world=self.build/'world/assets';world.mkdir(parents=True)
        public={}
        for name,raw in {'world-parts.json':b'new','map-import-lineage.json':json.dumps(dict(schema=1,policy='fixture',proofFiles={'assets/binding.json':hashlib.sha256(b'{}').hexdigest()})).encode(),
                         'world-parts/new.b64':b'new'}.items():
            p=world/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(raw);public[name]=hashlib.sha256(raw).hexdigest()
        inputs={p.relative_to(self.repo).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in self.repo.rglob('*') if p.is_file() and '.git' not in p.parts}
        self.receipt=dict(schema=1,status='PASS',policy='fixture',existingRuntimeWritten=False,originalSourceWritten=False,
                          checks=[dict(label=n,exitCode=0) for n in ('npm-test','npm-test-browser','production-build')],
                          artifactFiles=artifact,worldFiles=public,inputFiles=inputs,mapFiles={'map.otbm':'fixture'})
        self.save_receipt()
        self.map_patch=patch.object(publish,'_verify_live_map');self.map_patch.start();self.addCleanup(self.map_patch.stop)

    def git(self,*args):
        return subprocess.check_output(['git','-C',str(self.repo),*args],stderr=subprocess.PIPE)

    def save_receipt(self):
        (self.build/'build-test.json').write_text(json.dumps(self.receipt),encoding='utf8')

    def test_publication_only_updates_new_map_commit_without_changing_head_index(self):
        before=self.git('rev-parse','HEAD');index=(self.repo/'.git/index').read_bytes();calls=[]
        real=publish._git
        def git(repo,*args,**kwargs):
            if args[0]=='push':calls.append(args);return b''
            return real(repo,*args,**kwargs)
        with patch.object(publish,'_git',side_effect=git):
            result=publish.publish_build(self.build,self.root/'map.otbm',self.repo,self.root/'history')
        self.assertEqual(self.git('rev-parse','HEAD'),before)
        self.assertEqual((self.repo/'.git/index').read_bytes(),index)
        self.assertEqual((self.repo/'assets/world-parts.json').read_bytes(),b'old')
        self.assertEqual(len(calls),1);self.assertTrue(calls[0][-1].endswith(':refs/heads/'+result['branch']))
        self.assertNotIn('--force',calls[0]);self.assertFalse(result['mainWritten']);self.assertFalse(result['productionDeployed'])
        self.assertEqual(self.git('show',result['commit']+':assets/world-parts.json'),b'new')
        self.assertNotIn(b'old.b64',self.git('ls-tree','-r','--name-only',result['commit'],'--','assets/world-parts'))

    def test_tampered_export_rejected(self):
        (self.build/'world/assets/world-parts.json').write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError,'checksum'):
            publish.validate_publication(self.build,self.root/'map.otbm',self.repo)

    def test_private_raw_files_never_allowed_in_public_manifest(self):
        self.receipt['worldFiles']['accounts.s3db']='0'*64;self.save_receipt()
        with self.assertRaisesRegex(ValueError,'Only exported public'):
            publish.validate_publication(self.build,self.root/'map.otbm',self.repo)

    def test_changed_source_and_dirty_repository_rejected(self):
        (self.repo/'src/core.js').write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError,'uncommitted'):
            publish.validate_publication(self.build,self.root/'map.otbm',self.repo)
        self.git('add','.');self.git('commit','-m','new code')
        with self.assertRaisesRegex(ValueError,'public input changed'):
            publish.validate_publication(self.build,self.root/'map.otbm',self.repo)

    def test_failed_or_unbound_build_not_publishable(self):
        self.receipt['status']='FAIL';self.save_receipt()
        with self.assertRaises(ValueError):publish.validate_publication(self.build,self.root/'map.otbm',self.repo)
        self.receipt['status']='PASS';self.receipt.pop('worldFiles');self.save_receipt()
        with self.assertRaisesRegex(ValueError,'NEW Build Test'):publish.validate_publication(self.build,self.root/'map.otbm',self.repo)

    def test_windows_only_proof_bytes_rejected_before_push(self):
        certificate=self.build/'world/assets/map-import-lineage.json'
        value=json.loads(certificate.read_text())
        value['proofFiles']['assets/binding.json']='f'*64
        raw=json.dumps(value).encode();certificate.write_bytes(raw)
        self.receipt['worldFiles']['map-import-lineage.json']=hashlib.sha256(raw).hexdigest()
        self.save_receipt()
        with self.assertRaisesRegex(ValueError,'differ on GitHub'):
            publish.validate_publication(self.build,self.root/'map.otbm',self.repo)

    def test_clean_clone_uses_fingerprinted_packed_catalog_not_generated_cache(self):
        folder=self.root/'catalog/assets/data-parts';folder.mkdir(parents=True)
        raw=b'const GAME_DATA={"species":[{"key":"pikachu"}]};'
        (folder/'0.b64').write_bytes(base64.b64encode(gzip.compress(raw)))
        manifest=folder.parent/'data-parts.json'
        manifest.write_text(json.dumps(dict(parts=['0.b64'],sha256=hashlib.sha256(raw).hexdigest())))
        (folder.parent/'data.js').write_text('stale cache')
        self.assertEqual(reference_data(folder.parent.parent)['species'][0]['key'],'pikachu')
        (folder/'0.b64').write_bytes(base64.b64encode(gzip.compress(b'changed')))
        with self.assertRaisesRegex(ValueError,'checksum'):reference_data(folder.parent.parent)


if __name__=='__main__':unittest.main()
