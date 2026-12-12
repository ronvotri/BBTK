#!/usr/bin/env python3
"""Inspect saved legacy map zones or review an inert BBTK zone draft."""
import argparse
import sys

from map_sync.region_package import compact
from map_sync.smart_region import Selection
from map_sync.zone_editor import KINDS, zone_review, selection_from_cli
from map_sync.zone_transaction import stage_protection
from map_sync.region_transaction import rollback_geometry


def main():
    p=argparse.ArgumentParser(description=__doc__)
    modes=p.add_mutually_exclusive_group(required=True)
    modes.add_argument('--scan',action='store_true')
    modes.add_argument('--review',choices=KINDS)
    modes.add_argument('--stage-protection',action='store_true')
    modes.add_argument('--restore-protection',metavar='TRANSACTION_DIR')
    p.add_argument('--map')
    p.add_argument('--rect',nargs=4,type=int,metavar=('X1','Y1','X2','Y2'))
    p.add_argument('--floors',nargs='+',type=int)
    p.add_argument('--brush',help='Canonical painted runs z,y,x1,x2 separated by semicolons; inspect/PZ only')
    p.add_argument('--scratch-root')
    p.add_argument('--expected-review-sha')
    p.add_argument('--confirm-protection-only',action='store_true')
    p.add_argument('--operation',choices=('add','remove'))
    p.add_argument('--key')
    a=p.parse_args()
    try:
        if a.restore_protection:
            if not a.scratch_root or not a.confirm_protection_only or any(v is not None for v in
                    (a.map,a.rect,a.floors,a.brush,a.operation,a.key,a.expected_review_sha)):
                raise ValueError('Restore requires original scratch root and explicit confirmation only')
            # Same verified rollback protocol. Accept only a PZ transaction
            # through this dedicated command, not geometry or house paste.
            import json
            from pathlib import Path
            manifest=json.loads((Path(a.restore_protection)/'transaction.json').read_text(encoding='utf-8'))
            if manifest.get('transactionKind')!='PROTECTION_ZONE':
                raise ValueError('Expected Protection Zone transaction')
            result=rollback_geometry(a.restore_protection,a.scratch_root)
        else:
            if not a.map or not a.rect or not a.floors:
                raise ValueError('Saved map, rectangle and exact floors required')
            selection=selection_from_cli(a.rect,a.floors,a.brush)
            if a.stage_protection:
                if not a.scratch_root or not a.expected_review_sha or not a.confirm_protection_only:
                    raise ValueError('Staging requires scratch root, fresh review SHA and explicit confirmation')
                result=stage_protection(a.map,selection,a.operation,a.key,a.scratch_root,a.expected_review_sha,
                                        confirm_protection_only=True)
            else:
                if a.scratch_root or a.expected_review_sha or a.confirm_protection_only:
                    raise ValueError('Transaction options require explicit staging or restore')
                result=zone_review(a.map,selection,kind=a.review,operation=a.operation,zone_key=a.key)
        print(compact(result))
    except (OSError,ValueError,KeyError,TypeError,RuntimeError,AttributeError,IndexError) as exc:
        print('Zone review failed: '+str(exc),file=sys.stderr)
        return 2
    return 0


if __name__=='__main__':
    sys.exit(main())
