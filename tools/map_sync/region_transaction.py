"""Phase 2C/3A: disposable geometry-only paste transaction.

Creates a NEW isolated transaction directory. Never edits original maps,
catalogues, existing Working-World, save data, or release configuration.
No live editor integration or game activation.
"""
from collections import Counter, defaultdict
from pathlib import Path, PurePosixPath
import hashlib
import json
import os
import shutil
import struct
import tempfile
import uuid

from .otbm import attributes, records, sidecars, resolve_sidecar
from .region_catalog import Catalogue, digest, profile, sha_file
from .region_package import compact
from .region_paste_plan import plan_paste, snapshot
from .region_remap import existing_remap, apply_static_mapping

SCHEMA = 'bbtk-disposable-geometry-v1'
GATES = {'SOURCE_RIGHTS_REVIEW_REQUIRED','COLLISION_AND_FLOORCHANGE_QA_REQUIRED',
         'PASTE_TRANSACTION_NOT_IMPLEMENTED'}


def bytes_hash(raw):
    return hashlib.sha256(raw).hexdigest()


def overlaps_path(a,b):
    return a == b or a.is_relative_to(b) or b.is_relative_to(a)


def scratch_root(root, inputs):
    root=Path(root).resolve(strict=True)
    if not root.is_dir():
        raise ValueError('Scratch root must be an existing directory')
    repo=Path(__file__).resolve().parents[2]
    if overlaps_path(root,repo) or any(overlaps_path(root,Path(p).resolve().parent) for p in inputs):
        raise ValueError('Scratch root must be outside repository and all source/target/profile directories')
    # Reject known protected directory names even when a different path was
    # supplied. This is an isolated output facility, not an editor save path.
    protected={'working-world','original source','original-source','baseline','baselines',
               'local-test-game','builds','editor','production'}
    if any(part.casefold() in protected for part in root.parts):
        raise ValueError('Protected directory is not a scratch root')
    return root


def encode_node(raw, children=()):
    escaped=bytearray()
    for n in raw:
        if n in (253,254,255):
            escaped.append(253)
        escaped.append(n)
    return b'\xfe'+bytes(escaped)+b''.join(children)+b'\xff'


def legacy_layout(data, *, town_slot=False):
    """Return validated root version/size/catalogue and safe area insertion.

    Keep all existing bytes verbatim. Only permit the legacy root and a single
    map-data child; insert before towns/waypoints or the map-data closing byte.
    """
    if data[:4] not in (b'OTBM',b'\0'*4):
        raise ValueError('Invalid legacy OTBM magic')
    frames=[]
    root=None
    map_count=0
    insert=None
    town_ends=[]
    finished=False
    at=4
    while at<len(data):
        pos=at
        token=data[at]
        at+=1
        if token==254:
            if finished or len(frames)>=64:
                raise ValueError('Invalid OTBM tree layout')
            if frames:
                frames[-1]['children']=True
            frames.append({'raw':bytearray(),'start':pos,'children':False})
        elif token==255:
            if not frames or not frames[-1]['raw']:
                raise ValueError('Invalid OTBM node')
            frame=frames.pop()
            raw=frame['raw']
            kind=raw[0]
            depth=len(frames)
            if depth==0:
                if kind!=0 or len(raw)!=17:
                    raise ValueError('Unsupported OTBM root header')
                root=struct.unpack_from('<IHHII',raw,1)
                finished=True
            elif depth==1:
                if kind!=2 or frames[0]['raw'][:1]!=b'\0':
                    raise ValueError('Unsupported legacy root child')
                map_count+=1
                attrs=attributes(raw[1:])
                if not set(attrs)<={1,2,11,13}:
                    raise ValueError('Unsupported map data/extra sidecar attributes')
                if insert is None:
                    insert=pos
            elif depth==2:
                if frames[1]['raw'][:1]!=b'\x02' or kind not in (4,12,15):
                    raise ValueError('Unsupported legacy map-data child')
                if kind in (12,15) and insert is None:
                    insert=frame['start']
                if kind==12:
                    if town_slot and (len(raw)!=1 or frame.get('children') and len(town_ends)>0):
                        raise ValueError('Unsupported or duplicate Towns container')
                    town_ends.append(pos)
            # Other legacy descendants are retained exactly; independent
            # records() and the planner reject unsupported semantic objects.
        else:
            if not frames or frames[-1]['children']:
                raise ValueError('Invalid OTBM payload ordering')
            if token==253:
                if at>=len(data) or data[at] not in (253,254,255):
                    raise ValueError('Invalid OTBM escape')
                token=data[at]
                at+=1
            frames[-1]['raw'].append(token)
    if frames or not finished or map_count!=1 or root is None or insert is None:
        raise ValueError('Incomplete legacy OTBM layout')
    version,w,h,major,minor=root
    if version not in (0,1,2,3) or w==0 or h==0:
        raise ValueError('Unsupported legacy OTBM version or extent')
    if town_slot:
        if len(town_ends)!=1:
            raise ValueError('House/Town transaction requires exactly one existing Towns container')
        return root,insert,town_ends[0]
    return root,insert


def static_geometry(package, catalogue, anchor, extent):
    """Only simple geometry. Never strip silently or activate metadata."""
    p=package['payload']
    pending=p['pendingMetadata']
    if any(pending[k] for k in ('npc','houses','towns','waypoints','quests','teleportEvidence','issues')):
        raise ValueError('Geometry-only transaction refuses pending NPC/house/town/quest/teleport metadata')
    if any(row['status']!='SOURCE_VERIFIED' for row in p['assets']):
        raise ValueError('Geometry-only transaction requires all source assets')
    w,h=extent
    result={}
    for row in p['sourceTiles']:
        x,y,z=pos=tuple(a+b for a,b in zip(anchor,row['offset']))
        if not (0<=x<w and 0<=y<h and 0<=z<=15):
            raise ValueError('Destination outside declared legacy map dimensions')
        tile=row['sourceTile']
        if tile[1] is not None or tile[2] or not tile[3]:
            raise ValueError('Geometry-only transaction refuses house/flagged/empty tiles')
        ground_count=0
        for index,item in enumerate(tile[3]):
            _,sid,attrs,children=item
            if attrs or children:
                raise ValueError('Geometry-only transaction refuses attributed or nested items')
            otb=catalogue.items[sid]
            dat=catalogue.dat[otb['cid']]
            ground=otb['group']==1 and '0' in dat['attributes']
            if otb['group'] not in (0,1) or (('0' in dat['attributes'])!=ground):
                raise ValueError('Unsupported non-static or inconsistent item group')
            if ground:
                ground_count+=1
                if index!=0:
                    raise ValueError('Ground must be first in the stack')
        if ground_count!=1:
            raise ValueError('Geometry-only transaction requires one ground per tile')
        result[pos]=tile
    return result


def encode_areas(tiles):
    areas=defaultdict(list)
    for (x,y,z),tile in sorted(tiles.items(),key=lambda row:(row[0][2],row[0][1],row[0][0])):
        key=(x&0xff00,y&0xff00,z)
        items=[encode_node(b'\x06'+struct.pack('<H',item[1])) for item in tile[3]]
        areas[key].append(encode_node(bytes((5,x&255,y&255)),items))
    return b''.join(encode_node(b'\x04'+struct.pack('<HHB',*key),children)
                    for key,children in sorted(areas.items(),key=lambda row:(row[0][2],row[0][1],row[0][0])))


def related_files(path):
    path=Path(path).resolve(strict=True)
    result={path.name:path}
    names={path.name.casefold()}
    for name in sidecars(path).values():
        # Preserve exact relative XML paths without traversing or following an
        # external symlink when staging. No new sidecar refs are written.
        raw=name.replace('\\','/')
        rel=PurePosixPath(raw)
        if rel.is_absolute() or not rel.parts or '..' in rel.parts or ':' in raw:
            raise ValueError('Unsafe legacy sidecar path')
        key=rel.as_posix()
        if key.casefold() in names:
            raise ValueError('Duplicate map/sidecar path')
        names.add(key.casefold())
        result[key]=resolve_sidecar(path,name)
    return result


def file_manifest(files):
    return {name:sha_file(p) for name,p in sorted(files.items())}


def copy_files(files,directory):
    for name,path in files.items():
        dest=directory/name
        dest.parent.mkdir(parents=True,exist_ok=True)
        with dest.open('xb') as out,path.open('rb') as stream:
            shutil.copyfileobj(stream,out)
            out.flush()
            os.fsync(out.fileno())


def write_new(path, raw):
    with path.open('xb') as stream:
        stream.write(raw)
        stream.flush()
        os.fsync(stream.fileno())


def map_inventory(path):
    # Full normalized inventory, not only selected tiles. Counter covers
    # repeated opaque metadata; duplicate tile or unique town/waypoint keys
    # fail closed. All pre-existing raw bytes also remain intact.
    rows=Counter()
    unique=set()
    for kind,key,value in records(path):
        if kind in ('tile','town','waypoint'):
            identity=(kind,key)
            if identity in unique:
                raise ValueError('Duplicate map identity: '+str(identity))
            unique.add(identity)
        rows[(kind,key,digest(value))]+=1
    return rows


def commit_geometry(package,source_map,source_profile,target_map,target_profile,anchor,
                    output_root,expected_plan_sha,*,confirm_geometry_only=False,allow_equivalent_remap=False):
    if confirm_geometry_only is not True:
        raise ValueError('Explicit disposable geometry-only and source-rights confirmation required')
    source_map=Path(source_map).resolve(strict=True)
    target_map=Path(target_map).resolve(strict=True)
    if source_map==target_map:
        raise ValueError('Separate source and target maps required')
    source_files=related_files(source_map)
    target_files=related_files(target_map)
    sf,tf=profile(source_profile),profile(target_profile)
    root=scratch_root(output_root,[*source_files.values(),*target_files.values(),
                                  *sf.values(),*tf.values(),source_profile,target_profile])
    source_original=file_manifest(source_files)
    target_original=file_manifest(target_files)
    plan=plan_paste(package,source_map,source_profile,target_map,target_profile,anchor)
    if plan['planSha256']!=expected_plan_sha:
        raise ValueError('Destination plan is stale; run Smart Paste Preview again')
    if set(plan['blockers'])-GATES or plan['placement']['occupiedTiles'] or plan['unresolvedAssets']:
        raise ValueError('Blocked geometry transaction: '+', '.join(plan['blockers']))
    source=Catalogue(sf)
    target=Catalogue(tf)
    if source.provenance()!=plan['source']['sourceProfile'] or target.provenance()!=plan['target']['profile']:
        raise ValueError('Catalogue changed after preview')
    source_data=source_map.read_bytes()
    target_data=target_map.read_bytes()
    if bytes_hash(source_data)!=source_original[source_map.name] or bytes_hash(target_data)!=target_original[target_map.name]:
        raise ValueError('Map changed after preview')
    source_header,_=legacy_layout(source_data)
    target_header,insert=legacy_layout(target_data)
    if (source_header[0],*source_header[3:])!=(target_header[0],*target_header[3:]):
        raise ValueError('Source and target legacy map version/OTB header must match')
    source_tiles=static_geometry(package,source,anchor,target_header[1:3])
    dependencies=Counter(item[1] for tile in source_tiles.values() for item in tile[3])
    mapping,mapping_proof=existing_remap(source,target,dependencies,
                                        allow_equivalent_remap=allow_equivalent_remap)
    tiles=apply_static_mapping(source_tiles,mapping,source,target)
    # Receipt includes every mapping (not the preview's bounded samples).
    # Keep its size bounded before any scratch output is created.
    if len(compact(mapping_proof).encode('ascii'))>8*1024*1024:
        raise ValueError('Mapping proof exceeds 8 MiB; select a smaller region')
    additions=encode_areas(tiles)
    candidate=target_data[:insert]+additions+target_data[insert:]
    # Exact byte proof: no rewriting of any original target node or attribute.
    if candidate[:insert]+candidate[insert+len(additions):]!=target_data:
        raise ValueError('Unexpected target byte changes')

    stage=Path(tempfile.mkdtemp(prefix='.bbtk-region-stage-',dir=root))
    txid='region-'+uuid.uuid4().hex
    final=root/txid
    try:
        backup=stage/'backup'
        world=stage/'candidate'
        copy_files(target_files,backup)
        copy_files({k:v for k,v in target_files.items() if k!=target_map.name},world)
        world.mkdir(parents=True,exist_ok=True)
        write_new(world/target_map.name,candidate)
        if file_manifest(related_files(backup/target_map.name))!=target_original:
            raise ValueError('Backup differs from target')
        actual_files=related_files(world/target_map.name)
        actual=file_manifest(actual_files)
        expected={**target_original,target_map.name:bytes_hash(candidate)}
        if actual!=expected:
            raise ValueError('Candidate sidecar or map digest mismatch')
        baseline=map_inventory(backup/target_map.name)
        added=Counter({('tile',','.join(map(str,pos)),digest(value)):1 for pos,value in tiles.items()})
        if map_inventory(world/target_map.name)!=baseline+added:
            raise ValueError('Candidate semantic inventory differs beyond intended additions')
        if file_manifest(source_files)!=source_original or file_manifest(target_files)!=target_original:
            raise ValueError('Source or target changed during staging')
        if snapshot(source_map)[0]!={'map':plan['source']['map'],'sidecars':plan['source']['sidecars']} or snapshot(target_map)[0]!={'map':plan['target']['map'],'sidecars':plan['target']['sidecars']}:
            raise ValueError('Source or target provenance changed during staging')
        source.verify_unchanged()
        target.verify_unchanged()
        manifest={'schema':SCHEMA,'transactionId':txid,'status':'DISPOSABLE_CANDIDATE',
                  'readyToActivate':False,'mapName':target_map.name,'packageSha256':package['sha256'],
                  'planSha256':plan['planSha256'],'anchor':list(anchor),'addedTiles':len(tiles),
                  'source':plan['source'],'target':plan['target'],'backupFiles':target_original,
                  'candidateFiles':actual,'sourceRightsConfirmedByOperator':True,
                  'assetPolicy':'REUSE_EXISTING_STATIC' if source.hashes!=target.hashes else 'IDENTICAL_PROFILE',
                  'assetMapping':mapping_proof,'assetMappingSha256':digest(mapping_proof),
                  'limits':['Simple geometry only; existing static assets with explicit cross-profile opt-in. No runtime/renderer certification.',
                            'No asset writes, active map writes or metadata import.',
                            'Rollback creates a separate restored copy. Original inputs remain unchanged.']}
        receipt={**manifest,'manifestSha256':digest(manifest)}
        write_new(stage/'transaction.json',compact(receipt).encode('ascii'))
        # Unique destination in same filesystem; final directory appears only
        # after validation. Existing transaction directories are never replaced.
        if final.exists():
            raise ValueError('Transaction destination already exists')
        stage.rename(final)
        return {**receipt,'directory':str(final)}
    finally:
        if stage.exists():
            shutil.rmtree(stage)


def verify_transaction_tree(directory, expected, map_name):
    """Check recorded hashes and safe paths before parsing any restored OTBM."""
    directory=directory.resolve(strict=True)
    if not isinstance(expected,dict) or map_name not in expected or not expected:
        raise ValueError('Invalid transaction file manifest')
    for name,sha in expected.items():
        if not isinstance(name,str) or not name or '\\' in name or ':' in name:
            raise ValueError('Invalid transaction relative path')
        rel=PurePosixPath(name)
        if rel.is_absolute() or '..' in rel.parts or rel.as_posix()!=name:
            raise ValueError('Unsafe transaction relative path')
        try:
            path=(directory/name).resolve(strict=True)
            if not path.is_relative_to(directory) or not path.is_file() or sha_file(path)!=sha:
                raise ValueError('Transaction files changed; refusing rollback')
        except OSError as exc:
            raise ValueError('Transaction files changed or missing; refusing rollback') from exc
    try:
        actual=related_files(directory/map_name)
        if file_manifest(actual)!=expected or any(not p.is_relative_to(directory) for p in actual.values()):
            raise ValueError('Transaction files changed; refusing rollback')
    except (OSError,ValueError) as exc:
        raise ValueError('Transaction files changed or invalid; refusing rollback') from exc
    return actual


def rollback_geometry(transaction,output_root):
    """Make a separate verified restored copy, never overwrite/delete candidate."""
    tx=Path(transaction).resolve(strict=True)
    manifest=json.loads((tx/'transaction.json').read_text(encoding='utf-8'))
    proof=manifest.pop('manifestSha256')
    if (manifest.get('schema')!=SCHEMA or manifest.get('transactionId')!=tx.name
            or manifest.get('status')!='DISPOSABLE_CANDIDATE' or manifest.get('readyToActivate') is not False
            or digest(manifest)!=proof):
        raise ValueError('Invalid transaction manifest')
    name=manifest['mapName']
    if not isinstance(name,str) or Path(name).name!=name or '/' in name or '\\' in name or not name.lower().endswith('.otbm'):
        raise ValueError('Invalid transaction map filename')
    if (tx/'backup').resolve(strict=True)!=tx/'backup' or (tx/'candidate').resolve(strict=True)!=tx/'candidate':
        raise ValueError('Transaction directories changed; refusing rollback')
    backup=verify_transaction_tree(tx/'backup',manifest['backupFiles'],name)
    candidate=verify_transaction_tree(tx/'candidate',manifest['candidateFiles'],name)
    root=Path(output_root).resolve(strict=True)
    # Only the original scratch root is permitted, not a folder inside
    # the transaction. The output is always a new random directory.
    repo=Path(__file__).resolve().parents[2]
    if not root.is_dir() or root != tx.parent or root.is_relative_to(tx) or overlaps_path(root,repo):
        raise ValueError('Rollback must use the original transaction scratch root')
    if any(part.casefold() in {'working-world','original source','original-source','baseline','baselines','local-test-game','builds','editor','production'} for part in root.parts):
        raise ValueError('Protected directory is not a rollback root')
    stage=Path(tempfile.mkdtemp(prefix='.bbtk-region-rollback-',dir=root))
    final=root/('restored-'+uuid.uuid4().hex)
    try:
        copy_files(backup,stage/'restored')
        restored=file_manifest(related_files(stage/'restored'/name))
        if restored!=manifest['backupFiles'] or file_manifest(candidate)!=manifest['candidateFiles'] or file_manifest(backup)!=manifest['backupFiles']:
            raise ValueError('Rollback hash verification failed')
        result={'schema':SCHEMA,'status':'RESTORED_COPY','readyToActivate':False,
                'transactionId':tx.name,'sourceManifestSha256':proof,'restoredFiles':restored}
        receipt={**result,'sha256':digest(result)}
        write_new(stage/'rollback.json',compact(receipt).encode('ascii'))
        if final.exists():
            raise ValueError('Rollback destination already exists')
        stage.rename(final)
        return {**receipt,'directory':str(final)}
    finally:
        if stage.exists():
            shutil.rmtree(stage)
