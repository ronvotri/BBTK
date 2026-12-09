"""Read-only SpriteCollab fallback inspection. Never called from the game build."""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
PLAN=json.loads((ROOT/"docs/shiny-candidate-plan-20261207.json").read_text(encoding="utf-8"))
ROWS=PLAN["fallbackQueue"]
PIN=PLAN["fallbackSource"]["commit"]
def rel(kind,row):
    return Path(kind)/f'{row["id"]:04d}'/"0000"/"0001"
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def inspect(source,out):
    from PIL import Image, ImageDraw
    actual=subprocess.check_output(["git","-C",str(source),"rev-parse","HEAD"],text=True).strip()
    if actual!=PIN: raise RuntimeError("Unexpected external revision")
    out.mkdir(parents=True,exist_ok=True)
    for name in ("LICENSE.md","README.md","credit_names.txt"):
        p=source/name
        if not p.is_file(): raise RuntimeError("Missing attribution file: "+name)
        shutil.copyfile(p,out/name)
    results=[]
    for row in ROWS:
        folder=source/rel("sprite",row)
        portrait=source/rel("portrait",row)
        result={"id":row["id"],"key":row["key"],"source":rel("sprite",row).as_posix(),"animations":{},"errors":[]}
        dest=out/f'{row["id"]:04d}'
        dest.mkdir(exist_ok=True)
        credits=folder/"credits.txt"
        xml=folder/"AnimData.xml"
        if not credits.is_file() or not credits.read_text(encoding="utf-8",errors="replace").strip():
            result["errors"].append("Missing sprite credits")
        else:
            shutil.copyfile(credits,dest/"sprite-credits.txt")
            result["creditSha256"]=sha(credits)
        if not xml.is_file():
            result["errors"].append("Missing AnimData.xml")
        else:
            try:
                definitions={a.findtext("Name"):a for a in ET.parse(xml).getroot().findall("./Anims/Anim")}
                result["animDataSha256"]=sha(xml)
                shutil.copyfile(xml,dest/"AnimData.xml")
                def resolve(name,seen=None):
                    seen=set() if seen is None else seen
                    if name in seen or name not in definitions: raise ValueError("Missing or recursive animation "+name)
                    seen.add(name)
                    node=definitions[name]
                    alias=node.findtext("CopyOf")
                    return resolve(alias,seen) if alias else (name,node)
                for action in ("Idle","Walk","Attack","Hurt"):
                    try:
                        name,node=resolve(action)
                        if not re.fullmatch(r"[A-Za-z0-9_-]+",name): raise ValueError("Invalid animation name")
                        fw,fh=int(node.findtext("FrameWidth")),int(node.findtext("FrameHeight"))
                        if fw<=0 or fh<=0: raise ValueError("Invalid frame dimensions")
                        art=folder/(name+"-Anim.png")
                        with Image.open(art) as im:
                            im.load()
                            rgba=im.convert("RGBA")
                            w,h=rgba.size
                            if not (w and h and w%fw==0 and h%fh==0 and rgba.getbbox()): raise ValueError("Invalid or transparent sprite sheet")
                            result["animations"][action]={"file":art.name,"sha256":sha(art),"frameWidth":fw,"frameHeight":fh,"columns":w//fw,"rows":h//fh,"durations":[int(d.text) for d in node.findall("./Durations/Duration")]}
                            # Preserve original sheets/offsets for review; no recoloring.
                            shutil.copyfile(art,dest/art.name)
                            for suffix in ("-Offsets.png","-Shadow.png"):
                                extra=folder/(name+suffix)
                                if extra.is_file(): shutil.copyfile(extra,dest/extra.name)
                            if action=="Idle":
                                preview=rgba.crop((0,0,fw,fh))
                                preview.save(dest/"preview.png")
                    except (OSError,TypeError,ValueError) as e:
                        result["errors"].append(action+": "+str(e))
            except (ET.ParseError,OSError,ValueError) as e:
                result["errors"].append("AnimData: "+str(e))
        pp,pc=portrait/"Normal.png",portrait/"credits.txt"
        result["portraitReady"]=False
        if pp.is_file() and pc.is_file() and pc.read_text(encoding="utf-8",errors="replace").strip():
            try:
                with Image.open(pp) as im:
                    im.load()
                    if im.size!=(40,40) or not im.convert("RGBA").getbbox(): raise ValueError("Invalid portrait")
                shutil.copyfile(pp,dest/"portrait.png")
                shutil.copyfile(pc,dest/"portrait-credits.txt")
                result["portraitReady"]=True
                result["portraitSha256"]=sha(pp)
            except (OSError,ValueError) as e: result["errors"].append("Portrait: "+str(e))
        result["spriteReady"]=len(result["animations"])==4 and bool(result.get("creditSha256")) and not any(e.startswith("AnimData:") for e in result["errors"])
        result["reviewOnly"]=True
        results.append(result)
    summary={"source":PLAN["fallbackSource"],"requested":len(results),"spriteReady":sum(r["spriteReady"] for r in results),"portraitReady":sum(r["portraitReady"] for r in results),"bothReady":sum(r["spriteReady"] and r["portraitReady"] for r in results),"pending":[{"key":r["key"],"errors":r["errors"],"portraitReady":r["portraitReady"]} for r in results if not r["spriteReady"] or not r["portraitReady"]],"rows":results}
    (out/"audit.json").write_text(json.dumps(summary,indent=2,ensure_ascii=False),encoding="utf-8",newline="\n")
    # Quick pixel comparison gallery, with full files and credits beside each row.
    from html import escape
    cards=[]
    for r in results:
        dest=f'{r["id"]:04d}'
        pic=f'<img src="{dest}/preview.png" alt="Shiny idle">' if (out/dest/"preview.png").is_file() else ""
        port=f'<img src="{dest}/portrait.png" alt="Shiny portrait">' if r["portraitReady"] else ""
        cards.append(f'<article><h3>#{r["id"]} {escape(r["key"])}</h3>{pic}{port}<p>Sprite: {"ready" if r["spriteReady"] else "pending"} · Portrait: {"ready" if r["portraitReady"] else "pending"}</p><p>{escape("; ".join(r["errors"]))}</p><a href="{dest}/sprite-credits.txt">Sprite credits</a></article>')
    page='<!doctype html><html><meta charset="utf-8"><title>BBTK Shiny fallback review</title><style>body{font:15px system-ui;background:#171c24;color:#e8edf4;margin:24px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}article{background:#272e3b;padding:12px;border-radius:8px}img{width:80px;height:80px;object-fit:contain;image-rendering:pixelated;background:#777}a{color:#9fcbff}</style><h1>SpriteCollab Shiny fallback — review only</h1><p>CC BY-NC 4.0; individual credits included. No game import. <a href="LICENSE.md">License</a> · <a href="audit.json">Audit</a></p><div class="grid">'+"".join(cards)+"</div></html>"
    (out/"index.html").write_text(page,encoding="utf-8")
    print("SHINY_FALLBACK_AUDIT "+json.dumps({k:v for k,v in summary.items() if k!="rows"},ensure_ascii=False))
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--sparse-paths",action="store_true")
    p.add_argument("--source",type=Path)
    p.add_argument("--output",type=Path,default=ROOT/"test-results/shiny-fallback-review")
    args=p.parse_args()
    if args.sparse_paths:
        print("/LICENSE.md\n/README.md\n/credit_names.txt")
        for r in ROWS:
            for kind in ("sprite","portrait"):
                print("/"+rel(kind,r).as_posix()+"/")
    else:
        if args.source is None: p.error("--source is required")
        inspect(args.source,args.output)
