import hashlib
import json
import sys
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from map_sync import managed_runtime as runtime


class ManagedRuntimeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.original = self.root / 'original'
        self.original.mkdir()
        self.live = self.root / 'managed'
        runtime.init_runtime(self.live, self.original)
        self.a = self.build('a')
        self.b = self.build('b')

    def build(self, name):
        build = self.root / name
        site = build / 'runtime/dist'
        site.mkdir(parents=True)
        files = {}
        for path, raw in {'index.html': name.encode(), 'sw.js': b'worker', 'data/map.bin': name.encode()}.items():
            target = site / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(raw)
            files[path] = hashlib.sha256(raw).hexdigest()
        (build / 'build-test.json').write_text(json.dumps(dict(schema=1, status='PASS',
            checks=[dict(label=label, exitCode=0) for label in ('npm-test', 'npm-test-browser', 'production-build')],
            artifactFiles=files, existingRuntimeWritten=False, originalSourceWritten=False)))
        return build

    def active(self):
        return (self.live / 'game/index.html').read_text()

    def test_stable_path_and_repeated_rollback(self):
        a = runtime.activate_build(self.a, self.live)
        b = runtime.activate_build(self.b, self.live)
        self.assertEqual(a['entry'], b['entry'])
        self.assertEqual(self.active(), 'b')
        runtime.rollback_runtime(self.live)
        self.assertEqual(self.active(), 'a')
        runtime.rollback_runtime(self.live)
        self.assertEqual(self.active(), 'b')
        runtime.activate_build(self.b, self.live)
        self.assertEqual(runtime.inspect_runtime(self.live)['state']['sequence'], 4)

    def test_never_adopts_existing_or_protected_folders(self):
        for destination in (self.live, self.original / 'new', self.root):
            with self.assertRaises(ValueError):
                runtime.init_runtime(destination, self.original)

    def test_invalid_build_preserves_active(self):
        runtime.activate_build(self.a, self.live)
        (self.b / 'runtime/dist/sw.js').write_text('tampered')
        with self.assertRaises(ValueError):
            runtime.activate_build(self.b, self.live)
        self.assertEqual(self.active(), 'a')

    def test_extra_and_modified_active_files_preserved(self):
        runtime.activate_build(self.a, self.live)
        extra = self.live / 'game/private-save.json'
        extra.write_text('private')
        with self.assertRaises(ValueError):
            runtime.activate_build(self.b, self.live)
        self.assertEqual(extra.read_text(), 'private')
        extra.unlink()
        (self.live / 'game/index.html').write_text('user edit')
        with self.assertRaises(ValueError):
            runtime.activate_build(self.b, self.live)
        self.assertEqual(self.active(), 'user edit')

    def test_failed_checks_and_incomplete_build_rejected(self):
        (self.a / 'INCOMPLETE.txt').write_text('not ready')
        with self.assertRaises(ValueError):
            runtime.activate_build(self.a, self.live)
        (self.a / 'INCOMPLETE.txt').unlink()
        receipt = self.a / 'build-test.json'
        data = json.loads(receipt.read_text())
        data['checks'][0]['exitCode'] = 1
        receipt.write_text(json.dumps(data))
        with self.assertRaises(ValueError):
            runtime.activate_build(self.a, self.live)

    def test_crash_after_archiving_restores_previous(self):
        runtime.activate_build(self.a, self.live)
        move = runtime._move
        def crash(root, source, target):
            if target.resolve() == (self.live / 'game').resolve():
                raise OSError('simulated disk failure')
            return move(root, source, target)
        with patch.object(runtime, '_move', side_effect=crash):
            with self.assertRaises(OSError):
                runtime.activate_build(self.b, self.live)
        self.assertFalse((self.live / 'game').exists())
        runtime.recover_runtime(self.live)
        self.assertEqual(self.active(), 'a')
        runtime.activate_build(self.b, self.live)
        self.assertEqual(self.active(), 'b')

    def test_crash_after_activation_completes_commit(self):
        runtime.activate_build(self.a, self.live)
        write = runtime._write
        def crash(path, value):
            if path.name == 'runtime-state.json':
                raise OSError('simulated interruption')
            return write(path, value)
        with patch.object(runtime, '_write', side_effect=crash):
            with self.assertRaises(OSError):
                runtime.activate_build(self.b, self.live)
        self.assertEqual(self.active(), 'b')
        runtime.recover_runtime(self.live)
        runtime.rollback_runtime(self.live)
        self.assertEqual(self.active(), 'a')

    def test_lock_excludes_second_writer(self):
        with runtime._lock(self.live):
            with self.assertRaises(FileExistsError):
                runtime.activate_build(self.a, self.live)
        runtime.activate_build(self.a, self.live)

    def test_corrupt_archive_refuses_rollback(self):
        first = runtime.activate_build(self.a, self.live)
        runtime.activate_build(self.b, self.live)
        archive = self.live / 'versions' / first['state']['current'] / 'site/index.html'
        archive.write_text('changed')
        with self.assertRaises(ValueError):
            runtime.rollback_runtime(self.live)
        self.assertEqual(self.active(), 'b')

    def test_recovery_never_removes_live_process_lock(self):
        with runtime._lock(self.live):
            with self.assertRaisesRegex(ValueError, 'still alive'):
                runtime.recover_runtime(self.live)
            self.assertTrue((self.live / '.sync.lock').exists())

    def test_dead_process_lock_recovery(self):
        (self.live / '.sync.lock').write_text(json.dumps(dict(pid=123456, token='old')))
        with patch.object(runtime, '_process_alive', return_value=False):
            runtime.recover_runtime(self.live)
        self.assertFalse((self.live / '.sync.lock').exists())

    def test_live_map_binding_rejects_old_receipts_and_new_saves(self):
        editable = self.root / 'editable'
        editable.mkdir()
        path = editable / 'map.otbm'
        path.write_bytes(b'map fixture')
        receipt_path = self.a / 'build-test.json'
        receipt = json.loads(receipt_path.read_text())
        with patch.object(runtime, 'sidecars', return_value={}):
            with self.assertRaisesRegex(ValueError, 'map binding'):
                runtime.activate_build(self.a, self.live, path)
            receipt['mapFiles'] = {'map.otbm': hashlib.sha256(path.read_bytes()).hexdigest()}
            receipt_path.write_text(json.dumps(receipt))
            runtime.activate_build(self.a, self.live, path)
            path.write_bytes(b'new save')
            with self.assertRaisesRegex(ValueError, 'map binding'):
                runtime.activate_build(self.a, self.live, path)
            self.assertEqual(self.active(), 'a')

    def test_map_change_during_staging_blocks_activation(self):
        folder = self.root / 'edit-during-build'
        folder.mkdir()
        path = folder / 'editable.otbm'
        path.write_bytes(b'fixture')
        real_restore = runtime.restore_build
        def restore(*args):
            result = real_restore(*args)
            path.write_bytes(b'new save')
            return result
        receipt_path = self.a / 'build-test.json'
        receipt = json.loads(receipt_path.read_text())
        receipt['mapFiles'] = {path.name: hashlib.sha256(path.read_bytes()).hexdigest()}
        receipt_path.write_text(json.dumps(receipt))
        with patch.object(runtime, 'sidecars', return_value={}), patch.object(runtime, 'restore_build', side_effect=restore):
            with self.assertRaisesRegex(ValueError, 'map binding'):
                runtime.activate_build(self.a, self.live, path)
        self.assertFalse((self.live / 'game').exists())

    def test_recovery_guard_excludes_second_recovery(self):
        with runtime._recovery_guard(self.live):
            with self.assertRaises(OSError):
                runtime.recover_runtime(self.live)
        runtime.recover_runtime(self.live)

    def test_recovery_guard_releases_after_process_death(self):
        import subprocess
        program = "import sys,os;from pathlib import Path;sys.path.insert(0,sys.argv[1]);from map_sync.managed_runtime import _recovery_guard;guard=_recovery_guard(Path(sys.argv[2]));guard.__enter__();os._exit(0)"
        subprocess.run([sys.executable, '-c', program, str(Path(__file__).resolve().parents[1] / 'tools'), str(self.live)], check=True)
        runtime.recover_runtime(self.live)


if __name__ == '__main__':
    unittest.main()
