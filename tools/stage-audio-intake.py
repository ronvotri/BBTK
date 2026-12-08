#!/usr/bin/env python3
"""Stage CC0 audio for audition, NOT a production asset import."""
import argparse
import hashlib
import html.parser
import io
import json
import pathlib
import re
import subprocess
import urllib.parse
import urllib.request
import zipfile
import shutil

ROOT = pathlib.Path(__file__).resolve().parents[1]
HOSTS = {"kenney.nl", "www.kenney.nl", "opengameart.org", "www.opengameart.org"}
AUDIO = {".ogg", ".wav", ".mp3", ".flac"}
def sha(data):
    return hashlib.sha256(data).hexdigest()

def check_url(url):
    u = urllib.parse.urlsplit(url)
    if u.scheme != "https" or u.hostname not in HOSTS or u.username or u.password or u.port not in (None, 443):
        raise ValueError("Unapproved download URL")
    return url

class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def get(url, cap):
    req = urllib.request.Request(check_url(url), headers={"User-Agent": "BBTK audio asset provenance review/1.0"})
    with urllib.request.build_opener(Redirect()).open(req, timeout=60) as r:
        check_url(r.geturl())
        announced = r.headers.get("Content-Length")
        if announced and int(announced) > cap:
            raise ValueError("Source exceeds byte cap")
        result = r.read(cap+1)
        if len(result) > cap or not result:
            raise ValueError("Source byte cap or empty data")
        return result

class Links(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.text = []
        self.anchor = None
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.anchor = [href, []]
    def handle_endtag(self, tag):
        if tag == "a" and self.anchor:
            self.links.append((self.anchor[0], " ".join(self.anchor[1]).strip()))
            self.anchor = None
    def handle_data(self, data):
        self.text.append(data)
        if self.anchor:
            self.anchor[1].append(data)

def locate(page, raw, filename, author):
    parser = Links()
    parser.feed(raw.decode("utf-8", errors="replace"))
    body = " ".join(" ".join(parser.text).split())
    # The author and the actual license field must both match, not just a
    # CC0 mention in a recommendation or a comment elsewhere on the page.
    if not re.search(r"(?i)\bAuthor\s*:\s*"+re.escape(author)+r"(?:\s|$)",body):
        raise ValueError("Could not verify upstream author")
    if not re.search(r"(?i)\bLicense(?:\(s\)|s)?\s*:\s*(?:Creative Commons\s+)?CC0\b",body):
        raise ValueError("Could not verify CC0 license field")
    candidates = set()
    for href, label in parser.links:
        url = urllib.parse.urljoin(page, href)
        u = urllib.parse.urlsplit(url)
        p = pathlib.PurePosixPath(urllib.parse.unquote(u.path))
        if u.hostname not in HOSTS or u.scheme != "https" or not u.path.startswith("/sites/default/files/"):
            continue
        if p.suffix.casefold() != pathlib.PurePosixPath(filename).suffix.casefold():
            continue
        # Drupal may append _0 to a storage name; the visible attachment
        # label must exactly match the requested author-uploaded filename.
        if p.name.casefold() == filename.casefold() or label.casefold() == filename.casefold():
            candidates.add(check_url(url))
    if len(candidates) != 1:
        raise ValueError("Exact attachment URL absent or ambiguous")
    return candidates.pop()

def metadata(p):
    info = json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","a:0","-show_entries","format=duration:stream=codec_name,sample_rate,channels","-of","json",str(p)], timeout=20))
    stream = info["streams"][0]
    duration = float(info["format"]["duration"])
    if not 0 < duration <= 3600:
        raise ValueError("Invalid duration")
    return {"duration":round(duration,3),"codec":stream["codec_name"],"rate":int(stream["sample_rate"]),"channels":int(stream["channels"])}

def save_sample(data, original, target, source):
    suffix = pathlib.PurePosixPath(original).suffix.lower()
    if suffix not in AUDIO or not data:
        raise ValueError("Not a reviewed audio extension")
    path = target / ("sample-"+sha(data)[:16]+suffix)
    path.write_bytes(data)
    meta = metadata(path)
    if meta["duration"] > 20 and source["kind"] == "sfx-zip":
        raise ValueError("Unexpected long SFX")
    return {"original":original,"file":str(path.relative_to(target.parent.parent)),"sha256":sha(data),"bytes":len(data),**meta}

def zip_samples(blob, target, source):
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        entries = z.infolist()
        if len(entries) > 400 or sum(x.file_size for x in entries) > 50_000_000:
            raise ValueError("ZIP expands beyond cap")
        licenses = []
        for e in entries:
            if not e.is_dir() and pathlib.PurePosixPath(e.filename).name.lower() in ("license.txt","licence.txt","license.md","readme.txt") and e.file_size<=32000:
                raw = z.read(e)
                if re.search(rb"CC0|Creative Commons Zero|publicdomain/zero/1\.0",raw,re.I):
                    licenses.append(raw)
        if source.get("download") and not licenses:
            raise ValueError("Direct archive has no embedded CC0 license evidence")
        for i,license in enumerate(licenses):
            (target/("LICENSE-%d.txt"%i)).write_bytes(license)
        chosen = {}
        for e in entries:
            if e.is_dir() or pathlib.PurePosixPath(e.filename).suffix.lower() not in AUDIO:
                continue
            parts = pathlib.PurePosixPath(e.filename).parts
            if e.file_size > 4_000_000 or ".." in parts or e.filename.startswith("/") or "\\" in e.filename or (e.external_attr >> 16)&0o170000 == 0o120000:
                raise ValueError("Unexpected archive entry")
            name = pathlib.PurePosixPath(e.filename).stem.casefold()
            # Keep only one format per named effect, favor lossless if offered.
            rank = {".wav":0,".flac":1,".ogg":2,".mp3":3}[pathlib.PurePosixPath(e.filename).suffix.lower()]
            if name not in chosen or rank < chosen[name][0]:
                chosen[name] = (rank,e)
        if len(chosen) < source["expectedMin"]:
            raise ValueError("Archive missing expected named sounds")
        return [save_sample(z.read(e),e.filename,target,source) for _,e in sorted(chosen.values(),key=lambda row:row[1].filename)]

def ambience(blob,target,source):
    # Retain source SHA in report; only the bounded audition excerpt is staged.
    raw = target / ("input"+pathlib.PurePosixPath(source["filename"]).suffix.lower())
    raw.write_bytes(blob)
    info = metadata(raw)
    out = target / "audition.ogg"
    # A 24-second excerpt is for evaluation, not a seamless production loop.
    subprocess.run(["ffmpeg","-nostdin","-hide_banner","-loglevel","error","-y","-i",str(raw),"-t","24","-vn","-ac","1","-ar","32000","-c:a","libvorbis","-q:a","3",str(out)],check=True,timeout=60)
    raw.unlink()
    data = out.read_bytes()
    if not 0 < len(data) <= 1_000_000:
        raise ValueError("Ambient audition exceeds budget")
    return [{"original":source["filename"],"sourceMedia":info,"file":str(out.relative_to(target.parent.parent)),"sha256":sha(data),"bytes":len(data),"transform":"24-second mono 32kHz Ogg Vorbis audition, loop edit pending",**metadata(out)}]

def main():
    arg=argparse.ArgumentParser()
    arg.add_argument("--output",default="test-results/audio-intake")
    args=arg.parse_args()
    out=(ROOT/args.output).resolve()
    if not out.is_relative_to(ROOT/"test-results") or out==ROOT/"test-results":
        raise ValueError("Use isolated test-results directory")
    out.mkdir(parents=True,exist_ok=True)
    source_dir=out/"samples"
    source_dir.mkdir(exist_ok=True)
    plan=json.loads((ROOT/"assets/audio-intake/sources.json").read_text())
    report={"schema":1,"scope":"audition only; no production game assets; no music","sources":[]}
    for source in plan["sources"]:
        target=source_dir/source["id"]
        target.mkdir(exist_ok=False)
        row={k:source[k] for k in ("id","author","license","page","required")}
        try:
            if "download" in source:
                url=source["download"]
            else:
                page=get(source["page"],2_000_000)
                (target/"upstream-page.sha256.txt").write_text(sha(page)+"\n")
                row["licensePageSha256"]=sha(page)
                url=locate(source["page"],page,source["filename"],source["author"])
            blob=get(url,source["maxBytes"])
            row.update(download=url,sourceSha256=sha(blob),sourceBytes=len(blob))
            if source.get("archiveSha256") and source["archiveSha256"]!=row["sourceSha256"]:
                raise ValueError("Pinned upstream archive mismatch; review changed bytes")
            samples=zip_samples(blob,target,source) if source["kind"]=="sfx-zip" else ambience(blob,target,source)
            row.update(status="staged",count=len(samples),samples=samples)
        except Exception as error:
            shutil.rmtree(target)
            row.update(status="blocked",error=str(error)[:350],count=0,samples=[])
        report["sources"].append(row)
        print("AUDIO_INTAKE "+json.dumps({k:v for k,v in row.items() if k!="samples"},ensure_ascii=True),flush=True)
        (out/"inventory.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
    report["total"]=sum(r["count"] for r in report["sources"])
    report["blockedRequired"]=[r["id"] for r in report["sources"] if r["required"] and r["status"]!="staged"]
    (out/"inventory.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
    print("AUDIO_INTAKE_SUMMARY "+json.dumps({"total":report["total"],"blockedRequired":report["blockedRequired"],"blockedOptional":[r["id"] for r in report["sources"] if not r["required"] and r["status"]!="staged"]}),flush=True)
    if report["blockedRequired"]:
        raise SystemExit("Required audio intake blocked; no assets accepted")

if __name__=="__main__":
    main()
