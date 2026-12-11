"""Bounded, read-only source art preview for the explicit 854 profile.

A navigation aid, not a native renderer or import validation. No asset writes.
"""
import base64
from functools import lru_cache
import io
from pathlib import Path
import struct

from PIL import Image, ImageDraw
from .otbm import records
from .region_catalog import Catalogue, profile, sha_file
from .smart_region import Selection

TILE = 16
MAX_SIDE = 64
MAX_SPRITE_AXIS = 16
BACKGROUND = (26, 30, 34, 255)


def preview(map_path, selection, source_profile):
    if len(selection.floors) != 1:
        raise ValueError('Preview exactly one floor at a time')
    x1, y1, x2, y2 = selection.rect
    w, h = x2-x1+1, y2-y1+1
    if max(w,h) > MAX_SIDE:
        raise ValueError('Preview viewport exceeds 64 x 64 tiles')
    floor = selection.floors[0]
    path = Path(map_path).resolve(strict=True)
    before = sha_file(path)
    catalog = Catalogue(profile(source_profile))
    # Legacy objects extend up/left from their tile anchor. Include anchors
    # just outside the viewport to reduce clipping at the right/bottom edge.
    padding = MAX_SPRITE_AXIS + 8
    tiles, towns, floor_bounds = {}, [], None
    for kind, identity, value in records(path):
        if kind == 'town':
            towns.append({'name':value['name'], 'x':value['x'], 'y':value['y'], 'z':value['z']})
        elif kind == 'tile':
            x,y,z = map(int, identity.split(','))
            if z != floor:
                continue
            if floor_bounds is None:
                floor_bounds = [x,y,x,y]
            else:
                floor_bounds = [min(floor_bounds[0],x),min(floor_bounds[1],y),
                                max(floor_bounds[2],x),max(floor_bounds[3],y)]
            if x1 <= x <= x2+padding and y1 <= y <= y2+padding:
                if (x,y) in tiles:
                    raise ValueError('Duplicate preview tile')
                tiles[x,y] = value
    image = Image.new('RGBA',(w*TILE,h*TILE),BACKGROUND)
    missing, opaque, visible = set(), set(), 0

    @lru_cache(maxsize=2048)
    def sprite(sid):
        return Image.frombytes('RGBA',(32,32),catalog.sprite_rgba(sid)).resize(
            (TILE,TILE), Image.Resampling.NEAREST)

    def draw_item(item, x, y):
        if len(item) != 4 or item[0] != 'item':
            opaque.add((x,y))
            return
        sid = item[1]
        try:
            row = catalog.items[sid]
            data = catalog.dat[row['cid']]
            sw, sh, layers, px, py, pz, frames = data['axes']
            if max(sw,sh) > MAX_SPRITE_AXIS or layers > 16:
                raise ValueError('Preview sprite dimensions unsupported')
            # First frame, pattern derived from world coordinates; no subtype
            # variants, elevation, animation, lighting or actor art in preview.
            dx,dy = struct.unpack('<HH',bytes.fromhex(data['attributes'].get('25','00000000')))
            if max(dx,dy)>256:
                raise ValueError('Preview displacement unsupported')
            base = (((floor%pz)*py + y%py)*px + x%px)*layers*sh*sw
            fragments = []
            for layer in range(layers):
                for sy in range(sh):
                    for sx in range(sw):
                        idx = base + (layer*sh+sy)*sw+sx
                        pixels = sprite(data['sprites'][idx])
                        fragments.append((pixels, ((x-x1-sx)*TILE-dx*TILE//32,
                                                  (y-y1-sy)*TILE-dy*TILE//32)))
            for pixels,(left,top) in fragments:
                # Pillow alpha_composite accepts negative/clipped destinations
                # via an explicit crop, keeping world anchor coordinates exact.
                cx,cy = max(0,-left),max(0,-top)
                ex,ey = min(TILE,image.width-left),min(TILE,image.height-top)
                if ex>cx and ey>cy:
                    image.alpha_composite(pixels.crop((cx,cy,ex,ey)),(max(0,left),max(0,top)))
        except (KeyError,IndexError,ValueError,struct.error):
            missing.add(sid)
            opaque.add((x,y))

    # Ground first; then object stacks in ascending y/x. This is an
    # approximate navigation image, not exact native stack rendering.
    ordered = sorted(tiles.items(), key=lambda entry:(entry[0][1],entry[0][0]))
    for (x,y),value in ordered:
        if x1<=x<=x2 and y1<=y<=y2:
            visible += 1
        if value[0] != 'tile':
            opaque.add((x,y))
            continue
        for item in value[3]:
            if item[0]=='item' and catalog.items.get(item[1],{}).get('group')==1:
                draw_item(item,x,y)
    for (x,y),value in ordered:
        if value[0]=='tile':
            for item in value[3]:
                if item[0]!='item' or catalog.items.get(item[1],{}).get('group')!=1:
                    draw_item(item,x,y)
    draw = ImageDraw.Draw(image)
    for x,y in opaque:
        if x1<=x<=x2 and y1<=y<=y2:
            left,top=(x-x1)*TILE,(y-y1)*TILE
            draw.rectangle((left,top,left+TILE-1,top+TILE-1),outline=(255,40,100,255),width=2)
            draw.line((left,top,left+TILE-1,top+TILE-1),fill=(255,40,100,255),width=1)
    catalog.verify_unchanged()
    if sha_file(path)!=before:
        raise ValueError('Source map changed during preview')
    buffer=io.BytesIO()
    image.save(buffer,format='PNG')
    return {'schema':1,'phase':'read-only-preview','readyToImport':False,
            'map':{'name':path.name,'sha256':before},'sourceProfile':catalog.provenance(),
            'rect':selection.rect,'floor':floor,'tilePixels':TILE,
            'width':image.width,'height':image.height,'visibleTiles':visible,
            'floorBounds':floor_bounds,'towns':towns,
            'missingServerIds':sorted(missing),'warningTiles':sum(x1<=x<=x2 and y1<=y<=y2 for x,y in opaque),
            'pngBase64':base64.b64encode(buffer.getvalue()).decode('ascii'),
            'limits':['Approximate first-frame source sprites, no actors/lighting/elevation/subtype simulation.',
                      'Pink marks unresolved or opaque item anchors; scan the selected region for dependencies.',
                      'Read-only navigation aid; not permission to copy or paste.']}
