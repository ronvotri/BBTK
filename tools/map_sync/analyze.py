"""One explicit Analyze action: immutable backup, two inventories, semantic report."""
from pathlib import Path
import json
from .backup import backup
from .inventory import inventory, diff
from .validate import validate
from .bindings import check_bindings


def analyze(map_path, baseline, output, backups, original_source, progress=None, repository=None, policy='lossless-editor-save-v1'):
    map_path, baseline, output, original = [Path(p).resolve() for p in (map_path, baseline, output, original_source)]
    if (output.is_relative_to(original) or output.is_relative_to(Path(__file__).resolve().parents[2])
            or output.is_relative_to(map_path.parent)
            or output.is_relative_to(baseline.parent)):
        raise ValueError('Analysis output must be separate from original/editable/baseline maps')
    # Never adopt a half-written previous run or replace an existing report.
    output.mkdir(parents=True, exist_ok=False)
    marker = output / 'INCOMPLETE.txt'
    marker.write_text('Analysis in progress; not a runtime/build.\n', encoding='utf-8')
    def stage(message):
        if progress is not None:
            progress(message)
    stage('Backing up the editable OTBM and referenced XML files...')
    saved = backup(map_path, backups, original)
    frozen_map = Path(saved['backup']) / saved['map']
    stage('Reading every tile and actor from the frozen map copy...')
    current = inventory(frozen_map, output / 'edited.sqlite')
    for value in current['files'].values():
        # Sidecars may be nested: inventory name is a display label only, so
        # compare exact file digests against the complete backup manifest.
        if value['sha256'] not in saved['files'].values():
            raise ValueError('Immutable backup changed before analysis')
    stage('Reading the baseline map and its referenced XML files...')
    inventory(baseline, output / 'baseline.sqlite')
    stage('Comparing semantic objects and writing the change report...')
    result = diff(output / 'baseline.sqlite', output / 'edited.sqlite')
    stage('Checking UID preservation, teleport destinations, spawn structure and source XML definitions...')
    validation = validate(output / 'baseline.sqlite', output / 'edited.sqlite', original_source=original, allow_uid_removal=policy=='studio-world-v3')
    bindings = None
    if repository is not None:
        stage('Checking structured runtime bindings without changing fingerprints or overlays...')
        bindings = check_bindings(output / 'baseline.sqlite', output / 'edited.sqlite', repository, allow_terrain=policy=='studio-world-v3')
    blocked = validation['status'] == 'BLOCKED' or (bindings is not None and bindings['status'] == 'BLOCKED')
    result.update(status='BLOCKED' if blocked else 'WARNING', validation=validation, bindings=bindings,
                  runtimeWritten=False, runtimeReady=False,
                  backup=saved['backup'],
                  pending=['Overlay/fingerprint reconciliation', 'Gameplay definitions/collision validation',
                           'Runtime radius/respawn adapter', 'Old-save safe landing', 'Build Test and runtime rollback'])
    report = output / 'changes.json'
    report.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    lines = ['BBTK MAP SYNC — ANALYZE ONLY', 'Runtime chưa được đồng bộ hoặc kiểm chứng.', '', 'Thay đổi semantic:']
    lines += [f'{kind}: {count}' for kind, count in result['summary'].items()]
    if not result['summary']:
        lines.append('Không có thay đổi semantic.')
    lines += ['', result['movementInference'], '', 'Còn phải kiểm tra:'] + result['pending']
    lines += ['', 'Kiểm tra cấu trúc: ' + validation['status']]
    for finding in validation['findings']:
        lines.append(f"{finding['severity']} {finding['code']} {finding['identity']} ({finding['provenance']})")
    if bindings is not None:
        lines += ['', 'Liên kết runtime: ' + bindings['status']]
        for finding in bindings['findings']:
            lines.append(f"{finding['severity']} {finding['code']} {finding['source']} {finding.get('position', '')}")
    (output / 'changes.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    marker.unlink()
    stage('Analysis report ready. Runtime has not been changed.')
    return {'status': result['status'], 'summary': result['summary'], 'report': str(report),
            'validation': {'status': validation['status'], 'counts': validation['counts']},
            'backup': saved['backup'], 'runtimeWritten': False, 'runtimeReady': False}
