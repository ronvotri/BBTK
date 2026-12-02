"""Read-only full OTBM chest/container audit. No synthetic rewards or placement.
Run in a separate source-import worktree. Only map/items/actions/quest Lua read.
"""
from pathlib import Path
import sys,struct,json,hashlib,collections,re,xml.etree.ElementTree as ET
R=Path(__file__).resolve().parents[1]
sha=lambda b:hashlib.sha256(b).hexdigest()
def nodes(blob):
 roots=[];stack=[];i=4
 while i<len(blob):
  v=blob[i];i+=1
  if v==254:
   node=[bytearray(),[]];(stack[-1][1] if stack else roots).append(node);stack.append(node)
  elif v==255:stack.pop()
  elif v==253:stack[-1][0].append(blob[i]);i+=1
  else:stack[-1][0].append(v)
 assert not stack
 return roots
# OTBM scalar widths follow the upstream format, not payload token searching.
# https://github.com/otland/forgottenserver/blob/master/src/iomap.h
U16={4:'aid',5:'uid',9:'item',10:'depot',12:'runeCharges',22:'charges'}
U8={14:'houseDoor',15:'count',17:'decayState'}
U32={3:'tileFlags',16:'duration',18:'writtenDate',20:'sleeperGuid',21:'sleepStart',23:'containerItems'}
STR={1:'description',2:'externalFile',6:'text',7:'desc',11:'spawnFile',13:'houseFile',19:'writtenBy'}
def attrs(raw,start=3):
 out={};tags=[];p=start
 while p<len(raw):
  tag=raw[p];p+=1;tags.append(tag)
  if tag in U16:value=struct.unpack_from('<H',raw,p)[0];p+=2;name=U16[tag]
  elif tag in U8:value=raw[p];p+=1;name=U8[tag]
  elif tag in U32:value=struct.unpack_from('<I',raw,p)[0];p+=4;name=U32[tag]
  elif tag==8:value=list(struct.unpack_from('<HHB',raw,p));p+=5;name='destination'
  elif tag in STR:
   n=struct.unpack_from('<H',raw,p)[0];p+=2;assert p+n<=len(raw);value=raw[p:p+n].decode('latin1');p+=n;name=STR[tag]
  else:raise ValueError('Unsupported OTBM attribute '+str(tag))
  assert p<=len(raw),'Truncated OTBM attribute'
  if name in out:raise ValueError('Duplicate OTBM attribute '+name)
  out[name]=value
 return out,tags

def export(game):
 paths=['data/world/poke.otbm','data/items/items.otb','data/items/items.xml','data/actions/actions.xml']
 sources={p:{'sha256':sha((game/p).read_bytes()),'bytes':(game/p).stat().st_size} for p in paths}
 ids={};groups={}
 for raw,_ in nodes((game/paths[1]).read_bytes())[0][1]:
  p=5;props={}
  while p+3<=len(raw):
   tag,n=struct.unpack_from('<BH',raw,p);p+=3;props[tag]=raw[p:p+n];p+=n
  if 16 in props:
   sid=struct.unpack('<H',props[16])[0];groups[sid]=raw[0]
   if 17 in props:ids[sid]=struct.unpack('<H',props[17])[0]
 font={int(k):v for k,v in json.loads((R/'assets/legacy-font-map.json').read_text(encoding='utf-8')).items()}
 meta={}
 for e in ET.fromstring((game/paths[2]).read_bytes()):
  if e.tag!='item':continue
  a=int(e.get('id',e.get('fromid','0')));b=int(e.get('toid',str(a)));name=''.join(font.get(ord(ch),ch) for ch in e.get('name',''))
  for sid in range(a,b+1):meta[sid]={'name':name,'container':groups.get(sid)==2}
 def expand(text):
  result=[]
  for part in (text or '').replace(' ','').split(';'):
   if not part:continue
   a,*b=part.split('-');result.extend(range(int(a),int(b[0] if b else a)+1))
  return result
 actions=[{'script':a.get('value','').replace('\\','/'),'uids':expand(a.get('uniqueid')),'aids':expand(a.get('actionid')),'items':expand(a.get('itemid'))} for a in ET.fromstring((game/paths[3]).read_bytes()) if a.tag=='action']
 containers=[];uidrows=[];counts=collections.Counter();tags=collections.Counter();blob=(game/paths[0]).read_bytes();stack=[];i=4
 while i<len(blob):
  v=blob[i];i+=1
  if v==254:stack.append([bytearray(),[]])
  elif v==253:stack[-1][0].append(blob[i]);i+=1
  elif v==255:
   raw,children=stack.pop();counts[raw[0]]+=1
   if raw[0]!=6:continue
   sid=struct.unpack_from('<H',raw,1)[0];detail,seen=attrs(raw);tags.update(seen)
   # Preserve item hierarchy while parsing; do not discard nested containers.
   node={'sid':sid,**detail,'children':children}
   if stack and stack[-1][0][0]==6:stack[-1][1].append(node);continue
   area=next((a[0] for a in reversed(stack) if a[0][0]==4),None);tile=next((a[0] for a in reversed(stack) if a[0][0] in [5,14]),None)
   if area is None or tile is None:continue
   ax,ay,z=struct.unpack_from('<HHB',area,1);pos=[ax+tile[1],ay+tile[2],z]
   row={'pos':pos,'sid':sid,**{k:detail[k] for k in ['uid','aid'] if k in detail},'contents':children}
   if groups.get(sid)==2:containers.append(row)
   if detail.get('uid'):uidrows.append(row)
  else:stack[-1][0].append(v)
 assert not stack
 candidates=[]
 for row in containers:
  name=meta.get(row['sid'],{}).get('name','');kind='chest' if 'rương' in name.lower() or re.search(r'\b(?:chest|trunk)\b',name,re.I) else 'box' if 'hộp' in name.lower() or re.search(r'\b(?:box|crate)\b',name,re.I) else None
  if not kind:continue
  binding=next((a for a in actions if row.get('uid') in a['uids']),None) or next((a for a in actions if row.get('aid') in a['aids']),None) or next((a for a in actions if row['sid'] in a['items']),None)
  candidates.append({**row,'key':','.join(map(str,row['pos'])),'clientId':ids[row['sid']],'name':name,'kind':kind,'script':binding['script'] if binding else None,'status':'BOUND_QUEST' if binding and binding['script'].startswith('quest/') else 'BOUND_OTHER' if binding else 'UNBOUND_EMPTY' if not row['contents'] and not row.get('uid') and not row.get('aid') else 'UNSUPPORTED_CONTAINER'})
 quest=[]
 for action in actions:
  if action['script'].startswith('quest/') and action['uids']:
   script='data/actions/scripts/'+action['script'];b=(game/script).read_bytes();sources[script]={'sha256':sha(b),'bytes':len(b)}
   for uid in action['uids']:
    placed=[row for row in uidrows if row.get('uid')==uid]
    quest.append({'uid':uid,'script':action['script'],'placements':placed,'status':'PLACED' if placed else 'ABSENT_IN_ORIGINAL_MAP'})
 scan={'nodes':sum(counts.values()),'itemNodes':counts[6],'rootContainers':len(containers),'containersWithContents':sum(bool(c['contents']) for c in containers),'attributeTags':dict(tags),'unknownAttributes':[],'topLevelUids':len(uidrows),'chests':sum(c['kind']=='chest' for c in candidates),'boxes':sum(c['kind']=='box' for c in candidates),'unboundEmpty':sum(c['status']=='UNBOUND_EMPTY' for c in candidates)}
 payload={'schema':1,'sourceMapSha256':sources[paths[0]]['sha256'],'containers':candidates,'quests':quest,'scan':scan}
 out=R/'assets/map-chests-036';out.mkdir(parents=True,exist_ok=True)
 data=json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode();(out/'chests.json').write_bytes(data)
 inventory={'sourceMapSha256':payload['sourceMapSha256'],'scope':'Reference only. Every root OTB container, including furniture/depot/barrels; not all are reward chests. All nested children were parsed.','containers':[{**r,'name':meta.get(r['sid'],{}).get('name','')} for r in containers]}
 (out/'container-inventory.json').write_bytes((json.dumps(inventory,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
 assert all(sha((game/p).read_bytes())==m['sha256'] for p,m in sources.items())
 manifest={'schema':1,'sources':sources,'payload':{'file':'chests.json','bytes':len(data),'sha256':sha(data)},'inventory':{'file':'container-inventory.json','sha256':sha((out/'container-inventory.json').read_bytes())},'scan':scan,'sourceUnchanged':True,'limits':['Empty unbound containers have no invented reward or per-player quest storage.','UID1000 and55003 absent in original map. No placement or complete quest000 reward invented.','Upstream OTBM field widths are format evidence, not BBTK engine behavior certification.']}
 (out/'manifest.json').write_bytes((json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
 print(json.dumps({'scan':scan,'questPlacements':{str(q['uid']):len(q['placements']) for q in quest},'payloadBytes':len(data),'candidates':[{k:r[k] for k in ['pos','sid','kind','status']} for r in candidates]}))
if __name__=='__main__':export(Path(sys.argv[1]).resolve())
