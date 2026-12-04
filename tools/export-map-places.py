"""Read-only original OTBM town labels; translations never invent missing town names."""
from pathlib import Path
import sys,struct,json,hashlib,re,xml.etree.ElementTree as ET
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
# Cross-check registered teleport commands and the literal boat destination table.
refs={};texts={}
for relative in ['data/talkactions/talkactions.xml','data/talkactions/scripts/teleport.lua','data/talkactions/scripts/teleporttown.lua','data/talkactions/scripts/add.lua','data/npc/scripts/roa.lua']:
    raw=(G/relative).read_bytes();refs[relative]={'sha256':sha(raw),'bytes':len(raw)};texts[relative]=raw.decode('utf-8',errors='replace')
registry=ET.fromstring(texts['data/talkactions/talkactions.xml'])
commands={node.attrib.get('words'):node.attrib.get('value') for node in registry}
assert commands.get('!tp')=='teleport.lua' and commands.get('/town')=='teleporttown.lua' and commands.get('/gto')=='add.lua'
tp=texts['data/talkactions/scripts/teleport.lua'];assert 'getTownTemplePosition(getTownId(param))' in tp
aliases=re.findall("'([^']+)'",re.search(r'local townname\s*=\s*\{([^}]+)\}',tp).group(1));assert len(aliases)==8
byName={t['sourceName'].lower():t for t in rows}
for name in aliases:assert name in byName
boat=[]
for name,x,y,z in re.findall(r"\['([^']+)'\]\s*=\s*\{pos\s*=\s*\{x\s*=\s*(\d+),\s*y\s*=\s*(\d+),\s*z\s*=\s*(\d+)",texts['data/npc/scripts/roa.lua']):
    town=byName['thi tran linh hon' if name=='soul town' else name];boat.append({'townId':town['id'],'sourceName':name,'pos':[int(x),int(y),int(z)]})
assert len(boat)==5
regionNames={'bike':'Khu xe đạp','valley':'Thung lũng','saffari':'Khu Safari','flying':'Khu hệ Bay','electric':'Khu hệ Điện','poison':'Khu hệ Độc','ice':'Khu hệ Băng','fossil':'Khu hóa thạch','water':'Khu hệ Nước','grass':'Khu hệ Cỏ','rock':'Khu hệ Đá'}
regions=[]
for name,x,y,z in re.findall(r"(?:if|elseif) param == '([^']+)' then\s*doTeleportThing\(cid, \{x=(\d+), y=\s*(\d+), z=\s*(\d+)\}\)",texts['data/talkactions/scripts/add.lua']):
    assert name in regionNames;regions.append({'id':name,'sourceName':name,'name':regionNames[name],'pos':[int(x),int(y),int(z)]})
assert len(regions)==11
for relative,proofRef in refs.items():assert sha((G/relative).read_bytes())==proofRef['sha256']
out=R/'assets/map-places-036';out.mkdir(parents=True,exist_ok=True)
payload=json.dumps({'schema':1,'towns':rows,'boatAnchors':boat,'regions':regions},ensure_ascii=False,separators=(',',':')).encode('utf-8');(out/'places.json').write_bytes(payload)
manifest={'schema':1,'source':{'path':'data/world/poke.otbm','sha256':sourceSha,'bytes':len(blob)},'payload':{'file':'places.json','bytes':len(payload),'sha256':sha(payload)},'townNodes':proof,'teleportSourceFiles':refs,'teleport':{'command':'!tp','townAliases':aliases,'townIds':[byName[name]['id'] for name in aliases],'resolver':'getTownTemplePosition(getTownId(param))','townCommand':'/town','boatAnchors':boat,'gtoRegions':regions},'sourceUnchanged':True,'limits':['Town positions are actual temple anchors; boat landing anchors provide alternate verified floors. No city boundaries inferred.','Source !tp and /town resolve these OTBM names, not Pallet/Cerulean aliases. Generic City1-4 stay generic.','Original /gto region names are translated descriptive labels, not canonical city aliases. No command/teleport feature is added.','Labels must respect floor, exploration and viewport.']}
(out/'manifest.json').write_bytes((json.dumps(manifest,ensure_ascii=False,indent=2)+chr(10)).encode('utf-8'));print(json.dumps({'towns':len(rows),'tpAliases':len(aliases),'boatAnchors':len(boat),'regions':len(regions),'bytes':len(payload)}))
