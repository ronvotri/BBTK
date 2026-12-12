"""Read-only selected-region inventory. Never writes maps or asset files."""
from collections import Counter
from dataclasses import dataclass
import struct
from pathlib import Path

from .inventory import xml
from .otbm import records, sidecars, resolve_sidecar
from .region_catalog import Catalogue, compare, profile, sha_file

MAX_CELLS = 1_000_000
# Owner-approved Smart Region defaults, 2026-12-12. These describe
# requested layers, not permission to write or activate them. The package
# retains inert evidence even for off-by-default layers.
DEFAULT_LAYERS = {'ground': True, 'objects': True, 'collision': True,
                  'floorchange': True, 'protectionZone': True, 'arenaZone': True,
                  'npc': True, 'houseTown': False,
                  'questMetadata': True, 'pokemonSpawn': False, 'teleport': False}


@dataclass(frozen=True)
class Selection:
    rect: tuple
    floors: tuple

    def __post_init__(self):
        if len(self.rect) != 4 or any(type(x) is not int for x in self.rect + self.floors):
            raise ValueError('Selection coordinates must be integers')
        x1, y1, x2, y2 = self.rect
        if not (0 <= x1 <= x2 <= 65535 and 0 <= y1 <= y2 <= 65535):
            raise ValueError('Invalid selection rectangle')
        if not self.floors or tuple(sorted(set(self.floors))) != self.floors or not all(0 <= z <= 15 for z in self.floors):
            raise ValueError('Select unique sorted floors in 0..15')
        if (x2-x1+1)*(y2-y1+1)*len(self.floors) > MAX_CELLS:
            raise ValueError('Selection exceeds read-only scanner cell budget')

    def contains(self, position):
        x, y, z = position
        x1, y1, x2, y2 = self.rect
        return x1 <= x <= x2 and y1 <= y <= y2 and z in self.floors


def int_attr(attrs, key):
    return int.from_bytes(bytes.fromhex(attrs[key]), 'little') if key in attrs else 0


def scan(map_path, selection, *, capture_tiles=False):
    path = Path(map_path).resolve(strict=True)
    before = sha_file(path)
    refs = sidecars(path)
    paths = {key: resolve_sidecar(path, value) for key, value in refs.items()}
    side_hashes = {key: sha_file(value) for key, value in paths.items()}
    tiles, counts, items, issues = set(), Counter(), Counter(), []
    house_all, house_selected = Counter(), Counter()
    captured = []
    towns, waypoints, links, quests = {}, [], [], []

    def visit(item, pos, slot):
        if len(item) != 4 or item[0] != 'item':
            issues.append({'code': 'OPAQUE_ITEM', 'position': pos, 'slot': slot})
            return
        _, sid, attrs, children = item
        items[sid] += 1
        if len(slot) > 1:
            counts['nestedItems'] += 1
        if '6' in attrs:
            counts['textItems'] += 1
        if '7' in attrs:
            counts['descriptionItems'] += 1
        aid, uid = int_attr(attrs, '4'), int_attr(attrs, '5')
        if aid or uid:
            quests.append({'position': pos, 'slot': slot, 'serverId': sid,
                           'aid': aid, 'uid': uid, 'status': 'PENDING_GAMEPLAY'})
        if '8' in attrs:
            dest = struct.unpack('<HHB', bytes.fromhex(attrs['8']))
            links.append({'position': pos, 'slot': slot, 'serverId': sid,
                          'destination': dest})
        for index, child in enumerate(children):
            visit(child, pos, slot + [index])

    for kind, identity, value in records(path):
        if kind in ('town', 'waypoint'):
            pos = (value['x'], value['y'], value['z'])
            row = {'id': identity, 'name': value['name'], 'position': pos,
                   'insideSelection': selection.contains(pos)}
            if kind == 'town':
                if identity in towns:
                    raise ValueError('Duplicate source town ID')
                towns[identity] = row
            elif selection.contains(pos):
                waypoints.append(row)
            continue
        if kind != 'tile':
            continue
        pos = tuple(map(int, identity.split(',')))
        house = value[1] if value[0] == 'tile' else None
        if house:
            house_all[house] += 1
        if not selection.contains(pos):
            continue
        if pos in tiles:
            raise ValueError('Duplicate selected tile: ' + identity)
        tiles.add(pos)
        counts['tiles'] += 1
        if capture_tiles:
            captured.append((pos, value))
        if value[0] != 'tile':
            issues.append({'code': 'OPAQUE_TILE', 'position': pos})
            continue
        if house:
            house_selected[house] += 1
        if value[2]:
            counts['tilesWithAttributes'] += 1
        for index, item in enumerate(value[3]):
            visit(item, pos, [index])

    for link in links:
        dest = link['destination']
        link['classification'] = ('INVALID_FLOOR' if dest[2] > 15 else
                                  'INTERNAL_PRESENT' if dest in tiles else
                                  'INTERNAL_EMPTY' if selection.contains(dest) else 'EXTERNAL')
    actors = []
    if 'spawn' in paths:
        root = xml(paths['spawn'])
        if root.tag not in ('spawns', 'monsters'):
            raise ValueError('Unsupported spawn sidecar root')
        for spawn in root:
            if spawn.tag not in ('spawn', 'monster'):
                raise ValueError('Unsupported spawn group')
            center = tuple(int(spawn.attrib[key]) for key in ('centerx', 'centery', 'centerz'))
            radius = int(spawn.attrib['radius'])
            if not (0 <= center[0] <= 65535 and 0 <= center[1] <= 65535 and 0 <= center[2] <= 15 and 0 <= radius <= 65535):
                raise ValueError('Invalid source spawn bounds')
            for actor in spawn:
                if actor.tag not in ('npc', 'monster'):
                    raise ValueError('Unsupported spawn actor')
                pos = (center[0] + int(actor.attrib['x']), center[1] + int(actor.attrib['y']),
                       int(actor.get('z', str(center[2]))))
                if not (0 <= pos[0] <= 65535 and 0 <= pos[1] <= 65535 and 0 <= pos[2] <= 15):
                    raise ValueError('Invalid actor position')
                if selection.contains(pos):
                    name = actor.get('name', '')
                    respawn = int(actor.get('spawntime', '60'))
                    if not name or respawn < 0:
                        raise ValueError('Invalid actor name or respawn')
                    actors.append({'kind': actor.tag, 'name': name, 'position': pos,
                                   'center': center, 'radius': radius, 'respawn': respawn,
                                   'centerInsideSelection': selection.contains(center),
                                   'tilePresent': pos in tiles, 'status': 'PENDING_GAMEPLAY'})
    house_meta = {}
    if 'house' in paths:
        root = xml(paths['house'])
        if root.tag != 'houses':
            raise ValueError('Unsupported house sidecar root')
        for row in root:
            if row.tag != 'house':
                raise ValueError('Unsupported house element')
            hid = int(row.get('houseid', row.get('id', '0')))
            if hid <= 0 or hid in house_meta:
                raise ValueError('Invalid/duplicate house ID')
            # Do not retain ownership/account data or arbitrary sidecar fields.
            house_meta[hid] = {key: row.get(key) for key in
                               ('name', 'townid', 'rent', 'entryx', 'entryy', 'entryz') if key in row.attrib}
    houses, needed_towns = [], set()
    for hid, count in sorted(house_selected.items()):
        meta = house_meta.get(hid)
        row = {'houseId': hid, 'selectedTiles': count, 'totalTiles': house_all[hid],
               'partial': count != house_all[hid], 'metadata': meta,
               'status': 'PENDING_GAMEPLAY'}
        if meta is None:
            issues.append({'code': 'MISSING_HOUSE_DEFINITION', 'houseId': hid})
        else:
            if 'townid' in meta:
                needed_towns.add(meta['townid'])
            if all(k in meta for k in ('entryx', 'entryy', 'entryz')):
                row['exitInsideSelection'] = selection.contains(tuple(int(meta[k]) for k in ('entryx', 'entryy', 'entryz')))
        houses.append(row)
    for tid in sorted(needed_towns - set(towns)):
        issues.append({'code': 'MISSING_TOWN_DEFINITION', 'townId': tid})
    if before != sha_file(path) or any(side_hashes[k] != sha_file(p) for k, p in paths.items()):
        raise ValueError('Source map/sidecar changed during scan')
    return {**({'sourceTiles': captured} if capture_tiles else {}),
            'map': {'name': path.name, 'sha256': before},
            'sidecars': {k: {'name': p.name, 'sha256': side_hashes[k]} for k, p in paths.items()},
            'selection': {'rect': selection.rect, 'floors': selection.floors,
                          'coordinateMode': 'same-xy-on-all-floors',
                          'tilesPerFloor': dict(sorted(Counter(p[2] for p in tiles).items()))},
            'counts': {**counts, 'items': sum(items.values()), 'distinctItems': len(items),
                       'npc': sum(a['kind'] == 'npc' for a in actors),
                       'monster': sum(a['kind'] == 'monster' for a in actors)},
            'dependencies': items, 'actors': actors, 'houses': houses,
            'towns': [row for tid, row in sorted(towns.items())
                      if row['insideSelection'] or tid in needed_towns],
            'waypoints': waypoints, 'teleports': links, 'quests': quests, 'issues': issues}


def analyze(source_map, selection, source_profile, target_profile):
    # Explicit input files only; no auto-download or modification.
    source, target = Catalogue(profile(source_profile)), Catalogue(profile(target_profile))
    region = scan(source_map, selection)
    mappings, target_failures = compare(source, target, region.pop('dependencies'))
    source.verify_unchanged()
    target.verify_unchanged()
    return {'schema': 1, 'phase': 'read-only-scan', 'readyToImport': False,
            'defaultLayers': dict(DEFAULT_LAYERS),
            'sourceProfile': source.provenance(), 'targetProfile': target.provenance(),
            'region': region, 'assets': mappings,
            'summary': dict(sorted(Counter(row['status'] for row in mappings).items())),
            'targetCatalogueIssues': target_failures,
            'limits': ['Fingerprints are candidate evidence, not gameplay equivalence or authorization.',
                       'Only explicit legacy-854-rgb16 item layout; other client formats are not supported.',
                       'No asset writes, destination preview, clipboard, UI, script execution or map import.',
                       'All layers are inventoried; defaults are proposed import policy, not active filters.',
                       'NPC/quest/house/town and external links require later validation.']}
