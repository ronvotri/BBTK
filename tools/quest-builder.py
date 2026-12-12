#!/usr/bin/env python3
"""Quest Builder draft templates, conservative choices and saved-map review."""
import argparse
from pathlib import Path
import sys

from map_sync.quest_builder import KINDS, template, strict_json, load_catalogue, review_map, authoring_choices
from map_sync.region_package import compact
from map_sync.quest_candidate import export_candidate


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--template',choices=KINDS)
    modes.add_argument('--catalogue',action='store_true')
    modes.add_argument('--choices',action='store_true',help='Base catalogue and exact saved-map NPC anchors')
    modes.add_argument('--validate',help='Local quest draft JSON')
    modes.add_argument('--export-candidate',help='Export reviewed quest draft as inert test-only envelope')
    parser.add_argument('--expected-review-sha',help='Exact SHA-256 of the current review report')
    parser.add_argument('--confirm-test-only',action='store_true',help='Explicitly confirm test-only candidate export')
    parser.add_argument('--map',help='Saved target OTBM for NPC and objective evidence')
    args=parser.parse_args()
    try:
        if not args.export_candidate and (args.expected_review_sha is not None or args.confirm_test_only):
            raise ValueError('Export approval flags require --export-candidate')
        if args.export_candidate:
            if not args.map or not args.expected_review_sha or not args.confirm_test_only:
                raise ValueError('Candidate export requires map, expected review SHA and explicit test-only confirmation')
            result=export_candidate(strict_json(args.export_candidate),args.map,Path(__file__).resolve().parents[1],
                                    expected_review_sha=args.expected_review_sha,confirm_test_only=args.confirm_test_only)
        elif args.template:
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
