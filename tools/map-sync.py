"""Protected map analysis, verified isolated builds and managed LOCAL test activation."""
import argparse
import json
import sqlite3
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from map_sync.inventory import inventory, diff
from map_sync.backup import backup, restore_copy
from map_sync.analyze import analyze
from map_sync.reconcile import reconcile, POLICIES
from map_sync.build_test import build_test
from map_sync.restore_build import restore_build
from map_sync.managed_runtime import init_runtime, activate_build, rollback_runtime, recover_runtime, inspect_runtime


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    p = sub.add_parser('inventory')
    p.add_argument('map', type=Path)
    p.add_argument('--output', type=Path, required=True)
    p = sub.add_parser('diff')
    p.add_argument('previous', type=Path)
    p.add_argument('current', type=Path)
    p.add_argument('--report', type=Path, required=True)
    p = sub.add_parser('backup')
    p.add_argument('map', type=Path)
    p.add_argument('--directory', type=Path, required=True)
    p.add_argument('--original-source', type=Path, required=True)
    p = sub.add_parser('restore-copy')
    p.add_argument('backup', type=Path)
    p.add_argument('--destination', type=Path, required=True)
    p.add_argument('--original-source', type=Path, required=True)
    p = sub.add_parser('analyze')
    p.add_argument('--map', type=Path, required=True)
    p.add_argument('--baseline', type=Path, required=True)
    p.add_argument('--output-directory', type=Path, required=True)
    p.add_argument('--backup-directory', type=Path, required=True)
    p.add_argument('--original-source', type=Path, required=True)
    p.add_argument('--repository', type=Path, default=Path(__file__).resolve().parents[1])
    p = sub.add_parser('reconcile')
    p.add_argument('--policy', choices=POLICIES, default=POLICIES[0])
    p.add_argument('--previous', type=Path, required=True)
    p.add_argument('--current', type=Path, required=True)
    p.add_argument('--staged-world', type=Path, required=True)
    p.add_argument('--repository', type=Path, default=Path(__file__).resolve().parents[1])
    p.add_argument('--output', type=Path, required=True)
    p = sub.add_parser('build-test')
    p.add_argument('--policy', choices=POLICIES, default=POLICIES[0])
    p.add_argument('--map', type=Path, required=True)
    p.add_argument('--baseline', type=Path, required=True)
    p.add_argument('--output-directory', type=Path, required=True)
    p.add_argument('--backup-directory', type=Path, required=True)
    p.add_argument('--original-source', type=Path, required=True)
    p.add_argument('--repository', type=Path, default=Path(__file__).resolve().parents[1])
    p = sub.add_parser('restore-build')
    p.add_argument('build', type=Path)
    p.add_argument('--destination', type=Path, required=True)
    p.add_argument('--original-source', type=Path, required=True)
    for command in ('init-runtime', 'activate-build', 'rollback-runtime', 'recover-runtime', 'inspect-runtime'):
        p = sub.add_parser(command)
        p.add_argument('--runtime-root', type=Path, required=True)
        if command == 'init-runtime':
            p.add_argument('--original-source', type=Path, required=True)
            p.add_argument('--protect', type=Path, action='append', default=[])
        if command == 'activate-build':
            p.add_argument('build', type=Path)
            p.add_argument('--map', type=Path)
    args = parser.parse_args()
    if args.command == 'init-runtime':
        result = init_runtime(args.runtime_root, args.original_source, args.protect)
    elif args.command == 'activate-build':
        result = activate_build(args.build, args.runtime_root, args.map)
    elif args.command in ('rollback-runtime', 'recover-runtime', 'inspect-runtime'):
        result = {'rollback-runtime': rollback_runtime, 'recover-runtime': recover_runtime,
                  'inspect-runtime': inspect_runtime}[args.command](args.runtime_root)
    elif args.command == 'restore-build':
        result = restore_build(args.build, args.destination, args.original_source)
    elif args.command == 'build-test':
        result = build_test(args.map, args.baseline, args.output_directory, args.backup_directory,
                            args.original_source, args.repository,
                            progress=lambda message: print(message, file=sys.stderr, flush=True), policy=args.policy)
    elif args.command == 'reconcile':
        result = reconcile(args.previous, args.current, args.staged_world, args.repository, args.output, args.policy)
    elif args.command == 'analyze':
        result = analyze(args.map, args.baseline, args.output_directory, args.backup_directory, args.original_source,
                         progress=lambda message: print(message, file=sys.stderr, flush=True), repository=args.repository)
    elif args.command == 'inventory':
        result = inventory(args.map, args.output)
    elif args.command == 'restore-copy':
        result = restore_copy(args.backup, args.destination, args.original_source)
    elif args.command == 'backup':
        result = backup(args.map, args.directory, args.original_source)
    else:
        result = diff(args.previous, args.current)
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
        lines = ['BBTK MAP SYNC — ANALYZE ONLY',
                 'Chua dong bo/build runtime. Phai kiem tra overlay va gameplay truoc Sync.', '', 'Tong thay doi:']
        lines += [f'  {kind}: {count}' for kind, count in result['summary'].items()]
        if not result['summary']:
            lines.append('  Khong co thay doi semantic.')
        lines += ['', 'Chi tiet (toi da2000):']
        for row in result['changes']:
            value = row['after'] or row['before']
            name = value.get('attributes', {}).get('name', '') if isinstance(value, dict) else ''
            lines.append(f"  {row['change']} {row['kind']} {row['identity']} {name}")
        lines += ['', result['movementInference']]
        args.report.with_suffix('.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(json.dumps(result if args.command != 'diff' else result['summary'], ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, sqlite3.Error, ET.ParseError) as error:
        managed = len(sys.argv) > 1 and sys.argv[1] in (
            'init-runtime', 'activate-build', 'rollback-runtime', 'recover-runtime', 'inspect-runtime')
        print(json.dumps({'status': 'BLOCKED', 'error': str(error),
                          'runtimeWritten': None if managed else False,
                          'managedTestRuntime': managed, 'recoveryMayBeNeeded': managed},
                         ensure_ascii=False), file=sys.stderr)
        raise SystemExit(2)
