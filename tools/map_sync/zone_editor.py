"""Zone Editor phase 1: saved-map native PZ evidence and inert zone review.

Only the existing exporter-proven legacy PZ bit (1) is interpreted.
Arena and no-landing are explicit BBTK draft overlays, never inferred from
unreviewed OT flags, AID/UID, houses, or source Lua. No map writes.
"""
from collections import Counter
from pathlib import Path
import re

from .otbm import records
from .region_catalog import digest
from .region_package import compact
from .region_paste_plan import snapshot, Details
from .region_transaction import legacy_layout
from .smart_region import Selection, int_attr

MAX_CELLS=65536
MAX_REPORT=4*1024*1024
KINDS=('protection','arena','no-landing')
KEY=re.compile(r'[a-z0-9][a-z0-9-]{0,47}\Z')
PZ_BIT=1


def cells(selection):
    x1,y1,x2,y2=selection.rect
    return (x2-x1+1)*(y2-y1+1)*len(selection.floors)


def item_known(item):
    return (isinstance(item,list) and len(item)==4 and item[0]=='item'
            and all(item_known(child) for child in item[3]))


def tile_evidence(value):
    if value[0]!='tile':
        return {'state':'OPAQUE_TILE','flags':None,'nativePzBit':None}
    flags=int_attr(value[2],'3')
    evidence={'flags':flags,'nativePzBit':bool(flags&PZ_BIT)}
    if flags&~PZ_BIT or set(value[2])-{'3'}:
        state='UNSUPPORTED_TILE_FLAGS_OR_ATTRIBUTES'
    elif value[1] is not None:
        state='HOUSE_TILE_REVIEW'
    elif not value[3]:
        state='EMPTY_TILE'
    elif not all(item_known(item) for item in value[3]):
        state='OPAQUE_ITEM'
    else:
        state='PROTECTION' if flags&PZ_BIT else 'PLAIN'
    return {'state':state,**evidence}


def zone_review(map_path, selection, *, kind=None, operation=None, zone_key=None):
    if not isinstance(selection,Selection) or cells(selection)>MAX_CELLS:
        raise ValueError('Zone selection exceeds 65536 cells')
    if kind is None:
        if operation is not None or zone_key is not None:
            raise ValueError('Scan does not take zone draft fields')
    else:
        if kind not in KINDS or operation not in ('add','remove'):
            raise ValueError('Explicit supported zone operation required')
        if not isinstance(zone_key,str) or not KEY.fullmatch(zone_key):
            raise ValueError('Zone key requires a lowercase stable slug')
        if operation=='remove' and kind!='protection':
            raise ValueError('Overlay removal requires a future existing-zone library')
    path=Path(map_path).resolve(strict=True)
    before,_=snapshot(path)
    header,_=legacy_layout(path.read_bytes())
    version,width,height,major,minor=header
    x1,y1,x2,y2=selection.rect
    if x2>=width or y2>=height:
        raise ValueError('Zone selection outside declared legacy map extent')
    selected={}
    for row,key,value in records(path):
        if row!='tile':
            continue
        pos=tuple(map(int,key.split(',')))
        if not selection.contains(pos):
            continue
        if pos in selected:
            raise ValueError('Duplicate selected tile: '+key)
        selected[pos]=tile_evidence(value)

    # Row runs are complete evidence (not just a capped sample), ordered by
    # floor, Y, X. Missing cells stay explicit. Bound by the cell budget.
    runs=[]
    counts=Counter()
    changes=Counter()
    details=Details()
    blockers=Counter()
    floors=[]
    def decision(pos,e):
        state=e['state']
        if kind is None:
            return 'INSPECT_ONLY',None
        if kind=='no-landing' and state=='MISSING':
            return 'OVERLAY_VOID',None
        if state not in ('PLAIN','PROTECTION'):
            return 'BLOCKED',state
        if kind=='protection':
            want=operation=='add'
            return ('UNCHANGED' if e['nativePzBit']==want else
                    'SET_PZ_BIT' if want else 'CLEAR_PZ_BIT'),None
        if kind=='arena' and e['nativePzBit']:
            return 'BLOCKED','ARENA_CONFLICTS_WITH_NATIVE_PZ'
        return 'OVERLAY_CANDIDATE',None

    for z in selection.floors:
        floor_counts=Counter()
        for y in range(y1,y2+1):
            last=None
            for x in range(x1,x2+1):
                pos=(x,y,z)
                e=selected.get(pos,{'state':'MISSING','flags':None,'nativePzBit':None})
                change,block=decision(pos,e)
                counts[e['state']]+=1
                floor_counts[e['state']]+=1
                changes[change]+=1
                if block:
                    blockers[block]+=1
                    details.add({'position':list(pos),'code':block,'flags':e['flags']})
                signature=(e['state'],e['flags'],change,block)
                if last and last[0]==signature:
                    last[1]['x2']=x
                else:
                    row={'z':z,'y':y,'x1':x,'x2':x,**e,'decision':change,'blocker':block}
                    runs.append(row)
                    last=(signature,row)
        floors.append({'z':z,'counts':dict(sorted(floor_counts.items()))})
    if snapshot(path)[0]!=before:
        raise ValueError('Saved map or sidecar changed during zone review')
    report={'schema':1,'phase':'zone-inspection' if kind is None else 'zone-draft-review',
            'readyToActivate':False,'map':before,'legacyHeader':{
                'version':version,'width':width,'height':height,'major':major,'minor':minor},
            'selection':{'rect':list(selection.rect),'floors':list(selection.floors)},
            'draft':None if kind is None else {
                'schema':'bbtk-zone-draft-v1','activation':'NONE','key':'bbtk.zone.'+zone_key,
                'kind':kind,'operation':operation,
                'policy':{'protection':'LEGACY_PZ_BIT_ONLY','arena':'CUSTOM_ARENA_REFERENCE_ONLY',
                          'no-landing':'BLOCK_FLY_LANDING_ONLY'}[kind]},
            'counts':{'cells':cells(selection),'presentTiles':len(selected),'states':dict(sorted(counts.items())),
                      'decisions':dict(sorted(changes.items()))},
            'floorCounts':floors,'runs':runs,
            'blockingTiles':dict(sorted(blockers.items())),'blockerEvidence':details.report(),
            'pending':['ZONE_WRITER_NOT_IMPLEMENTED','RUNTIME_ZONE_ADAPTER_REQUIRED',
                       'OVERLAP_AND_ROUTE_QA_REQUIRED','LOCAL_MAP_REVIEW_REQUIRED'],
            'limits':['Native protection only: legacy tile flag bit 1. Other bits retained as unsupported evidence.',
                      'Arena overlay does not enable PvP or erase native protection.',
                      'No-landing is a proposed landing restriction only; flying over and walking remain separate.',
                      'Selection floors are explicit; void and unknown cells are never synthesized into map tiles.',
                      'No item catalogue/collision proof, no map/sidecar/save or runtime writes.']}
    report['reviewSha256']=digest(report)
    if len(compact(report).encode('ascii'))>MAX_REPORT:
        raise ValueError('Zone report exceeds output budget; select a smaller region')
    return report
