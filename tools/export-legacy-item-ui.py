"""Read-only DAT/SPR icons for original client equipment and legacy inventory.
No database or player save input. Static source frame0, not invented animation.
"""
from pathlib import Path
import sys,json,hashlib,base64,xml.etree.ElementTree as ET
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve()
O=R/'assets/legacy-item-ui-036';O.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
paths=['data/items/items.xml','data/items/items.otb','OTClient/data/things/854/tibia.dat','OTClient/data/things/854/tibia.spr']
raw={p:(G/p).read_bytes() for p in paths}
reader=R/'tools/export-world.py';ns={'__file__':str(reader),'__name__':'legacy_item_reader'}
sys.argv=[str(reader),str(G)];exec(compile(reader.read_text(encoding='utf-8').split('\nconstants=')[0],str(reader),'exec'),ns)
items={}
for item in ET.fromstring(raw[paths[0]]):
    first=int(item.get('id',item.get('fromid','0')));last=int(item.get('toid',str(first)))
    for sid in range(first,last+1):items[sid]=item
font=json.loads((R/'assets/legacy-font-map.json').read_text(encoding='utf-8'))
names={1987:'Túi cũ',1988:'Hộp chiêu thức cũ',2376:'Pokédex cũ',2525:'Khung Pokémon cũ',2529:'Ô trang bị trống (client cũ)',2550:'Lệnh Pokémon cũ',13093:'Hộp huy hiệu cũ',13094:'Pokédex cũ',13095:'Bản đồ Kanto cũ',13097:'Sách tiến hóa',13099:'Auto Loot cũ',13508:'Huy hiệu City1 — chưa nhận',13509:'Huy hiệu City2 — chưa nhận',13510:'Huy hiệu City3 — chưa nhận',13511:'Huy hiệu City4 — chưa nhận'}
rows={};preview=Image.new('RGBA',(5*144,3*100),'#eef4f0');draw=ImageDraw.Draw(preview)
for index,(sid,name) in enumerate(names.items()):
    cid=ns['ids'][sid];thing=ns['things'][0][cid];key=ns['art'](cid)
    image=ns['slots'][ns['images'][key]['slot']];uri=ns['uri'](image);png=base64.b64decode(uri.split(',')[1])
    original=items[sid].get('name','');decoded=''.join(font.get(str(ord(c)),c) for c in original)
    rows[str(sid)]={'id':sid,'name':name,'sourceName':decoded,'kind':'legacy','legacyClientItem':True,'placeholder':original=='nothing','clientId':cid,'src':uri,'w':image.width,'h':image.height,'framesInSource':thing['frames'],'sourceFrame':0,'spriteIds':list(thing['sprites']),'pngSha256':sha(png),'opaque':image.getbbox() is not None}
    x=(index%5)*144;y=(index//5)*100;preview.alpha_composite(image.resize((image.width*2,image.height*2),Image.Resampling.NEAREST),(x+32,y+4));draw.text((x+4,y+77),str(sid)+' / CID '+str(cid),fill='#153d30')
payload=(json.dumps({'schema':1,'items':rows},ensure_ascii=False,separators=(',',':'))+'\n').encode()
(O/'items.json').write_bytes(payload);preview.save(O/'preview.png')
assert all((G/p).read_bytes()==b for p,b in raw.items())
manifest={'schema':1,'scope':'Original client items: display/reference only, not new gameplay rewards or functionality. No private character data.','source':{p:sha(b) for p,b in raw.items()},'sourceUnchanged':True,'payload':{'file':'items.json','bytes':len(payload),'sha256':sha(payload)},'preview':'preview.png','count':len(rows)}
(O/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'count':len(rows),'bytes':len(payload),'sourceUnchanged':True,'emptyOriginalSprites':[sid for sid,row in rows.items() if not row['opaque']]}))
