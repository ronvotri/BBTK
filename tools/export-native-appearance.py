"""Read-only DAT/SPR restoration: all referenced outfit layers and XML wardrobe.
Never import accounts, databases or executables. Run in the asset worktree.
"""
from pathlib import Path
import sys,json,gzip,base64,hashlib,io,struct,xml.etree.ElementTree as ET
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1]; GAME=Path(sys.argv[1]).resolve()
reader=ROOT/'tools/export-world.py'; ns={'__file__':str(reader),'__name__':'appearance_reader'}
exec(compile(reader.read_text(encoding='utf8').split('\nconstants=')[0],str(reader),'exec'),ns)
sha=lambda b:hashlib.sha256(b).hexdigest()
out=ROOT/'assets/native-appearance';out.mkdir(parents=True,exist_ok=True)
paths=['OTClient/data/things/854/tibia.dat','OTClient/data/things/854/tibia.spr','data/XML/outfits.xml','OTClient/data/shaders/outfit_default_fragment.frag','OTClient/modules/game_outfit/outfit.lua','data/spells/scripts/Bug/team slice.lua']
source={p:{'bytes':(GAME/p).stat().st_size,'sha256':sha((GAME/p).read_bytes())} for p in paths}
content=json.loads(gzip.decompress(base64.b64decode((ROOT/'assets/content.json.gz.b64').read_bytes())))
native=json.loads((ROOT/'assets/native-v1/manifest.json').read_text(encoding='utf8'))
legacy={int(k):v for k,v in json.loads((ROOT/'assets/legacy-font-map.json').read_text(encoding='utf8')).items()}
def decode(b):
 try:return b.decode('utf8')
 except UnicodeDecodeError:return ''.join(legacy.get(c,chr(c)) for c in b)
# Parse XML bytes first (legacy names use the same font map as content export).
wardrobe=[]
for n in ET.fromstring((GAME/'data/XML/outfits.xml').read_bytes()):
 rows={int(v.get('gender')):v for v in n.findall('list')}
 if not all(g in rows for g in [0,1]):continue
 quest=int(n.get('quest','0')); ident=quest if quest else (0 if n.get('id')=='1' else -int(n.get('id')))
 row={'id':ident,'sourceId':int(n.get('id')),'male':int(rows[1].get('lookType')),'female':int(rows[0].get('lookType')),'name':decode(rows[1].get('name','').encode('latin1')),'free':not quest}
 sale=next((v for v in content['clothes'] if v['id']==quest),None)
 if sale:row.update(cost=sale['cost'],vendor='clothes vip.lua' if quest>=133 else 'clothes.lua')
 wardrobe.append(row)
looks={int(k) for k in content['outfits']}|{int(k.split(':')[1]) for k in native['entries'] if k.startswith('1:')}
looks|={row[g] for row in wardrobe for g in ['male','female']}
existing={int(k) for k in content['outfits']}|{int(k.split(':')[1]) for k in native['entries'] if k.startswith('1:')}
wardrobeLooks={row[g] for row in wardrobe for g in ['male','female']}
looks.add(383) # Literal Team Slice temporary source look, not a generated frame.
entries={};missing=[]
for ident in sorted(looks):
 t=ns['things'][1].get(ident)
 if not t:missing.append(ident);continue
 if t['layers']==1 and ident in existing and ident not in wardrobeLooks:continue
 w,h=t['w']*32,t['h']*32; cols=t['frames']*t['px'];rows=t['py']*t['pz'];sheets=[]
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
payload={'schema':1,'entries':entries,'wardrobe':wardrobe}
raw=json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode(); encoded=base64.b64encode(gzip.compress(raw,mtime=0));filename='outfits.'+sha(encoded)[:12]+'.json.gz.b64'
assert len(encoded)<25*1024*1024
(out/filename).write_bytes(encoded)
preview=Image.new('RGB',(8*96,((len(wardrobe)+7)//8)*104),'#edf0f3');draw=ImageDraw.Draw(preview)
for i,row in enumerate(wardrobe):
 e=entries[str(row['male'])];m=e['meta'];im=Image.open(io.BytesIO(base64.b64decode(e['sheets'][0].split(',')[1])));im=im.crop((2*m['w'],0,3*m['w'],m['h']));im.thumbnail((80,80),Image.Resampling.NEAREST);x=i%8*96;y=i//8*104;preview.paste(im,(x+(96-im.width)//2,y+4),im);draw.text((x+4,y+87),str(row['sourceId'])+': '+str(row['male']),fill='#23332e')
preview.save(out/'wardrobe-preview.png',optimize=True)
manifest={'schema':1,'source':source,'pack':{'file':filename,'bytes':len(encoded),'sha256':sha(encoded),'decodedSha256':sha(raw)},'preview':{'file':'wardrobe-preview.png','sha256':sha((out/'wardrobe-preview.png').read_bytes())},'counts':{'looks':len(entries),'referencedLooks':len(looks),'newBaseLooks':len(looks-existing),'wardrobePairs':len(wardrobe),'layered':sum(e['meta']['layers']>1 for e in entries.values()),'wardrobeAddonLooks':sum(entries[str(row[g])]['meta']['patterns'][1]>1 for row in wardrobe for g in ['male','female'])},'missingLooks':missing,'limits':['DAT 854 has frame counts, no frame durations. Existing compatibility timing retained.','All 88 wardrobe looks have one Y pattern: no wardrobe addon sprites exist here. Do not invent addons.','Source supplies mask shader but not C++ palette implementation. Use credited upstream OTClient 19x7 palette.','Quest-only outfits retain source storage gates; absent unlock quests are not granted for free.']}
for p,v in source.items():assert sha((GAME/p).read_bytes())==v['sha256']
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'counts':manifest['counts'],'pack':manifest['pack'],'missing':missing}))
