from pathlib import Path
import runpy,struct,json,collections,sys
r=Path(__file__).resolve().parents[1];parser=runpy.run_path(str(r/'tools/export-map-chests.py'));attrs=parser['attrs'];g=Path(sys.argv[1]).resolve();import xml.etree.ElementTree as ET
by={}
def expand(s):
 out=[]
 for t in (s or '').replace(' ','').split(';'):
  if not t:continue
  a,*b=t.split('-');out.extend(range(int(a),int(b[0] if b else a)+1))
 return out
for n in ET.fromstring((g/'data/movements/movements.xml').read_bytes()):
 if n.get('event')!='script' or n.get('type') not in ['StepIn','StepOut']:continue
 ids=expand(n.get('itemid')) or list(range(int(n.get('fromid','0')),int(n.get('toid',n.get('fromid','0')))+1))
 for sid in ids:by.setdefault(sid,[]).append({'script':n.get('value'),'event':n.get('type')})
b=(g/'data/world/poke.otbm').read_bytes();stack=[];i=4;rows=[]
while i<len(b):
 v=b[i];i+=1
 if v==254:stack.append([bytearray(),[]])
 elif v==253:stack[-1][0].append(b[i]);i+=1
 elif v==255:
  raw,children=stack.pop()
  if raw[0]==6:
   sid=struct.unpack_from('<H',raw,1)[0]
   if sid in by and stack and stack[-1][0][0] in [5,14]:
    d,_=attrs(raw);stack[-1][1].append({'sid':sid,**d})
  elif raw[0] in [5,14]:
   d,_=attrs(raw,7 if raw[0]==14 else 3);sid=d.get('item')
   if sid in by:children.insert(0,{'sid':sid,'inlineGround':True})
   if children:
    area=next(a[0] for a in reversed(stack) if a[0][0]==4);ax,ay,z=struct.unpack_from('<HHB',area,1);pos=[ax+raw[1],ay+raw[2],z]
    rows.extend({'pos':pos,**item,'bindings':by[item['sid']]} for item in children)
 else:stack[-1][0].append(v)
assert not stack
summary={}
for row in rows:
 for bind in row['bindings']:
  name=bind['script'];entry=summary.setdefault(name,{'placements':{},'events':set(),'samples':[],'aid':[]})
  ident=tuple(row['pos'])+(row['sid'],);entry['placements'][ident]=row;entry['events'].add(bind['event'])
for name,entry in summary.items():
 placements=list(entry.pop('placements').values());entry['events']=sorted(entry['events']);entry['count']=len(placements);entry['serverIds']=dict(sorted(collections.Counter(str(p['sid']) for p in placements).items()));entry['samples']=[{'pos':p['pos'],'sid':p['sid']} for p in placements[:3]];entry['aid']=[{'pos':p['pos'],'sid':p['sid'],'aid':p['aid']} for p in placements if p.get('aid')]
registered=sorted({v['script'] for values in by.values() for v in values});report={'schema':1,'source':{'path':'data/world/poke.otbm','sha256':parser['sha'](b),'bytes':len(b)},'registry':{'path':'data/movements/movements.xml','sha256':parser['sha']((g/'data/movements/movements.xml').read_bytes())},'placed':summary,'noInitialPlacement':[name for name in registered if name not in summary],'valleyLiteralPlacements':[{'pos':r['pos'],'sid':r['sid'],'inlineGround':r.get('inlineGround',False)} for r in rows if r['sid']==194 and r['pos'] in [[936,584,3],[936,586,3]]],'limits':['Counts deduplicate StepIn/StepOut on the same item.','No initial placement does not exclude states produced later by doors, decay or scripts.','Strict original-map attribute reader; no source map edits or fabricated placements.']}
assert parser['sha']((g/'data/world/poke.otbm').read_bytes())==report['source']['sha256']
import gzip,base64
snowPoints=[row['pos'] for row in rows if row['sid']==670];assert len(snowPoints)==6185
snowBytes=base64.b64encode(gzip.compress(json.dumps(snowPoints,separators=(',',':')).encode(),mtime=0));snowFile='snow-positions.json.gz.b64';(r/'assets/source-movements-036'/snowFile).write_bytes(snowBytes);report['snowPositions']={'file':snowFile,'bytes':len(snowBytes),'sha256':parser['sha'](snowBytes),'count':len(snowPoints),'scope':'Reference-only original positions for portable real-map state-budget QA; excluded from Web.'}
out=r/'assets/source-movements-036/placements.json';out.write_bytes((json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode('utf-8'));print(json.dumps({'sourceSha256':report['source']['sha256'],'scriptsWithPlacements':len(summary),'noInitialPlacement':report['noInitialPlacement'],'sourceSnow670':summary['snow.lua']['serverIds']['670'],'valleyLiteralPlacements':report['valleyLiteralPlacements']}))
