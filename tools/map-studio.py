"""Local Map Studio buttons. Network publication always requires a manual action."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import urllib.parse
import urllib.request
import uuid
import time
sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_sync.studio_support import load_config, environment, prepare_editor
from map_sync.build_test import build_test
from map_sync.managed_runtime import activate_build, _verify_live_map, relocate_runtime
from map_sync.publish import publish_build, validate_publication

API = 'https://api.github.com/repos/ronvotri/BBTK/'


def api(repository, endpoint, body=None):
    env = dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never')
    result = subprocess.run(['git', '-c', 'credential.username=ronvotri', '-c', 'credential.interactive=false',
                             '-C', str(repository), 'credential', 'fill'],
                            input=b'protocol=https\nhost=github.com\nusername=ronvotri\n\n',
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env)
    if result.returncode:
        raise ValueError('GitHub credential unavailable; sign in to GitHub with Git Credential Manager')
    fields = dict(line.split('=', 1) for line in result.stdout.decode().splitlines() if '=' in line)
    token = fields.get('password')
    if not token:
        raise ValueError('GitHub credential missing')
    try:
        from map_sync.github_http import request
        return request(API + endpoint,token,body)
    finally:
        token = None
        fields.clear()


def latest_build(config):
    paths = sorted(Path(config['builds']).glob('*/build-test.json'), key=lambda p: p.stat().st_mtime, reverse=True)
    for path in paths:
        try:
            receipt = json.loads(path.read_text(encoding='utf8'))
            if receipt.get('status') == 'PASS' and receipt.get('worldFiles'):
                if config.get('policy') and receipt.get('policy')!=config['policy']:
                    continue
                if config.get('policy') in ('studio-actors-v2','studio-world-v3') and not receipt.get('sourceFiles'):
                    continue
                from map_sync.source_variants import verify_source
                location = receipt.get('sourceRelativeToMap')
                if location and (Path(config['map']).resolve().parent / location).resolve() != Path(config['source']).resolve():
                    continue
                verify_source(receipt, config.get('source'))
                _verify_live_map(receipt, config['map'])
                validate_publication(path.parent, config['map'], config['repository'])
                return path.parent
        except (OSError, ValueError):
            continue
    raise ValueError('No new PASS build matches the current map, policy and source code. Save and run Build Test first.')


def latest_publication(config):
    paths = sorted(Path(config['history']).glob('publish-*.json'), key=lambda p: p.stat().st_mtime, reverse=True)
    for path in paths:
        record = json.loads(path.read_text(encoding='utf8'))
        if record.get('status') == 'PUSHED_WAITING_CI':
            return record
    raise ValueError('No published preview yet. Use Gui GitHub first.')


def preview_status(config, record):
    query = urllib.parse.urlencode({'branch': record['branch'], 'event': 'push', 'per_page': 10})
    runs = api(config['repository'], 'actions/workflows/map-preview.yml/runs?' + query)['workflow_runs']
    return next((r for r in runs if r['head_sha'] == record['commit']), None)


def online(config):
    environment(config)
    try:
        build = latest_build(config)
    except ValueError:
        output = Path(config['builds']) / ('build-test-' + uuid.uuid4().hex)
        build_test(config['map'], config['baseline'], output, config['backups'], config['source'],
                   config['repository'], progress=lambda x:print(x, flush=True), policy=config['policy'])
        relocate_runtime(config['runtime'],config['source'],(config['repository'],Path(config['map']).parent,Path(config['baseline']).parent))
        activate_build(output, config['runtime'], config['map'])
        build = output
    record = publish_build(build, config['map'], config['repository'], config['history'])
    print('Đã gửi GitHub: '+record['commitUrl'], flush=True)
    deadline = time.monotonic()+7200
    while time.monotonic()<deadline:
        run = preview_status(config, record)
        if run:
            print('GitHub: '+run['status']+' — '+run['html_url'], flush=True)
            if run['status']=='completed':
                if run['conclusion']!='success':
                    raise ValueError('CI/link thử FAIL. Link chính giữ nguyên. '+run['html_url'])
                break
        time.sleep(20)
    else:
        raise ValueError('CI chưa xong sau 2 giờ. Không phát hành; xem GitHub để theo dõi.')
    _verify_live_map(record, config['map'])
    from map_sync.source_variants import verify_source
    verify_source(record, config['source'])
    print('PASS — link thử: '+record['previewUrl'])
    if input('Gõ PHAT HANH để cập nhật link chính; Enter để dừng ở link thử: ').strip()!='PHAT HANH':
        print('Đã giữ ở link thử.'); return
    _verify_live_map(record, config['map'])
    remote=api(config['repository'], 'git/ref/heads/'+record['branch'])
    if remote['object']['sha']!=record['commit']:
        raise ValueError('Preview branch moved; production preserved')
    api(config['repository'], 'actions/workflows/map-preview.yml/dispatches',
        dict(ref=record['branch'], inputs=dict(mode='production', confirm='bbtk-web.pages.dev', expectedCommit=record['commit'])))
    print('Đã yêu cầu phát hành đúng commit '+record['commit']+'. GitHub đang kiểm thử/triển khai lại.')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--studio', type=Path, required=True)
    parser.add_argument('action', choices=('build', 'publish', 'status', 'promote', 'online', 'editor', 'check', 'menu', 'play'))
    args = parser.parse_args()
    config = load_config(args.studio)
    if args.action == 'menu':
        print('BBTK MAP STUDIO — '+config['studio'])
        print('1. Mở Map Editor\n2. Cập nhật game Local (Build Test → kích hoạt)\n3. Cập nhật game Online (Local → GitHub → link thử → xác nhận link chính)\n4. Kiểm tra môi trường\nEnter: Thoát')
        choice = input('Chọn: ').strip()
        if choice not in ('1','2','3','4'): return
        args.action = {'1':'editor','2':'build','3':'online','4':'check'}[choice]
    if args.action == 'check':
        print(json.dumps(environment(config), ensure_ascii=False)); return
    if args.action == 'play':
        entry = Path(config['runtime']) / 'game/index.html'
        if not entry.is_file():raise ValueError('Chưa có game Local PASS. Chạy cập nhật Local trước.')
        alias = config.get('gameEntryAlias')
        if alias and Path(alias).resolve() == entry.resolve():entry = Path(alias)
        if os.name == 'nt':os.startfile(entry.as_uri())
        else:
            import webbrowser
            webbrowser.open(entry.as_uri())
        print('Đã mở game Local: '+str(entry)); return
    if args.action == 'editor':
        environment(config)
        executable = prepare_editor(config)
        subprocess.Popen([str(executable), '--load-profile', '--profile-map', config['map'],
                          '--profile-client', str(args.studio.resolve() / 'Client'), '--profile-version', 'bbtk854'],
                         cwd=executable.parent, env=dict(os.environ, DME_RECOVERY_DIR=str(args.studio.resolve() / 'Recovery')))
        print('Đã mở đúng map: '+config['map']); return
    if args.action in ('online','publish') and Path(config['map']+'.npcs.json').exists():
        raise ValueError('Hội thoại Dewral đang thử nghiệm Local. Chưa hỗ trợ phát hành.')
    if args.action == 'online':
        online(config); return
    if args.action == 'build':
        output = Path(config['builds']) / ('build-test-' + uuid.uuid4().hex)
        result = build_test(config['map'], config['baseline'], output, config['backups'],
                            config['source'], config['repository'], progress=lambda x: print(x, flush=True),
                            policy=config['policy'])
        preview = output / 'runtime/dist/index.html'
        if (output / 'runtime/production-test').is_dir():
            _verify_live_map(json.loads((output/'build-test.json').read_text(encoding='utf8')),config['map'])
            import webbrowser
            webbrowser.open(preview.as_uri())
            print('Đã tạo bản chơi thử NPC riêng. Game đang dùng vẫn được giữ nguyên. '+str(preview))
            return
        relocate_runtime(config['runtime'],config['source'],(config['repository'],Path(config['map']).parent,Path(config['baseline']).parent))
        activate_build(output, config['runtime'], config['map'])
    elif args.action == 'publish':
        result = publish_build(latest_build(config), config['map'], config['repository'], config['history'])
        print('GitHub: ' + result['commitUrl'])
        print('Kiem tra CI: ' + result['checksUrl'])
        print('Link thu (chi doi sau khi CI/deploy PASS): ' + result['previewUrl'])
    else:
        record = latest_publication(config)
        run = preview_status(config, record)
        if args.action == 'status':
            result = dict(status='WAITING' if run is None else run['status'],
                          conclusion=None if run is None else run['conclusion'],
                          checks=record['checksUrl'] if run is None else run['html_url'], preview=record['previewUrl'])
        else:
            _verify_live_map(record, config['map'])
            from map_sync.source_variants import verify_source
            verify_source(record, config.get('source'))
            if not run or run['status'] != 'completed' or run['conclusion'] != 'success':
                raise ValueError('Preview has not passed GitHub build/deploy; production remains unchanged')
            remote = api(config['repository'], 'git/ref/heads/' + record['branch'])
            if remote['object']['sha'] != record['commit']:
                raise ValueError('Preview branch moved; publish/test a new snapshot first')
            print('Ban da test: ' + record['commitUrl'])
            print('Se cap nhat: https://bbtk-web.pages.dev/ ; KHONG merge main.')
            if input('Nhap PHAT HANH de xac nhan (Enter de huy): ').strip() != 'PHAT HANH':
                print('Da huy. Link chinh giu nguyen.')
                return
            _verify_live_map(record, config['map'])
            api(config['repository'], 'actions/workflows/map-preview.yml/dispatches',
                dict(ref=record['branch'], inputs=dict(mode='production', confirm='bbtk-web.pages.dev', expectedCommit=record['commit'])))
            result = dict(status='PRODUCTION_REQUESTED_WAITING_CI', commit=record['commit'], checks=record['checksUrl'])
    # Full manifests stay in the immutable build/publication JSON files.
    # The owner-facing launcher should not dump thousands of resource hashes.
    visible = {key:value for key,value in result.items()
               if key not in ('sourceFiles','worldFiles','mapFiles','sourceRoot','sourceRelativeToMap')}
    print(json.dumps(visible, ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError) as error:
        print('BLOCKED: ' + str(error), file=sys.stderr)
        raise SystemExit(2)
