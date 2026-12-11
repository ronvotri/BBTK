#!/usr/bin/env python3
"""Emit a read-only Smart Region analysis JSON document to stdout."""
import argparse
import json
import sys

from map_sync.smart_region import Selection, analyze
from map_sync.region_preview import preview
from map_sync.region_package import build_package, compact, read_package, verify_package


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--map', help='Source OTBM map')
    parser.add_argument('--source-profile', help='Source profile JSON')
    parser.add_argument('--target-profile', help='BBTK profile JSON (required for analysis)')
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--preview', action='store_true', help='Render a bounded single-floor source preview instead of analyzing')
    modes.add_argument('--package', action='store_true', help='Create inert selected-region package on stdout')
    modes.add_argument('--verify-package', help='Check a saved Smart Copy JSON package (read-only)')
    parser.add_argument('--rect', type=int, nargs=4, metavar=('X1', 'Y1', 'X2', 'Y2'))
    parser.add_argument('--floors', type=int, nargs='+', help='Explicit Z values, 0..15')
    args = parser.parse_args()
    try:
        if args.verify_package:
            if any(v is not None for v in (args.map,args.source_profile,args.target_profile,args.rect,args.floors)):
                raise ValueError('Package verification takes only the package path')
            print(compact(verify_package(read_package(args.verify_package))))
            return 0
        if not all(v is not None for v in (args.map,args.source_profile,args.rect,args.floors)):
            raise ValueError('Source mode requires --map, --source-profile, --rect and --floors')
        selected = Selection(tuple(args.rect), tuple(sorted(args.floors)))
        if args.package:
            print(compact(build_package(args.map, selected, args.source_profile)))
            return 0
        if args.preview:
            report = preview(args.map, selected, args.source_profile)
        else:
            if not args.target_profile:
                raise ValueError('Analysis requires --target-profile')
            report = analyze(args.map, selected, args.source_profile, args.target_profile)
        # ASCII JSON escapes Unicode losslessly on Windows console/code pages.
        print(json.dumps(report, indent=2, ensure_ascii=True, sort_keys=True))
    except (OSError, ValueError, KeyError, TypeError, RuntimeError, AttributeError, IndexError) as exc:
        print('Smart Region scan failed: ' + str(exc), file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    sys.exit(main())
