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
sys.path.insert(0, str(Path(__file__).resolve().parent))
from map_sync.build_test import build_test
from map_sync.managed_runtime import activate_build, _verify_live_map
from map_sync.publish import publish_build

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
    request = urllib.request.Request(API + endpoint,
        data=None if body is None else json.dumps(body).encode(),
        headers={'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json',
                 'Content-Type': 'application/json', 'User-Agent': 'BBTK-Map-Studio'})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            raw = response.read()
            return json.loads(raw) if raw else {}
    finally:
        token = None
        fields.clear()


def latest_build(config):
    paths = sorted(Path(config['builds']).glob('*/build-test.json'), key=lambda p: p.stat().st_mtime, reverse=True)
    for path in paths:
        try:
            receipt = json.loads(path.read_text(encoding='utf8'))
            if receipt.get('status') == 'PASS' and receipt.get('worldFiles'):
                _verify_live_map(receipt, config['map'])
                return path.parent
        except (OSError, ValueError):
            continue
    raise ValueError('No new PASS build matches the current map. Save and run Build Test first.')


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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--studio', type=Path, required=True)
    parser.add_argument('action', choices=('build', 'publish', 'status', 'promote'))
    args = parser.parse_args()
    config = json.loads((args.studio / 'studio-config.json').read_text(encoding='utf8'))
    if args.action == 'build':
        output = Path(config['builds']) / ('build-test-' + uuid.uuid4().hex)
        result = build_test(config['map'], config['baseline'], output, config['backups'],
                            config['source'], config['repository'], progress=lambda x: print(x, flush=True),
                            policy=config['policy'])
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
            api(config['repository'], 'actions/workflows/map-preview.yml/dispatches',
                dict(ref=record['branch'], inputs=dict(mode='production', confirm='bbtk-web.pages.dev', expectedCommit=record['commit'])))
            result = dict(status='PRODUCTION_REQUESTED_WAITING_CI', commit=record['commit'], checks=record['checksUrl'])
    print(json.dumps(result, ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError) as error:
        print('BLOCKED: ' + str(error), file=sys.stderr)
        raise SystemExit(2)
