"""Read-only native rare Coliseum loot icons; no source client mutation."""
from pathlib import Path
import sys,json,hashlib,base64
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve();O=R/'assets/coliseum-native-036';O.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
paths=['data/items/items.otb','OTClient/data/things/854/tibia.dat','OTClient/data/things/854/tibia.spr'];raw={p:(G/p).read_bytes() for p in paths}
reader=R/'tools/export-world.py';ns={'__file__':str(reader),'__name__':'coliseum_icon_reader'};sys.argv=[str(reader),str(G)];exec(compile(reader.read_text(encoding='utf-8').split('\nconstants=')[0],str(reader),'exec'),ns)
rows={};preview=Image.new('RGBA',(256,112),'#eef4f0');draw=ImageDraw.Draw(preview)
for n,(sid,name) in enumerate([(13077,'Kim cương đen'),(13078,'Kim cương tinh khiết')]):
 cid=ns['ids'][sid];thing=ns['things'][0][cid];key=ns['art'](cid);im=ns['slots'][ns['images'][key]['slot']];uri=ns['uri'](im);png=base64.b64decode(uri.split(',')[1]);assert im.getbbox()
 rows[str(sid)]={'id':sid,'clientId':cid,'name':name,'kind':'material','src':uri,'w':im.width,'h':im.height,'sourceFrame':0,'framesInSource':thing['frames'],'spriteIds':list(thing['sprites']),'pngSha256':sha(png)}
 preview.alpha_composite(im.resize((im.width*2,im.height*2),Image.Resampling.NEAREST),(n*128+32,8));draw.text((n*128+8,82),str(sid)+' / '+str(cid),fill='#123b30')
payload=(json.dumps({'schema':1,'items':rows},ensure_ascii=False,separators=(',',':'))+'\n').encode();(O/'items.json').write_bytes(payload);preview.save(O/'preview.png')
assert all((G/p).read_bytes()==b for p,b in raw.items())
manifest={'schema':1,'namespace':'item serverID -> DAT clientID; not projectile/magic effect','sourceUnchanged':True,'source':{p:sha(b) for p,b in raw.items()},'payload':{'file':'items.json','sha256':sha(payload)},'count':len(rows),'scope':'Two original rare Coliseum loot sprites, frame0 only; no invented frames or private save data.'};(O/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8');print(json.dumps({'count':len(rows),'ids':list(rows),'sourceUnchanged':True}))
