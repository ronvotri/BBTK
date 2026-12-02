"""Read-only native NPC action assets. Run in an isolated asset worktree."""
from pathlib import Path
import sys,json,gzip,base64,hashlib,struct,io,re
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1];GAME=Path(sys.argv[1]).resolve()
reader=ROOT/'tools/export-world.py';ns={'__file__':str(reader),'__name__':'npc_action_reader'}
exec(compile(reader.read_text(encoding='utf8').split('\nconstants=')[0],str(reader),'exec'),ns)
sha=lambda b:hashlib.sha256(b).hexdigest()
paths=['OTClient/data/things/854/tibia.dat','OTClient/data/things/854/tibia.spr','data/npc/scripts/heal.lua']
source={p:{'bytes':(GAME/p).stat().st_size,'sha256':sha((GAME/p).read_bytes())} for p in paths}
text=(GAME/paths[2]).read_bytes().decode('latin1')
assert re.search(r"if getCreatureName\(getNpcId\(\)\) == 'Nurse Joy' then",text)
m=re.search(r'doSetCreatureOutfit\(getNpcId\(\), \{lookType = (\d+)\}, (\d+)\)',text);assert m
look,duration=map(int,m.groups());assert (look,duration)==(958,400)
entries={};ident=look;t=ns['things'][1].get(ident);assert t
w,h=t['w']*32,t['h']*32;cols=t['frames']*t['px'];rows=t['py']*t['pz'];sheets=[]
for layer in range(t['layers']):
 im=Image.new('RGBA',(cols*w,rows*h))
 for f in range(t['frames']):
  for z in range(t['pz']):
   for y in range(t['py']):
    for x in range(t['px']):
     for sy in range(t['h']):
      for sx in range(t['w']):
       idx=(((((f*t['pz']+z)*t['py']+y)*t['px']+x)*t['layers']+layer)*t['h']+sy)*t['w']+sx
       im.alpha_composite(ns['sprite'](t['sprites'][idx]),((f*t['px']+x)*w+(t['w']-sx-1)*32,(z*t['py']+y)*h+(t['h']-sy-1)*32))
 sheets.append(ns['uri'](im))
entries[str(ident)]={'meta':{'w':w,'h':h,'frames':t['frames'],'patterns':[t['px'],t['py'],t['pz']],'layers':t['layers'],'sheet':[cols*w,rows*h],'displacement':list(struct.unpack('<HH',t['attrs'][25])) if 25 in t['attrs'] else [0,0],'sourceSpriteIds':list(t['sprites']),'layerSha256':[sha(base64.b64decode(s.split(',')[1])) for s in sheets]},'sheets':sheets}
payload={'schema':1,'entries':entries,'actions':{'nurseHeal':{'script':'heal.lua','name':'Nurse Joy','look':look,'duration':duration}}}
raw=json.dumps(payload,separators=(',',':')).encode();encoded=base64.b64encode(gzip.compress(raw,mtime=0));filename='npc-actions.'+sha(encoded)[:12]+'.json.gz.b64'
out=ROOT/'assets/native-npc-actions';out.mkdir(parents=True,exist_ok=True);(out/filename).write_bytes(encoded)
im=Image.open(io.BytesIO(base64.b64decode(sheets[0].split(',')[1])));im.save(out/'nurse-heal-preview.png',optimize=True)
assert all(sha((GAME/p).read_bytes())==v['sha256'] for p,v in source.items())
manifest={'schema':1,'source':source,'pack':{'file':filename,'bytes':len(encoded),'sha256':sha(encoded),'decodedSha256':sha(raw)},'preview':{'file':'nurse-heal-preview.png','sha256':sha((out/'nurse-heal-preview.png').read_bytes())},'looks':[look],'missing':[],'sourceUnchanged':True,'scope':'Literal Nurse Joy temporary outfit only; no invented frames, sound or engine timing.'}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8')
print(json.dumps({'look':look,'frames':t['frames'],'layers':t['layers'],'patterns':[t['px'],t['py'],t['pz']],'duration':duration,'packBytes':len(encoded)}))
