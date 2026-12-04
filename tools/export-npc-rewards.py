"""Extract the source Time Maker reward art and Rikando bag metadata; read-only."""
from pathlib import Path
import sys,re,json,hashlib,base64,xml.etree.ElementTree as ET
from PIL import Image
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve();O=R/'assets/npc-rewards-036';O.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
paths=['OTClient/data/things/854/tibia.dat','OTClient/data/things/854/tibia.spr','data/items/items.otb','data/items/items.xml','data/npc/scripts/rikando.lua','data/npc/scripts/time maker.lua','data/npc/scripts/hugh.lua'];raw={p:(G/p).read_bytes() for p in paths}
reader=R/'tools/export-world.py';ns={'__file__':str(reader),'__name__':'npc_reward_reader'};sys.argv=[str(reader),str(G)];exec(compile(reader.read_text(encoding='utf-8').split('\nconstants=')[0],str(reader),'exec'),ns)
shop=raw['data/npc/scripts/rikando.lua'].decode('latin1');ids=sorted(set(int(v) for v in re.findall(r'\[(\d+)\]\s*=\s*\{cost\s*=\s*5',shop)));assert len(ids)==22
assert re.search(r'\[7\]\s*=\s*\{[^\n]*itemid\s*=\s*13106,\s*count\s*=\s*1',raw['data/npc/scripts/time maker.lua'].decode('latin1'))
items={int(i.get('id')):i for i in ET.fromstring(raw['data/items/items.xml']) if i.get('id')}
bags={}
for sid in [*ids,13106]:
 attrs={a.get('key'):a.get('value') for a in items[sid]};assert attrs['slotType']=='backpack';bags[str(sid)]={'capacity':int(attrs['containerSize']),'clientId':ns['ids'][sid]}
sid=13106;cid=ns['ids'][sid];t=ns['things'][0][cid];assert t['frames']==1 and t['px']==1 and t['py']==1 and t['pz']==1
w,h=t['w']*32,t['h']*32;im=Image.new('RGBA',(w,h))
for layer in range(t['layers']):
 for sy in range(t['h']):
  for sx in range(t['w']):
   idx=(layer*t['h']+sy)*t['w']+sx;im.alpha_composite(ns['sprite'](t['sprites'][idx]),((t['w']-sx-1)*32,(t['h']-sy-1)*32))
src=ns['uri'](im);png=base64.b64decode(src.split(',')[1]);(O/'mew-bag-preview.png').write_bytes(png)
hugh=[]
for line in raw['data/npc/scripts/hugh.lua'].decode('latin1').splitlines():
 m=re.match(r'\[(\d+)\]\s*=\s*\{cost\s*=\s*(\d+),\s*name\s*=\s*(.*)',line)
 if not m:continue
 aliases=re.findall(r"(['\"])(.*?)\1",m[3]);alias=next(v for _,v in reversed(aliases) if v.isascii());hugh.append({'id':int(m[1]),'price':int(m[2]),'alias':alias})
assert len(hugh)==24
payload={'schema':1,'hughOffers':hugh,'bags':bags,'images':{str(sid):{'clientId':cid,'src':src,'w':w,'h':h,'dx':0,'dy':0,'walk':13 not in t['attrs'],'solid':15 in t['attrs'],'ground':0 in t['attrs'] or 1 in t['attrs']}},'rikandoIds':ids,'timeMakerReward':{'stage':7,'item':13106,'count':1}}
b=(json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n').encode();(O/'rewards.json').write_bytes(b)
manifest={'schema':1,'sourceUnchanged':True,'source':{p:{'bytes':len(v),'sha256':sha(v)} for p,v in raw.items()},'payload':{'file':'rewards.json','bytes':len(b),'sha256':sha(b)},'sprite':{'serverId':sid,'clientId':cid,'category':0,'frames':t['frames'],'layers':t['layers'],'spriteIds':t['sprites'],'pngSha256':sha(png),'preview':'mew-bag-preview.png'},'limits':['Original single-frame art, no invented animation','Only source-backed bag capacities; legacy bag balance is unchanged','No raw source library/database/client binary in runtime payload']}
assert all((G/p).read_bytes()==v for p,v in raw.items());(O/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps({'bags':len(bags),'newArt':1,'sprite':cid,'bytes':len(b)}))
