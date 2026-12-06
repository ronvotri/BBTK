"""Shared exporter adapters; no source writes or invented creature definitions."""
from pathlib import Path
import re
from .inventory import xml
from .otbm import attributes, normalized_attributes


def runtime_attributes(raw):
    values = attributes(raw)
    names = {3: 'flags', 4: 'aid', 5: 'uid', 9: 'ground', 22: 'depot'}
    result = {names[tag]: int.from_bytes(value, 'little') for tag, value in values.items() if tag in names}
    if 8 in values:
        value = values[8]
        result['destination'] = [int.from_bytes(value[:2], 'little'), int.from_bytes(value[2:4], 'little'), value[4]]
    # Keep every supported attribute, including strings, counts, decay and
    # writer metadata; runtime can consume known fields without losing evidence.
    if values:
        result['nativeAttributes'] = normalized_attributes(values)
    return result


def spawn_records(path):
    root = xml(path)
    if root.tag not in ('spawns', 'monsters'):
        raise ValueError('Unexpected spawn XML root')
    seen_centers, seen_actors = set(), set()
    for spawn in root:
        if spawn.tag not in ('spawn', 'monster'):
            raise ValueError('Unsupported spawn group')
        cx, cy, cz, radius = [int(spawn.attrib[k]) for k in ('centerx', 'centery', 'centerz', 'radius')]
        if not (0 <= cx <= 65535 and 0 <= cy <= 65535 and 0 <= cz <= 15 and 0 <= radius <= 65535):
            raise ValueError('Invalid spawn bounds')
        owner = f'{cx},{cy},{cz}'
        if owner in seen_centers:
            raise ValueError('Duplicate spawn center: ' + owner)
        seen_centers.add(owner)
        for child in spawn:
            if child.tag not in ('monster', 'npc'):
                raise ValueError('Unsupported spawn child')
            name = child.get('name', '')
            x, y, z = cx + int(child.attrib['x']), cy + int(child.attrib['y']), int(child.get('z', str(cz)))
            seconds = int(child.get('spawntime', '60'))
            if not name or not (0 <= x <= 65535 and 0 <= y <= 65535 and 0 <= z <= 15) or seconds < 0:
                raise ValueError('Invalid creature name, position or respawn')
            identity = (child.tag, x, y, z)
            if identity in seen_actors:
                raise ValueError('Multiple creature placements at the same position')
            seen_actors.add(identity)
            row = dict(x=x, y=y, z=z, sourceName=name,
                       spawnCenter=[cx, cy, cz], spawnRadius=radius,
                       spawnTimeSeconds=seconds, spawnOwner=owner,
                       sourceAttributes=dict(child.attrib))
            # Exact sourceName remains authoritative; only explicit suffixes
            # describe levels. Never infer ranges from species/default stats.
            match = re.search(r'\s+(\d+)(?:\s*[-â€“]\s*(\d+))?$', name)
            if match:
                row['sourceLevelRange'] = [int(match[1]), int(match[2] or match[1])]
                if row['sourceLevelRange'][0] > row['sourceLevelRange'][1]:
                    raise ValueError('Reversed explicit creature level range')
            yield child.tag, row


def prepare_staging(output, source, map_path, repository):
    output, source, map_path, repository = [Path(p).resolve() for p in (output, source, map_path, repository)]
    if (output.is_relative_to(source) or output.is_relative_to(map_path.parent)
            or output.is_relative_to(repository) or repository.is_relative_to(output)):
        raise ValueError('Staging must be separate from original source, editable map and active runtime')
    # Existing nonempty/empty directories are both rejected: never reuse or
    # erase a previous candidate after a failed run.
    output.mkdir(parents=True, exist_ok=False)
    (output / 'INCOMPLETE.txt').write_text('Exporter in progress. Not a validated runtime/build.\n', encoding='utf-8')
    return output
