#!/usr/bin/env python3
"""Inspect saved legacy map zones or review an inert BBTK zone draft."""
import argparse
import sys

from map_sync.region_package import compact
from map_sync.smart_region import Selection
from map_sync.zone_editor import KINDS, zone_review


def main():
    p=argparse.ArgumentParser(description=__doc__)
    modes=p.add_mutually_exclusive_group(required=True)
    modes.add_argument('--scan',action='store_true')
    modes.add_argument('--review',choices=KINDS)
    p.add_argument('--map',required=True)
    p.add_argument('--rect',nargs=4,type=int,required=True,metavar=('X1','Y1','X2','Y2'))
    p.add_argument('--floors',nargs='+',type=int,required=True)
    p.add_argument('--operation',choices=('add','remove'))
    p.add_argument('--key')
    a=p.parse_args()
    try:
        selection=Selection(tuple(a.rect),tuple(a.floors))
        print(compact(zone_review(a.map,selection,kind=a.review,operation=a.operation,zone_key=a.key)))
    except (OSError,ValueError,KeyError,TypeError,RuntimeError,AttributeError,IndexError) as exc:
        print('Zone review failed: '+str(exc),file=sys.stderr)
        return 2
    return 0


if __name__=='__main__':
    sys.exit(main())
