"""Read original field objects and on-use ladders without modifying the game."""
from pathlib import Path
import base64,gzip,json,struct,sys
decoder=Path(__file__).with_name('export-world.py')
s={'__file__':str(decoder),'__name__':'__field_export__'}
exec(compile(decoder.read_text(encoding='utf8').split('\nconstants=')[0],str(decoder),'exec'),s)
root=decoder.parents[1]
m=json.loads((root/'assets/world-parts.json').read_text())
p=json.loads(gzip.decompress(base64.b64decode(''.join((root/'assets/world-parts'/f).read_text() for f in m['parts']))))
cells={}
for ck,encoded in p['chunks'].items():
    cx,cy,z=map(int,ck.split(','));rows=json.loads(gzip.decompress(base64.b64decode(encoded)))
    for i in range(0,len(rows),2):cells[f'{cx*32+rows[i]%32},{cy*32+rows[i]//32},{z}']=rows[i+1]
def walk(x,y,z):
    index=cells.get(f'{x},{y},{z}');return index is not None and bool(p['palette'][index][1]&1)
result={'actions':{},'images':{},'targets':{},'stairs':{}}
for sid,to,ability,effect in [(2767,6216,'Cut',119),(1285,2257,'Rock Smash',154),(2707,12882,'Headbutt',154),(468,469,'Dig',154),(481,482,'Dig',154),(483,484,'Dig',154)]:
    cid=s['ids'][sid];to_cid=s['ids'][to];key=s['art'](to_cid);meta=s['images'][key].copy();im=s['slots'][meta.pop('slot')]
    outkey=f'field:{to}';meta['src']=s['uri'](im);result['images'][outkey]=meta
    result['actions'][str(cid)]={'ability':ability,'serverId':sid,'replacement':outkey,'replacementId':to,'effect':effect}
for k,index in cells.items():
    arts,flags=p['palette'][index];hit=next((a.split(':')[1] for a in arts if a.split(':')[1] in result['actions']),None)
    if not hit or any(d.get('aid') or d.get('uid') for d in p['specials'].get(k,{}).get('items',[])):continue
    action=result['actions'][hit];remaining=[a for a in arts if a.split(':')[1]!=hit]
    attrs=[s['things'][0][int(a.split(':')[1])]['attrs'] for a in remaining]
    attrs.append(s['things'][0][s['ids'][action['replacementId']]]['attrs'])
    result['targets'][k]={'clientId':int(hit),'art':remaining+[action['replacement']],'walk':not any(13 in a for a in attrs),'solid':any(15 in a for a in attrs)}
# Scan the actual house tiles for on-use ladders; floor-change/quest transitions stay authoritative.
tree=s['nodes']((s['GAME']/'data/world/poke.otbm').read_bytes())[0]
up={1386,3678,5543,8599,10035};down={430,1368,1369,8580}
for raw,children in tree[1][0][1]:
    if raw[0]!=4:continue
    ax,ay,z=struct.unpack_from('<HHB',raw,1)
    if z not in (6,7):continue
    for traw,items in children:
        if traw[0] not in (5,14):continue
        x,y=ax+traw[1],ay+traw[2]
        if not (999<=x<=1009 and 1010<=y<=1020):continue
        for iraw,_ in items:
            if iraw[0]!=6:continue
            sid=s['u16'](iraw,1)
            if sid not in up|down:continue
            # No quest-tagged ladder is activated by this offline adapter.
            k=f'{x},{y},{z}'
            if k in p['transitions'] or p['specials'].get(k,{}).get('items'):continue
            destinations=[(x,y+1,z-1),(x,y-1,z-1)] if sid in up else [(x,y,z+1)]
            dest=next((list(d) for d in destinations if walk(*d)),None)
            if dest:result['stairs'][k]={'destination':dest,'serverId':sid}

result['effects']={}
for ability,server_id in [('Cut',119),('Rock Smash',154),('Headbutt',154),('Dig',154)]:
    thing=s['things'][2][server_id+1];w,h=thing['w'],thing['h'];sheet=s['Image'].new('RGBA',(w*32*thing['frames'],h*32))
    for frame in range(thing['frames']):
        for layer in range(thing['layers']):
            for sy in range(h):
                for sx in range(w):
                    index=((((frame*thing['pz'])*thing['py'])*thing['px']*thing['layers']+layer)*h+sy)*w+sx
                    sheet.alpha_composite(s['sprite'](thing['sprites'][index]),(frame*w*32+(w-sx-1)*32,(h-sy-1)*32))
    result['effects'][ability]={'serverId':server_id,'w':w*32,'h':h*32,'frames':thing['frames'],'src':s['uri'](sheet)}
(root/'assets/field-actions.json').write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf8')
print(json.dumps({'targets':len(result['targets']),'stairs':result['stairs'],'homeTransitions':{k:v for k,v in p['transitions'].items() if 999<=int(k.split(',')[0])<=1009 and 1010<=int(k.split(',')[1])<=1020}},ensure_ascii=False))
