#!/usr/bin/env python3
"""Export reviewed No Landing library entries for an exact Studio world. Stdout only."""
import argparse
import sys
from map_sync.region_package import compact
from map_sync.zone_library import load_library
from map_sync.zone_candidate import export_candidate


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--map',required=True)
    p.add_argument('--library',required=True)
    p.add_argument('--repository',required=True)
    p.add_argument('--expected-library-sha',required=True)
    p.add_argument('--confirm-test-only',action='store_true')
    a=p.parse_args()
    try:
        result=export_candidate(load_library(a.library),a.map,a.repository,
            expected_library_sha=a.expected_library_sha,confirm_test_only=a.confirm_test_only)
        print(compact(result))
    except (OSError,ValueError,KeyError,TypeError,RuntimeError,AttributeError,IndexError) as exc:
        print('Zone candidate failed: '+str(exc),file=sys.stderr)
        return 2
    return 0


if __name__=='__main__':
    sys.exit(main())
