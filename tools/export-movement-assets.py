"""Read-only DAT/SPR movement art and literal Lua rules. No source game execution."""
from pathlib import Path
import sys,json,re,hashlib,base64,gzip,struct,xml.etree.ElementTree as ET
from PIL import Image
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve();sha=lambda b:hashlib.sha256(b).hexdigest()
paths=['OTClient/data/things/854/tibia.dat','OTClient/data/things/854/tibia.spr','data/items/items.otb','data/items/items.xml','data/movements/movements.xml','data/movements/scripts/snow.lua','data/movements/scripts/tiles.lua','data/movements/scripts/valley.lua','data/npc/scripts/heal.lua','data/talkactions/scripts/teleport.lua','data/lib/area function.lua','data/XML/vocations.xml','data/actions/scripts/tool/fishing.lua','data/movements/scripts/closingdoor.lua','data/lib/000-constant.lua']
raw={p:(G/p).read_bytes() for p in paths};source={p:{'bytes':len(b),'sha256':sha(b)} for p,b in raw.items()}
reader=R/'tools/export-world.py';ns={'__file__':str(reader),'__name__':'movement_asset_reader'};sys.argv=[str(reader),str(G)]
exec(compile(reader.read_text(encoding='utf-8').split('\nconstants=')[0],str(reader),'exec'),ns)
texts={p:b.decode('latin1') for p,b in raw.items() if p.endswith('.lua')}
heal=texts['data/npc/scripts/heal.lua'];towns=[{'npc':[int(x),int(y),int(z)],'town':int(t)} for x,y,z,t in re.findall(r"\['(\d+)/(\d+)/(\d+)'\]\s*=\s*\{town\s*=\s*(\d+)",heal)];assert len(towns)==9
valley=texts['data/movements/scripts/valley.lua'];portals={','.join([x,y,z]):[int(a),int(b),int(c)] for x,y,z,a,b,c in re.findall(r"\['(\d+)/(\d+)/(\d+)'\]\s*=\s*\{x=(\d+),\s*y=\s*(\d+),\s*z=\s*(\d+)\}",valley)};assert len(portals)==2
tiles=texts['data/movements/scripts/tiles.lua'];pairs={int(a):int(b) for a,b in re.findall(r'\[(\d+)\]\s*=\s*(\d+)',re.search(r'local increasingItems = \{([^}]+)\}',tiles)[1])};assert len(pairs)==6
items=ET.fromstring(raw['data/items/items.xml']);decays={}
for item in items:
 if item.get('id') in ['6594','6598']:
  attrs={a.get('key'):a.get('value') for a in item};decays[item.get('id')]={'to':int(attrs['decayTo']),'ms':int(attrs['duration'])*1000}
assert decays=={'6594':{'to':670,'ms':30000},'6598':{'to':6594,'ms':10000}}
entries={};images={};previews=[]
for sid in sorted({194,670,6594,6598,*pairs,*pairs.values()}):
 cid=ns['ids'][sid];t=ns['things'][0][cid];w,h=t['w']*32,t['h']*32;sheets=[];layerHashes=[];composite=Image.new('RGBA',(w,h))
 for layer in range(t['layers']):
  sheet=Image.new('RGBA',(w*t['frames']*t['px'],h*t['py']*t['pz']))
  for f in range(t['frames']):
   for z in range(t['pz']):
    for y in range(t['py']):
     for x in range(t['px']):
      for sy in range(t['h']):
       for sx in range(t['w']):
        idx=(((((f*t['pz']+z)*t['py']+y)*t['px']+x)*t['layers']+layer)*t['h']+sy)*t['w']+sx
        sheet.alpha_composite(ns['sprite'](t['sprites'][idx]),((f*t['px']+x)*w+(t['w']-sx-1)*32,(z*t['py']+y)*h+(t['h']-sy-1)*32))
  uri=ns['uri'](sheet);sheets.append(uri);layerHashes.append(sha(base64.b64decode(uri.split(',')[1])));composite.alpha_composite(sheet.crop((0,0,w,h)))
 disp=list(struct.unpack('<HH',t['attrs'][25])) if 25 in t['attrs'] else [0,0]
 entries[str(cid)]={'meta':{'w':w,'h':h,'frames':t['frames'],'patterns':[t['px'],t['py'],t['pz']],'layers':t['layers'],'sheet':[w*t['frames']*t['px'],h*t['py']*t['pz']],'displacement':disp,'sourceSpriteIds':list(t['sprites']),'layerSha256':layerHashes},'sheets':sheets}
 images[str(sid)]={'clientId':cid,'w':w,'h':h,'dx':disp[0],'dy':disp[1],'ground':0 in t['attrs'] or 1 in t['attrs'],'walk':12 not in t['attrs'],'solid':13 in t['attrs'],'src':ns['uri'](composite)};previews.append(composite)
tp=texts['data/talkactions/scripts/teleport.lua'];aliases=re.findall(r"'([^']+)'",re.search(r'local townname = \{([^}]+)\}',tp)[1]);assert len(aliases)==8
center=re.search(r'getPosInArea\(\{x = (\d+), y = (\d+), z = (\d+)\}, getAreaXY\((\d+), (\d+), 3\)\)',tp);assert center
x,y,z,rows,cols=map(int,center.groups());townManifest=json.loads((R/'assets/map-places-036/manifest.json').read_text(encoding='utf-8'));assert aliases==townManifest['teleport']['townAliases']
teleport={'townIds':townManifest['teleport']['townIds'],'aliases':aliases,'blockedCenter':[x,y,z],'blockedRadius':[cols,rows],'effect':177}
closing={n.get('itemid'):int(n.get('itemid'))-1 for n in ET.fromstring(raw['data/movements/movements.xml']) if n.get('type')=='StepOut' and n.get('value')=='closingdoor.lua'};assert len(closing)>=8
fishing=texts['data/actions/scripts/tool/fishing.lua'];fishPools={rod:re.findall(r"\[\d+\]='([^']+)'",body) for rod,body in re.findall(r'\[(130\d+)\]\s*=\s*\{([^}]+)\}',fishing)};assert sorted(map(len,fishPools.values()))==[3,10,15,18];assert 'math.abs(getPokeLevel(getCreatureSummons(cid)[1])+math.random(-5, 5))' in fishing
levelDoors={}
for item in items:
 for a in item:
  if a.get('key')=='levelDoor':levelDoors[item.get('id')]=int(a.get('value'))
special=re.search(r'^specialDoors\s*=\s*\{([^}]+)\}',texts['data/lib/000-constant.lua'],re.M);assert special
specialDoors=list(map(int,re.findall(r'\d+',special[1])))
rules={'levelDoors':levelDoors,'specialDoors':specialDoors,'closingDoors':closing,'fishing':{'pools':fishPools,'levelOffset':[-5,5],'effect':166},'teleport':teleport,'healTowns':towns,'valley':{'itemId':194,'effect':177,'destinations':portals},'snow':{'steps':{'670':6594,'6594':6598},'decays':decays},'pressure':{str(k):v for k,v in pairs.items()}}
payload={'schema':1,'entries':entries,'images':images,'rules':rules};out=R/'assets/source-movements-036';out.mkdir(parents=True,exist_ok=True)
encoded=base64.b64encode(gzip.compress(json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode(),mtime=0));(out/'movement.json.gz.b64').write_bytes(encoded)
preview=Image.new('RGBA',(len(previews)*64,64),(238,238,238,255))
for i,im in enumerate(previews):preview.alpha_composite(im,(i*64,0))
preview.save(out/'preview.png')
assert all(sha((G/p).read_bytes())==m['sha256'] for p,m in source.items())
manifest={'schema':1,'source':source,'payload':{'file':'movement.json.gz.b64','bytes':len(encoded),'sha256':sha(encoded)},'preview':{'file':'preview.png','sha256':sha((out/'preview.png').read_bytes())},'sourceUnchanged':True,'rules':rules,'limits':['Only actual DAT patterns/frames; most ground states are static.','Source snow speed+500 is not imported: owner cardinal walking remains250ms.','Pressure AID actor gates are tested as fixtures; map audit found no AID on placed movement tiles.','Native engine NPC portal pushing and original light engine are not reconstructed.']}
(out/'manifest.json').write_bytes((json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode());print(json.dumps({'items':len(images),'healTowns':len(towns),'valleyPortals':len(portals),'bytes':len(encoded)}))
