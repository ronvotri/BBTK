"""Bundle the verified fallback review ZIP as offline source assets.
Usage: python tools/pack-shiny-fallback-runtime.py review.zip output.zip
No sprite pixels, palettes or frames are generated.
"""
import base64
import gzip
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
PLAN=json.loads((ROOT/"docs/shiny-candidate-plan-20261207.json").read_text(encoding="utf-8"))
PIN=PLAN["fallbackSource"]["commit"]
ACTIONS=("Idle","Walk","Attack","Hurt")

def sha(data):
    return hashlib.sha256(data).hexdigest()

def png_url(data):
    return "data:image/png;base64,"+base64.b64encode(data).decode("ascii")

def encode_json(data):
    return json.dumps(data,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode("utf-8")

def checked(z,path,expected):
    data=z.read(path)
    if sha(data)!=expected:
        raise ValueError("Reviewed file hash mismatch: "+path)
    return data

def load_png(data):
    with Image.open(io.BytesIO(data)) as im:
        if im.format!="PNG":
            raise ValueError("Not a PNG")
        return im.convert("RGBA")

def pack(source,destination):
    with zipfile.ZipFile(source) as z:
        audit_bytes=z.read("audit.json")
        audit=json.loads(audit_bytes)
        if audit["source"]["repo"]!="PMDCollab/SpriteCollab" or audit["source"]["commit"]!=PIN or audit["bothReady"]!=49 or len(audit["rows"])!=49:
            raise ValueError("Unexpected or incomplete reviewed source")
        expected={(r["id"],r["key"]) for r in PLAN["fallbackQueue"]}
        if {(r["id"],r["key"]) for r in audit["rows"]}!=expected:
            raise ValueError("Review does not cover the exact fallback queue")
        payload={"schema":1,"source":audit["source"],"sourceAuditSha256":sha(audit_bytes),"byBase":{}}
        credits={name:z.read(name) for name in ("LICENSE.md","README.md","credit_names.txt")}
        if b"Attribution-NonCommercial" not in credits["LICENSE.md"]:
            raise ValueError("Unexpected upstream license")
        cells=white_anchors=0
        for row in sorted(audit["rows"],key=lambda r:r["id"]):
            key,dex=row["key"],row["id"]
            if key in payload["byBase"] or not 1<=dex<=151 or not row["spriteReady"] or not row["portraitReady"]:
                raise ValueError("Invalid or duplicate fallback identity: "+key)
            prefix=f"{dex:04d}/"
            sprite_credits=checked(z,prefix+"sprite-credits.txt",row["creditSha256"])
            portrait_credits=z.read(prefix+"portrait-credits.txt")
            xml=checked(z,prefix+"AnimData.xml",row["animDataSha256"])
            portrait=checked(z,prefix+"portrait.png",row["portraitSha256"])
            if load_png(portrait).size!=(40,40) or not sprite_credits.strip() or not portrait_credits.strip():
                raise ValueError("Missing portrait or credits: "+key)
            item={"id":dex,"key":key,"sourcePath":row["source"],"portrait":png_url(portrait),"portraitSha256":sha(portrait),"spriteCreditSha256":sha(sprite_credits),"portraitCreditSha256":sha(portrait_credits),"animDataSha256":sha(xml),"animations":{}}
            for action in ACTIONS:
                meta=row["animations"][action]
                art=checked(z,prefix+meta["file"],meta["sha256"])
                offsets=z.read(prefix+meta["file"].replace("-Anim","-Offsets"))
                image,marks=load_png(art),load_png(offsets)
                w,h,n,r=[meta[x] for x in ("frameWidth","frameHeight","columns","rows")]
                duration=meta["durations"]
                if r!=8 or n!=len(duration) or any(not isinstance(d,int) or d<=0 for d in duration) or image.size!=(w*n,h*r) or marks.size!=image.size:
                    raise ValueError("Invalid animation layout: "+key+"/"+action)
                anchors,bounds=[],[]
                for direction in range(r):
                    ar,br=[],[]
                    for frame in range(n):
                        box=(frame*w,direction*h,(frame+1)*w,(direction+1)*h)
                        b=image.crop(box).getchannel("A").getbbox()
                        if not b:
                            raise ValueError("Blank sprite frame: "+key+"/"+action)
                        p=marks.crop(box)
                        colors={}
                        for y in range(h):
                            for x in range(w):
                                pixel=p.getpixel((x,y))
                                if pixel in ((0,0,0,255),(255,255,255,255)):
                                    colors.setdefault(pixel,[]).append([x,y])
                        black,white=colors.get((0,0,0,255),[]),colors.get((255,255,255,255),[])
                        if len(black)==1:
                            anchor=black[0]
                        elif not black and len(white)==1 and key in ("diglett","dugtrio") and action=="Walk":
                            # All source offset markers overlap as a white pixel here.
                            anchor=white[0]
                            white_anchors+=1
                        else:
                            raise ValueError("Ambiguous center marker: "+key+"/"+action)
                        ar.append(anchor)
                        br.append(list(b))
                        cells+=1
                    anchors.append(ar)
                    bounds.append(br)
                item["animations"][action]={"src":png_url(art),"sha256":sha(art),"offsetsSha256":sha(offsets),"w":w,"h":h,"n":n,"r":r,"d":duration,"anchors":anchors,"bounds":bounds}
            payload["byBase"][key]=item
            credits[prefix+"sprite-credits.txt"]=sprite_credits
            credits[prefix+"portrait-credits.txt"]=portrait_credits
            credits[prefix+"AnimData.xml"]=xml
        raw=encode_json(payload)
        # Python3.12 delegates mtime=0 to zlib, whose gzip OS byte differs
        # on Windows (10) and Linux (3). Canonicalize that metadata byte;
        # DEFLATE content, CRC, source pixels and decoded pin stay unchanged.
        compressed=bytearray(gzip.compress(raw,compresslevel=9,mtime=0))
        compressed[9]=255
        encoded=base64.b64encode(compressed)
        manifest={"schema":1,"scope":"Offline fallback asset pack; no runtime installation by this tool","source":audit["source"],"species":len(payload["byBase"]),"animations":len(payload["byBase"])*4,"directions":8,"frameCells":cells,"overlappingWhiteAnchors":white_anchors,"payload":{"file":"runtime.json.gz.b64","sha256":sha(encoded),"decodedSha256":sha(raw),"bytes":len(encoded)},"sourceAuditSha256":sha(audit_bytes),"credits":{name:sha(data) for name,data in sorted(credits.items())}}
        files={"assets/shiny-fallback/runtime.json.gz.b64":encoded,"assets/shiny-fallback/manifest.json":json.dumps(manifest,indent=2,ensure_ascii=False).encode("utf-8")+b"\n",**{"assets/shiny-fallback/credits/"+name:data for name,data in credits.items()}}
        with zipfile.ZipFile(destination,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=9) as out:
            for path,data in sorted(files.items()):
                info=zipfile.ZipInfo(path,(2026,12,7,0,0,0))
                info.compress_type=zipfile.ZIP_DEFLATED
                out.writestr(info,data)
        with zipfile.ZipFile(destination) as out:
            assert out.testzip() is None
            assert sha(out.read("assets/shiny-fallback/runtime.json.gz.b64"))==manifest["payload"]["sha256"]
            assert sha(gzip.decompress(base64.b64decode(out.read("assets/shiny-fallback/runtime.json.gz.b64"))))==manifest["payload"]["decodedSha256"]
            for name,digest in manifest["credits"].items():
                assert sha(out.read("assets/shiny-fallback/credits/"+name))==digest
        assert cells==8904 and white_anchors==48
        print("SHINY_FALLBACK_PACK "+json.dumps({"species":manifest["species"],"animations":manifest["animations"],"directions":8,"frameCells":cells,"overlappingWhiteAnchors":white_anchors,"payloadBytes":len(encoded),"zipBytes":Path(destination).stat().st_size,"payloadSha256":sha(encoded)},ensure_ascii=False))

if __name__=="__main__":
    if len(sys.argv)!=3:
        raise SystemExit(__doc__)
    pack(Path(sys.argv[1]),Path(sys.argv[2]))
