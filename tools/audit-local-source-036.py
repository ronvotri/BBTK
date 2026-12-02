"""Read-only local source audit. No player DB/config or client execution.
Produces portable evidence; does not invent missing map placements/unlocks.
"""
from pathlib import Path
import sys,struct,json,hashlib,base64,collections,re,subprocess,shutil
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve();O=R/'assets/local-source-036';O.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
p=G/'data/world/poke.otbm';blob=p.read_bytes();stack=[];counts=collections.Counter();hits={str(v):[] for v in [55000,55001,55002,55003]};i=4;scanned=0
while i<len(blob):
 v=blob[i];i+=1
 if v==254:stack.append(bytearray())
 elif v==253:stack[-1].append(blob[i]);i+=1
 elif v==255:
  raw=bytes(stack.pop());scanned+=1;counts[raw[0]]+=1
  if raw[0]!=6:continue
  for value in [55000,55001,55002,55003]:
   fields=[name for tag,name in [(4,'aid'),(5,'uid')] if bytes([tag])+struct.pack('<H',value) in raw[3:]]
   if not fields:continue
   area=next((a for a in reversed(stack) if a and a[0]==4),None);tile=next((a for a in reversed(stack) if a and a[0] in [5,14]),None)
   pos=None
   if area is not None and tile is not None:
    ax,ay,z=struct.unpack_from('<HHB',area,1);pos=[ax+tile[1],ay+tile[2],z]
   hits[str(value)].append({'position':pos,'serverItemId':struct.unpack_from('<H',raw,1)[0],'candidateFields':fields,'containerDepth':sum(bool(a) and a[0]==6 for a in stack),'rawHex':raw.hex()})
 else:stack[-1].append(v)
assert not stack
# Zero item-payload tokens also proves absence beyond the exporter's flat-item walk.
mapReport={'path':'data/world/poke.otbm','bytes':len(blob),'sha256':sha(blob),'nodes':scanned,'nodeKinds':dict(counts),'questItemCandidates':hits,'scope':'Every unescaped item node, including nested containers. Literal AID/UID tokens are candidates until parsed; zero means no encoded item AID/UID with that value. No map edits.'}
roots=[G/'data',G/'mods'];writers=[];direct=[];sourceFiles=0
pattern=re.compile(r'\b(?:doPlayerSetStorageValue|setPlayerStorageValue|setStorageValue|doPlayerAddOutfit)\s*\(')
for root in roots:
 for f in sorted(root.rglob('*')):
  if f.suffix.lower() not in ['.lua','.xml']:continue
  sourceFiles+=1;text=f.read_bytes().decode('latin1')
  for line,s in enumerate(text.splitlines(),1):
   if not pattern.search(s):continue
   row={'path':f.relative_to(G).as_posix(),'line':line,'text':s.strip()};writers.append(row)
   if re.search(r'\b(?:doPlayerSetStorageValue|setPlayerStorageValue|setStorageValue)\s*\([^,\n]+,\s*(?:11\d|12\d|13[0-2]|137)\s*,',s):direct.append(row)
refs=['OTClient/modules/game_shaders/shaders.lua','OTClient/modules/game_shaders/shaders.otmod','OTClient/modules/game_interface/interface.otmod','OTClient/modules/game_interface/gameinterface.lua','OTClient/modules/gamelib/creature.lua','data/globalevents/globalevents.xml']
refs += [f.relative_to(G).as_posix() for f in sorted((G/'data/globalevents').rglob('*.lua'))]
files={}
for rel in refs:
 b=(G/rel).read_bytes();files[rel]={'sha256':sha(b),'rawBase64':base64.b64encode(b).decode()}
engineFiles=[f.relative_to(G).as_posix() for root in [G/'OTClient',G/'Client',G/'data',G/'doc'] if root.exists() for f in root.rglob('*') if f.suffix.lower() in ['.cpp','.c','.h','.hpp']]
archiveFindings=[]
rar=G/'forgottenserver.rar';seven=shutil.which('7z') or ('C:/Program Files/7-Zip/7z.exe' if Path('C:/Program Files/7-Zip/7z.exe').is_file() else None)
if rar.is_file() and seven:
 listing=subprocess.check_output([seven,'l','-slt',str(rar)],text=True,encoding='utf8').split('----------',1)[-1]
 archiveFindings=[{'path':'forgottenserver.rar','entries':re.findall(r'^Path = (.+)$',listing,re.M),'scope':'Archive filenames only; no database extracted, read or copied.'}]
for rel,v in files.items():assert sha((G/rel).read_bytes())==v['sha256']
report={'schema':1,'map':mapReport,'wardrobe':{'scannedSourceFiles':sourceFiles,'setterCandidates':writers,'directQuestStorageSetters':direct,'limits':'Lexical setter inventory; dynamic writes and missing engine code do not prove an obtainable route. Do not unlock the 24 costumes without evidence.'},'engine':{'files':engineFiles,'archiveMetadata':archiveFindings,'scope':'Local OTClient, Client, data and doc source directories; excludes backups/private config/databases. No native binary execution.'},'files':files,'sourceUnchanged':sha(p.read_bytes())==mapReport['sha256']}
assert report['sourceUnchanged']
(O/'evidence.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'mapSha':mapReport['sha256'],'nodes':scanned,'tiles':counts[5]+counts[14],'chests':{k:len(v) for k,v in hits.items()},'sourceFiles':sourceFiles,'directQuestStorageSetters':len(direct),'engineFiles':engineFiles,'referenceFiles':len(files)}))
