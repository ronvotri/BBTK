"""Prepare the exact offline fallback bundle from a pinned local SpriteCollab checkout.
Usage: python tools/prepare-shiny-assets.py --source .shiny-source-review
Or:    python tools/prepare-shiny-assets.py --zip BBTK-Shiny-fallback-runtime.zip
No network calls. CI retrieves the pinned source when needed.
"""
import argparse
import base64
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path, PurePosixPath
import tempfile
import zipfile

ROOT=Path(__file__).resolve().parents[1]
DECODED="bb07cca818a0f71a7c3592da4f350ada1a8162eb2945cbcdf01526d3fd6e6073"
def sha(b): return hashlib.sha256(b).hexdigest()
def module(name,file):
    spec=importlib.util.spec_from_file_location(name,ROOT/"tools"/file)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def install(bundle):
    with zipfile.ZipFile(bundle) as z:
        prefix="assets/shiny-fallback/"
        m=json.loads(z.read(prefix+"manifest.json"))
        encoded=z.read(prefix+"runtime.json.gz.b64")
        assert sha(encoded)==m["payload"]["sha256"]
        assert sha(gzip.decompress(base64.b64decode(encoded)))==m["payload"]["decodedSha256"]==DECODED
        expected={prefix+"manifest.json",prefix+"runtime.json.gz.b64"}
        for name,h in m["credits"].items():
            rel=PurePosixPath(name)
            assert not rel.is_absolute() and ".." not in rel.parts and "\\" not in name
            p=prefix+"credits/"+name;assert sha(z.read(p))==h;expected.add(p)
        assert set(z.namelist())==expected and len(expected)==152
        for p in sorted(expected):
            dest=ROOT/p;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(z.read(p))
    print("Prepared pinned Shiny assets: "+DECODED)
def main():
    p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument("--source",type=Path);g.add_argument("--zip",type=Path);args=p.parse_args()
    if args.zip: install(args.zip);return
    with tempfile.TemporaryDirectory(prefix="bbtk-shiny-") as tmp:
        tmp=Path(tmp);review=tmp/"review"
        module("bbtk_shiny_audit","audit-shiny-fallback.py").inspect(args.source.resolve(),review)
        source=tmp/"review.zip"
        with zipfile.ZipFile(source,"w",zipfile.ZIP_DEFLATED) as z:
            for f in sorted(review.rglob("*")):
                if f.is_file():z.write(f,f.relative_to(review).as_posix())
        output=tmp/"runtime.zip";module("bbtk_shiny_pack","pack-shiny-fallback-runtime.py").pack(source,output);install(output)
if __name__=="__main__":main()
