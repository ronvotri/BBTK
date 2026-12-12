#!/usr/bin/env python3
"""Emit a read-only Smart Region analysis JSON document to stdout."""
import argparse
import json
import sys

from map_sync.smart_region import Selection, analyze
from map_sync.region_preview import preview
from map_sync.region_package import build_package, compact, read_package, verify_package
from map_sync.region_paste_plan import plan_paste
from map_sync.region_transaction import commit_geometry, rollback_geometry
from map_sync.region_metadata import plan_metadata
from map_sync.region_quest_reference import quest_reference
from map_sync.region_house_transaction import stage_house_town


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--map', help='Source OTBM map')
    parser.add_argument('--source-profile', help='Source profile JSON')
    parser.add_argument('--target-profile', help='BBTK profile JSON (required for analysis)')
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--preview', action='store_true', help='Render a bounded single-floor source preview instead of analyzing')
    modes.add_argument('--package', action='store_true', help='Create inert selected-region package on stdout')
    modes.add_argument('--verify-package', help='Check a saved Smart Copy JSON package (read-only)')
    modes.add_argument('--plan-paste', help='Plan placement of a Smart Copy JSON package (read-only)')
    modes.add_argument('--plan-metadata', help='Plan House/Town/NPC metadata for an existing package (read-only)')
    modes.add_argument('--quest-reference', help='Inspect Quest/AID/UID source evidence and target collisions for a package')
    parser.add_argument('--source-root', help='Optional explicit OT source root for actions and quest XML references')
    parser.add_argument('--target-root', help='Optional explicit target OT source root for registration review')
    modes.add_argument('--stage-geometry', help='Create a NEW disposable geometry candidate from a package')
    modes.add_argument('--stage-house-town', help='Create a NEW disposable House/Town map candidate from a package')
    modes.add_argument('--restore-geometry', help='Create a separate restored backup copy from a transaction directory')
    parser.add_argument('--scratch-root', help='Existing isolated output directory')
    parser.add_argument('--expected-plan-sha', help='Exact plan SHA256 from Smart Paste Preview')
    parser.add_argument('--confirm-geometry-only', action='store_true', help='Confirm rights and disposable simple-geometry-only scope')
    parser.add_argument('--expected-metadata-sha', help='Exact SHA256 from House/Town/NPC metadata plan')
    parser.add_argument('--confirm-house-town-only', action='store_true', help='Confirm rights and isolated House/Town scope; NPC remains pending')
    parser.add_argument('--allow-equivalent-remap', action='store_true', help='Explicitly permit existing static equivalent assets across 854 profiles; no asset creation')
    parser.add_argument('--target-map', help='Existing destination OTBM (read-only)')
    parser.add_argument('--anchor', type=int, nargs=3, metavar=('X','Y','Z'), help='Destination anchor at top selected floor')
    parser.add_argument('--rect', type=int, nargs=4, metavar=('X1', 'Y1', 'X2', 'Y2'))
    parser.add_argument('--floors', type=int, nargs='+', help='Explicit Z values, 0..15')
    args = parser.parse_args()
    try:
        if (args.source_root is not None or args.target_root is not None) and not args.quest_reference:
            raise ValueError('Reference roots require --quest-reference')
        if args.stage_house_town:
            if not all(v is not None for v in (args.map,args.source_profile,args.target_map,args.target_profile,args.anchor,args.scratch_root,args.expected_metadata_sha)) or args.rect is not None or args.floors is not None or args.expected_plan_sha is not None or args.confirm_geometry_only or args.allow_equivalent_remap:
                raise ValueError('House/Town stage requires package, map/profile inputs, anchor, scratch root and metadata plan hash')
            print(compact(stage_house_town(read_package(args.stage_house_town),args.map,args.source_profile,args.target_map,args.target_profile,args.anchor,args.scratch_root,args.expected_metadata_sha,confirm_house_town_only=args.confirm_house_town_only)))
            return 0
        if args.expected_metadata_sha is not None or args.confirm_house_town_only:
            raise ValueError('House/Town arguments require --stage-house-town')
        if args.stage_geometry:
            if not all(v is not None for v in (args.map,args.source_profile,args.target_map,args.target_profile,args.anchor,args.scratch_root,args.expected_plan_sha)) or args.rect is not None or args.floors is not None:
                raise ValueError('Geometry staging requires package, source/target maps and profiles, anchor, scratch root and exact plan hash')
            print(compact(commit_geometry(read_package(args.stage_geometry),args.map,args.source_profile,
                args.target_map,args.target_profile,args.anchor,args.scratch_root,args.expected_plan_sha,
                confirm_geometry_only=args.confirm_geometry_only,allow_equivalent_remap=args.allow_equivalent_remap)))
            return 0
        if args.restore_geometry:
            if args.scratch_root is None or any(v is not None for v in (args.map,args.source_profile,args.target_map,args.target_profile,args.anchor,args.rect,args.floors,args.expected_plan_sha)) or args.confirm_geometry_only or args.allow_equivalent_remap:
                raise ValueError('Restore takes only transaction directory and original scratch root')
            print(compact(rollback_geometry(args.restore_geometry,args.scratch_root)))
            return 0
        if args.scratch_root is not None or args.expected_plan_sha is not None or args.confirm_geometry_only or args.allow_equivalent_remap:
            raise ValueError('Transaction arguments require a transaction mode')
        if args.quest_reference:
            if not all(v is not None for v in (args.map,args.source_profile,args.target_map,args.target_profile,args.anchor)) or args.rect is not None or args.floors is not None:
                raise ValueError('Quest reference requires package, source/target maps and profiles and destination anchor')
            print(compact(quest_reference(read_package(args.quest_reference),args.map,args.source_profile,args.target_map,args.target_profile,args.anchor,source_root=args.source_root,target_root=args.target_root)))
            return 0
        if args.plan_metadata:
            if not all(v is not None for v in (args.map,args.source_profile,args.target_map,args.target_profile,args.anchor)) or args.rect is not None or args.floors is not None:
                raise ValueError('Metadata plan requires package, source/target maps and profiles and destination anchor')
            print(compact(plan_metadata(read_package(args.plan_metadata),args.map,args.source_profile,args.target_map,args.target_profile,args.anchor)))
            return 0
        if args.plan_paste:
            if not all(v is not None for v in (args.map,args.source_profile,args.target_map,args.target_profile,args.anchor)) or args.rect is not None or args.floors is not None:
                raise ValueError('Paste plan requires package, actual source map/profile, target map/profile and anchor; selection comes from package')
            print(compact(plan_paste(read_package(args.plan_paste),args.map,args.source_profile,args.target_map,args.target_profile,args.anchor)))
            return 0
        if args.target_map is not None or args.anchor is not None:
            raise ValueError('Destination arguments require --plan-paste')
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
