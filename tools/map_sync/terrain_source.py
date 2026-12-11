"""Read-only native item/art catalogue for authored terrain verification.

The verifier reads server blocking overrides and raw client pixels independently
of the map exporter. No map, client, Lua or original definition is modified.
"""
from pathlib import Path
import base64
import io
import re
import struct
import xml.etree.ElementTree as ET
from PIL import Image


def nodes(data):
    stack, roots, at = [], [], 4
    while at < len(data):
        token = data[at]; at += 1
        if token == 254:
            node = [bytearray(), []]
            (stack[-1][1] if stack else roots).append(node); stack.append(node)
        elif token == 255:
            if not stack: raise ValueError('Unbalanced native item catalogue')
            stack.pop()
        else:
            if not stack: raise ValueError('Native item data outside root')
            if token == 253:
                if at == len(data): raise ValueError('Truncated native item escape')
                token = data[at]; at += 1
            stack[-1][0].append(token)
    if stack or len(roots) != 1: raise ValueError('Truncated native item catalogue')
    return roots[0]


class SourceTerrain:
    def __init__(self, source):
        self.root = Path(source).resolve()
        self.items, self.things, self.floor, self.names = {}, {}, {}, {}
        for raw, _ in nodes((self.root/'data/items/items.otb').read_bytes())[1]:
            props, at = {}, 5
            while at < len(raw):
                if at+3 > len(raw): raise ValueError('Truncated OTB property')
                tag, size = struct.unpack_from('<BH', raw, at); at += 3
                if at+size > len(raw): raise ValueError('Truncated OTB value')
                props[tag] = raw[at:at+size]; at += size
            if 16 in props and 17 in props:
                sid = int.from_bytes(props[16], 'little')
                if sid in self.items: raise ValueError('Duplicate server item type')
                self.items[sid] = dict(cid=int.from_bytes(props[17], 'little'), group=raw[0],
                                       blocked=bool(struct.unpack_from('<I',raw,1)[0]&1))
        for item in ET.fromstring((self.root/'data/items/items.xml').read_bytes()):
            if item.tag != 'item': continue
            attrs = {a.get('key'):a.get('value') for a in item}
            changes = [a.get('value') for a in item if a.get('key') == 'floorchange']
            begin = int(item.get('id',item.get('fromid','0')))
            for sid in range(begin,int(item.get('toid',str(begin)))+1):
                self.names[sid] = item.get('name','')
                if changes: self.floor[sid] = changes
                if sid in self.items and 'blocking' in attrs:
                    self.items[sid]['blocked'] = bool(int(attrs['blocking']))
        raw = (self.root/'OTClient/data/things/854/tibia.dat').read_bytes()
        at = 12; sizes = {0:2,9:2,10:2,22:4,25:4,26:2,29:2,30:2,33:2}
        for cid in range(100,struct.unpack_from('<H',raw,4)[0]+1):
            attrs = {}
            while raw[at] != 255:
                tag = raw[at]; at += 1
                if tag > 33: raise ValueError('Unsupported client item attribute')
                size = sizes.get(tag,0); attrs[tag] = raw[at:at+size]; at += size
            at += 1; w,h = raw[at:at+2]; at += 2
            if w>1 or h>1: at += 1
            layers,px,py,pz,frames = raw[at:at+5]; at += 5
            count = w*h*layers*px*py*pz*frames
            sprites = struct.unpack_from('<'+'H'*count,raw,at); at += 2*count
            self.things[cid] = dict(w=w,h=h,layers=layers,px=px,py=py,attrs=attrs,sprites=sprites)
        constants = (self.root/'data/lib/000-constant.lua').read_bytes().decode('latin1')
        match = re.search(r'^doors\s*=\s*\{([^\n]+)',constants,re.M)
        self.doors = {int(a):int(b) for a,b in re.findall(r'\[(\d+)\]\s*=\s*(\d+)',match[1] if match else '')}
        self.spr = (self.root/'OTClient/data/things/854/tibia.spr').read_bytes()
        self.sprite_cache = {}

    def tile(self, value, position, server_collision=False):
        if value[0] != 'tile' or len(value) != 4: raise ValueError('Unsupported authored tile')
        if set(value[2])-{'3'}: raise ValueError('Unsupported authored tile flags/attributes')
        sids, detailed = [], False
        for item in value[3]:
            if len(item)!=4 or item[0]!='item': raise ValueError('Opaque authored terrain item')
            if item[1] not in self.items: raise ValueError('Server item type missing: '+str(item[1]))
            sids.append(item[1]); detailed |= any(k in item[2] for k in ('4','5'))
        mapped = sids if detailed else [self.doors.get(s,s) for s in sids]
        cids = [self.items[s]['cid'] for s in mapped if s in self.items]
        if any(c not in self.things for c in cids): raise ValueError('Client art missing for authored terrain')
        arts = [f"0:{c}:{position[0]%self.things[c]['px']}:{position[1]%self.things[c]['py']}" for c in cids]
        walk = bool(cids) and 0 in self.things[cids[0]]['attrs'] and not any(13 in self.things[c]['attrs'] for c in cids)
        if server_collision:
            walk &= any(self.items[s]['group']==1 for s in mapped) and not any(self.items[s]['blocked'] for s in mapped)
        safe = bool(int.from_bytes(bytes.fromhex(value[2].get('3','00')),'little')&1)
        solid = any(15 in self.things[c]['attrs'] for c in cids)
        return [arts,int(walk)|2*int(safe)|4*int(solid)]

    def sprite(self, sid):
        if sid in self.sprite_cache: return self.sprite_cache[sid]
        im = Image.new('RGBA',(32,32)); self.sprite_cache[sid] = im
        count = int.from_bytes(self.spr[4:6],'little')
        if not sid or sid>count: return im
        at = struct.unpack_from('<I',self.spr,6+4*(sid-1))[0]
        if not at: return im
        at += 3; end = at+2+struct.unpack_from('<H',self.spr,at)[0]; at += 2
        pixel = 0; pixels = im.load()
        while at<end:
            empty,n = struct.unpack_from('<HH',self.spr,at); at += 4; pixel += empty
            for _ in range(n):
                if pixel>=1024: raise ValueError('Native sprite overflow')
                pixels[pixel%32,pixel//32] = tuple(self.spr[at:at+3])+(255,)
                at += 3; pixel += 1
        return im

    def verify_images(self, pack):
        atlases = []
        for url in pack['atlases']:
            with Image.open(io.BytesIO(base64.b64decode(url.split(',',1)[1],validate=True))) as im:
                im.load(); atlases.append(im.convert('RGBA'))
        for key,meta in pack['images'].items():
            try: cat,cid,px,py = map(int,key.split(':'))
            except ValueError: raise ValueError('Non-native terrain art key')
            if cat!=0 or cid not in self.things: raise ValueError('Unknown terrain art')
            t = self.things[cid]; attrs = t['attrs']
            disp = struct.unpack('<HH',attrs[25]) if 25 in attrs else (0,0)
            if (meta['w'],meta['h'],meta['dx'],meta['dy'],meta['ground']) != (32*t['w'],32*t['h'],*disp,0 in attrs or 1 in attrs):
                raise ValueError('Native terrain geometry differs: '+key)
            if not 0<=px<t['px'] or not 0<=py<t['py']: raise ValueError('Native pattern outside bounds')
            expected = Image.new('RGBA',(meta['w'],meta['h']))
            for layer in range(t['layers']):
                for sy in range(t['h']):
                    for sx in range(t['w']):
                        index = (((py*t['px']+px)*t['layers']+layer)*t['h']+sy)*t['w']+sx
                        expected.alpha_composite(self.sprite(t['sprites'][index]),((t['w']-sx-1)*32,(t['h']-sy-1)*32))
            if not 0<=meta['atlas']<len(atlases): raise ValueError('Missing terrain atlas')
            atlas = atlases[meta['atlas']]; x,y = meta['x'],meta['y']
            if x<0 or y<0 or x+meta['w']>atlas.width or y+meta['h']>atlas.height: raise ValueError('Terrain atlas bounds')
            actual = atlas.crop((x,y,x+meta['w'],y+meta['h']))
            if actual.tobytes()!=expected.tobytes(): raise ValueError('Terrain source pixels differ: '+key)
        return len(pack['images'])
