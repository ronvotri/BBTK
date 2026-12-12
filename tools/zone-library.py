#!/usr/bin/env python3
"""Inspect/add/remove reviewed overlay definitions; print a new candidate JSON only."""
import argparse
import sys

from map_sync.region_package import compact
from map_sync.region_paste_plan import snapshot
from map_sync.zone_editor import selection_from_cli
from map_sync.zone_library import POLICIES, edit_library, load_library, validate_library


def main():
    p=argparse.ArgumentParser(description=__doc__)
    modes=p.add_mutually_exclusive_group(required=True)
    modes.add_argument('--inspect',action='store_true')
    modes.add_argument('--add',choices=tuple(POLICIES))
    modes.add_argument('--remove',action='store_true')
    p.add_argument('--map',required=True)
    p.add_argument('--library')
    p.add_argument('--expected-library-sha')
    p.add_argument('--expected-review-sha')
    p.add_argument('--key')
    p.add_argument('--rect',nargs=4,type=int)
    p.add_argument('--floors',nargs='+',type=int)
    p.add_argument('--brush')
    p.add_argument('--confirm-candidate-only',action='store_true')
    a=p.parse_args()
    try:
        previous=load_library(a.library) if a.library else None
        if a.inspect:
            if previous is None or any(v is not None for v in
                    (a.key,a.rect,a.floors,a.brush,a.expected_library_sha,a.expected_review_sha)) or a.confirm_candidate_only:
                raise ValueError('Inspect takes map and library only')
            result=validate_library(previous,snapshot(a.map)[0])
        else:
            if a.add and (not a.rect or not a.floors):
                raise ValueError('Exact rectangle and floors required')
            if a.remove and (a.rect is not None or a.floors is not None or a.brush is not None):
                raise ValueError('Remove does not accept geometry')
            result=edit_library(a.map,operation='add' if a.add else 'remove',
                key=a.key,kind=a.add,selection=selection_from_cli(a.rect,a.floors,a.brush) if a.add else None,
                previous=previous,expected_library_sha=a.expected_library_sha,
                expected_review_sha=a.expected_review_sha,confirm=a.confirm_candidate_only)
        print(compact(result))
    except (OSError,ValueError,KeyError,TypeError,RuntimeError,AttributeError,IndexError) as exc:
        print('Zone library failed: '+str(exc),file=sys.stderr)
        return 2
    return 0


if __name__=='__main__':
    sys.exit(main())
