"""Archive original spell sources for cloud review, not executable web assets.
Read only the explicit spell directory and spell registry, never accounts/config.
"""
from pathlib import Path
import sys,json,gzip,base64,hashlib,xml.etree.ElementTree as ET
R=Path(__file__).resolve().parents[1];G=Path(sys.argv[1]).resolve();out=R/'assets/source-spells';out.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
legacy={int(k):v for k,v in json.loads((R/'assets/legacy-font-map.json').read_text(encoding='utf8')).items()}
def decode(b):
 try:return b.decode('utf8')
 except UnicodeDecodeError:return ''.join(legacy.get(c,chr(c)) for c in b)
files={}
for p in sorted((G/'data/spells/scripts').rglob('*.lua')):
 b=p.read_bytes();files[p.relative_to(G/'data').as_posix()]={'sha256':sha(b),'bytes':len(b),'source':decode(b),'rawBase64':base64.b64encode(b).decode()}
registry=(G/'data/spells/spells.xml').read_bytes();registered=[];missing=[];lower={k.lower():k for k in files}
for n in ET.fromstring(registry):
 target=n.get('value') if n.get('event')=='script' else n.get('script')
 if not target:continue
 key='spells/scripts/'+target.replace('\\','/');resolved=lower.get(key.lower())
 row={'name':n.get('name'),'path':resolved or key,'present':resolved is not None};registered.append(row)
 if not resolved:missing.append(row)
raw=json.dumps({'schema':1,'files':files,'registry':decode(registry),'registryRawBase64':base64.b64encode(registry).decode()},ensure_ascii=False,separators=(',',':')).encode();encoded=base64.b64encode(gzip.compress(raw,mtime=0));name='spells.'+sha(encoded)[:12]+'.json.gz.b64';assert len(encoded)<25*1024*1024;(out/name).write_bytes(encoded)
manifest={'schema':1,'scope':'Source reference only. Not arbitrary Lua execution or gameplay parity. Explicit whitelist data/spells/scripts/**/*.lua and data/spells/spells.xml.','pack':{'file':name,'bytes':len(encoded),'sha256':sha(encoded),'decodedSha256':sha(raw)},'sourceRegistry':{'path':'data/spells/spells.xml','sha256':sha(registry)},'scripts':len(files),'registered':registered,'missingRegistered':missing}
for key,v in files.items():assert sha((G/'data'/key).read_bytes())==v['sha256']
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps({'scripts':len(files),'registered':len(registered),'missing':len(missing),'bytes':len(encoded)}))
