#!/usr/bin/env python3
"""Emit a read-only Smart Region analysis JSON document to stdout."""
import argparse
import json
import sys

from map_sync.smart_region import Selection, analyze
from map_sync.region_preview import preview


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--map', required=True, help='Source OTBM map')
    parser.add_argument('--source-profile', required=True, help='Source profile JSON')
    parser.add_argument('--target-profile', help='BBTK profile JSON (required for analysis)')
    parser.add_argument('--preview', action='store_true', help='Render a bounded single-floor source preview instead of analyzing')
    parser.add_argument('--rect', type=int, nargs=4, required=True, metavar=('X1', 'Y1', 'X2', 'Y2'))
    parser.add_argument('--floors', type=int, nargs='+', required=True, help='Explicit Z values, 0..15')
    args = parser.parse_args()
    try:
        selected = Selection(tuple(args.rect), tuple(sorted(args.floors)))
        if args.preview:
            report = preview(args.map, selected, args.source_profile)
        else:
            if not args.target_profile:
                raise ValueError('Analysis requires --target-profile')
            report = analyze(args.map, selected, args.source_profile, args.target_profile)
        # ASCII JSON escapes Unicode losslessly on Windows console/code pages.
        print(json.dumps(report, indent=2, ensure_ascii=True, sort_keys=True))
    except (OSError, ValueError, KeyError, TypeError, RuntimeError) as exc:
        print('Smart Region scan failed: ' + str(exc), file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    sys.exit(main())
