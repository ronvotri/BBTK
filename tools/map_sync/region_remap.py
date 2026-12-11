"""Conservative explicit opt-in remapping of existing static catalogue items.

Matching decoded sprite frames and local properties is only evidence for a
disposable test, not proof of engine/Lua behavior. No assets or IDs allocated.
"""
from .region_catalog import compare

# Legacy 854 static subset. Deliberately excludes usable/stackable/fluid/
# pickup/writable/rotatable/floorchange and every unknown flag/property.
STATIC_OTB_FLAGS = (1 << 0) | (1 << 1) | (1 << 2) | (1 << 3) | (1 << 13)
STATIC_DAT = {'0','1','2','3','13','14','15','16','22','25','26','29'}
# The editor's OTB reader identifies these non-reference properties:
# name, description, speed, sprite hash, minimap color, light, stack order.
STATIC_OTB_PROPERTIES = {'18','19','20','32','33','42','43'}
STATIC_XML_FIELDS = {'name','article','plural','description'}
STATIC_XML_BOOLEAN_KEYS = {'blocking','blockprojectile','blockpathfind'}


def ensure_static(catalogue, sid):
    row = catalogue.items[sid]
    dat = catalogue.dat[row['cid']]
    xml = catalogue.definitions.get(sid)
    if (row['group'] not in (0,1) or row['flags'] & ~STATIC_OTB_FLAGS
            or set(row['properties']) - STATIC_OTB_PROPERTIES
            or set(dat['attributes']) - STATIC_DAT):
        raise ValueError('Cross-profile item outside supported static subset: '+str(sid))
    if xml is None or set(xml['attributes']) - STATIC_XML_FIELDS or xml['text'] or xml['tail']:
        raise ValueError('Cross-profile item requires explicit static XML definition: '+str(sid))
    for child in xml['children']:
        props = child['attributes']
        if (child['tag'] != 'attribute' or set(props) != {'key','value'}
                or props['key'] not in STATIC_XML_BOOLEAN_KEYS
                or props['value'] not in ('0','1') or child['children']
                or child['text'] or child['tail']):
            raise ValueError('Cross-profile XML has unsupported behavior or references: '+str(sid))


def existing_remap(source,target,dependencies,*,allow_equivalent_remap=False):
    """Return a complete untruncated injective mapping and proof records.

    Never use sampled preview candidates as authoritative mapping. Freshly
    compare all selected dependencies; strict ambiguity rejection for cross
    profiles even when the numeric source ID happens to be a candidate.
    """
    cross = source.hashes != target.hashes
    if cross and allow_equivalent_remap is not True:
        raise ValueError('Same-profile requires identical catalogue bytes; cross-profile remap needs explicit opt-in')
    rows,failures = compare(source,target,dependencies)
    if failures:
        raise ValueError('Target catalogue has unresolved item records')
    mapping, proof, used = {}, [], set()
    for row in rows:
        sid = row['serverId']
        if row['status'] not in ('EXACT_MATCH','EQUIVALENT_REMAP'):
            raise ValueError('Unresolved asset mapping: '+str(sid)+' '+row['status'])
        if cross:
            if len(row['candidates']) != 1:
                raise ValueError('Ambiguous cross-profile asset mapping: '+str(sid))
            dst = row['candidates'][0]['serverId']
            ensure_static(source,sid)
            ensure_static(target,dst)
        else:
            dst = sid
        if dst in used:
            raise ValueError('Non-injective asset mapping would collapse source IDs')
        sf,tf = source.fingerprint(sid),target.fingerprint(dst)
        if sf['fingerprint'] != tf['fingerprint'] or sf['appearance'] != tf['appearance'] or sf['semantics'] != tf['semantics']:
            raise ValueError('Source and target item evidence differs')
        used.add(dst)
        mapping[sid] = dst
        proof.append({'sourceServerId':sid,'targetServerId':dst,
                      'sourceClientId':sf['clientId'],'targetClientId':tf['clientId'],
                      'sourceSpriteIds':sf['spriteIds'],'targetSpriteIds':tf['spriteIds'],
                      'fingerprint':sf['fingerprint'],'occurrences':row['occurrences'],
                      'kind':'IDENTITY' if sid==dst else 'REMAP_EXISTING'})
    if set(mapping) != set(dependencies):
        raise ValueError('Incomplete asset mapping')
    source.verify_unchanged()
    target.verify_unchanged()
    return mapping,proof


def apply_static_mapping(tiles,mapping,source,target):
    """Build new normalized trees; preserve every source stack and position."""
    result = {}
    for pos,tile in tiles.items():
        if tile[0]!='tile' or tile[1] is not None or tile[2] or not tile[3]:
            raise ValueError('Unexpected non-static tile in remap')
        stack = []
        for item in tile[3]:
            if item[0]!='item' or item[2] or item[3]:
                raise ValueError('Unexpected attributed or nested item in remap')
            sid = item[1]
            dst = mapping[sid]
            # Cross-check the mapped ground semantics independently from the
            # preview status and verify fingerprint against actual catalogue.
            s,t = source.items[sid],target.items[dst]
            if s['group']!=t['group'] or s['flags']!=t['flags']:
                raise ValueError('Mapped ground/collision mismatch')
            if source.fingerprint(sid)['fingerprint']!=target.fingerprint(dst)['fingerprint']:
                raise ValueError('Mapped item fingerprint mismatch')
            stack.append(['item',dst,{},[]])
        result[pos]=['tile',None,{},stack]
    return result
