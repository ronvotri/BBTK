"""Read-only original OTBM town labels; translations never invent missing town names."""
from pathlib import Path
import sys,struct,json,hashlib
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve();p=G/'data/world/poke.otbm';blob=p.read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest();sourceSha=sha(blob);stack=[];i=4;rows=[];proof=[]
names={'First Town':'Thị trấn khởi đầu','Thap Xinh Dep':'Tháp Xinh Đẹp','City 1':'Thành phố 1','City 2':'Thành phố 2','City 3':'Thành phố 3','Thi tran linh hon':'Thị trấn Linh Hồn','City 4':'Thành phố 4','Mt.Moon':'Núi Mặt Trăng','Thanh pho do nat':'Thành phố Đổ Nát'}
while i<len(blob):
 v=blob[i];i+=1
 if v==254:stack.append(bytearray())
 elif v==253:stack[-1].append(blob[i]);i+=1
 elif v==255:
  raw=bytes(stack.pop())
  if raw[0]!=13:continue
  ident=struct.unpack_from('<I',raw,1)[0];n=struct.unpack_from('<H',raw,5)[0];sourceName=raw[7:7+n].decode('utf-8');assert len(raw)==7+n+5
  rows.append({'id':ident,'sourceName':sourceName,'name':names.get(sourceName,sourceName),'pos':list(struct.unpack_from('<HHB',raw,7+n))});proof.append({'id':ident,'rawHex':raw.hex()})
 else:stack[-1].append(v)
assert not stack;assert len(rows)==9;assert len({r['id'] for r in rows})==9;assert sha(p.read_bytes())==sourceSha
out=R/'assets/map-places-036';out.mkdir(parents=True,exist_ok=True);payload=json.dumps({'schema':1,'towns':rows},ensure_ascii=False,separators=(',',':')).encode('utf-8');(out/'places.json').write_bytes(payload)
manifest={'schema':1,'source':{'path':'data/world/poke.otbm','sha256':sourceSha,'bytes':len(blob)},'payload':{'file':'places.json','bytes':len(payload),'sha256':sha(payload)},'townNodes':proof,'sourceUnchanged':True,'limits':['Town node positions are temple anchors, not measured city boundaries.','Generic City1-4 names stay generic; Vietnamese translations restore accents/descriptive meaning, not invented canonical names.','Labels must respect floor, exploration and viewport; existing source NPC services supply additional landmark labels.']}
(out/'manifest.json').write_bytes((json.dumps(manifest,ensure_ascii=False,indent=2)+chr(10)).encode('utf-8'));print(json.dumps({'towns':rows,'bytes':len(payload)},ensure_ascii=True))
