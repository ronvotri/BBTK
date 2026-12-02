"""Lossless native sprite library for later restoration; excluded from web boot.
Only DAT/SPR art and explicit gameplay-source roots are read. No client binaries,
accounts, database, settings or private configuration are copied.
"""
from pathlib import Path
import sys,json,gzip,base64,hashlib
from PIL import Image
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve();reader=R/'tools/export-world.py';ns={'__file__':str(reader),'__name__':'library_reader'}
exec(compile(reader.read_text(encoding='utf8').split('\nconstants=')[0],str(reader),'exec'),ns)
out=R/'assets/original-library';out.mkdir(parents=True,exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest()
source={p:sha((G/p).read_bytes()) for p in ['OTClient/data/things/854/tibia.dat','OTClient/data/things/854/tibia.spr']}
atlas=[];count=ns['sprite_count']
for first in range(1,count+1,1024):
 last=min(count,first+1023);im=Image.new('RGBA',(1024,1024))
 for ident in range(first,last+1):
  cell=ident-first;im.paste(ns['sprite'](ident),(cell%32*32,cell//32*32))
 file='sprites-'+str(first).zfill(5)+'-'+str(last).zfill(5)+'.png';im.save(out/file,optimize=True);b=(out/file).read_bytes();assert len(b)<25*1024*1024
 atlas.append({'file':file,'first':first,'last':last,'sha256':sha(b),'bytes':len(b),'size':[1024,1024],'rgbaSha256':sha(im.tobytes())});ns['cache'].clear()
metadata={'schema':1,'categories':[{str(k):{**{a:v for a,v in t.items() if a not in ['attrs','sprites']},'sprites':list(t['sprites']),'attrs':{str(a):base64.b64encode(v).decode() for a,v in t['attrs'].items()}} for k,t in cat.items()} for cat in ns['things']],'otbIds':ns['ids']}
raw=json.dumps(metadata,separators=(',',':')).encode();encoded=base64.b64encode(gzip.compress(raw,mtime=0));name='things.'+sha(encoded)[:12]+'.json.gz.b64';(out/name).write_bytes(encoded)
# Exact gameplay Lua sources, no server/account lifecycle/config directories.
roots=['data/actions/scripts','data/movements/scripts','data/npc/scripts','data/lib'];files={}
for root in roots:
 for p in sorted((G/root).rglob('*.lua')):
  b=p.read_bytes();files[p.relative_to(G).as_posix()]={'sha256':sha(b),'rawBase64':base64.b64encode(b).decode()}
for rel in ['data/actions/actions.xml','data/movements/movements.xml','data/XML/outfits.xml','data/items/items.xml']:
 b=(G/rel).read_bytes();files[rel]={'sha256':sha(b),'rawBase64':base64.b64encode(b).decode()}
# Preserve native graphics shader sources and their referenced decorative textures.
for folder,pattern in [('OTClient/data/shaders','*.frag'),('OTClient/data/images/shaders','*.png')]:
 for p in sorted((G/folder).glob(pattern)):
  b=p.read_bytes();files[p.relative_to(G).as_posix()]={'sha256':sha(b),'rawBase64':base64.b64encode(b).decode()}
rawCode=json.dumps({'schema':1,'files':files},separators=(',',':')).encode();code=base64.b64encode(gzip.compress(rawCode,mtime=0));codeName='sources.'+sha(code)[:12]+'.json.gz.b64';(out/codeName).write_bytes(code)
manifest={'schema':1,'scope':'Reference library, not runtime game parity. Every original SPR slot plus all DAT categories/attributes. Excluded from dist/browser precache. Sprite0 is transparent. No invented frames.','source':source,'spriteCount':count,'atlases':atlas,'things':{'file':name,'sha256':sha(encoded),'decodedSha256':sha(raw),'categoryCounts':[len(c) for c in ns['things']]},'sources':{'file':codeName,'sha256':sha(code),'decodedSha256':sha(rawCode),'files':len(files),'roots':roots},'remaining':'Sources are preserved for review; restoring each quest, shader and unused object still requires executable adapters and tests.'}
for rel,expected in source.items():assert sha((G/rel).read_bytes())==expected
for rel,e in files.items():assert sha((G/rel).read_bytes())==e['sha256']
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8');print(json.dumps({'sprites':count,'atlasFiles':len(atlas),'atlasBytes':sum(v['bytes'] for v in atlas),'things':manifest['things']['categoryCounts'],'sources':len(files)}))
