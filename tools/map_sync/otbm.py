"""Strict streaming OTBM reader. Unknown payloads are preserved, never rewritten.

Only complete tile subtrees are retained; area ordering and tile offsets are not
semantic identities. Original source and working maps are always read-only.
"""
from dataclasses import dataclass, field
from pathlib import Path
import base64
import struct


@dataclass
class Node:
    raw: bytearray = field(default_factory=bytearray)
    children: list = field(default_factory=list)

    def opaque(self):
        return [base64.b64encode(self.raw).decode('ascii'), self.children]


def records(path):
    data = Path(path).read_bytes()
    if data[:4] not in (b'\0\0\0\0', b'OTBM'):
        raise ValueError('Invalid OTBM magic')
    stack, roots, offset = [], 0, 4
    while offset < len(data):
        token = data[offset]
        offset += 1
        if token == 254:
            if not stack:
                roots += 1
                if roots > 1:
                    raise ValueError('Multiple OTBM roots')
            if len(stack) >= 64:
                raise ValueError('OTBM nesting exceeds 64 levels')
            stack.append(Node())
        elif token == 255:
            if not stack or not stack[-1].raw:
                raise ValueError('Unbalanced or empty OTBM node')
            node = stack.pop()
            kind = node.raw[0]
            parent = stack[-1] if stack else None
            if kind in (5, 14) and parent and parent.raw[0] == 4:
                if len(parent.raw) != 6 or len(node.raw) < (7 if kind == 14 else 3):
                    raise ValueError('Truncated tile/area')
                ax, ay, z = struct.unpack_from('<HHB', parent.raw, 1)
                x, y = ax + node.raw[1], ay + node.raw[2]
                if x > 65535 or y > 65535 or z > 15:
                    raise ValueError('Tile coordinate outside engine bounds')
                # The absolute coordinate is the key; don't diff chunk offsets.
                yield 'tile', f'{x},{y},{z}', normalize_tile(node)
            elif kind == 4 and parent and parent.raw[0] == 2:
                if node.children:
                    yield 'metadata', 'area-extra:' + bytes(node.raw).hex(), node.children
            elif kind in (13, 16) and parent and parent.raw[0] == (12 if kind == 13 else 15):
                start = 5 if kind == 13 else 1
                if len(node.raw) < start + 2:
                    raise ValueError('Truncated town/waypoint name')
                size = int.from_bytes(node.raw[start:start + 2], 'little')
                end = start + 2 + size
                if end + 5 > len(node.raw):
                    raise ValueError('Truncated town/waypoint position')
                name = bytes(node.raw[start + 2:end])
                x, y, z = struct.unpack_from('<HHB', node.raw, end)
                if z > 15:
                    raise ValueError('Town/waypoint floor outside bounds')
                value = {'nameBytes': name.hex(), 'name': name.decode('utf-8', errors='backslashreplace'),
                         'x': x, 'y': y, 'z': z,
                         'extra': bytes(node.raw[end + 5:]).hex(), 'children': node.children}
                identity = str(int.from_bytes(node.raw[1:5], 'little')) if kind == 13 else name.hex()
                yield 'town' if kind == 13 else 'waypoint', identity, value
            elif parent:
                parent.children.append(node.opaque())
            else:
                yield 'metadata', 'root', node.opaque()
        else:
            if not stack:
                raise ValueError('OTBM data outside a node')
            if token == 253:
                if offset >= len(data):
                    raise ValueError('Truncated OTBM escape')
                token = data[offset]
                offset += 1
            stack[-1].raw.append(token)
    if stack or roots != 1:
        raise ValueError('Truncated OTBM tree')


def attributes(raw):
    """Decode scalar attributes used by map metadata; reject uncertain boundaries."""
    widths = {3: 4, 4: 2, 5: 2, 9: 2, 10: 2, 12: 2, 14: 1, 15: 1,
              16: 4, 17: 1, 18: 4, 20: 4, 21: 4, 22: 2, 23: 4}
    strings = {1, 2, 6, 7, 11, 13, 19}
    result, at = {}, 0
    while at < len(raw):
        tag = raw[at]
        at += 1
        if tag in strings:
            if at + 2 > len(raw):
                raise ValueError('Truncated string size')
            size = int.from_bytes(raw[at:at + 2], 'little')
            at += 2
        else:
            size = 5 if tag == 8 else widths.get(tag)
            if size is None:
                raise ValueError(f'Unsupported attribute {tag}; raw payload retained')
        if at + size > len(raw) or (tag in result and tag != 1):
            raise ValueError('Truncated or duplicate attribute')
        value = bytes(raw[at:at + size])
        at += size
        if tag == 1:
            result.setdefault(tag, []).append(value)  # Multiple descriptions are legal in RME maps.
        else:
            result[tag] = value
    return result


def normalized_attributes(values):
    return {str(k): ([b.hex() for b in v] if isinstance(v, list) else v.hex())
            for k, v in values.items()}


def normalize_item(value):
    raw, children = base64.b64decode(value[0]), value[1]
    if raw and raw[0] == 6 and len(raw) >= 3:
        try:
            return ['item', int.from_bytes(raw[1:3], 'little'),
                    normalized_attributes(attributes(raw[3:])), [normalize_item(c) for c in children]]
        except ValueError:
            pass  # Unknown bytes stay opaque; they are never silently discarded.
    return ['opaque', value]


def normalize_tile(node):
    kind = node.raw[0]
    start = 7 if kind == 14 else 3
    try:
        attrs = attributes(node.raw[start:])
    except ValueError:
        return ['opaque-tile', kind, bytes(node.raw[3:]).hex(), node.children]
    ground = attrs.pop(9, None)
    if attrs.get(3) == b'\0\0\0\0':
        attrs.pop(3)
    items = [normalize_item(c) for c in node.children]
    if ground is not None:
        items.insert(0, ['item', int.from_bytes(ground, 'little'), {}, []])
    return ['tile', int.from_bytes(node.raw[3:7], 'little') if kind == 14 else None,
            normalized_attributes(attrs), items]


def sidecars(path):
    for kind, _, value in records(path):
        if kind != 'metadata' or not value or not isinstance(value[0], str):
            continue
        for child in value[1]:
            raw = base64.b64decode(child[0])
            if raw and raw[0] == 2:
                attrs = attributes(raw[1:])
                return {name: attrs[tag].decode('utf-8') for name, tag in [('spawn', 11), ('house', 13)] if tag in attrs}
    raise ValueError('OTBM map-data node missing')


def resolve_sidecar(map_path, name):
    root = Path(map_path).resolve().parent
    path = (root / name.replace('\\', '/')).resolve()
    if not path.is_relative_to(root) or Path(name).is_absolute():
        raise ValueError('Sidecar escapes the editable-world directory')
    if not path.is_file():
        raise ValueError(f'Referenced sidecar is missing: {name}')
    return path
