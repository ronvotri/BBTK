"""Versioned, map-bound candidate library for explicit BBTK overlays.
No native tile/map writes, save writes, or automatic runtime activation.
Integrity hashes are not signatures or proof of runtime admission.
"""
import json
from pathlib import Path
import re

from .region_catalog import digest
from .region_paste_plan import snapshot
from .smart_region import Selection
from .zone_editor import KEY, MAX_CELLS, BrushSelection, cells, zone_review, selection_document

SCHEMA='bbtk-zone-library-v1'
MASK_SCHEMA='bbtk-zone-library-v2'
HASH=re.compile(r'[0-9a-f]{64}\Z')
MAX_ZONES=512
MAX_TOTAL_CELLS=262144
MAX_BYTES=1024*1024
POLICIES={'no-landing':'BLOCK_FLY_LANDING_ONLY','arena':'CUSTOM_ARENA_REFERENCE_ONLY'}


def valid_hash(value):
    return isinstance(value,str) and HASH.fullmatch(value) is not None


def seal(source,zones):
    body={'schema':MASK_SCHEMA if any('brushRuns' in row for row in zones) else SCHEMA,'status':'REVIEWED_CANDIDATE','readyToActivate':False,
          'source':source,'zones':sorted(zones,key=lambda row:row['key'])}
    return {**body,'librarySha256':digest(body)}


def selection_of(row):
    if 'brushRuns' in row:
        if not isinstance(row['brushRuns'],list) or not all(isinstance(r,list) for r in row['brushRuns']):
            raise ValueError('Invalid brush runs')
        return BrushSelection(tuple(row['rect']),tuple(row['floors']),tuple(tuple(r) for r in row['brushRuns']))
    return Selection(tuple(row['rect']),tuple(row['floors']))


def overlaps(a,b):
    ax,ay,ax2,ay2=a['rect']
    bx,by,bx2,by2=b['rect']
    if not (set(a['floors'])&set(b['floors']) and ax<=bx2 and bx<=ax2 and ay<=by2 and by<=ay2):
        return False
    sa,sb=selection_of(a),selection_of(b)
    if isinstance(sa,BrushSelection):
        return any(sb.contains(p) for p in sa._positions)
    if isinstance(sb,BrushSelection):
        return any(sa.contains(p) for p in sb._positions)
    return True


def validate_library(document,source):
    if not isinstance(document,dict) or set(document)!={
            'schema','status','readyToActivate','source','zones','librarySha256'}:
        raise ValueError('Invalid zone library envelope')
    if (document['schema'] not in (SCHEMA,MASK_SCHEMA) or document['status']!='REVIEWED_CANDIDATE'
            or document['readyToActivate'] is not False):
        raise ValueError('Zone library must remain a reviewed candidate')
    if document['source']!=source:
        raise ValueError('Zone library belongs to different saved map or sidecar bytes; re-review required')
    if not valid_hash(document['librarySha256']) or document['librarySha256']!=digest(
            {k:v for k,v in document.items() if k!='librarySha256'}):
        raise ValueError('Zone library integrity mismatch')
    rows=document['zones']
    if not isinstance(rows,list) or len(rows)>MAX_ZONES:
        raise ValueError('Zone library exceeds definition budget')
    if document['schema']!=(MASK_SCHEMA if any(isinstance(r,dict) and 'brushRuns' in r for r in rows) else SCHEMA):
        raise ValueError('Zone library schema/geometry mismatch')
    seen=set()
    total=0
    arenas=[]
    for row in rows:
        if not isinstance(row,dict) or set(row)!={'key','kind','policy','rect','floors','reviewSha256'}|({'brushRuns'} if 'brushRuns' in row else set()):
            raise ValueError('Invalid zone definition')
        key=row['key']
        kind=row['kind']
        if (not isinstance(key,str) or not key.startswith('bbtk.zone.')
                or not KEY.fullmatch(key[len('bbtk.zone.'):]) or key in seen
                or not isinstance(kind,str) or kind not in POLICIES
                or row['policy']!=POLICIES[kind] or not valid_hash(row['reviewSha256'])
                or not isinstance(row['rect'],list) or not isinstance(row['floors'],list)):
            raise ValueError('Invalid or duplicate zone key/policy')
        size=cells(selection_of(row))
        total+=size
        if size>MAX_CELLS or total>MAX_TOTAL_CELLS:
            raise ValueError('Zone library exceeds cell budget')
        if kind=='arena':
            if any(overlaps(row,other) for other in arenas):
                raise ValueError('Conflicting Arena definitions on the same floor')
            arenas.append(row)
        seen.add(key)
    if [row['key'] for row in rows]!=sorted(seen):
        raise ValueError('Zone library entries must be canonically ordered')
    return document


def load_library(path):
    with Path(path).open('rb') as f:
        data=f.read(MAX_BYTES+1)
    if len(data)>MAX_BYTES:
        raise ValueError('Zone library exceeds byte budget')
    return json.loads(data)


def edit_library(map_path,*,operation,key,kind=None,selection=None,previous=None,
                 expected_library_sha=None,expected_review_sha=None,confirm=False):
    if confirm is not True:
        raise ValueError('Explicit candidate-only confirmation required')
    if not isinstance(key,str) or not KEY.fullmatch(key):
        raise ValueError('Zone key requires a lowercase stable slug')
    source,_=snapshot(map_path)
    if previous is None:
        if operation!='add' or expected_library_sha is not None:
            raise ValueError('Existing library and exact SHA required')
        rows=[]
    else:
        validate_library(previous,source)
        if expected_library_sha!=previous['librarySha256']:
            raise ValueError('Stale expected library SHA')
        rows=list(previous['zones'])
    full_key='bbtk.zone.'+key
    existing=next((row for row in rows if row['key']==full_key),None)
    if operation=='add':
        if existing:
            raise ValueError('Zone key already exists; remove explicitly before replacing')
        if kind not in POLICIES or not isinstance(selection,Selection) or not valid_hash(expected_review_sha):
            raise ValueError('Explicit overlay kind, exact geometry and fresh review SHA required')
        report=zone_review(map_path,selection,kind=kind,operation='add',zone_key=key)
        if report['map']!=source or report['reviewSha256']!=expected_review_sha:
            raise ValueError('Stale overlay review; review current saved map again')
        if report['blockingTiles'] or not report['counts']['decisions'].get('OVERLAY_CANDIDATE'):
            raise ValueError('Blocked or all-void overlay selection')
        rows.append({'key':full_key,'kind':kind,'policy':POLICIES[kind],
                     **selection_document(selection),
                     'reviewSha256':expected_review_sha})
    elif operation=='remove':
        if any(v is not None for v in (kind,selection,expected_review_sha)) or not existing:
            raise ValueError('Remove requires an existing key only, without geometry')
        rows.remove(existing)
    else:
        raise ValueError('Unknown library operation')
    if snapshot(map_path)[0]!=source:
        raise ValueError('Saved map or sidecar changed during library edit')
    return validate_library(seal(source,rows),source)
