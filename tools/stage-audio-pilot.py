#!/usr/bin/env python3
"""Create a small auditable offline pack from the exact successful staged ZIP."""
import array, base64, hashlib, json, math, pathlib, subprocess, sys, tempfile, wave, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
PLAN=json.loads((ROOT/"assets/audio-runtime/pilot-selection.json").read_text())
def sha(b): return hashlib.sha256(b).hexdigest()
def check(condition,message):
    if not condition: raise ValueError(message)
def info(path):
    v=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","a:0","-show_entries","stream=codec_name,channels,sample_rate:format=duration","-of","json",str(path)],timeout=15))
    s=v["streams"][0]
    return {"duration":round(float(v["format"]["duration"]),3),"channels":int(s["channels"]),"rate":int(s["sample_rate"]),"codec":s["codec_name"]}
def loop_edit(blob, tmp, id):
    src=tmp/(id+"-src.ogg"); decoded=tmp/(id+"-pcm.wav"); edited=tmp/(id+"-edit.wav"); output=tmp/(id+".ogg")
    src.write_bytes(blob)
    subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-i",str(src),"-ac","1","-ar","32000","-c:a","pcm_s16le",str(decoded)],check=True,timeout=30)
    with wave.open(str(decoded),"rb") as w:
        check(w.getnchannels()==1 and w.getframerate()==32000 and w.getsampwidth()==2,"unexpected PCM")
        pcm=array.array("h");pcm.frombytes(w.readframes(w.getnframes()))
    if sys.byteorder!="little": pcm.byteswap()
    n=32000
    check(len(pcm)>n*3,"short ambience")
    # The end blends original tail into original head; next loop resumes at
    # the sample after the head. This edit reduces seam discontinuity.
    middle=pcm[n:-n]
    for i in range(n):
        u=i/(n-1)
        value=round(pcm[-n+i]*math.cos(u*math.pi/2)+pcm[i]*math.sin(u*math.pi/2))
        middle.append(max(-32768,min(32767,value)))
    if sys.byteorder!="little": middle.byteswap()
    with wave.open(str(edited),"wb") as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(32000);w.writeframes(middle.tobytes())
    subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-i",str(edited),"-c:a","libvorbis","-q:a","3",str(output)],check=True,timeout=30)
    return output.read_bytes(),info(output)
def main():
    zpath=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2])
    check(zpath.stat().st_size<12_000_000,"archive too large")
    check(sha(zpath.read_bytes())==PLAN["artifact"]["sha256"],"pinned staging ZIP mismatch")
    assets={}; provenance={}
    with zipfile.ZipFile(zpath) as z, tempfile.TemporaryDirectory() as td:
        members=z.infolist();check(len(members)<700 and sum(x.file_size for x in members)<30_000_000,"expanded ZIP cap")
        paths=[x.filename for x in members if not x.is_dir()];check(len(paths)==len(set(paths)),"duplicate ZIP entry")
        report_paths=[p for p in paths if pathlib.PurePosixPath(p).name=="inventory.json"];check(len(report_paths)==1,"inventory missing")
        ip=report_paths[0];report=json.loads(z.read(ip));check(report["total"]==315 and not report["blockedRequired"],"staging incomplete")
        rows={s["id"]:s for s in report["sources"]}
        check(set(rows)==set(PLAN["sources"]),"source IDs changed")
        for sid,source_sha in PLAN["sources"].items():
            s=rows[sid]
            check(s["status"]=="staged" and s["license"]=="CC0-1.0" and s["sourceSha256"]==source_sha,"source provenance mismatch "+sid)
            provenance[sid]={k:s[k] for k in ("author","license","page","download","sourceSha256")}
        for e in PLAN["entries"]:
            id=e["id"];check(id not in assets,"duplicate asset id")
            s=rows[e["source"]];matches=[i for i in s["samples"] if i["original"]==e["original"]]
            check(len(matches)==1,"missing exact selected name "+e["original"])
            item=matches[0];rel=pathlib.PurePosixPath(item["file"])
            check(not rel.is_absolute() and ".." not in rel.parts and rel.parts[:2]==("samples",e["source"]),"invalid sample path")
            name=str(pathlib.PurePosixPath(ip).parent/rel);blob=z.read(name)
            check(len(blob)==item["bytes"] and sha(blob)==item["sha256"] and blob[:4]==b"OggS","sample mismatch "+id)
            if e["bus"]=="ambience":
                data,media=loop_edit(blob,pathlib.Path(td),id);transform="24s verified audition excerpt, 1s tail/head crossfade, mono 32kHz Ogg Vorbis"
            else:
                data=blob;media={k:item[k] for k in ("duration","channels","rate","codec")};transform="original staged Ogg bytes"
            check(media["codec"]=="vorbis" and media["channels"] in (1,2) and 0<media["duration"]<=(25 if e["bus"]=="ambience" else 3),"unexpected codec/duration "+id)
            check(0<len(data)<=1_000_000 and data[:4]==b"OggS","output cap "+id)
            assets[id]={**e,"base64":base64.b64encode(data).decode("ascii"),"sha256":sha(data),"bytes":len(data),"stagedSha256":item["sha256"],"transform":transform,**media}
    pack={"schema":1,"scope":"offline audio pilot; not final listening-approved","artifact":PLAN["artifact"],"provenance":provenance,"assets":assets,"routes":PLAN["routes"],"ambience":PLAN["ambience"]}
    check(sum(a["bytes"] for a in assets.values())<=1_500_000,"pack byte budget")
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(pack,ensure_ascii=True,separators=(",",":"))+"\n")
    print("AUDIO_PILOT_PACK "+json.dumps({"assets":len(assets),"sfx":len(assets)-4,"ambience":4,"oggBytes":sum(a["bytes"] for a in assets.values()),"jsonBytes":out.stat().st_size,"sha256":sha(out.read_bytes()),"music":0}))
if __name__=="__main__": main()
