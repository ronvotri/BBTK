#!/usr/bin/env python3
"""Plan or stage a disposable append-only static catalogue extension."""
import argparse
import sys
from map_sync.region_package import compact, read_package
from map_sync.region_asset_sync import plan_asset_sync, stage_asset_sync


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--plan',action='store_true')
    modes.add_argument('--stage',action='store_true')
    parser.add_argument('--package',required=True)
    parser.add_argument('--map',required=True)
    parser.add_argument('--source-profile',required=True)
    parser.add_argument('--target-map',required=True)
    parser.add_argument('--target-profile',required=True)
    parser.add_argument('--scratch-root')
    parser.add_argument('--expected-plan-sha')
    parser.add_argument('--confirm-asset-sync',action='store_true')
    args=parser.parse_args()
    try:
        # Output only to isolated scratch. Never use a package folder itself
        # as a write path; staging uses a fresh random directory.
        values=(read_package(args.package),args.map,args.source_profile,args.target_map,args.target_profile)
        if args.plan:
            if args.scratch_root or args.expected_plan_sha or args.confirm_asset_sync:
                raise ValueError('Planning is read-only; do not provide staging arguments')
            result=plan_asset_sync(*values)
        else:
            if not args.scratch_root or not args.expected_plan_sha:
                raise ValueError('Stage requires scratch root and exact asset plan hash')
            result=stage_asset_sync(*values,args.scratch_root,args.expected_plan_sha,
                                    confirm_asset_sync=args.confirm_asset_sync)
        print(compact(result))
    except (OSError,ValueError,KeyError,TypeError,RuntimeError,AttributeError,IndexError) as exc:
        print('Smart Region asset sync failed: '+str(exc),file=sys.stderr)
        return 2
    return 0


if __name__=='__main__':
    sys.exit(main())
