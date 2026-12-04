"""Read-only registered action/movement source archive; only compact Pro Box rules enter Web."""
from pathlib import Path
import sys,json,re,base64,gzip,hashlib,xml.etree.ElementTree as ET
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve();out=R/'assets/source-item-actions-036';out.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest();bindings=[];files={};missing=[];registries=[]
for group in ['actions','movements']:
 registry=G/'data'/group/(group+'.xml');raw=registry.read_bytes();registries.append({'path':registry.relative_to(G).as_posix(),'sha256':sha(raw),'rawBase64':base64.b64encode(raw).decode()})
 root=G/'data'/group/'scripts';index={p.relative_to(root).as_posix().lower():p for p in root.rglob('*.lua')}
 for node in ET.fromstring(raw):
  if node.attrib.get('event')!='script':continue
  rel=node.attrib.get('value','').replace(chr(92),'/');record={'registry':group,'tag':node.tag,**node.attrib,'value':rel};bindings.append(record)
  p=index.get(rel.lower())
  if p is None:missing.append(record);continue
  full=p.relative_to(G).as_posix()
  if full not in files:
   b=p.read_bytes();files[full]={'path':full,'sha256':sha(b),'bytes':len(b),'rawBase64':base64.b64encode(b).decode()}
source=(G/'data/actions/scripts/item/pro box.lua').read_bytes();text=source.decode('utf-8');tables={}
for name,body in re.findall(r'local\s+(\w+)\s*=\s*\{(.*?)\n\}',text,re.S):
 rows=re.findall(r'\[(\d+)\]\s*=\s*([\'"])(.*?)\2',body)
 if rows:assert [int(row[0]) for row in rows]==list(range(1,len(rows)+1));tables[name]=[row[2] for row in rows]
body=re.search(r'local box = \{(.*?)\n\}',text,re.S).group(1);order=[]
for typ,table_name,again in re.findall(r"\['([^']+)'\] = (\w+)\[math.random\(1, #(\w+)\)\]",body):
 assert table_name==again and table_name in tables;order.append({'type':typ,'table':table_name,'pool':tables[table_name]})
assert len(order)==15 and len({r['type'] for r in order})==15
assert 'doMakePokeBall(cid, box[box_type], 30)' in text and 'doSendMagicEffect(getThingPos(cid), 27)' in text and 'doRemoveItem(item.uid, 1)' in text
payload=json.dumps({'schema':1,'itemId':2331,'level':30,'effect':27,'order':order},ensure_ascii=False,separators=(',',':')).encode('utf-8');(out/'pro-box.json').write_bytes(payload)
archive={'schema':1,'registries':registries,'bindings':bindings,'files':[files[k] for k in sorted(files)],'missing':missing}
b64=base64.b64encode(gzip.compress(json.dumps(archive,ensure_ascii=False,separators=(',',':')).encode('utf-8'),mtime=0))+b'\n';(out/'registered-source.json.gz.b64').write_bytes(b64)
assert all(sha((G/f['path']).read_bytes())==f['sha256'] for f in files.values())
manifest={'schema':1,'sourceUnchanged':True,'registeredBindings':len(bindings),'uniqueScripts':len(files),'nestedScripts':sum('/scripts/' in f and '/' in f.split('/scripts/')[1] for f in files),'missing':missing,'proBoxSource':{'path':'data/actions/scripts/item/pro box.lua','sha256':sha(source),'bytes':len(source)},'runtime':{'file':'pro-box.json','sha256':sha(payload),'bytes':len(payload)},'reference':{'file':'registered-source.json.gz.b64','sha256':sha(b64),'bytes':len(b64),'excludedFromBrowser':True},'limits':['Archive coverage is not gameplay-parity certification.','Exact registered source bytes only; no accounts, saves, databases, configs or engine binaries.','Unknown/missing source routes remain blocked; Pro Box runtime contains only verified literal pool/order/level/effect data.']}
(out/'manifest.json').write_bytes((json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode('utf-8'));print(json.dumps({k:manifest[k] for k in ['registeredBindings','uniqueScripts','nestedScripts','missing']}))
