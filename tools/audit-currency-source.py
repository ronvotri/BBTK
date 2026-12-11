#!/usr/bin/env python3
"""Inspect source monetary item metadata and archived Lua. No server accounts,
database, executable, or private saves. This report does not modify assets."""
import base64, gzip, hashlib, json, pathlib, re
root=pathlib.Path(__file__).resolve().parents[1]
packed=(root/'assets/content.json.gz.b64').read_bytes()
content=json.loads(gzip.decompress(base64.b64decode(packed)))
ids=('2148','2152','2160','2157')
meta={i:content.get('itemMetadata',{}).get(i) for i in ids}
actions=[a for a in content.get('actions',[]) if set(map(str,a.get('itemid',[])))&set(ids)]
scripts=content.get('scripts',{})
pattern=re.compile(r'\b(?:2148|2152|2160|2157)\b|\b(?:getPlayerMoney|doPlayerAddMoney|doPlayerRemoveMoney)\s*\(|\bdollars?\b|\bcents?\b',re.I)
rows={}
for path,source in scripts.items():
    if not isinstance(source,str):continue
    hits=[{'line':i,'text':line.strip()[:360]} for i,line in enumerate(source.splitlines(),1) if pattern.search(line)]
    if hits:rows[path]=hits
source_manifest=json.loads((root/'assets/original-library/manifest.json').read_text())['sources']
original_encoded=(root/'assets/original-library'/source_manifest['file']).read_bytes()
original=json.loads(gzip.decompress(base64.b64decode(original_encoded)))
# Inventory shape only, then traverse archived source strings or text records.
# Restrict to gameplay Lua paths, excluding anything not in the approved roots.
def inspect(obj, path=''):
    if isinstance(obj,dict):
        for k,v in obj.items():
            inspect(v,str(k) if str(k).lower().endswith('.lua') else path+'/'+str(k))
    elif isinstance(obj,list):
        for i,v in enumerate(obj):inspect(v,path+'/'+str(i))
    elif isinstance(obj,str) and re.search(r'(money|coin|dollar|change|mark|buy pkm)\.lua(?:/|$)',path,re.I):
        hits=[{'line':i,'text':line.strip()[:360]} for i,line in enumerate(obj.splitlines(),1) if pattern.search(line)]
        if hits:rows['archive:'+path]=hits
inspect(original)
loot={i:sum(any(str(l.get('id'))==i for l in m.get('loot',[])) for m in content.get('monsterDefinitions',{}).values()) for i in ids}
report={'contentSha256':hashlib.sha256(packed).hexdigest(),'metadata':meta,'actions':actions,'lootDefinitions':loot,'luaMatches':rows,'scope':'Original archived gameplay metadata/Lua only. No native server money engine assumed.'}
out=root/'test-results';out.mkdir(exist_ok=True);(out/'build29-currency-source.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
assert {i:int(meta[i]['worth']) for i in ids}=={'2148':1,'2152':100,'2160':10000,'2157':1000000}
print('BUILD29_CURRENCY_METADATA',json.dumps(meta,ensure_ascii=False))
for i in ids:
    art=content.get('images',{}).get(i,{})
    print('BUILD29_CURRENCY_ICON',i,json.dumps({'name':meta[i]['name'],'clientId':art.get('clientId'),'src':art.get('src')},ensure_ascii=False))
print('BUILD29_CURRENCY_ACTIONS',json.dumps(actions,ensure_ascii=False))
print('BUILD29_CURRENCY_LOOT',json.dumps(loot))
for path,hits in rows.items():
    if re.search(r'(money|coin|dollar|change|mark|buy pkm|casino|hugh)\.lua',path,re.I) or any(re.search(r'\b(?:2148|2152|2160)\b',r['text']) for r in hits):
        print('BUILD29_CURRENCY_SOURCE',path,json.dumps(hits[:18],ensure_ascii=False)[:4500])
print('PASS original monetary metadata and source Lua audited; no conversion inferred')

# Independent, hash-pinned registered source (exact original raw bytes).
reg=json.loads(gzip.decompress(base64.b64decode((root/'assets/source-item-actions-036/registered-source.json.gz.b64').read_bytes())))
row=next(x for x in reg['files'] if x['path']=='data/actions/scripts/changegold.lua')
raw=base64.b64decode(row['rawBase64']);assert hashlib.sha256(raw).hexdigest()==row['sha256']=='2a3d76fc6c17a2e1de1f0b959fe36ccd2a8738f906f17d324d3e2742803b2fe9'
assert all(x in raw for x in (b'[2148] = {to = 2152}',b'[2152] = {to = 2160, back = 2148}',b'[2160] = {to = 2157, back = 2152}',b'ITEMCOUNT_MAX'))
report['changegold']={'path':row['path'],'sha256':row['sha256'],'source':raw.decode('ascii'),'runtimeRedeemMinor':{'2148':1,'2152':100,'2160':10000,'2157':1000000},'casinoOfflineId':65002,'legacyAmbiguousId':65003}
(out/'build29-currency-source.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print('BUILD29_CHANGEGOLD',json.dumps(report['changegold'],ensure_ascii=False))
