"""Read actual exported collision for actors; never infer quest reachability.

This is an additional preflight gate, not permission to publish an edited map.
Existing baseline defects remain warnings; newly introduced placements block.
"""
import base64
import collections
import gzip
import json


class RuntimeTiles:
    def __init__(self, pack, cache_limit=64):
        if pack.get('chunkSize') != 32:
            raise ValueError('Runtime currently requires 32-tile chunks')
        self.pack, self.cache = pack, collections.OrderedDict()
        self.cache_limit = cache_limit

    def value(self, x, y, z):
        chunk = f'{x // 32},{y // 32},{z}'
        encoded = self.pack['chunks'].get(chunk)
        if encoded is None:
            return None
        if chunk not in self.cache:
            rows = json.loads(gzip.decompress(base64.b64decode(encoded, validate=True)))
            if not isinstance(rows, list) or len(rows) % 2:
                raise ValueError('Invalid runtime chunk row count: ' + chunk)
            cells = {}
            for cell, palette in zip(rows[::2], rows[1::2]):
                if (type(cell) is not int or not 0 <= cell < 1024 or cell in cells
                        or type(palette) is not int or not 0 <= palette < len(self.pack['palette'])):
                    raise ValueError('Invalid/duplicate runtime chunk cell: ' + chunk)
                value = self.pack['palette'][palette]
                if (not isinstance(value, list) or len(value) != 2
                        or type(value[1]) is not int or not 0 <= value[1] <= 7):
                    raise ValueError('Invalid runtime palette flags')
                cells[cell] = value
            self.cache[chunk] = cells
            if len(self.cache) > self.cache_limit:
                self.cache.popitem(last=False)
        self.cache.move_to_end(chunk)
        return self.cache[chunk].get((y % 32) * 32 + x % 32)

    def flags(self, x, y, z):
        value = self.value(x, y, z)
        return None if value is None else value[1]

    def cells(self):
        for chunk in self.pack['chunks']:
            cx, cy, z = map(int, chunk.split(','))
            if chunk != f'{cx},{cy},{z}' or not (0 <= cx <= 2047 and 0 <= cy <= 2047 and 0 <= z <= 15):
                raise ValueError('Noncanonical/out-of-bounds runtime chunk')
            self.value(cx * 32, cy * 32, z)
            for cell, value in self.cache[chunk].items():
                yield (cx * 32 + cell % 32, cy * 32 + cell // 32, z), value


def validate_runtime(previous, current, species, blocked_tiles=None, limit=2000):
    blocked_tiles = blocked_tiles or {}
    catalog = set(species)

    def scan(pack):
        tiles, findings, seen = RuntimeTiles(pack), {}, set()
        for kind, actors in [('monster', pack['spawns']), ('npc', pack['npcs'])]:
            for actor in actors:
                x, y, z = [actor.get(k) for k in ('x', 'y', 'z')]
                if (any(type(v) is not int for v in (x, y, z))
                        or not 0 <= x <= 65535 or not 0 <= y <= 65535 or not 0 <= z <= 15):
                    raise ValueError('Runtime actor coordinate out of bounds')
                position = f'{x},{y},{z}'
                name = actor.get('sourceName', actor.get('name', ''))
                if not isinstance(name, str) or not name:
                    raise ValueError('Runtime actor has no exact source name')
                identity = kind, name, position
                codes = []
                if position in seen:
                    codes.append('RUNTIME_ACTOR_POSITION_DUPLICATE')
                seen.add(position)
                flags = tiles.flags(x, y, z)
                if flags is None:
                    codes.append('RUNTIME_ACTOR_TILE_MISSING')
                elif not flags & 1 or pack.get('studioWorld',{}).get('blocked',blocked_tiles).get(position) == 0:
                    codes.append('RUNTIME_ACTOR_FOOT_TILE_BLOCKED')
                if kind == 'monster' and actor.get('name') not in catalog:
                    codes.append('RUNTIME_SPECIES_ADAPTER_MISSING')
                for code in codes:
                    findings[(code, *identity)] = dict(code=code, actorType=kind, sourceName=name, position=position)
        return findings

    old, new = scan(previous), scan(current)
    counts, rows = collections.Counter(), []
    for identity, finding in sorted(new.items()):
        inherited = identity in old
        severity = 'WARNING' if inherited else 'BLOCKED'
        counts[severity] += 1
        if len(rows) < limit:
            rows.append(dict(finding, severity=severity, provenance='baseline' if inherited else 'introduced'))
    return dict(status='BLOCKED' if counts['BLOCKED'] else 'WARNING' if counts['WARNING'] else 'PASS',
                counts=dict(counts), findings=rows, detailTruncated=sum(counts.values()) > limit,
                checkedActors=len(current['spawns']) + len(current['npcs']), runtimeWritten=False,
                limitations=['Raw exported foot collision and explicit source blocking only.',
                             'Water/flight adapters, path reachability, quest routes and spawn scheduling require separate checks.'])
