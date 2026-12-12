"""Phase 3B: append-only static catalogue extension in disposable scratch.

Only the explicit legacy 854 RGB/16-bit layout. Never writes a supplied
profile, an OTBM, the active editor, scripts, game data or update feeds.
A candidate catalogue is not permission to activate or publish it.
"""
from collections import Counter
from pathlib import Path
import hashlib
import re
import shutil
import struct
import tempfile
import uuid
import xml.etree.ElementTree as ET

from .region_catalog import Catalogue, FORMAT, compare, dat_items, digest, profile, sha_file
from .region_package import build_package, compact, verify_package
from .region_remap import ensure_static
from .region_transaction import (copy_files, encode_node, file_manifest, legacy_layout,
                                 related_files, scratch_root, static_geometry, write_new)
from .otbm import records
from .smart_region import Selection
from .terrain_source import nodes

NAMES = {'dat':'client.dat','spr':'client.spr','otb':'items.otb','xml':'items.xml'}
MAX_NEW_ITEMS = 512
MAX_NEW_SPRITES = 4096


def hash_bytes(raw):
    return hashlib.sha256(raw).hexdigest()


def read_catalogue(cat, key):
    raw = cat.files[key].read_bytes()
    if hash_bytes(raw) != cat.hashes[key]:
        raise ValueError('Catalogue changed while preparing '+key)
    return raw


def destination_ids(path, target):
    """Do not assign a new identity to a numeric reference in the old map."""
    used=set()
    def visit(item):
        if not isinstance(item,(list,tuple)) or len(item)!=4 or item[0]!='item':
            raise ValueError('Opaque target item prevents asset allocation')
        sid=item[1]
        if sid not in target.items:
            raise ValueError('Existing map references unknown target server ID '+str(sid))
        used.add(sid)
        for child in item[3]:
            visit(child)
    for kind,key,value in records(path):
        if kind=='tile':
            if value[0]!='tile':
                raise ValueError('Opaque target tile prevents asset allocation')
            for item in value[3]:
                visit(item)
    return used


def dat_entry(item, sprite_ids):
    w,h,layers,px,py,pz,frames=item['axes']
    if len(sprite_ids)!=len(item['sprites']):
        raise ValueError('Invalid new DAT sprite count')
    raw=bytearray()
    for key,value in sorted(item['attributes'].items(),key=lambda pair:int(pair[0])):
        raw.append(int(key))
        raw.extend(bytes.fromhex(value))
    raw.extend(bytes((255,w,h)))
    if w>1 or h>1:
        raw.append(item['exactSize'])
    raw.extend(bytes((layers,px,py,pz,frames)))
    raw.extend(struct.pack('<'+'H'*len(sprite_ids),*sprite_ids))
    return bytes(raw)


def source_sprite_block(source,sid):
    # The reader has already decoded every referenced sprite. Copy only its
    # exact validated RLE block, not the entire foreign SPR.
    source.sprite_hash(sid)
    at=struct.unpack_from('<I',source.spr,6+4*(sid-1))[0]
    size=struct.unpack_from('<H',source.spr,at+3)[0]
    return source.spr[at:at+5+size]


def target_sprite_index(target):
    """Include unreferenced but valid existing sprites in deduplication."""
    by_hash={target.sprite_hash(0):0}
    for sid in range(1,target.count+1):
        at=struct.unpack_from('<I',target.spr,6+4*(sid-1))[0]
        if at==0:  # Empty index slot; do not fill it or renumber anything.
            continue
        by_hash.setdefault(target.sprite_hash(sid),sid)
    return by_hash


def append_sprites(target,blocks):
    if not blocks:
        return target.spr
    count=target.count+len(blocks)
    if count>65535:
        raise ValueError('Legacy sprite ID space exhausted')
    shift=4*len(blocks)
    offsets=[]
    for sid in range(1,target.count+1):
        old=struct.unpack_from('<I',target.spr,6+4*(sid-1))[0]
        offsets.append(old+shift if old else 0)
    at=len(target.spr)+shift
    for block in blocks:
        offsets.append(at)
        at+=len(block)
    if at>0xffffffff:
        raise ValueError('Legacy SPR offset space exhausted')
    result=(target.spr[:4]+struct.pack('<H',count)
            +struct.pack('<'+'I'*len(offsets),*offsets)
            +target.spr[target.table_end:]+b''.join(blocks))
    # Existing sprite payload bytes remain verbatim, including unused blocks.
    if result[6+4*count:6+4*count+len(target.spr)-target.table_end]!=target.spr[target.table_end:]:
        raise ValueError('Unexpected existing SPR payload modification')
    return result


def append_otb(raw,new_nodes):
    if not new_nodes:
        return raw
    if raw[:4] not in (b'\0'*4,b'OTBI') or raw[4]!=254 or raw[-1]!=255:
        raise ValueError('Unsupported OTB root envelope')
    old=nodes(raw)
    result=raw[:-1]+b''.join(new_nodes)+raw[-1:]
    actual=nodes(result)
    if old[0]!=actual[0] or actual[1][:len(old[1])]!=old[1] or len(actual[1])!=len(old[1])+len(new_nodes):
        raise ValueError('Existing OTB nodes changed')
    return result


def new_otb(row,sid,cid):
    props={16:struct.pack('<H',sid),17:struct.pack('<H',cid)}
    props.update({int(k):bytes.fromhex(v) for k,v in row['properties'].items()})
    raw=bytes([row['group']])+struct.pack('<I',row['flags'])
    raw+=b''.join(struct.pack('<BH',tag,len(value))+value for tag,value in sorted(props.items()))
    return encode_node(raw)


def new_xml(definition,sid):
    # ensure_static has already refused all behavior/ID-bearing fields.
    item=ET.Element('item',{'id':str(sid),**definition['attributes']})
    for child in definition['children']:
        ET.SubElement(item,'attribute',child['attributes'])
    return ET.tostring(item,encoding='unicode').encode('utf-8')


def append_xml(raw,entries):
    if not entries:
        return raw
    # Preserve target bytes including whitespace and comments. For a writable
    # candidate support only a final explicit closing root in UTF-8 XML.
    text=raw.decode('utf-8-sig')
    declaration=re.match(r'\s*<\?xml\s+[^?]*\?>',text)
    if declaration:
        encoding=re.search(r'''encoding\s*=\s*(['"])([^'"]+)\1''',declaration.group(0),re.I)
        if encoding and encoding.group(2).lower() not in ('utf-8','utf8'):
            raise ValueError('Asset sync requires UTF-8 target XML')
    match=re.search(rb'</items\s*>\s*\Z',raw)
    if match is None:
        raise ValueError('Unsupported target XML closing root')
    at=match.start()
    result=raw[:at]+b'\n'+b'\n'.join(entries)+b'\n'+raw[at:]
    ET.fromstring(result)
    return result


def _prepare(package, source_map, source_profile, target_map, target_profile):
    verify_package(package)
    src=Path(source_map).resolve(strict=True)
    dst=Path(target_map).resolve(strict=True)
    if src==dst:
        raise ValueError('Separate source and target maps required')
    sf,tf=profile(source_profile),profile(target_profile)
    source,target=Catalogue(sf),Catalogue(tf)
    selection=Selection(tuple(package['payload']['selection']['rect']),
                        tuple(package['payload']['selection']['floors']))
    fresh=build_package(src,selection,source_profile)
    if fresh['sha256']!=package['sha256'] or source.provenance()!=fresh['payload']['provenance']['sourceProfile']:
        raise ValueError('Source package changed; Smart Copy again')
    source_files,target_files=related_files(src),related_files(dst)
    source_before,target_before=file_manifest(source_files),file_manifest(target_files)
    if source_before[src.name]!=fresh['payload']['provenance']['map']['sha256']:
        raise ValueError('Source map changed during sync planning')
    # Ensure referenced sidecar hashes match the freshly rebuilt package,
    # not just the map hash. Paths may be nested.
    source_hashes=Counter(source_before.values())
    expected_hashes=Counter([fresh['payload']['provenance']['map']['sha256'],
        *[r['sha256'] for r in fresh['payload']['provenance']['sidecars'].values()]])
    if source_hashes!=expected_hashes:
        raise ValueError('Source sidecars changed during sync planning')
    src_raw,dst_raw=src.read_bytes(),dst.read_bytes()
    if hash_bytes(src_raw)!=source_before[src.name] or hash_bytes(dst_raw)!=target_before[dst.name]:
        raise ValueError('Map changed during asset sync planning')
    sh,_=legacy_layout(src_raw)
    th,_=legacy_layout(dst_raw)
    if (sh[0],*sh[3:])!=(th[0],*th[3:]):
        raise ValueError('Legacy map/OTB header versions differ')
    static_geometry(fresh,source,fresh['payload']['selection']['anchor'],sh[1:3])
    used=destination_ids(dst,target)
    dependencies={r['serverId']:r['occurrences'] for r in fresh['payload']['assets']}
    rows,failures=compare(source,target,dependencies)
    if failures:
        raise ValueError('Target catalogue has unresolved item records')
    old={k:read_catalogue(target,k) for k in NAMES}
    # Signatures and OTB root metadata must agree; do not guess layout from
    # matching colors or a caller-supplied version label.
    if (read_catalogue(source,'dat')[:4]!=old['dat'][:4]
            or source.spr[:4]!=old['spr'][:4]
            or nodes(read_catalogue(source,'otb'))[0]!=nodes(old['otb'])[0]):
        raise ValueError('Source and target catalogue format signatures differ')
    if any(row['status'] in ('MISSING_DEPENDENCY','AMBIGUOUS_MATCH') or len(row['candidates'])>1 for row in rows):
        raise ValueError('Ambiguous or missing source dependency prevents asset sync')
    if any(cid not in target.dat for cid in (r['cid'] for r in target.items.values())):
        raise ValueError('Target OTB refers to unknown DAT item')

    next_sid=max({*target.items,*target.definitions,*used,99})+1
    next_cid=max(target.dat)+1
    index=target_sprite_index(target)
    dat_add,otb_add,xml_add,spr_add=[],[],[],[]
    mapping=[]
    assigned=set()
    fingerprint_used=set()
    for row in rows:
        sid=row['serverId']
        ensure_static(source,sid)
        fp=source.fingerprint(sid)
        if fp['fingerprint'] in fingerprint_used:
            raise ValueError('Distinct source IDs have indistinguishable fingerprints; review manually')
        fingerprint_used.add(fp['fingerprint'])
        if row['candidates']:
            if row['status'] not in ('EXACT_MATCH','EQUIVALENT_REMAP'):
                raise ValueError('Unexpected candidate status')
            dst_id=row['candidates'][0]['serverId']
            ensure_static(target,dst_id)
            tfp=target.fingerprint(dst_id)
            if fp['fingerprint']!=tfp['fingerprint']:
                raise ValueError('Existing asset fingerprint mismatch')
            cid=tfp['clientId']
            sprite_ids=tfp['spriteIds']
            action='REUSE_EXISTING'
        else:
            if row['status'] not in ('MISSING_ASSET','ID_CONFLICT'):
                raise ValueError('Unsupported missing asset status')
            if len(dat_add)>=MAX_NEW_ITEMS or next_sid>65535 or next_cid>65535:
                raise ValueError('Asset/item ID budget exhausted; select a smaller region')
            # OTB SpriteHash is implementation-specific. A non-empty hash
            # can encode foreign numeric identity, so do not synthesize it.
            if '32' in source.items[sid]['properties']:
                raise ValueError('New asset with opaque OTB sprite-hash property requires review')
            dst_id,cid=next_sid,next_cid
            next_sid+=1; next_cid+=1
            sprite_ids=[]
            for sprite in fp['spriteIds']:
                h=source.sprite_hash(sprite)
                if h not in index:
                    if len(spr_add)>=MAX_NEW_SPRITES or target.count+len(spr_add)>=65535:
                        raise ValueError('Sprite ID budget exhausted; select a smaller region')
                    spr_add.append(source_sprite_block(source,sprite))
                    index[h]=target.count+len(spr_add)
                sprite_ids.append(index[h])
            dat_add.append(dat_entry(source.dat[fp['clientId']],sprite_ids))
            otb_add.append(new_otb(source.items[sid],dst_id,cid))
            xml_add.append(new_xml(source.definitions[sid],dst_id))
            action='APPEND_STATIC_ITEM'
        if dst_id in assigned:
            raise ValueError('Asset mapping would collapse source identities')
        assigned.add(dst_id)
        mapping.append({'sourceServerId':sid,'targetServerId':dst_id,
            'sourceClientId':fp['clientId'],'targetClientId':cid,
            'sourceSpriteIds':fp['spriteIds'],'targetSpriteIds':sprite_ids,
            'fingerprint':fp['fingerprint'],'occurrences':row['occurrences'],'action':action})
    _,end=dat_items(old['dat'],with_end=True)
    if dat_add:
        new_dat=old['dat'][:4]+struct.pack('<H',next_cid-1)+old['dat'][6:end]+b''.join(dat_add)+old['dat'][end:]
        # Item entries and non-item category bytes remain verbatim; only the
        # item upper bound changes. No outfit/effect/missile reserialization.
        if new_dat[6:end]!=old['dat'][6:end] or new_dat[end+sum(map(len,dat_add)): ]!=old['dat'][end:]:
            raise ValueError('Unexpected old DAT payload modification')
    else:
        new_dat=old['dat']
    result={'dat':new_dat,'spr':append_sprites(target,spr_add),
            'otb':append_otb(old['otb'],otb_add),'xml':append_xml(old['xml'],xml_add)}
    if file_manifest(source_files)!=source_before or file_manifest(target_files)!=target_before:
        raise ValueError('Map or sidecar changed during asset sync planning')
    source.verify_unchanged()
    target.verify_unchanged()
    report={'schema':1,'phase':'read-only-asset-sync-plan','readyToActivate':False,
            'packageSha256':fresh['sha256'],'sourceProfile':source.provenance(),
            'targetProfile':target.provenance(),'sourceMapFiles':source_before,'targetMapFiles':target_before,
            'sourceMapName':src.name,'targetMapName':dst.name,
            'assetMapping':mapping,'newItems':len(dat_add),'newSprites':len(spr_add),
            'reusedItems':len(mapping)-len(dat_add),
            'candidateHashes':{k:hash_bytes(v) for k,v in result.items()},
            'limits':['Only static legacy 854 catalogue candidate; no active map/profile writes.',
                      'IDs are unused in parsed target catalogue and map, not certified against external scripts or runtime reserved ranges.',
                      'No client signature change, native renderer, runtime export or gameplay certification.',
                      'Source rights require operator confirmation; no automatic publishing.']}
    report['planSha256']=digest(report)
    if len(compact(report).encode('ascii'))>8*1024*1024:
        raise ValueError('Asset sync plan exceeds 8 MiB; select a smaller region')
    return report,result,source,target,source_files,target_files


def plan_asset_sync(package,source_map,source_profile,target_map,target_profile):
    return _prepare(package,source_map,source_profile,target_map,target_profile)[0]


def verify_candidate(target,source,report,candidate):
    """Reopen the written catalogue and check every original item plus mapping."""
    if candidate.hashes!=report['candidateHashes']:
        raise ValueError('Candidate catalogue file hash mismatch')
    if len(candidate.items)!=len(target.items)+report['newItems'] or len(candidate.dat)!=len(target.dat)+report['newItems']:
        raise ValueError('Unexpected candidate item count')
    if candidate.count!=target.count+report['newSprites']:
        raise ValueError('Unexpected candidate sprite count')
    if len(candidate.definitions)!=len(target.definitions)+report['newItems']:
        raise ValueError('Unexpected candidate XML count')
    for sid,old in target.items.items():
        if candidate.items.get(sid)!=old or candidate.fingerprint(sid)!=target.fingerprint(sid):
            raise ValueError('Existing target item changed: '+str(sid))
    for cid,old in target.dat.items():
        if candidate.dat.get(cid)!=old:
            raise ValueError('Existing target DAT entry changed: '+str(cid))
    for sid,old in target.definitions.items():
        if candidate.definitions.get(sid)!=old:
            raise ValueError('Existing target XML definition changed: '+str(sid))
    for sid in range(1,target.count+1):
        at=struct.unpack_from('<I',target.spr,6+4*(sid-1))[0]
        after=struct.unpack_from('<I',candidate.spr,6+4*(sid-1))[0]
        if (at==0 and after!=0) or (at!=0 and (after!=at+4*report['newSprites']
                                              or candidate.sprite_hash(sid)!=target.sprite_hash(sid))):
            raise ValueError('Existing target sprite changed: '+str(sid))
    for row in report['assetMapping']:
        sid,dst=row['sourceServerId'],row['targetServerId']
        fp=candidate.fingerprint(dst)
        if fp['fingerprint']!=source.fingerprint(sid)['fingerprint'] or fp['fingerprint']!=row['fingerprint'] or fp['clientId']!=row['targetClientId'] or fp['spriteIds']!=row['targetSpriteIds']:
            raise ValueError('Candidate imported fingerprint mismatch: '+str(dst))


def stage_asset_sync(package,source_map,source_profile,target_map,target_profile,
                     output_root,expected_plan_sha,*,confirm_asset_sync=False):
    if confirm_asset_sync is not True:
        raise ValueError('Explicit source-rights and disposable catalogue confirmation required')
    report,output,source,target,source_files,target_files=_prepare(
        package,source_map,source_profile,target_map,target_profile)
    if report['planSha256']!=expected_plan_sha:
        raise ValueError('Asset sync plan is stale; preview again')
    if report['newItems']==0:
        raise ValueError('All dependencies already exist; no asset extension needed')
    root=scratch_root(output_root,[*source_files.values(),*target_files.values(),
                      *source.files.values(),*target.files.values(),source_profile,target_profile])
    stage=Path(tempfile.mkdtemp(prefix='.bbtk-asset-stage-',dir=root))
    final=root/('assets-'+uuid.uuid4().hex)
    try:
        backup,world=stage/'backup',stage/'candidate'
        copy_files({NAMES[k]:v for k,v in target.files.items()},backup)
        world.mkdir()
        for key,raw in output.items():
            write_new(world/NAMES[key],raw)
        config=compact({'format':FORMAT,**NAMES}).encode('ascii')
        write_new(backup/'profile.json',config)
        write_new(world/'profile.json',config)
        backup_catalogue=Catalogue(profile(backup/'profile.json'))
        candidate=Catalogue(profile(world/'profile.json'))
        if backup_catalogue.hashes!=target.hashes:
            raise ValueError('Asset backup differs from original target')
        verify_candidate(target,source,report,candidate)
        source.verify_unchanged()
        target.verify_unchanged()
        if file_manifest(source_files)!=report['sourceMapFiles'] or file_manifest(target_files)!=report['targetMapFiles']:
            raise ValueError('Source or target map changed while staging')
        manifest={'schema':1,'phase':'disposable-asset-candidate','readyToActivate':False,
                  'transactionId':final.name,'plan':report,'backupHashes':backup_catalogue.hashes,
                  'candidateHashes':candidate.hashes,'sourceRightsConfirmedByOperator':True}
        manifest['manifestSha256']=digest(manifest)
        write_new(stage/'asset-transaction.json',compact(manifest).encode('ascii'))
        if final.exists():
            raise ValueError('Asset candidate output already exists')
        stage.rename(final)
        return {**manifest,'directory':str(final)}
    finally:
        if stage.exists():
            shutil.rmtree(stage)
