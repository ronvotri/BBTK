import contextlib
import importlib.util
import io
import json
from pathlib import Path
import sys
import tempfile
import os
import unittest
from unittest.mock import patch
spec=importlib.util.spec_from_file_location('map_studio',Path(__file__).resolve().parents[1]/'tools/map-studio.py')
studio=importlib.util.module_from_spec(spec);spec.loader.exec_module(studio)


class PromotionGuards(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name);history=self.root/'history';history.mkdir()
        self.record=dict(status='PUSHED_WAITING_CI',branch='map-preview/test',commit='a'*40,
                         checksUrl='https://github.com/ronvotri/BBTK/actions',commitUrl='https://github.com/ronvotri/BBTK/commit/'+'a'*40)
        (history/'publish-test.json').write_text(json.dumps(self.record))
        (self.root/'studio-config.json').write_text(json.dumps(dict(repository=str(self.root/'repo'),history=str(history),map=str(self.root/'map.otbm'))))
        self.live = patch.object(studio, '_verify_live_map')
        self.verify = self.live.start(); self.addCleanup(self.live.stop)
        self.argv=patch.object(sys,'argv',['map-studio.py','--studio',str(self.root),'promote']);self.argv.start();self.addCleanup(self.argv.stop)
        self.output=contextlib.redirect_stdout(io.StringIO());self.output.__enter__();self.addCleanup(self.output.__exit__,None,None,None)

    def run_fixture(self,status,sha,answer):
        responses=[dict(workflow_runs=[dict(head_sha='a'*40,status='completed',conclusion=status)]),dict(object=dict(sha=sha)),{}]
        api=patch.object(studio,'api',side_effect=responses);input_patch=patch('builtins.input',return_value=answer)
        return api,input_patch

    def test_failed_preview_cannot_request_production(self):
        api,input_patch=self.run_fixture('failure','a'*40,'PHAT HANH')
        with api as request,input_patch as confirm:
            with self.assertRaisesRegex(ValueError,'not passed'):studio.main()
            confirm.assert_not_called();self.assertEqual(request.call_count,1)

    def test_moved_branch_cannot_promote_another_commit(self):
        api,input_patch=self.run_fixture('success','b'*40,'PHAT HANH')
        with api as request,input_patch as confirm:
            with self.assertRaisesRegex(ValueError,'branch moved'):studio.main()
            confirm.assert_not_called();self.assertEqual(request.call_count,2)

    def test_cancel_does_not_dispatch_production(self):
        api,input_patch=self.run_fixture('success','a'*40,'')
        with api as request,input_patch:
            studio.main();self.assertEqual(request.call_count,2)

    def test_explicit_confirmation_dispatches_only_exact_passed_commit(self):
        api,input_patch=self.run_fixture('success','a'*40,'PHAT HANH')
        with api as request,input_patch:
            studio.main()
            self.assertEqual(request.call_count,3)
            args=request.call_args.args
            self.assertEqual(args[1],'actions/workflows/map-preview.yml/dispatches')
            self.assertEqual(args[2],dict(ref='map-preview/test',inputs=dict(mode='production',confirm='bbtk-web.pages.dev',expectedCommit='a'*40)))

    def test_changed_map_blocks_even_a_successful_old_preview(self):
        api,input_patch=self.run_fixture('success','a'*40,'PHAT HANH')
        self.verify.side_effect=ValueError('Editable map changed')
        with api as request,input_patch as confirm:
            with self.assertRaisesRegex(ValueError,'map changed'):studio.main()
            confirm.assert_not_called()
            self.assertFalse(any('dispatches' in call.args[1] for call in request.call_args_list))

    def test_save_during_confirmation_blocks_dispatch(self):
        api,input_patch=self.run_fixture('success','a'*40,'PHAT HANH')
        self.verify.side_effect=[None,ValueError('Editable map changed during confirmation')]
        with api as request,input_patch:
            with self.assertRaisesRegex(ValueError,'during confirmation'):studio.main()
            self.assertEqual(request.call_count,2)


class CurrentBuildSelection(unittest.TestCase):
    def test_changed_policy_or_code_cannot_reuse_a_stale_pass(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            for i,policy in enumerate(['studio-world-v3','studio-world-v3','studio-actors-v2']):
                target=root/str(i);target.mkdir()
                receipt=target/'build-test.json'
                receipt.write_text(json.dumps(dict(status='PASS',policy=policy,worldFiles={'world-parts.json':'hash'},sourceFiles={'data/test.xml':'hash'})))
                os.utime(receipt,(100+i,100+i))
            config=dict(builds=str(root),map=str(root/'map.otbm'),source=str(root/'source'),repository=str(root/'repo'),policy='studio-world-v3')
            with patch('map_sync.source_variants.verify_source'),patch.object(studio,'_verify_live_map'),patch.object(studio,'validate_publication',side_effect=[ValueError('Tested code changed'),None]) as validate:
                self.assertEqual(studio.latest_build(config),root/'0')
                self.assertEqual([c.args[0].name for c in validate.call_args_list],['1','0'])

    def test_online_requires_rebuild_when_no_matching_current_code(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder);target=root/'old';target.mkdir()
            (target/'build-test.json').write_text(json.dumps(dict(status='PASS',policy='studio-world-v3',worldFiles={'x':'hash'},sourceFiles={'x':'hash'})))
            config=dict(builds=str(root),map='map',source='source',repository='repo',policy='studio-world-v3')
            with patch('map_sync.source_variants.verify_source'),patch.object(studio,'_verify_live_map'),patch.object(studio,'validate_publication',side_effect=ValueError('Tested code changed')):
                with self.assertRaisesRegex(ValueError,'map, policy and source code'):studio.latest_build(config)


if __name__=='__main__':unittest.main()
