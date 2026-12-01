"""Extract actual native frames. Source is read-only; no client/server execution.
Usage: python tools/export-native-animations.py 'D:/3rd bbtk lvl'
Requires Pillow, same as the existing content/world exporters.
"""
from pathlib import Path
import argparse,base64,gzip,hashlib,io,json,re,struct,sys,xml.etree.ElementTree as ET
from PIL import Image,ImageDraw
parser=argparse.ArgumentParser();parser.add_argument('game',type=Path);args=parser.parse_args()
ROOT=Path(__file__).resolve().parents[1];GAME=args.game.resolve();OUT=ROOT/'assets/native-v1';OUT.mkdir(parents=True,exist_ok=True)
# Reuse only the audited DAT/SPR/OTB reader, never run the map export body.
reader=ROOT/'tools/export-world.py';prefix=reader.read_text(encoding='utf-8').split('\nconstants=')[0]
ns={'__file__':str(reader),'__name__':'native_reader'};argv=sys.argv;sys.argv=[str(reader),str(GAME)]
try:exec(compile(prefix,str(reader),'exec'),ns)
finally:sys.argv=argv
things=ns['things'];sprite=ns['sprite'];uri=ns['uri']
def sha(b):return hashlib.sha256(b).hexdigest()
def compact(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))
def unpack(name):
 m=json.loads((ROOT/f'assets/{name}-parts.json').read_text(encoding='utf-8'));return json.loads(gzip.decompress(base64.b64decode(''.join((ROOT/f'assets/{name}-parts'/p).read_text(encoding='utf-8') for p in m['parts']))))
world=unpack('world');content=json.loads(gzip.decompress(base64.b64decode((ROOT/'assets/content.json.gz.b64').read_bytes())))
moves=content['scripts']['actions/scripts/moves.lua'];native_paths=['OTClient/data/things/854/tibia.dat','OTClient/data/things/854/tibia.spr']
source={p:{'bytes':(GAME/p).stat().st_size,'sha256':sha((GAME/p).read_bytes())} for p in native_paths}
manifest={'schema':1,'source':source,'namespace':{'projectiles':{'category':3,'luaToDatOffset':1,'firstLuaId':0,'lastLuaId':len(things[3])-1},'outfits':{'category':1,'luaToDatOffset':0},'items':{'category':0,'luaToDatOffset':0}},'timing':'8.54 DAT has frame counts, no per-frame durations; durations unknown. Do not infer animation timing from export.','entries':{},'missing':[],'pendingHelpers':[],'packs':{}}
previews={}
def export(cat,cid,label):
 t=things[cat].get(cid)
 if not t:manifest['missing'].append({'category':cat,'datId':cid,'reason':label});return None
 w,h=t['w']*32,t['h']*32;cols=t['frames']*t['px'];rows=t['py']*t['pz'];layers=[]
 for layer in range(t['layers']):
  im=Image.new('RGBA',(cols*w,rows*h))
  for f in range(t['frames']):
   for z in range(t['pz']):
    for y in range(t['py']):
     for x in range(t['px']):
      for sy in range(t['h']):
       for sx in range(t['w']):
        idx=(((((f*t['pz']+z)*t['py']+y)*t['px']+x)*t['layers']+layer)*t['h']+sy)*t['w']+sx
        im.alpha_composite(sprite(t['sprites'][idx]),((f*t['px']+x)*w+(t['w']-sx-1)*32,(z*t['py']+y)*h+(t['h']-sy-1)*32))
  data=uri(im);layers.append(data)
  if layer==0:previews[(cat,cid)]=im.crop((0,0,w,h))
 displacement=list(struct.unpack('<HH',t['attrs'][25])) if 25 in t['attrs'] else [0,0]
 entry={'category':cat,'datId':cid,'w':w,'h':h,'frames':t['frames'],'patterns':[t['px'],t['py'],t['pz']],'layers':t['layers'],'sheet':[cols*w,rows*h],'layout':'column=frame*patternsX+x; row=z*patternsY+y; separate original layers (outfit mask is not recolored)','displacement':displacement,'sourceSpriteIds':list(t['sprites']),'layerSha256':[sha(base64.b64decode(v.split(',')[1])) for v in layers],'reason':label}
 manifest['entries'][f'{cat}:{cid}']=entry
 return {'meta':entry,'sheets':layers}
projectiles={str(cid-1):export(3,cid,'complete distance-shoot DAT category') for cid in things[3]}
# Literal original calls inventory. Nonliteral calls remain explicit, never guessed.
refs=[]
for line,text in enumerate(moves.splitlines(),1):
 if 'doSendDistanceShoot' in text:
  match=re.search(r',\s*(\d+)\s*\)\s*(?:end|;|--|$)',text)
  ident=int(match[1]) if match else None;refs.append({'line':line,'source':text.strip(),'literalLuaId':ident,'available':ident is not None and str(ident) in projectiles})
manifest['projectileCalls']=refs
manifest['unresolvedLookExpressions']=[{'line':i,'source':text.strip()} for i,text in enumerate(moves.splitlines(),1) if 'lookType' in text and not re.search(r'lookType\s*=\s*\d+',text)]
for ref in refs:
 if ref['literalLuaId'] is not None and not ref['available']:manifest['missing'].append({'category':3,'luaId':ref['literalLuaId'],'line':ref['line']})
looks={int(v) for v in re.findall(r'lookType\s*=\s*(\d+)',moves)}
for path in (GAME/'data/npc').glob('*.xml'):
 try:
  root=ET.fromstring(path.read_bytes());look=root.find('look');ident=int(look.get('type','0')) if look is not None else 0
  if ident:looks.add(ident)
 except (ET.ParseError,ValueError):manifest['missing'].append({'source':path.relative_to(GAME).as_posix(),'reason':'unreadable NPC XML/look'})
looks.update([258,748,987,986])
outfits={str(cid):export(1,cid,'literal moves.lua lookType, native NPC XML, or reviewed Rest pose') for cid in sorted(looks)}
for helper in ['doSetCreatureOutfit','doJump','doRollout','doHurricane','doInvisible']:
 if helper in moves:manifest['pendingHelpers'].append({'name':helper,'reason':'Export does not implement helper timing/visibility/conditional look IDs. Resolve actual Lua before runtime integration.'})
# Export all actual patterns/frames of animated items used by the existing full map.
mapids={int(k.split(':')[1]) for k in world['images'] if k.startswith('0:')}|{int(k) for k in content['images']};animated={cid for cid in mapids if cid in things[0] and things[0][cid]['frames']>1}
skill_walls={ns['ids'][sid] for sid in [1497,1498,6238,6239] if sid in ns['ids']}
items={str(cid):export(0,cid,'source temporary wall item' if cid in skill_walls else 'animated native item referenced by map or interactive content art') for cid in sorted(animated|skill_walls)}
manifest['skillWalls']={str(sid):ns['ids'].get(sid) for sid in [1497,1498,6238,6239]}
for name,data in [('projectiles',projectiles),('outfits',outfits),('items',items)]:
 raw=compact({'schema':1,'namespace':name,'entries':data}).encode();packed=gzip.compress(raw,mtime=0);encoded=base64.b64encode(packed);filename=f'{name}.{sha(encoded)[:12]}.json.gz.b64';assert len(encoded)<25*1024*1024
 (OUT/filename).write_bytes(encoded);manifest['packs'][name]={'file':filename,'bytes':len(encoded),'sha256':sha(encoded),'decodedSha256':sha(raw),'entries':sum(v is not None for v in data.values())}
# Authentic pixel previews on neutral checker tiles, no interpolation or new frames.
for name,cat,ids in [('projectiles',3,list(things[3])),('outfits',1,sorted(looks)),('items',0,sorted(animated|skill_walls))]:
 ids=[i for i in ids if (cat,i) in previews];cols=8;cell=128;sheet=Image.new('RGB',(cols*cell,max(1,(len(ids)+cols-1)//cols)*cell),'#edf0f3');draw=ImageDraw.Draw(sheet)
 for n,cid in enumerate(ids):
  x=n%cols*cell;y=n//cols*cell;im=previews[cat,cid];im.thumbnail((104,98),Image.Resampling.NEAREST);sheet.paste(im,(x+(cell-im.width)//2,y+8),im);draw.text((x+5,y+110),f'{name} {cid-1 if cat==3 else cid}',fill='#18252c')
 path=OUT/f'{name}-preview.png';sheet.save(path,optimize=True)
 manifest.setdefault('previews',{})[name]={'file':path.name,'sha256':sha(path.read_bytes()),'frame':0,'pattern':[0,0,0],'layer':0}
manifest['counts']={'projectiles':len(projectiles),'outfits':len(outfits),'animatedMapItems':len(animated),'skillWallItems':len(skill_walls),'missing':len(manifest['missing']),'literalProjectileCalls':sum(r['literalLuaId'] is not None for r in refs),'nonliteralProjectileCalls':sum(r['literalLuaId'] is None for r in refs)}
# Prove original files unchanged during extraction.
for p,m in source.items():assert sha((GAME/p).read_bytes())==m['sha256']
policy={'schema':1,'source':source,'clientVersion':854,'timing':{'itemFrameMs':500,'alwaysCycleMs':1000,'walkFrameMs':125,'provenance':'OTClient compatibility fallback, not phase durations encoded in DAT; world.clock pauses with gameplay'},'outfits':{str(cid):{'frames':t['frames'],'animateAlways':28 in t['attrs'],'displacement':list(struct.unpack('<HH',t['attrs'][25])) if 25 in t['attrs'] else [0,0]} for cid,t in things[1].items()},'npcs':{}}
for path in sorted((GAME/'data/npc').glob('*.xml')):
 try:
  n=ET.fromstring(path.read_bytes());look=n.find('look')
  if look is not None:policy['npcs'][n.get('name',path.stem)]={'source':path.relative_to(GAME).as_posix(),'look':dict(look.attrib),'speed':n.get('speed'),'walkinterval':n.get('walkinterval')}
 except ET.ParseError:pass
policy_raw=(json.dumps(policy,ensure_ascii=False,indent=2)+'\n').encode('utf-8');(OUT/'animation-policy.json').write_bytes(policy_raw);manifest['animationPolicy']={'file':'animation-policy.json','sha256':sha(policy_raw)}
(OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'counts':manifest['counts'],'packs':manifest['packs']},indent=2))
