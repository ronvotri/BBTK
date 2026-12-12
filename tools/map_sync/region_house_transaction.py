"""Disposable same-profile House/Town transaction. Not runtime activation.

Only appends new selected tile areas, towns and house definitions. Retains
door ID evidence and NPC review rows. Never executes or copies scripts,
modifies original inputs, imports source owners or writes active spawns.
"""
from collections import Counter, defaultdict
from pathlib import Path
import re
import shutil
import struct
import tempfile
import uuid
import xml.etree.ElementTree as ET

from .inventory import xml, xml_value
from .otbm import sidecars, resolve_sidecar
from .region_catalog import Catalogue, digest, profile
from .region_package import compact
from .region_paste_plan import plan_paste, snapshot
from .region_metadata import plan_metadata
from .region_transaction import (SCHEMA, GATES, bytes_hash, legacy_layout, encode_node,
    related_files, file_manifest, copy_files, scratch_root, write_new, map_inventory,
    verify_transaction_tree)
from .region_remap import ensure_static

METADATA_GATES={'METADATA_WRITER_NOT_IMPLEMENTED','RUNTIME_BINDING_QA_REQUIRED',
                'SOURCE_RIGHTS_REVIEW_REQUIRED'}
PASTE_GATES=GATES|{'SOURCE_METADATA_ID_CONFLICT','METADATA_POLICY_REVIEW'}


def confined_tiles(package,report,catalogue,anchor,extent):
    p=package['payload']
    houses={h['sourceHouseId']:h for h in report['houses']}
    door_rows={(tuple(d['targetPosition']),tuple(d['slot'])):d
               for h in houses.values() for d in h['doors']}
    result={}
    counts=Counter()
    observed=set()
    w,h=extent
    for row in p['sourceTiles']:
        pos=tuple(a+b for a,b in zip(anchor,row['offset']))
        x,y,z=pos
        if not (0<=x<w and 0<=y<h and 0<=z<=15):
            raise ValueError('House/Town destination outside declared map dimensions')
        tile=row['sourceTile']
        if tile[0]!='tile' or tile[2] or not tile[3]:
            raise ValueError('House/Town transaction refuses flagged/opaque/empty tiles')
        hid=tile[1]
        if hid is not None and hid not in houses:
            raise ValueError('Unplanned House ID in selection')
        if hid is not None:
            counts[hid]+=1
        stack=[]
        ground_count=0
        for i,item in enumerate(tile[3]):
            if len(item)!=4 or item[0]!='item' or item[3]:
                raise ValueError('House/Town transaction refuses opaque or nested items')
            _,sid,attrs,_=item
            definition=catalogue.items[sid]
            dat=catalogue.dat[definition['cid']]
            ground=definition['group']==1 and '0' in dat['attributes']
            if ('0' in dat['attributes'])!=ground:
                raise ValueError('Inconsistent ground semantics')
            if attrs:
                # Native OTBM HouseDoorId is an unsigned byte (attribute 14).
                # Preserve its exact source value only if independently listed
                # by the metadata planner for this full house. No door script
                # or runtime behavior is inferred or changed.
                door=door_rows.get((pos,(i,)))
                if (set(attrs)!={'14'} or hid is None or ground or definition['group'] not in (0,13)
                        or not door or door['serverId']!=sid
                        or door['targetHouseId']!=houses[hid]['targetHouseId']
                        or bytes.fromhex(attrs['14'])!=bytes([door['targetDoorId']])):
                    raise ValueError('Unsupported item attributes or unplanned house door')
                observed.add((pos,(i,)))
            else:
                ensure_static(catalogue,sid)
            if ground:
                ground_count+=1
                if i!=0:
                    raise ValueError('Ground must be first in the stack')
            stack.append(['item',sid,dict(attrs),[]])
        if ground_count!=1:
            raise ValueError('House/Town transaction requires one ground per tile')
        result[pos]=['tile',houses[hid]['targetHouseId'] if hid is not None else None,{},stack]
    if observed!=set(door_rows) or dict(counts)!={sid:r['totalTiles'] for sid,r in houses.items()}:
        raise ValueError('Incomplete House/Door mapping')
    return result


def encode_house_areas(tiles):
    areas=defaultdict(list)
    for (x,y,z),tile in sorted(tiles.items(),key=lambda row:(row[0][2],row[0][1],row[0][0])):
        hid=tile[1]
        raw=bytes((5 if hid is None else 14,x&255,y&255))
        if hid is not None:
            raw+=struct.pack('<I',hid)
        children=[]
        for _,sid,attrs,_ in tile[3]:
            data=b'\x06'+struct.pack('<H',sid)
            if attrs:
                data+=b'\x0e'+bytes.fromhex(attrs['14'])
            children.append(encode_node(data))
        areas[(x&0xff00,y&0xff00,z)].append(encode_node(raw,children))
    return b''.join(encode_node(b'\x04'+struct.pack('<HHB',*key),children)
                    for key,children in sorted(areas.items(),key=lambda row:(row[0][2],row[0][1],row[0][0])))


def town_records(towns,tiles):
    nodes=[]
    inventory=Counter()
    for town in sorted(towns,key=lambda r:r['targetTownId']):
        pos=tuple(town['targetTemple'])
        if pos not in tiles:
            raise ValueError('Translated temple is missing a staged tile')
        tid=town['targetTownId']
        name=town['name'].encode('utf-8')
        nodes.append(encode_node(b'\x0d'+struct.pack('<IH',tid,len(name))+name+struct.pack('<HHB',*pos)))
        value={'nameBytes':name.hex(),'name':town['name'],'x':pos[0],'y':pos[1],'z':pos[2],
               'extra':'','children':[]}
        inventory['town',str(tid),digest(value)]+=1
    return b''.join(nodes),inventory


def house_xml(path,houses,tiles,old_hash):
    old=Path(path).read_bytes()
    if bytes_hash(old)!=old_hash:
        raise ValueError('Target house sidecar changed')
    root=xml(path)
    if root.tag!='houses':
        raise ValueError('Invalid target house XML')
    # Only UTF-8 with an explicit closing root is supported. Preserve old
    # text, comments, existing owner fields and all original element bytes.
    text=old.decode('utf-8-sig')
    declaration=re.match(r'\s*<\?xml\s+[^?]*\?>',text)
    if declaration:
        encoding=re.search(r'''encoding\s*=\s*(['"])([^'"]+)\1''',declaration.group(0),re.I)
        if encoding and encoding.group(2).lower() not in ('utf-8','utf8'):
            raise ValueError('House writer requires UTF-8 target XML')
    if '<!DOCTYPE' in text.upper() or '<!ENTITY' in text.upper():
        raise ValueError('DTD/entity declarations are not supported')
    match=re.search(rb'</houses\s*>\s*\Z',old)
    if match is None:
        raise ValueError('House writer requires an explicit closing houses root')
    additions=[]
    for row in sorted(houses,key=lambda r:r['targetHouseId']):
        x,y,z=row['targetEntry']
        if (x,y,z) not in tiles:
            raise ValueError('Translated house entry is missing a staged tile')
        additions.append(ET.Element('house',{'houseid':str(row['targetHouseId']),
            'name':row['name'],'townid':str(row['targetTownId']),'rent':str(row['rent']),
            'entryx':str(x),'entryy':str(y),'entryz':str(z)}))
    payload=b'\n'+b'\n'.join(ET.tostring(node,encoding='utf-8') for node in additions)+b'\n'
    at=match.start()
    result=old[:at]+payload+old[at:]
    expected=[xml_value(e) for e in root]+[xml_value(e) for e in additions]
    decoded=ET.fromstring(result)
    if (decoded.tag!=root.tag or decoded.attrib!=root.attrib
            or (decoded.text or '').strip()!=(root.text or '').strip()
            or [xml_value(e) for e in decoded]!=expected
            or result[:at]+result[at+len(payload):]!=old):
        raise ValueError('Unexpected target house XML changes')
    return result,expected


def stage_house_town(package,source_map,source_profile,target_map,target_profile,anchor,
                     output_root,expected_metadata_sha,*,confirm_house_town_only=False):
    if confirm_house_town_only is not True:
        raise ValueError('Explicit source-rights and disposable House/Town-only confirmation required')
    src=Path(source_map).resolve(strict=True)
    dst=Path(target_map).resolve(strict=True)
    if src==dst:
        raise ValueError('Separate source and target maps required')
    sf,tf=profile(source_profile),profile(target_profile)
    source_files,target_files=related_files(src),related_files(dst)
    root=scratch_root(output_root,[*source_files.values(),*target_files.values(),
                      *sf.values(),*tf.values(),source_profile,target_profile])
    source_before,target_before=file_manifest(source_files),file_manifest(target_files)
    report=plan_metadata(package,src,source_profile,dst,target_profile,anchor)
    if report['metadataPlanSha256']!=expected_metadata_sha:
        raise ValueError('Metadata plan is stale; preview again')
    if set(report['blockers'])-METADATA_GATES:
        raise ValueError('Blocked House/Town metadata: '+', '.join(report['blockers']))
    if not report['houses'] or not report['towns']:
        raise ValueError('House/Town transaction requires complete selected houses and their towns')
    paste=plan_paste(package,src,source_profile,dst,target_profile,anchor)
    if paste['planSha256']!=report['pastePlanSha256']:
        raise ValueError('Paste plan changed during metadata transaction')
    if set(paste['blockers'])-PASTE_GATES or paste['placement']['occupiedTiles'] or paste['unresolvedAssets']:
        raise ValueError('Blocked House/Town destination: '+', '.join(paste['blockers']))
    # Only House/Town ID collisions may be resolved by this adapter.
    pending=package['payload']['pendingMetadata']
    if any(pending[k] for k in ('quests','teleportEvidence','waypoints','issues')):
        raise ValueError('Other metadata cannot be silently discarded')
    source,target=Catalogue(sf),Catalogue(tf)
    if source.hashes!=target.hashes:
        raise ValueError('House/Town staging requires identical catalogue bytes')
    if source.provenance()!=report['source']['sourceProfile'] or target.provenance()!=report['target']['profile']:
        raise ValueError('Catalogue changed after metadata preview')
    for row in package['payload']['assets']:
        if row['status']!='SOURCE_VERIFIED' or source.fingerprint(row['serverId'])!=target.fingerprint(row['serverId']):
            raise ValueError('House/Town dependency not verified')
    src_raw,dst_raw=src.read_bytes(),dst.read_bytes()
    if bytes_hash(src_raw)!=source_before[src.name] or bytes_hash(dst_raw)!=target_before[dst.name]:
        raise ValueError('Source or target changed during staging')
    sh,_=legacy_layout(src_raw)
    th,insert,town_end=legacy_layout(dst_raw,town_slot=True)
    if (sh[0],*sh[3:])!=(th[0],*th[3:]):
        raise ValueError('Legacy map/OTB headers differ')
    tiles=confined_tiles(package,report,source,anchor,th[1:3])
    areas=encode_house_areas(tiles)
    towns,added_towns=town_records(report['towns'],tiles)
    if insert>town_end:
        raise ValueError('Invalid Towns insertion position')
    candidate=dst_raw[:insert]+areas+dst_raw[insert:town_end]+towns+dst_raw[town_end:]
    # Existing target OTBM bytes, including previous towns and every
    # unrelated tile/metadata record, are left exactly as they were.
    start_towns=town_end+len(areas)
    if candidate[:insert]+candidate[insert+len(areas):start_towns]+candidate[start_towns+len(towns):]!=dst_raw:
        raise ValueError('Unexpected target OTBM modification')
    refs=sidecars(dst)
    if 'house' not in refs:
        raise ValueError('Target must have a house sidecar')
    house_key=refs['house'].replace('\\','/')
    house_path=resolve_sidecar(dst,refs['house'])
    xml_data,expected_houses=house_xml(house_path,report['houses'],tiles,target_before[house_key])
    stage=Path(tempfile.mkdtemp(prefix='.bbtk-house-stage-',dir=root))
    final=root/('region-'+uuid.uuid4().hex)
    try:
        backup,world=stage/'backup',stage/'candidate'
        copy_files(target_files,backup)
        copy_files({k:v for k,v in target_files.items() if k not in (dst.name,house_key)},world)
        world.mkdir(parents=True,exist_ok=True)
        write_new(world/dst.name,candidate)
        (world/house_key).parent.mkdir(parents=True,exist_ok=True)
        write_new(world/house_key,xml_data)
        verify_transaction_tree(backup,target_before,dst.name)
        expected={**target_before,dst.name:bytes_hash(candidate),house_key:bytes_hash(xml_data)}
        candidate_files=verify_transaction_tree(world,expected,dst.name)
        actual=file_manifest(candidate_files)
        if [xml_value(e) for e in xml(world/house_key)]!=expected_houses:
            raise ValueError('Candidate house sidecar inventory mismatch')
        added=Counter({('tile',','.join(map(str,pos)),digest(value)):1 for pos,value in tiles.items()})
        if map_inventory(world/dst.name)!=map_inventory(backup/dst.name)+added+added_towns:
            raise ValueError('Candidate map inventory differs beyond intended tiles and towns')
        if file_manifest(source_files)!=source_before or file_manifest(target_files)!=target_before:
            raise ValueError('Input map/sidecar changed during transaction')
        if snapshot(src)[0]!={'map':report['source']['map'],'sidecars':report['source']['sidecars']} or snapshot(dst)[0]!={'map':report['target']['map'],'sidecars':report['target']['sidecars']}:
            raise ValueError('Source or target metadata provenance changed')
        source.verify_unchanged()
        target.verify_unchanged()
        manifest={'schema':SCHEMA,'transactionKind':'HOUSE_TOWN','transactionId':final.name,
                  'status':'DISPOSABLE_CANDIDATE','readyToActivate':False,'mapName':dst.name,
                  'packageSha256':package['sha256'],'planSha256':paste['planSha256'],
                  'metadataPlanSha256':report['metadataPlanSha256'],'anchor':list(anchor),
                  'addedTiles':len(tiles),'addedHouses':len(report['houses']),'addedTowns':len(report['towns']),
                  'houseMapping':report['houses'],'townMapping':report['towns'],
                  'pendingNpc':report['npc'],'excluded':report['excluded'],
                  'source':report['source'],'target':report['target'],
                  'backupFiles':target_before,'candidateFiles':actual,
                  'sourceRightsConfirmedByOperator':True,'assetPolicy':'IDENTICAL_PROFILE',
                  'limits':['House/Town-only isolated candidate; NPC remains pending, source spawn not imported.',
                            'Door IDs preserved as metadata, runtime behavior and access rules not certified.',
                            'No source accounts, owners, Lua, quest, teleport or catalogue changes.',
                            'Existing target town/house ID references reserved from map/XML only; runtime review required.']}
        receipt={**manifest,'manifestSha256':digest(manifest)}
        if len(compact(receipt).encode('ascii'))>12*1024*1024:
            raise ValueError('House/Town transaction receipt exceeds 12 MiB')
        write_new(stage/'transaction.json',compact(receipt).encode('ascii'))
        if final.exists():
            raise ValueError('House/Town transaction destination already exists')
        stage.rename(final)
        return {**receipt,'directory':str(final)}
    finally:
        if stage.exists():
            shutil.rmtree(stage)
