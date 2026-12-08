"""Read only: named camping objects in the exact archived original item XML,
DAT mappings and gameplay source. No invented asset IDs, no import or runtime changes."""
import base64,gzip,hashlib,json,pathlib,re,xml.etree.ElementTree as ET
root=pathlib.Path(__file__).resolve().parents[1]/"assets"/"original-library"
manifest=json.loads((root/"manifest.json").read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def read_pack(name):
    m=manifest[name];encoded=(root/m["file"]).read_bytes()
    assert sha(encoded)==m["sha256"],name
    raw=gzip.decompress(base64.b64decode(encoded,validate=True))
    assert sha(raw)==m["decodedSha256"],name
    return json.loads(raw)
source=read_pack("sources")
dat=read_pack("things")
entry=source["files"]["data/items/items.xml"]
xml=base64.b64decode(entry["rawBase64"],validate=True)
assert sha(xml)==entry["sha256"]
pattern=re.compile(r"\b(?:tent(?:s|ed)?|camp(?:ing|fire|site|ground)?|camp\s+fire|sleeping\s+bag|tenda(?:s)?|barraca(?:s)?|acampamento|fogueira|canopy|pavilion|awning|barrac[aã]o)\b",re.I)
rows=[];count=0
for item in ET.fromstring(xml):
    if item.tag!="item":continue
    count+=1
    name=item.get("name","")
    attrs={x.get("key",""):x.get("value","") for x in item}
    if not pattern.search(name+" "+attrs.get("description","")):continue
    a=int(item.get("id",item.get("fromid","0")));b=int(item.get("toid",str(a)))
    for sid in range(a,b+1):
        cid=dat["otbIds"].get(str(sid));thing=dat["categories"][0].get(str(cid),{})
        rows.append({"serverId":sid,"clientId":cid,"name":name,"description":attrs.get("description","")[:160],"sprites":thing.get("sprites",[])[:64],"spriteCount":len(thing.get("sprites",[])),"geometry":{k:v for k,v in thing.items() if k not in ("attrs","sprites")},"mapped":bool(thing.get("sprites"))})
lua=[]
for path,e in source["files"].items():
    if not path.endswith(".lua"):continue
    raw=base64.b64decode(e["rawBase64"],validate=True);assert sha(raw)==e["sha256"]
    txt=raw.decode("utf-8","replace");hits=[]
    for i,line in enumerate(txt.splitlines(),1):
        if pattern.search(line):hits.append(i)
    if hits:lua.append({"file":path,"lines":hits[:25],"count":len(hits)})
report={"xmlSha256":entry["sha256"],"itemEntries":count,"namedCandidates":rows,"luaReferenceCandidates":lua,"spriteSlots":manifest["spriteCount"],"scope":"Name/description/source text only; not visual recognition. Candidates do not prove actual tent art until inspected."}
out=root.parents[1]/"test-results";out.mkdir(exist_ok=True)
(out/"camp-source-art-audit.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print("CAMP_SOURCE_ART_SUMMARY "+json.dumps({"itemEntries":count,"namedCandidates":len(rows),"mappedCandidates":sum(r["mapped"] for r in rows),"luaFiles":len(lua),"spriteSlots":manifest["spriteCount"]}))
for row in rows[:100]:print("CAMP_ART_CANDIDATE "+json.dumps(row,ensure_ascii=True))
for row in lua[:50]:print("CAMP_LUA_CANDIDATE "+json.dumps(row,ensure_ascii=True))
