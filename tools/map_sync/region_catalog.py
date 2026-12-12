"""Read-only fingerprint adapter for the explicitly selected legacy 854 layout.

This is evidence for candidate mappings, NOT permission to reuse an item or a
generic client-format detector. Unknown layouts must use a different adapter.
"""
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import struct

from .inventory import canonical, xml, xml_value
from .terrain_source import nodes

FORMAT = 'legacy-854-rgb16'
INPUTS = ('dat', 'spr', 'otb', 'xml')
SIZES = {0: 2, 9: 2, 10: 2, 22: 4, 25: 4, 26: 2, 29: 2, 30: 2, 33: 2}


def sha_file(path):
    digest = hashlib.sha256()
    with Path(path).open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def digest(value):
    return hashlib.sha256(canonical(value).encode('utf-8')).hexdigest()


def profile(path):
    path = Path(path).resolve(strict=True)
    raw = json.loads(path.read_text(encoding='utf-8'))
    if raw.get('format') != FORMAT:
        raise ValueError('Unsupported profile format; explicitly select ' + FORMAT)
    files = {}
    for key in INPUTS:
        value = raw.get(key)
        if not isinstance(value, str) or not value.strip():
            raise ValueError('Profile missing ' + key)
        files[key] = (path.parent / value).resolve(strict=True)
        if not files[key].is_file():
            raise ValueError('Not a profile file: ' + key)
    if len(set(files.values())) != len(INPUTS):
        raise ValueError('Profile file roles must be distinct')
    return files


def otb_items(raw):
    if len(raw) < 6:
        raise ValueError('Truncated OTB')
    result = {}
    for row, children in nodes(raw)[1]:
        if len(row) < 5 or children:
            raise ValueError('Unsupported OTB item node')
        at, props = 5, {}
        while at < len(row):
            if at + 3 > len(row):
                raise ValueError('Truncated OTB property')
            tag, size = struct.unpack_from('<BH', row, at)
            at += 3
            if at + size > len(row) or tag in props:
                raise ValueError('Truncated or duplicate OTB property')
            props[tag] = bytes(row[at:at + size])
            at += size
        if 16 not in props or 17 not in props:
            raise ValueError('OTB item lacks server/client ID')
        if len(props[16]) != 2 or len(props[17]) != 2:
            raise ValueError('Unsupported OTB ID width')
        sid, cid = (int.from_bytes(props.pop(tag), 'little') for tag in (16, 17))
        if not sid or cid < 100 or sid in result:
            raise ValueError('Invalid/duplicate OTB item ID')
        result[sid] = {'cid': cid, 'group': row[0],
                       'flags': int.from_bytes(row[1:5], 'little'),
                       'properties': {str(tag): value.hex() for tag, value in props.items()}}
    if not result:
        raise ValueError('Empty OTB item catalogue')
    return result


def dat_items(raw, *, with_end=False):
    if len(raw) < 12:
        raise ValueError('Truncated DAT header')
    last = struct.unpack_from('<H', raw, 4)[0]
    if last < 100:
        raise ValueError('Invalid DAT item count')
    at, result = 12, {}

    def take(size):
        nonlocal at
        if size < 0 or at + size > len(raw):
            raise ValueError('Truncated DAT item data')
        value = raw[at:at + size]
        at += size
        return value

    for cid in range(100, last + 1):
        attrs = {}
        while True:
            tag = take(1)[0]
            if tag == 255:
                break
            if tag > 33 or tag in attrs:
                raise ValueError('Unsupported/duplicate DAT attribute: ' + str(tag))
            attrs[tag] = take(SIZES.get(tag, 0)).hex()
        w, h = take(2)
        exact_size = take(1)[0] if w > 1 or h > 1 else None
        layers, px, py, pz, frames = take(5)
        axes = [w, h, layers, px, py, pz, frames]
        count = 1
        for axis in axes:
            count *= axis
        if not count or count > 65535:
            raise ValueError('Invalid DAT item dimensions')
        sprites = struct.unpack('<' + 'H' * count, take(count * 2))
        result[cid] = {'axes': axes, 'exactSize': exact_size,
                       'attributes': {str(k): v for k, v in attrs.items()},
                       'sprites': sprites}
    # Other DAT categories are intentionally outside this item-only adapter.
    return (result, at) if with_end else result


def xml_items(path):
    root = xml(path)
    if root.tag != 'items':
        raise ValueError('Unexpected item XML root')
    result = {}
    for element in root:
        if element.tag != 'item':
            raise ValueError('Unsupported item XML element')
        start = int(element.get('id', element.get('fromid', '0')))
        end = int(element.get('toid', str(start)))
        if not 1 <= start <= end <= 65535:
            raise ValueError('Unsupported item XML ID/range')
        value = xml_value(element)
        for key in ('id', 'fromid', 'toid'):
            value['attributes'].pop(key, None)
        for sid in range(start, end + 1):
            if sid in result:
                raise ValueError('Overlapping item XML definitions: ' + str(sid))
            result[sid] = value
    return result


class Catalogue:
    def __init__(self, files):
        self.files = {key: Path(value) for key, value in files.items()}
        if set(self.files) != set(INPUTS):
            raise ValueError('Incomplete catalogue profile')
        self.hashes = {key: sha_file(value) for key, value in self.files.items()}
        self.items = otb_items(self.files['otb'].read_bytes())
        self.dat = dat_items(self.files['dat'].read_bytes())
        self.definitions = xml_items(self.files['xml'])
        self.spr = self.files['spr'].read_bytes()
        if len(self.spr) < 6:
            raise ValueError('Truncated SPR header')
        self.count = struct.unpack_from('<H', self.spr, 4)[0]
        self.table_end = 6 + 4 * self.count
        if self.table_end > len(self.spr):
            raise ValueError('Truncated SPR index')
        self.sprite_hash = lru_cache(maxsize=8192)(self._sprite_hash)
        self.fingerprint = lru_cache(maxsize=65536)(self._fingerprint)
        self.verify_unchanged()

    def verify_unchanged(self):
        if any(sha_file(self.files[key]) != value for key, value in self.hashes.items()):
            raise ValueError('Catalogue changed during scan; retry after saving')

    def provenance(self):
        return {'format': FORMAT, 'files': {
            key: {'name': self.files[key].name, 'sha256': value}
            for key, value in self.hashes.items()}}

    def _sprite_hash(self, sid):
        return hashlib.sha256(self.sprite_rgba(sid)).hexdigest()

    def sprite_rgba(self, sid):
        # Index 0 is the explicit empty sprite reference in this layout.
        rgba = bytearray(32 * 32 * 4)
        if sid == 0:
            return bytes(rgba)
        if not 1 <= sid <= self.count:
            raise ValueError('Missing SPR sprite ' + str(sid))
        at = struct.unpack_from('<I', self.spr, 6 + 4 * (sid - 1))[0]
        if at < self.table_end or at + 5 > len(self.spr):
            raise ValueError('Missing/invalid SPR offset for sprite ' + str(sid))
        size = struct.unpack_from('<H', self.spr, at + 3)[0]
        at += 5
        end, pixel = at + size, 0
        if end > len(self.spr):
            raise ValueError('Truncated SPR sprite ' + str(sid))
        while at < end:
            if at + 4 > end:
                raise ValueError('Truncated SPR run')
            empty, colored = struct.unpack_from('<HH', self.spr, at)
            at += 4
            pixel += empty
            if pixel + colored > 1024 or at + colored * 3 > end:
                raise ValueError('Invalid SPR pixel run')
            for _ in range(colored):
                rgba[pixel * 4:pixel * 4 + 4] = self.spr[at:at + 3] + b'\xff'
                pixel += 1
                at += 3
        return bytes(rgba)

    def _fingerprint(self, sid):
        row = self.items.get(sid)
        if row is None:
            raise ValueError('Missing OTB server ID ' + str(sid))
        data = self.dat.get(row['cid'])
        if data is None:
            raise ValueError('Missing DAT client ID ' + str(row['cid']))
        sprite_hashes = [self.sprite_hash(n) for n in data['sprites']]
        appearance = digest({**{k: v for k, v in data.items() if k != 'sprites'},
                             'pixels': sprite_hashes})
        semantics = digest({'otb': {k: v for k, v in row.items() if k != 'cid'},
                            'datAttributes': data['attributes'],
                            'xml': self.definitions.get(sid)})
        return {'clientId': row['cid'], 'appearance': appearance, 'semantics': semantics,
                'fingerprint': digest([appearance, semantics]), 'spriteIds': list(data['sprites'])}

    def candidate_index(self):
        matches, failures = {}, {}
        for sid in sorted(self.items):
            try:
                fingerprint = self.fingerprint(sid)['fingerprint']
                matches.setdefault(fingerprint, []).append(sid)
            except ValueError as exc:
                failures[sid] = str(exc)
        return matches, failures


def compare(source, target, dependencies):
    matches, failures = target.candidate_index()
    rows = []
    for sid, count in sorted(dependencies.items()):
        row = {'serverId': sid, 'occurrences': count, 'candidates': []}
        try:
            fp = source.fingerprint(sid)
        except ValueError as exc:
            rows.append({**row, 'status': 'MISSING_DEPENDENCY', 'reason': str(exc)})
            continue
        ids = matches.get(fp['fingerprint'], [])
        row.update(fp)
        row['candidates'] = [{'serverId': i, 'clientId': target.items[i]['cid']} for i in ids]
        if sid in ids:
            row['status'] = ('EXACT_MATCH' if target.items[sid]['cid'] == fp['clientId']
                             else 'EQUIVALENT_REMAP')
        elif len(ids) == 1:
            row['status'] = 'EQUIVALENT_REMAP'
        elif len(ids) > 1:
            row['status'] = 'AMBIGUOUS_MATCH'
        elif sid in target.items:
            row['status'] = 'ID_CONFLICT'
            if sid in failures:
                row['reason'] = failures[sid]
        else:
            row['status'] = 'MISSING_ASSET'
        rows.append(row)
    return rows, [{'serverId': sid, 'reason': reason} for sid, reason in sorted(failures.items())]
