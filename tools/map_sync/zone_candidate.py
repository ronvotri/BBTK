"""Export a map-bound, test-only No Landing package. Never activates a zone."""
import hashlib
import json
from pathlib import Path

from .export_support import reference_world
from .region_catalog import sha_file
from .region_package import compact
from .region_paste_plan import snapshot
from .zone_editor import zone_review
from .zone_library import validate_library, selection_of, valid_hash

SCHEMA='bbtk-zone-candidate-envelope-v1'
MAX_BYTES=1024*1024


def require(value,message):
    if not value:
        raise ValueError(message)


def prepare_candidate(document,map_path,world,certificate,*,world_sha,
                      expected_library_sha,confirm_test_only=False):
    require(confirm_test_only is True,'Explicit test-only confirmation required')
    require(valid_hash(world_sha) and valid_hash(expected_library_sha),'Exact SHA-256 required')
    source,_=snapshot(map_path)
    validate_library(document,source)
    require(document['librarySha256']==expected_library_sha,'Stale expected library SHA')
    require(certificate.get('schema')==1 and certificate.get('policy')=='studio-world-v3'
        and certificate.get('worldSha256')==world_sha and world.get('studioActors') is True
        and isinstance(world.get('studioWorld'),dict),'Exact Studio World v3 export required')
    lineage=certificate.get('candidateSource',{})
    hashes={k.replace('\\','/'):v for k,v in world.get('report',{}).get('source_sha256',{}).items()}
    for kind,name in (('map','data/world/poke.otbm'),('spawn','data/world/spawn.xml')):
        row=source['map'] if kind=='map' else source['sidecars'].get(kind,{})
        sha=row.get('sha256')
        require(valid_hash(sha) and sha==lineage.get(kind) and sha==hashes.get(name),
            'Saved '+kind+' does not match exact exported world')
    if 'house' in source['sidecars'] or 'house' in lineage:
        sha=source['sidecars'].get('house',{}).get('sha256')
        require(valid_hash(sha) and sha==lineage.get('house'),'Saved house does not match certified source')
    rows=[]
    excluded=[]
    for zone in document['zones']:
        if zone['kind']=='arena':
            excluded.append(zone['key'])
            continue
        report=zone_review(map_path,selection_of(zone),kind='no-landing',
            operation='add',zone_key=zone['key'][len('bbtk.zone.'):])
        require(report['map']==source and report['reviewSha256']==zone['reviewSha256']
            and not report['blockingTiles'] and report['counts']['decisions'].get('OVERLAY_CANDIDATE'),
            'No Landing review no longer matches saved map: '+zone['key'])
        rows.append({k:zone[k] for k in ('key','rect','floors')})
    require(bool(rows),'No reviewed No Landing definitions to export')
    require(snapshot(map_path)[0]==source,'Saved map changed during candidate export')
    payload={'schema':SCHEMA,'status':'TEST_ONLY','readyToActivate':False,
        'worldSha256':world_sha,'librarySha256':expected_library_sha,'source':source,
        'runtime':{'schema':'bbtk-no-landing-runtime-v1','activation':'REVIEWED_CANDIDATE','zones':rows},
        'excludedArenaKeys':excluded,
        'pending':['TEST_BUILD_ADMISSION','REAL_MAP_FLIGHT_QA','RELEASE_APPROVAL_REQUIRED']}
    raw=compact(payload)
    envelope={'schema':SCHEMA,'payloadJson':raw,
              'payloadSha256':hashlib.sha256(raw.encode('utf-8')).hexdigest()}
    require(len(compact(envelope).encode('ascii'))<=MAX_BYTES,'Candidate exceeds output budget')
    return envelope


def export_candidate(document,map_path,repository,*,expected_library_sha,confirm_test_only):
    require(confirm_test_only is True,'Explicit test-only confirmation required')
    root=Path(repository).resolve(strict=True)
    manifest=root/'assets/world-parts.json'
    certificate=root/'assets/map-import-lineage.json'
    before=(sha_file(manifest),sha_file(certificate))
    world_sha=json.loads(manifest.read_text(encoding='utf-8'))['sha256']
    result=prepare_candidate(document,map_path,reference_world(root),
        json.loads(certificate.read_text(encoding='utf-8')),world_sha=world_sha,
        expected_library_sha=expected_library_sha,confirm_test_only=confirm_test_only)
    require(before==(sha_file(manifest),sha_file(certificate)),
        'World manifest or certificate changed during candidate export')
    return result
