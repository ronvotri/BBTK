"""Read an owner's TFS/OTClient data directory; never change the source game.
Creates spatial gzip chunks, preserving the whole OTBM, NPCs and source evidence.
Requires Python 3 and Pillow only when importing new original content.
"""
from pathlib import Path
import argparse,base64,collections,gzip,hashlib,io,json,re,struct,xml.etree.ElementTree as ET
from PIL import Image

parser=argparse.ArgumentParser();parser.add_argument('game',type=Path)
parser.add_argument('--map',type=Path,help='Editable OTBM; sidecars are resolved from its references')
parser.add_argument('--output-root',type=Path,help='New isolated staging directory (never an existing runtime)')
parser.add_argument('--studio-actors',action='store_true')
parser.add_argument('--studio-world-baseline',type=Path)
args=parser.parse_args()
if args.studio_world_baseline:args.studio_actors=True
ROOT=Path(__file__).resolve().parents[1];GAME=args.game
def nodes(b):
    roots=[];stack=[];i=4
    while i<len(b):
        v=b[i];i+=1
        if v==254:
            n=[bytearray(),[]];(stack[-1][1] if stack else roots).append(n);stack.append(n)
        elif v==255:stack.pop()
        elif v==253:stack[-1][0].append(b[i]);i+=1
        else:stack[-1][0].append(v)
    assert not stack
    return roots
def u16(b,p=0):return struct.unpack_from('<H',b,p)[0]
def compact(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':'))
def uri(im):
    stream=io.BytesIO();im.save(stream,format='PNG',optimize=True)
    return 'data:image/png;base64,'+base64.b64encode(stream.getvalue()).decode()

ids={};itemflags={}
for raw,_ in nodes((GAME/'data/items/items.otb').read_bytes())[0][1]:
    p=5;props={}
    while p+3<=len(raw):
        tag,size=struct.unpack_from('<BH',raw,p);p+=3;props[tag]=raw[p:p+size];p+=size
    if 16 in props and 17 in props:ids[u16(props[16])]=u16(props[17])
dat=(GAME/'OTClient/data/things/854/tibia.dat').read_bytes();p=12;things=[{},{},{},{}]
sizes={0:2,9:2,10:2,22:4,25:4,26:2,29:2,30:2,33:2}
for cat,count in enumerate(struct.unpack_from('<4H',dat,4)):
    for ident in range(100 if cat==0 else 1,count+1):
        attrs={}
        while dat[p]!=255:
            a=dat[p];p+=1;assert a<=33;(size:=sizes.get(a,0));attrs[a]=dat[p:p+size];p+=size
        p+=1;w,h=dat[p:p+2];p+=2
        if w>1 or h>1:p+=1
        layers,px,py,pz,frames=dat[p:p+5];p+=5;n=w*h*layers*px*py*pz*frames
        sprites=struct.unpack_from('<'+'H'*n,dat,p);p+=2*n
        things[cat][ident]=dict(w=w,h=h,layers=layers,px=px,py=py,pz=pz,frames=frames,sprites=sprites,attrs=attrs)
assert p==len(dat)
spr=(GAME/'OTClient/data/things/854/tibia.spr').read_bytes();sprite_count=u16(spr,4);cache={}
def sprite(sid):
    if sid in cache:return cache[sid]
    im=Image.new('RGBA',(32,32));cache[sid]=im
    if not sid or sid>sprite_count:return im
    offset=struct.unpack_from('<I',spr,6+(sid-1)*4)[0]
    if not offset:return im
    p=offset+3;end=p+2+u16(spr,p);p+=2;pixel=0;pixels=im.load()
    while p<end:
        transparent,colored=struct.unpack_from('<HH',spr,p);p+=4;pixel+=transparent
        for _ in range(colored):
            assert pixel<1024;pixels[pixel%32,pixel//32]=tuple(spr[p:p+3])+(255,);p+=3;pixel+=1
    return im
images={};slots=[]
def art(cid,x=0,y=0,cat=0):
    t=things[cat].get(cid)
    if not t:return None
    px=x%t['px'];py=y%t['py'];key=f'{cat}:{cid}:{px}:{py}'
    if key in images:return key
    w,h=t['w'],t['h'];im=Image.new('RGBA',(w*32,h*32))
    for layer in range(1 if cat==1 else t['layers']):
        for sy in range(h):
            for sx in range(w):
                index=((((py*t['px']+px)*t['layers']+layer)*h+sy)*w+sx)
                im.alpha_composite(sprite(t['sprites'][index]),((w-sx-1)*32,(h-sy-1)*32))
    disp=struct.unpack('<HH',t['attrs'][25]) if 25 in t['attrs'] else (0,0)
    images[key]=dict(w=w*32,h=h*32,dx=disp[0],dy=disp[1],ground=0 in t['attrs'] or 1 in t['attrs'],slot=len(slots));slots.append(im)
    return key

from map_sync.otbm import sidecars, resolve_sidecar
from map_sync.export_support import runtime_attributes, spawn_records, prepare_staging, reference_world, reference_original_world, StableNpcIds
MAP=(args.map or GAME/'data/world/poke.otbm').resolve()
if args.map and not args.output_root:
    raise ValueError('--map requires a separate --output-root')
initial_map_hash=hashlib.sha256(MAP.read_bytes()).hexdigest()
source_paths={'map':MAP,**{k:resolve_sidecar(MAP,v) for k,v in sidecars(MAP).items()}}
source_hashes={k:hashlib.sha256(p.read_bytes()).hexdigest() for k,p in source_paths.items()}
if source_hashes['map']!=initial_map_hash:
    raise ValueError('Map changed while resolving sidecars; retry after Save completes')
OUTPUT=prepare_staging(args.output_root,GAME,MAP,ROOT) if args.output_root else ROOT

constants=(GAME/'data/lib/000-constant.lua').read_bytes().decode('latin1')
door_text=re.search(r'^doors\s*=\s*\{([^\n]+)',constants,re.M)
doors={int(a):int(b) for a,b in re.findall(r'\[(\d+)\]\s*=\s*(\d+)',door_text[1] if door_text else '')}
floor_items={}
for item in ET.fromstring((GAME/'data/items/items.xml').read_bytes()):
    if item.tag!='item':continue
    changes=[a.get('value') for a in item if a.get('key')=='floorchange']
    if changes:
        begin=int(item.get('id',item.get('fromid','0')));end=int(item.get('toid',str(begin)))
        for sid in range(begin,end+1):floor_items[sid]=changes
chunks=collections.defaultdict(list);palette=[];palette_index={};transitions={};specials={};unknown=collections.Counter();floors=collections.Counter();walk_count=0
def attr(raw,p,kind):
    try:return runtime_attributes(raw[p:])
    except ValueError as error:
        unknown[f'{kind}:{error}']+=1
        # Preserve evidence in staging/report. Unknown boundaries cannot be
        # interpreted safely; an isolated export is BLOCKED before publication.
        return {'nativeOpaque':raw[p:].hex()}
root=nodes(MAP.read_bytes())[0]
for raw,children in root[1][0][1]:
    if raw[0]!=4:continue
    ax,ay,z=struct.unpack_from('<HHB',raw,1)
    for traw,items in children:
        if traw[0] not in (5,14):continue
        x,y=ax+traw[1],ay+traw[2];k=f'{x},{y},{z}';info=attr(traw,7 if traw[0]==14 else 3,'tile')
        sids=([info['ground']] if info.get('ground') else []);details=[]
        for iraw,_ in items:
            if iraw[0]!=6:continue
            sid=u16(iraw,1);a=attr(iraw,3,'item');sids.append(sid)
            if a:details.append(dict(sid=sid,**a))
            if 'destination' in a:transitions[k]=a['destination']
        # Ordinary doors open in single-player. Scripted/quest doors remain tagged.
        mapped=[doors.get(s,s) if not any(d.get('aid') or d.get('uid') for d in details) else s for s in sids]
        cids=[ids[s] for s in mapped if s in ids and ids[s] in things[0]]
        arts=[art(cid,x,y) for cid in cids]
        walk=bool(cids) and 0 in things[0][cids[0]]['attrs'] and not any(13 in things[0][cid]['attrs'] for cid in cids)
        solid=any(15 in things[0][cid]['attrs'] for cid in cids)
        changes=[v for sid in sids for v in floor_items.get(sid,[])]
        if changes:specials[k]={'floorChange':changes}
        if details:specials.setdefault(k,{}).update(items=details)
        value=(tuple(arts),int(walk)+2*int(bool(info.get('flags',0)&1))+4*int(solid))
        if value not in palette_index:palette_index[value]=len(palette);palette.append([arts,value[1]])
        chunks[f'{x//32},{y//32},{z}'].extend(((y%32)*32+x%32,palette_index[value]))
        floors[z]+=1;walk_count+=walk
print('All map tiles:',sum(floors.values()),'palettes:',len(palette),'art:',len(images),flush=True)
del root
if unknown and args.output_root:
    raise ValueError('Unsupported map attributes: '+json.dumps(dict(unknown)))
cache.clear()
walkable=set()
for ck,rows in chunks.items():
    cx,cy,z=map(int,ck.split(','))
    for i in range(0,len(rows),2):
        if palette[rows[i+1]][1]&1:walkable.add((cx*32+rows[i]%32,cy*32+rows[i]//32,z))
for k,s in specials.items():
    if 'floorChange' not in s:continue
    x,y,z=map(int,k.split(','));changes=s['floorChange'];down='down' in changes;dz=1 if down else -1
    dx=int('east' in changes)-int('west' in changes);dy=int('south' in changes)-int('north' in changes)
    choices=[(x+dx,y+dy,z+dz),(x,y,z+dz)]+[(x+a,y+b,z+dz) for a,b in [(0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1)]]
    destination=next((p for p in choices if p in walkable),None)
    if destination:transitions[k]=list(destination)
del walkable
# Tight shelf atlases; original image keys coexist with the v005 PokÃƒÂ©mon icons.
atlases=[];size=2048;x=y=row=0;sheet=Image.new('RGBA',(size,size))
for key,meta in sorted(images.items(),key=lambda kv:(-kv[1]['h'],-kv[1]['w'])):
    im=slots[meta.pop('slot')];w,h=im.size
    if x+w>size:x=0;y+=row;row=0
    if y+h>size:atlases.append(uri(sheet));sheet=Image.new('RGBA',(size,size));x=y=row=0
    sheet.alpha_composite(im,(x,y));meta.update(atlas=len(atlases),x=x,y=y);x+=w;row=max(row,h)
atlases.append(uri(sheet));del slots,sheet

legacy={int(k):v for k,v in json.loads((ROOT/'assets/legacy-font-map.json').read_text(encoding='utf8')).items()}
def decode(b):
    try:return b.decode('utf8')
    except UnicodeDecodeError:return ''.join(legacy.get(c,chr(c)) for c in b)
definitions={};scripts={};missing=[]
for p in sorted((GAME/'data/npc').glob('*.xml')):
    xml=ET.fromstring(p.read_bytes());name=xml.get('name');look=xml.find('look');script=xml.get('script','')
    npc=dict(name=name,script=script,look=int(look.get('type','128')) if look is not None else 128)
    scriptpath=GAME/'data/npc/scripts'/script
    if scriptpath.is_file():
        source=decode(scriptpath.read_bytes());scripts[script]=source
        npc['dialogue']=[s[1] for s in re.findall(r'''selfSay\(\s*(["'])(.*?)\1''',source,re.S)]
    elif script:missing.append(str(scriptpath.relative_to(GAME)))
    definitions[name]=npc
    definitions.setdefault(p.stem,npc)
spawns=[];npcs=[];unsupported=collections.Counter()
reference=reference_original_world(ROOT) if args.output_root else None
npc_ids=StableNpcIds(reference.get('npcs',[])) if reference else None
for creature_kind,placement in (spawn_records(source_paths['spawn']) if 'spawn' in source_paths else []):
    name=placement['sourceName'];x,y,z=placement['x'],placement['y'],placement['z']
    if creature_kind=='monster':spawns.append(dict(placement,name=re.sub(r'\s+\d.*','',name).lower()))
    else:
        if name not in definitions:missing.append('npc/'+name+'.xml');continue
        npc=dict(definitions[name],**placement,role='original')
        npc['id']=npc_ids.assign(npc) if npc_ids else 'original-'+str(len(npcs))
        t=things[1].get(npc['look'])
        if t:
            w,h=t['w'],t['h'];im=Image.new('RGBA',(w*32,h*32))
            for sy in range(h):
                for sx in range(w):
                    ix=((2%t['px'])*t['layers']*h+sy)*w+sx
                    im.alpha_composite(sprite(t['sprites'][ix]),((w-sx-1)*32,(h-sy-1)*32))
            npc.update(src=uri(im),w=w*32,h=h*32)
        npcs.append(npc)
if reference:
    from map_sync.export_support import preserve_actor_order
    npcs=preserve_actor_order(reference['npcs'],npcs,'npc')
    spawns=preserve_actor_order(reference['spawns'],spawns,'monster')
quests=[]
for q in ET.fromstring((GAME/'data/XML/quests.xml').read_bytes()):
    quests.append(dict(q.attrib,missions=[dict(m.attrib,states=[dict(s.attrib) for s in m]) for m in q]))
item_names={}
for item in ET.fromstring((GAME/'data/items/items.xml').read_bytes()):
    if item.tag!='item':continue
    begin=int(item.get('id',item.get('fromid','0')));end=int(item.get('toid',str(begin)))
    for sid in range(begin,end+1):item_names[str(sid)]=item.get('name',str(sid))
loot={}
for p in (GAME/'data/monster').rglob('*.xml'):
    try:monster=ET.fromstring(p.read_bytes())
    except ET.ParseError:continue
    name=monster.get('name','').lower();drops=monster.find('loot')
    if name and drops is not None:loot[name]=[dict(i.attrib) for i in drops if i.get('id')]
gym_teams={}
for line in (GAME/'data/lib/gym lib.lua').read_bytes().decode('latin1').splitlines():
    match=re.match(r'\["([^"]+)"\]\s*=.*',line)
    team=[dict(name=n.lower(),level=int(l)) for n,l in re.findall(r"name\s*=\s*'([^']+)'.*?level\s*=\s*(\d+)",line)]
    if match and team:gym_teams[match[1]]=team
report=dict(tiles=sum(floors.values()),walkable=walk_count,floors=dict(floors),chunks=len(chunks),palettes=len(palette),art=len(images),atlases=len(atlases),spawns=len(spawns),npc_placements=len(npcs),npc_definitions=len(set(id(v) for v in definitions.values())),npc_scripts=len(scripts),quest_chains=len(quests),missions=sum(len(q['missions']) for q in quests),missing_files=sorted(set(missing)),unknown_attributes=dict(unknown),journal_without_npc=['Elite Four: Lance, Bruno, Agatha, Lorelei','Athena: Fighter\'s Tower'],source_sha256={'data/world/poke.otbm':source_hashes['map'],**({'data/world/spawn.xml':source_hashes['spawn']} if 'spawn' in source_hashes else {}),'data/XML/quests.xml':hashlib.sha256((GAME/'data/XML/quests.xml').read_bytes()).hexdigest()})
if npc_ids:report['npcIdentityChanges']=npc_ids.report()
packed={k:base64.b64encode(gzip.compress(compact(v).encode(),mtime=0)).decode() for k,v in chunks.items()}
payload=dict(chunkSize=32,chunks=packed,palette=palette,images=images,atlases=atlases,transitions=transitions,specials=specials,npcs=npcs,spawns=spawns,quests=quests,scripts=scripts,itemNames=item_names,loot=loot,gymTeams=gym_teams,report=report)
if args.studio_actors:
    from map_sync.source_variants import variant_plan
    runtime_names=set(json.loads(gzip.decompress(base64.b64decode((ROOT/'assets/content.json.gz.b64').read_bytes())))['monsterDefinitions'])
    variants,repairs=variant_plan(GAME,[a['sourceName'] for a in spawns],runtime_names=runtime_names)
    if repairs:raise ValueError('Source registrations must be repaired before export')
    payload.update(studioActors=True,sourceVariants=variants,npcAuthority=sorted({n['name'] for n in reference['npcs']}|{n['name'] for n in npcs}))
if args.studio_world_baseline:
    from map_sync.terrain_world import export_bindings
    payload['studioWorld']=export_bindings(MAP,args.studio_world_baseline,GAME,ROOT)
    payload['transitions']=payload['studioWorld']['transitions']
encoded=base64.b64encode(gzip.compress(compact(payload).encode(),mtime=0)).decode();parts=[];out=OUTPUT/'assets/world-parts';out.mkdir(parents=True,exist_ok=True)
(OUTPUT/'docs/generated').mkdir(parents=True,exist_ok=True)
if any(hashlib.sha256(p.read_bytes()).hexdigest()!=source_hashes[k] for k,p in source_paths.items()):
    raise ValueError('Map or sidecar changed during export; candidate remains incomplete')
for i in range(0,len(encoded),480000):
    name=f'{i//480000:03d}.b64';(out/name).write_text(encoded[i:i+480000]);parts.append(name)
(OUTPUT/'assets/world-parts.json').write_text(compact(dict(parts=parts,sha256=hashlib.sha256(compact(payload).encode()).hexdigest())))
(OUTPUT/'docs/generated/world-import.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,indent=2));print('world payload',len(encoded),'base64 chars',flush=True)

if args.output_root:
    (OUTPUT/'export-inputs.json').write_text(json.dumps({'files':{k:{'name':p.name,'sha256':source_hashes[k]} for k,p in source_paths.items()},'validatedRuntime':False},indent=2),encoding='utf8')
    (OUTPUT/'INCOMPLETE.txt').unlink()
