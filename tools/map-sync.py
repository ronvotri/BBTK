"""Read-only Analyze Changes entry point; Sync/Build require subsequent validation."""
import argparse
import json
from pathlib import Path
from map_sync.inventory import inventory, diff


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
    args = parser.parse_args()
    if args.command == 'inventory':
        result = inventory(args.map, args.output)
    else:
        result = diff(args.previous, args.current)
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(result if args.command == 'inventory' else result['summary'], ensure_ascii=False))


if __name__ == '__main__':
    main()
