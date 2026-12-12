"""Disposable native PZ-only transaction. Never writes the live map.

Use the same backup/candidate/rollback protocol as geometry transactions,
but modify only proven legacy tile flag payloads at the reviewed coordinates.
Arena/no-landing drafts are never mapped to a native bit here.
"""
from collections import Counter
from pathlib import Path
import shutil
import struct
import tempfile
import uuid

from .otbm import attributes, records
from .region_catalog import digest
from .region_package import compact
from .region_paste_plan import snapshot
from .region_transaction import (SCHEMA, bytes_hash, copy_files, file_manifest,
    legacy_layout, map_inventory, related_files, scratch_root,
    verify_transaction_tree, write_new)
from .zone_editor import zone_review, PZ_BIT, tile_evidence


def encode_payload(raw):
    return b''.join(bytes((253,n)) if n in (253,254,255) else bytes((n,)) for n in raw)


def selected_patches(data, changes, want):
    """Find byte ranges of selected *tile payloads*, not their subtrees.

    legacy_layout first verifies structure/escaping. Direct tile area
    coordinates match records(). Children, area headers and unselected
    nodes are never reserialized. Explicit zero flag and inline ground are
    supported without changing their item payload or ordering.
    """
    legacy_layout(data)
    stack=[]
    patches=[]
    seen=set()
    at=4
    def close_payload(frame,end):
        if frame['end'] is None:
            frame['end']=end
    while at<len(data):
        index=at
        token=data[at]
        at+=1
        if token==254:
            if stack:
                close_payload(stack[-1],index)
            stack.append({'raw':bytearray(),'start':at,'end':None})
        elif token==255:
            frame=stack.pop()
            close_payload(frame,index)
            raw=bytes(frame['raw'])
            if (len(stack)!=3 or stack[0]['raw'][:1]!=b'\0'
                    or stack[1]['raw'][:1]!=b'\x02'
                    or stack[2]['raw'][:1]!=b'\x04'
                    or raw[:1] not in (b'\x05',b'\x0e')):
                continue
            area=stack[2]['raw']
            if len(area)!=6 or len(raw)<3:
                raise ValueError('Invalid tile payload or area')
            ax,ay,z=struct.unpack_from('<HHB',area,1)
            pos=(ax+raw[1],ay+raw[2],z)
            if pos not in changes:
                continue
            if pos in seen or raw[0]!=5:
                raise ValueError('Duplicate or house tile in PZ patch')
            seen.add(pos)
            attrs=attributes(raw[3:])
            if set(attrs)-{3,9}:
                raise ValueError('Unsupported PZ tile payload')
            flag=int.from_bytes(attrs.get(3,b'\0'*4),'little')
            if flag!=changes[pos] or flag&~PZ_BIT or bool(flag&PZ_BIT)==want:
                raise ValueError('PZ payload differs from approved review')
            # Both supported tags have fixed widths. Retain inline ground
            # exactly as-is; only change or append/remove the flag attribute.
            payload=bytearray(raw[:3])
            cursor=3
            while cursor<len(raw):
                tag=raw[cursor]
                width={3:4,9:2}[tag]
                end=cursor+1+width
                if tag==3:
                    if want:
                        payload.extend(b'\x03'+struct.pack('<I',PZ_BIT))
                else:
                    payload.extend(raw[cursor:end])
                cursor=end
            if want and 3 not in attrs:
                payload.extend(b'\x03'+struct.pack('<I',PZ_BIT))
            start,end=frame['start'],frame['end']
            old=data[start:end]
            if encode_payload(raw)!=old:
                raise ValueError('Unexpected noncanonical tile payload')
            patches.append((start,end,old,encode_payload(payload)))
        else:
            if token==253:
                token=data[at]
                at+=1
            stack[-1]['raw'].append(token)
    if seen!=set(changes) or len(patches)!=len(changes):
        raise ValueError('Not all approved PZ tiles located in native map')
    # Splice exact untouched slices and record inverse ranges. Verify the
    # inverse byte patch reconstructs the source, including all children.
    pieces=[]
    inverse=[]
    cursor=0
    output_at=0
    for start,end,old,new in sorted(patches):
        if start<cursor or start>=end:
            raise ValueError('Overlapping native patch ranges')
        untouched=data[cursor:start]
        pieces.extend((untouched,new))
        output_at+=len(untouched)
        inverse.append((output_at,output_at+len(new),old))
        output_at+=len(new)
        cursor=end
    pieces.append(data[cursor:])
    candidate=b''.join(pieces)
    restored=[]
    cursor=0
    for start,end,old in inverse:
        restored.extend((candidate[cursor:start],old))
        cursor=end
    restored.append(candidate[cursor:])
    if b''.join(restored)!=data:
        raise ValueError('PZ byte-isolation proof failed')
    return candidate


def stage_protection(map_path,selection,operation,zone_key,output_root,
                     expected_review_sha,*,confirm_protection_only=False):
    if confirm_protection_only is not True:
        raise ValueError('Explicit disposable protection-only confirmation required')
    path=Path(map_path).resolve(strict=True)
    if path.suffix.lower()!='.otbm':
        raise ValueError('Expected saved OTBM map')
    files=related_files(path)
    root=scratch_root(output_root,files.values())
    before=file_manifest(files)
    report=zone_review(path,selection,kind='protection',operation=operation,zone_key=zone_key)
    if report['reviewSha256']!=expected_review_sha:
        raise ValueError('Zone review is stale; inspect saved map again')
    if report['blockingTiles']:
        raise ValueError('Blocked zone selection: '+', '.join(sorted(report['blockingTiles'])))
    want=operation=='add'
    decision='SET_PZ_BIT' if want else 'CLEAR_PZ_BIT'
    changes={(x,r['y'],r['z']):r['flags']
             for r in report['runs'] if r['decision']==decision
             for x in range(r['x1'],r['x2']+1)}
    if not changes:
        raise ValueError('No PZ changes required')
    data=path.read_bytes()
    if bytes_hash(data)!=before[path.name] or snapshot(path)[0]!=report['map']:
        raise ValueError('Map changed after zone review')
    candidate=selected_patches(data,changes,want)
    stage=Path(tempfile.mkdtemp(prefix='.bbtk-pz-stage-',dir=root))
    final=root/('region-'+uuid.uuid4().hex)
    try:
        backup,world=stage/'backup',stage/'candidate'
        copy_files(files,backup)
        copy_files({k:v for k,v in files.items() if k!=path.name},world)
        world.mkdir(parents=True,exist_ok=True)
        write_new(world/path.name,candidate)
        verify_transaction_tree(backup,before,path.name)
        expected={**before,path.name:bytes_hash(candidate)}
        verify_transaction_tree(world,expected,path.name)
        baseline=map_inventory(backup/path.name)
        # Replace only the normalized tile flag in the expected full-map
        # inventory; no changes to item stacks, actors, towns or sidecars.
        removed,added=Counter(),Counter()
        for kind,key,value in records(backup/path.name):
            if kind!='tile':
                continue
            pos=tuple(map(int,key.split(',')))
            if pos not in changes:
                continue
            if tile_evidence(value)['flags']!=changes[pos]:
                raise ValueError('Backup tile flag differs from review')
            removed[(kind,key,digest(value))]+=1
            attrs=dict(value[2])
            if want:
                attrs['3']=struct.pack('<I',PZ_BIT).hex()
            else:
                attrs.pop('3',None)
            updated=[value[0],value[1],attrs,value[3]]
            added[(kind,key,digest(updated))]+=1
        if sum(removed.values())!=len(changes) or removed-baseline:
            raise ValueError('Incomplete baseline tile inventory')
        if map_inventory(world/path.name)!=baseline-removed+added:
            raise ValueError('Candidate differs beyond approved PZ flags')
        after=zone_review(world/path.name,selection,kind='protection',operation=operation,zone_key=zone_key)
        if after['blockingTiles'] or after['counts']['decisions']!={'UNCHANGED':report['counts']['cells']}:
            raise ValueError('Candidate zone re-review failed')
        if file_manifest(files)!=before or snapshot(path)[0]!=report['map']:
            raise ValueError('Original map/sidecar changed during PZ staging')
        manifest={'schema':SCHEMA,'transactionKind':'PROTECTION_ZONE','transactionId':final.name,
                  'status':'DISPOSABLE_CANDIDATE','readyToActivate':False,'mapName':path.name,
                  'zoneReviewSha256':report['reviewSha256'],'candidateReviewSha256':after['reviewSha256'],
                  'selection':report['selection'],'zoneDraft':report['draft'],'changedTiles':len(changes),
                  'unchangedTiles':report['counts']['cells']-len(changes),'target':report['map'],
                  'backupFiles':before,'candidateFiles':expected,
                  'limits':['Native legacy PZ bit only; candidate not installed.',
                            'Exact byte isolation and full semantic inventory checked.',
                            'No Arena, no-landing, actor, asset or sidecar changes.',
                            'Review map/export/runtime and safe-zone gameplay before activation.']}
        receipt={**manifest,'manifestSha256':digest(manifest)}
        write_new(stage/'transaction.json',compact(receipt).encode('ascii'))
        if final.exists():
            raise ValueError('PZ transaction destination already exists')
        stage.rename(final)
        return {**receipt,'directory':str(final)}
    finally:
        if stage.exists():
            shutil.rmtree(stage)
