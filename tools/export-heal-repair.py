"""Verify the single City2 heal-table coordinate error. Read-only original sources."""
from pathlib import Path
import sys,json,re,hashlib,xml.etree.ElementTree as ET
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve();sha=lambda b:hashlib.sha256(b).hexdigest()
source={}
def read(p):
 b=(G/p).read_bytes();source[p]={'bytes':len(b),'sha256':sha(b)};return b
heal=read('data/npc/scripts/heal.lua').decode('latin1');spawn=ET.fromstring(read('data/world/spawn.xml'));world=read('data/world/poke.otbm')
places=json.loads((R/'assets/map-places-036/places.json').read_text(encoding='utf-8'));placeProof=json.loads((R/'assets/map-places-036/manifest.json').read_text(encoding='utf-8'));assert sha(world)==placeProof['source']['sha256']
row=re.search(r"\['(\d+)/(\d+)/(\d+)'\]\s*=\s*\{town\s*=\s*4,\s*pos\s*=\s*\{x=(\d+),y=(\d+),z=(\d+)\}\}",heal);assert row
key=list(map(int,row.groups()[:3]));machine=list(map(int,row.groups()[3:]));temple=next(t['pos'] for t in places['towns'] if t['id']==4);assert key==temple
definitions={}
for p in sorted((G/'data/npc').glob('*.xml')):
 xml=ET.fromstring(p.read_bytes())
 if xml.get('script')=='heal.lua':
  definition={'path':p.relative_to(G).as_posix(),'script':xml.get('script'),'name':xml.get('name')};definitions[xml.get('name')]=definition;definitions.setdefault(p.stem,definition)
candidates=[]
for block in spawn:
 for child in block:
  definition=definitions.get(child.get('name'))
  if child.tag!='npc' or not definition:continue
  pos=[int(block.get('centerx'))+int(child.get('x')),int(block.get('centery'))+int(child.get('y')),int(block.get('centerz'))]
  if pos==[machine[0]+1,machine[1],machine[2]]:candidates.append({**definition,'actual':pos})
assert len(candidates)==1;actual=candidates[0];assert actual['name']=='Nurse Joy' and actual['actual']==[1191,807,7] and actual['actual']!=key;read(actual['path'])
payload={'schema':1,'healers':[{'name':actual['name'],'script':actual['script'],'actual':actual['actual'],'sourceKey':key,'town':4,'temple':temple,'machine':machine}]};out=R/'assets/source-movements-036';raw=json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode();(out/'heal-repair.json').write_bytes(raw)
assert all(sha((G/p).read_bytes())==proof['sha256'] for p,proof in source.items())
proof={'schema':1,'kind':'EXPLICIT_OFFLINE_SOURCE_BUG_REPAIR','source':source,'payload':{'file':'heal-repair.json','bytes':len(raw),'sha256':sha(raw)},'evidence':{'sourceTableKeyEqualsTownTemple':key==temple,'machineImmediatelyWestOfActualHealer':True,'uniqueSourceHealNpcAtMachine':True,'sourceNpcDefinition':actual['path']},'limits':['Only the exact original Nurse Joy/script/actual position is aliased to the existing source Town4 row.','No nearest-town inference, changed NPC placement, new town or fabricated machine sprite.','Unmapped Coliseum healer has no registered source town and remains unmatched.'],'sourceUnchanged':True};(out/'heal-repair-manifest.json').write_bytes((json.dumps(proof,ensure_ascii=False,indent=2)+'\n').encode());print(json.dumps(payload))
