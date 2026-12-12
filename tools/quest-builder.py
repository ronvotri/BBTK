#!/usr/bin/env python3
"""Quest Builder draft templates, conservative choices and saved-map review."""
import argparse
from pathlib import Path
import sys

from map_sync.quest_builder import KINDS, template, strict_json, load_catalogue, review_map, authoring_choices
from map_sync.region_package import compact


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--template',choices=KINDS)
    modes.add_argument('--catalogue',action='store_true')
    modes.add_argument('--choices',action='store_true',help='Base catalogue and exact saved-map NPC anchors')
    modes.add_argument('--validate',help='Local quest draft JSON')
    parser.add_argument('--map',help='Saved target OTBM for NPC and objective evidence')
    args=parser.parse_args()
    try:
        if args.template:
            if args.map:
                raise ValueError('Template does not take a map')
            result=template(args.template)
        else:
            if args.catalogue and args.map:
                raise ValueError('Catalogue does not take a map')
            if (args.validate or args.choices) and not args.map:
                raise ValueError('Draft validation/choices require a saved target map')
            repository=Path(__file__).resolve().parents[1]
            catalogue=load_catalogue(repository)
            result=(catalogue if args.catalogue else authoring_choices(args.map,catalogue)
                    if args.choices else review_map(strict_json(args.validate),args.map,catalogue))
        print(compact(result))
    except (OSError,ValueError,KeyError,TypeError,RuntimeError,AttributeError,IndexError) as exc:
        print('Quest Builder failed: '+str(exc),file=sys.stderr)
        return 2
    return 0


if __name__=='__main__':
    sys.exit(main())
