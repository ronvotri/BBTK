"""Read-only destination planning for an inert Smart Copy package.

No OTBM writer, metadata activation, allocation, overwrite, or authorization.
"""
from collections import Counter
from pathlib import Path

from .inventory import xml
from .otbm import records, sidecars, resolve_sidecar
from .region_catalog import Catalogue, compare, digest, profile, sha_file
from .region_package import build_package, compact, verify_package
from .smart_region import Selection, int_attr, scan

DETAIL_LIMIT = 256
MAX_PLAN_BYTES = 12 * 1024 * 1024


def snapshot(path):
    path = Path(path).resolve(strict=True)
    before = sha_file(path)
    files = {key: resolve_sidecar(path, value) for key, value in sidecars(path).items()}
    provenance = {'map': {'name':path.name, 'sha256':before},
                  'sidecars': {key:{'name':p.name,'sha256':sha_file(p)} for key,p in files.items()}}
    if sha_file(path) != before:
        raise ValueError('Map changed during sidecar discovery')
    return provenance, files


def move(position, delta):
    return tuple(v+d for v,d in zip(position,delta))


def in_bounds(position):
    return all(type(n) is int and 0 <= n <= limit for n,limit in zip(position,(65535,65535,15)))


class Details:
    def __init__(self):
        self.count = 0
        self.rows = []

    def add(self, row):
        self.count += 1
        if len(self.rows) < DETAIL_LIMIT:
            self.rows.append(row)

    def report(self):
        return {'count':self.count,'samples':self.rows,'truncated':self.count>len(self.rows)}


def destination_metadata(path, selection, targets, pending, files):
    """Find global source-ID collisions and conservative spawn-envelope risks.

    Unknown target objects can hide semantic IDs, so they are reported even
    outside the footprint. Never copy these target records into a package.
    """
    uids = {r['uid'] for r in pending['quests'] if r['uid']}
    aids = {r['aid'] for r in pending['quests'] if r['aid']}
    house_ids = {r['houseId'] for r in pending['houses']}
    town_ids = {r['id'] for r in pending['towns']}
    collisions = Details()
    opaque = Details()
    overlaps = Details()
    spawn_envelopes = Details()
    anchors = Details()
    seen_target = set()
    occupied_count = 0
    def visit(item,pos,slot):
        if not isinstance(item,list) or len(item)!=4 or item[0]!='item':
            opaque.add({'position':pos,'slot':slot,'kind':'item'})
            return
        _,sid,attrs,children=item
        for key,ids,kind in (('5',uids,'UID'),('4',aids,'AID')):
            value=int_attr(attrs,key)
            if value and value in ids:
                collisions.add({'kind':kind,'id':value,'position':pos,'slot':slot,'serverId':sid})
        for i,child in enumerate(children):
            visit(child,pos,slot+[i])

    for kind,identity,value in records(path):
        if kind in ('town','waypoint'):
            pos=(value['x'],value['y'],value['z'])
            if kind=='town' and identity in town_ids:
                collisions.add({'kind':'Town ID','id':identity,'position':pos})
            if pos in targets:
                anchors.add({'kind':kind,'position':pos})
            continue
        if kind!='tile':
            continue
        pos=tuple(map(int,identity.split(',')))
        if selection.contains(pos):
            if pos in seen_target:
                raise ValueError('Duplicate target tile within destination footprint')
            seen_target.add(pos)
        if pos in targets:
            occupied_count += 1
            overlaps.add({'position':pos,'kind':'existing-tile'})
        if value[0]!='tile':
            opaque.add({'position':pos,'kind':'tile'})
            continue
        if value[1] and value[1] in house_ids:
            collisions.add({'kind':'House ID','id':value[1],'position':pos})
        for i,item in enumerate(value[3]):
            visit(item,pos,[i])
    if 'house' in files:
        root=xml(files['house'])
        if root.tag!='houses':
            raise ValueError('Unsupported target house sidecar root')
        for row in root:
            if row.tag!='house':
                raise ValueError('Unsupported target house record')
            hid=int(row.get('houseid',row.get('id','0')))
            if hid in house_ids:
                collisions.add({'kind':'House definition ID','id':hid})
    actor_overlaps=Details()
    if 'spawn' in files:
        root=xml(files['spawn'])
        if root.tag not in ('spawns','monsters'):
            raise ValueError('Unsupported target spawn sidecar root')
        x1,y1,x2,y2=selection.rect
        for group in root:
            if group.tag not in ('spawn','monster'):
                raise ValueError('Unsupported target spawn group')
            x,y,z=(int(group.attrib[k]) for k in ('centerx','centery','centerz'))
            radius=int(group.attrib['radius'])
            if not in_bounds((x,y,z)) or not 0<=radius<=65535:
                raise ValueError('Invalid target spawn bounds')
            # Conservative rectangle/radius intersection, including centers
            # outside the selected footprint. Not exact path or spawn AI.
            if z in selection.floors and x-radius<=x2 and x+radius>=x1 and y-radius<=y2 and y+radius>=y1:
                spawn_envelopes.add({'center':[x,y,z],'radius':radius})
            for actor in group:
                if actor.tag not in ('npc','monster'):
                    raise ValueError('Unsupported target spawn actor')
                pos=(x+int(actor.attrib['x']),y+int(actor.attrib['y']),int(actor.get('z',str(z))))
                if not in_bounds(pos):
                    raise ValueError('Invalid target actor position')
                if pos in targets:
                    actor_overlaps.add({'kind':actor.tag,'position':pos})
    return {'occupiedTiles':occupied_count,'tileOverlaps':overlaps.report(),
            'actorOverlaps':actor_overlaps.report(),'spawnEnvelopeWarnings':spawn_envelopes.report(),
            'townWaypointOverlaps':anchors.report(),'globalIdCollisionEvidence':collisions.report(),
            'opaqueTargetObjects':opaque.report()}


def plan_paste(package, source_map, source_profile, target_map, target_profile, anchor):
    verify_package(package)
    if not isinstance(anchor,(tuple,list)) or len(anchor)!=3 or not in_bounds(anchor):
        raise ValueError('Invalid destination X/Y/Z anchor')
    # A checksum can be recomputed after malicious edits. Rebuild against
    # the actual explicit source before trusting ANY package metadata.
    selected=package['payload']['selection']
    selection=Selection(tuple(selected['rect']),tuple(selected['floors']))
    fresh=build_package(source_map,selection,source_profile)
    if fresh['sha256']!=package['sha256']:
        raise ValueError('Source package no longer matches actual source; Smart Copy again')
    p=fresh['payload']
    pending=p['pendingMetadata']
    source_snapshot={'map':p['provenance']['map'],'sidecars':p['provenance']['sidecars']}
    source=Catalogue(profile(source_profile))
    if source.provenance()!=p['provenance']['sourceProfile']:
        raise ValueError('Source catalogue changed after package verification')
    target=Catalogue(profile(target_profile))
    dest_before, target_files=snapshot(target_map)
    src_anchor=p['selection']['anchor']
    delta=tuple(d-s for d,s in zip(anchor,src_anchor))
    x1,y1,x2,y2=selection.rect
    dest_end=move((x2,y2,selection.floors[-1]),delta)
    if not in_bounds(dest_end):
        raise ValueError('Destination footprint extends beyond X/Y/Z bounds')
    target_selection=Selection((anchor[0],anchor[1],dest_end[0],dest_end[1]),
                               tuple(z+delta[2] for z in selection.floors))
    targets={tuple(a+n for a,n in zip(anchor,row['offset'])) for row in p['sourceTiles']}
    if len(targets)!=p['counts']['tiles'] or any(not target_selection.contains(pos) for pos in targets):
        raise ValueError('Invalid destination geometry')
    target_region=scan(target_map,target_selection)
    if {'map':target_region['map'],'sidecars':target_region['sidecars']}!=dest_before:
        raise ValueError('Destination changed during planning')
    audit=destination_metadata(target_map,target_selection,targets,pending,target_files)

    mappings,failures=compare(source,target,{r['serverId']:r['occurrences'] for r in p['assets']})
    status_counts=Counter(row['status'] for row in mappings)
    asset_details=Details()
    unresolved=0
    for row in mappings:
        sid=row['serverId']
        candidates=row['candidates']
        same=[c for c in candidates if c['serverId']==sid]
        # Preferred candidate is informational only, never an applied ID.
        preferred=(same[0] if same else candidates[0] if len(candidates)==1 else None)
        if row['status'] not in ('EXACT_MATCH','EQUIVALENT_REMAP') or preferred is None:
            preferred=None
            unresolved+=1
        asset_details.add({'sourceServerId':sid,'status':row['status'],'occurrences':row['occurrences'],
            'candidateCount':len(candidates),'candidateSamples':candidates[:16],
            'preferredCandidate':preferred,'reason':row.get('reason')})
    # Snapshot hashes again after all reads, including sidecars. No stale
    # report may authorize a future write; the write gate must recheck them.
    source.verify_unchanged()
    target.verify_unchanged()
    if snapshot(source_map)[0]!=source_snapshot or snapshot(target_map)[0]!=dest_before:
        raise ValueError('Source or target changed during paste planning')

    placements=Details()
    for pos in sorted(targets,key=lambda q:(q[2],q[1],q[0])):
        placements.add({'destination':pos,'source':tuple(n-d for n,d in zip(pos,delta))})
    teleport_details=Details()
    for row in pending['teleportEvidence']:
        dest=row['destination']
        internal=row['classification']=='INTERNAL_PRESENT'
        candidate=move(dest,delta) if internal else None
        teleport_details.add({'sourcePosition':row['position'],
            'destinationPosition':move(row['position'],delta),
            'originalLink':dest,'classification':row['classification'],
            'candidateInternalLink':candidate if candidate in targets else None,
            'activation':'DISABLED_PENDING_POLICY'})
    source_issues=len(pending['issues'])
    pending_counts={key:len(pending[key]) for key in
                    ('npc','houses','towns','waypoints','quests','teleportEvidence','issues')}
    blockers=['SOURCE_RIGHTS_REVIEW_REQUIRED','COLLISION_AND_FLOORCHANGE_QA_REQUIRED',
              'PASTE_TRANSACTION_NOT_IMPLEMENTED']
    for condition,code in (
        (audit['occupiedTiles'],'DESTINATION_TILE_OVERLAP'),
        (audit['actorOverlaps']['count'],'DESTINATION_ACTOR_OVERLAP'),
        (audit['spawnEnvelopeWarnings']['count'],'DESTINATION_SPAWN_ENVELOPE_REVIEW'),
        (audit['townWaypointOverlaps']['count'],'DESTINATION_ANCHOR_OVERLAP'),
        (audit['globalIdCollisionEvidence']['count'],'SOURCE_METADATA_ID_CONFLICT'),
        (audit['opaqueTargetObjects']['count'],'OPAQUE_TARGET_REVIEW'),
        (unresolved,'ASSET_MAPPING_UNRESOLVED'),
        (failures,'TARGET_CATALOGUE_REVIEW'),
        (source_issues or any(pending_counts.values()),'METADATA_POLICY_REVIEW'),
    ):
        if condition: blockers.append(code)
    report={'schema':1,'phase':'read-only-paste-plan','readyToImport':False,'status':'BLOCKED',
            'packageSha256':fresh['sha256'],
            'source':p['provenance'],
            'target':{**dest_before,'profile':target.provenance()},
            'placement':{'anchor':list(anchor),'delta':list(delta),'rect':list(target_selection.rect),
                         'floors':list(target_selection.floors),'overlapPolicy':'EMPTY_ONLY',
                         'selectedTiles':len(targets),'occupiedTiles':audit['occupiedTiles'],
                         'unoccupiedTilePositions':len(targets)-audit['occupiedTiles'],
                         'existingTilesInUnselectedHoles':target_region['counts'].get('tiles',0)-audit['occupiedTiles'],
                         'tilesPerFloor':dict(sorted(Counter(pos[2] for pos in targets).items())),
                         'placements':placements.report()},
            'destinationAudit':audit,'assetSummary':dict(sorted(status_counts.items())),
            'assetCandidates':asset_details.report(),'unresolvedAssets':unresolved,
            'targetCatalogueIssueCount':len(failures),
            'pendingMetadataCounts':pending_counts,'teleportPreview':teleport_details.report(),
            'blockers':blockers,
            'limits':['Unoccupied means no existing OTBM tile record, not proven safe or walkable.',
                      'Spawn envelope intersection is conservative; native collision, floorchange and map-header constraints are not certified.',
                      'No metadata, destination links, sprites or IDs are applied. AID collisions are review evidence, not automatic remaps.',
                      'Sample lists are capped; aggregate counts include all inspected records.',
                      'Rebuild a plan against fresh inputs before any future transaction.'] }
    result={**report,'planSha256':digest(report)}
    if len(compact(result).encode('ascii'))>MAX_PLAN_BYTES:
        raise ValueError('Paste preview report exceeds 12 MiB; select a smaller region')
    return result
