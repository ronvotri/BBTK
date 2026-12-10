"""Verify every default Kanto Shiny against the exact packed normal PMD art.

No network, no guessed legacy looks, no synthesized colors. The only allowed
conversion is lossless translation of a genuine source frame into the normal
frame canvas, preserving the already shipped normal frame grid and timing.
The report is always written, even when source parity is incomplete.
"""
import argparse
import base64
import gzip
import hashlib
import io
import json
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
PIN = "4492902b5df3232a4be51b1f1bfef91a422e2361"
ACTIONS = ("Idle", "Walk", "Attack", "Shoot", "Hurt")


def sha(b):
    return hashlib.sha256(b).hexdigest()


def jsonbytes(x):
    return json.dumps(x, ensure_ascii=False, sort_keys=True,
                      separators=(",", ":")).encode("utf-8")


def packed():
    m = json.loads((ROOT / "assets/data-parts.json").read_text())
    raw = gzip.decompress(base64.b64decode("".join(
        (ROOT / "assets/data-parts" / p).read_text().strip()
        for p in m["parts"])))
    assert len(raw) == m["uncompressed_bytes"] and sha(raw) == m["sha256"]
    text = raw.decode("utf-8").strip()
    assert text.startswith("const GAME_DATA=") and text.endswith(";")
    return json.loads(text[len("const GAME_DATA="):-1]), m["sha256"]


def png(data):
    from PIL import Image
    with Image.open(io.BytesIO(data)) as im:
        im.load()
        return im.convert("RGBA")


def dataurl(data):
    return "data:image/png;base64," + base64.b64encode(data).decode("ascii")


def imagebytes(im):
    b = io.BytesIO()
    im.save(b, format="PNG", optimize=True)
    return b.getvalue()


def decoded(url):
    return base64.b64decode(url.split(",", 1)[1], validate=True)


def defs(folder):
    nodes = ET.parse(folder / "AnimData.xml").getroot().findall("./Anims/Anim")
    result = {n.findtext("Name"): n for n in nodes}
    assert len(result) == len(nodes) and result
    return result


def resolve(nodes, action):
    seen = set()
    while True:
        assert action not in seen and action in nodes, "missing/cyclic animation " + action
        seen.add(action)
        node = nodes[action]
        alias = node.findtext("CopyOf")
        if alias:
            action = alias
        else:
            assert action.replace("_", "").replace("-", "").isalnum()
            return action, int(node.findtext("FrameWidth")), int(node.findtext("FrameHeight")), [
                int(d.text) for d in node.findall("./Durations/Duration")]


def get_sheet(folder, nodes, action):
    name, w, h, d = resolve(nodes, action)
    raw = (folder / (name + "-Anim.png")).read_bytes()
    im = png(raw)
    assert w > 0 and h > 0 and len(d) > 0 and all(v > 0 for v in d)
    assert im.width == w * len(d) and im.height % h == 0
    return {"name": name, "w": w, "h": h, "n": len(d), "r": im.height // h,
            "d": d, "image": im, "raw": raw}


def cell(im, w, h, direction, frame):
    return im.crop((frame*w, direction*h, (frame+1)*w, (direction+1)*h))


def alpha_box(im):
    return im.getchannel("A").getbbox()


def visual_bytes(im):
    data = bytearray(im.tobytes())
    for i in range(0, len(data), 4):
        if not data[i+3]:
            data[i:i+3] = b"\0\0\0"
    return bytes(data)


def convert_action(meta, n, s):
    from PIL import Image
    w, h, frames, rows = [meta[k] for k in ("w", "h", "n", "r")]
    assert all(isinstance(v, int) and v > 0 for v in (w, h, frames, rows))
    assert frames == len(meta["d"]) and all(v > 0 for v in meta["d"])
    assert all(k in meta for k in ("ax", "ay"))
    actual = png(decoded(meta["src"]))
    assert actual.size == (w*frames, h*rows), "packed grid"
    assert n["n"] == s["n"] == frames and n["r"] == s["r"] == rows, \
        "frame/direction count differs: packed %sx%s source %sx%s shiny %sx%s" % (
            frames, rows, n["n"], n["r"], s["n"], s["r"])
    out = Image.new("RGBA", actual.size)
    exact, shape, changed, nonblank = 0, 0, 0, 0
    offsets = []
    for direction in range(rows):
        normal_unique, shiny_unique = set(), set()
        for f in range(frames):
            a = cell(actual, w, h, direction, f)
            b = cell(n["image"], n["w"], n["h"], direction, f)
            c = cell(s["image"], s["w"], s["h"], direction, f)
            ab, bb, cb = alpha_box(a), alpha_box(b), alpha_box(c)
            if not ab or not bb or not cb:
                assert ab is None and bb is None and cb is None, "blank-frame mismatch"
                continue
            ac, bc = a.crop(ab), b.crop(bb)
            assert ac.size == bc.size and ac.getchannel("A").tobytes() == bc.getchannel("A").tobytes(), \
                "packed normal pose differs at direction %s frame %s" % (direction, f)
            shape += 1
            exact += visual_bytes(ac) == visual_bytes(bc)
            # Preserve frame alignment relative to the exact packed normal.
            # Source normal and Shiny can use different cell padding, so use
            # their own alpha-box origin only if their silhouette agrees.
            cc = c.crop(cb)
            assert cc.size == bc.size and cc.getchannel("A").tobytes() == bc.getchannel("A").tobytes(), \
                "Shiny pose differs at direction %s frame %s" % (direction, f)
            dest = (f*w+ab[0], direction*h+ab[1])
            out.paste(cc, dest)
            af = visual_bytes(a)
            cf = visual_bytes(cell(out, w, h, direction, f))
            normal_unique.add(sha(af))
            shiny_unique.add(sha(cf))
            changed += af != cf
            nonblank += 1
            offsets.append([direction, f, ab[0]-cb[0], ab[1]-cb[1]])
        assert len(normal_unique) <= 1 or len(shiny_unique) > 1, "animated normal became static"
    assert nonblank > 0
    raw = imagebytes(out)
    return {"src": dataurl(raw), "sha256": sha(raw),
            "sourceSha256": sha(s["raw"]), "normalSha256": sha(decoded(meta["src"])),
            "sourceAction": s["name"], "sourceNormalAction": n["name"],
            "w": w, "h": h, "n": frames, "r": rows, "d": meta["d"], "ax": meta["ax"], "ay": meta["ay"]}, {
            "frames": frames, "directions": rows, "cells": frames*rows, "nonblank": nonblank,
            "normalSourcePixelMatches": exact, "normalSourceShapeMatches": shape,
            "changedFrames": changed, "sourceTimingMatches": n["d"] == s["d"] == meta["d"],
            "sourceNormalSha256": sha(n["raw"]), "sourceShinySha256": sha(s["raw"]),
            "packedShinySha256": sha(raw), "translatedFrames": sum(x[2] != 0 or x[3] != 0 for x in offsets)}


def inspect(source, output):
    from PIL import Image
    assert subprocess.check_output(["git", "-C", str(source), "rev-parse", "HEAD"],
                                   text=True).strip() == PIN
    data, datahash = packed()
    species = sorted((s for s in data["species"] if 1 <= s["id"] <= 151), key=lambda s:s["id"])
    assert [s["id"] for s in species] == list(range(1, 152))
    output.mkdir(parents=True, exist_ok=True)
    credits = {n: (source/n).read_text(encoding="utf-8", errors="strict")
               for n in ("LICENSE.md", "README.md", "credit_names.txt")}
    assert "Attribution-NonCommercial" in credits["LICENSE.md"]
    rows, forms = [], {}
    gallery = output / "preview"
    gallery.mkdir(exist_ok=True)
    for base in species:
        dex, key = base["id"], base["key"]
        folder = source / "sprite" / ("%04d" % dex)
        shiny = folder / "0000/0001"
        normal_portrait_folder = source / "portrait" / ("%04d" % dex)
        portrait_folder = normal_portrait_folder / "0000/0001"
        row = {"id": dex, "key": key, "normal": folder.relative_to(source).as_posix(),
               "shiny": shiny.relative_to(source).as_posix(), "actions": {}, "errors": []}
        form = {"id": dex, "key": key, "sourcePath": row["shiny"], "animations": {}}
        try:
            normal_meta = data["pkmsvvSprites"][str(dex)]
            assert "Idle" in normal_meta and "Walk" in normal_meta
            assert set(normal_meta).issubset(ACTIONS), "unexpected current animation key"
            a, b = defs(folder), defs(shiny)
            for action, meta in normal_meta.items():
                try:
                    if action in a and action in b:
                        n, s = get_sheet(folder, a, action), get_sheet(shiny, b, action)
                        frame, audit = convert_action(meta, n, s)
                    elif dex in (35, 36) and action == "Shoot" and action not in a and action not in b:
                        # Packed normal contains a Shoot alias not present in either XML.
                        # Identify its real source action by exact visible normal pixels,
                        # direction/frame count and timing. Never guess from names.
                        matches = {}
                        for candidate in sorted(set(a) & set(b)):
                            try:
                                n, s = get_sheet(folder, a, candidate), get_sheet(shiny, b, candidate)
                                if n["d"] != meta["d"] or s["d"] != meta["d"]:
                                    continue
                                f, evidence = convert_action(meta, n, s)
                                if evidence["normalSourcePixelMatches"] != evidence["nonblank"]:
                                    continue
                                matches[(n["name"], s["name"], f["sha256"])] = (f, evidence)
                            except (AssertionError, OSError, ValueError):
                                continue
                        assert len(matches) == 1, "Shoot alias must match exactly one source action: " + str(list(matches))
                        frame, audit = next(iter(matches.values()))
                        audit["packedAliasVerified"] = True
                        print("SHINY_PMD_ALIAS", dex, action, frame["sourceAction"], frame["sha256"], flush=True)
                    else:
                        raise ValueError("missing source action " + action)
                    form["animations"][action], row["actions"][action] = frame, audit
                except Exception as e:
                    row["errors"].append(action + ": " + str(e))
            for sub, file in (("normal-sprite", folder/"credits.txt"),
                              ("shiny-sprite", shiny/"credits.txt"),
                              ("normal-portrait", normal_portrait_folder/"credits.txt"),
                              ("shiny-portrait", portrait_folder/"credits.txt")):
                credit = file.read_text(encoding="utf-8")
                assert credit.strip(), "empty credit file"
                credits["%04d/%s.txt" % (dex,sub)] = credit
            raw = (portrait_folder / "Normal.png").read_bytes()
            assert png(raw).size == (40,40) and alpha_box(png(raw))
            form["portrait"], form["portraitSha256"] = dataurl(raw), sha(raw)
            raw = (normal_portrait_folder / "Normal.png").read_bytes()
            assert png(raw).size == (40,40) and alpha_box(png(raw)), "missing Normal face portrait"
            form["normalPortrait"], form["normalPortraitSha256"] = dataurl(raw), sha(raw)
            # Storage uses the actual complete opaque body from the shipped
            # first south-facing Idle cell, never the face portrait or a guessed recolor.
            idle = normal_meta["Idle"]
            for kind, url in (("normalBody", idle["src"]), ("shinyBody", form["animations"]["Idle"]["src"])):
                raw_sheet = decoded(url)
                frame = cell(png(raw_sheet), idle["w"], idle["h"], 0, 0)
                bounds = alpha_box(frame)
                assert bounds, "empty body cell " + kind
                body = frame.crop(bounds)
                b = imagebytes(body)
                form[kind] = {"src":dataurl(b), "sha256":sha(b), "w":body.width, "h":body.height,
                              "bounds":list(bounds), "sheetSha256":sha(raw_sheet)}
            assert form["normalBody"]["bounds"] == form["shinyBody"]["bounds"], "body silhouette differs"
            row["portraits"] = {"normal":form["normalPortraitSha256"], "shiny":form["portraitSha256"],
                                "normalBody":form["normalBody"]["sha256"], "shinyBody":form["shinyBody"]["sha256"]}
            assert set(form["animations"]) == set(normal_meta), "incomplete action coverage"
            assert sum(a["changedFrames"] for a in row["actions"].values()) > 0, "no actual Shiny color difference"
            forms[key] = form
            # Directly inspect corresponding animated source cells for every
            # species, not just an identity/name inventory.
            meta = normal_meta["Idle"]; sm = form["animations"]["Idle"]
            nm = png(decoded(meta["src"])); si = png(decoded(sm["src"]))
            w, h = meta["w"], meta["h"]
            frames = min(meta["n"], 8)
            preview = Image.new("RGBA", (w*frames, h*2))
            for f in range(frames):
                preview.paste(cell(nm,w,h,0,f),(f*w,0))
                preview.paste(cell(si,w,h,0,f),(f*w,h))
            preview.save(gallery / ("%04d.png" % dex))
        except Exception as e:
            row["errors"].append(str(e))
        row["ready"] = key in forms and not row["errors"]
        if not row["ready"]:
            forms.pop(key,None)
        rows.append(row)
        print("SHINY_PMD", dex, key, "PASS" if row["ready"] else json.dumps(row["errors"], ensure_ascii=False), flush=True)
    report = {"schema":1, "source":{"repo":"PMDCollab/SpriteCollab","commit":PIN},
              "normalDataSha256": datahash, "requested":151, "ready":len(forms),
              "pending":[{"id":r["id"],"key":r["key"],"errors":r["errors"]} for r in rows if not r["ready"]],
              "rows":rows}
    report_bytes = jsonbytes(report)
    (output/"report.json").write_bytes(report_bytes)
    # A partial pack is never installable, even if a few species passed.
    if len(forms) == 151 and not report["pending"]:
        payload = {"schema":1,"source":report["source"],"normalDataSha256":datahash,"byBase":forms}
        raw = jsonbytes(payload)
        compressed = bytearray(gzip.compress(raw, compresslevel=9, mtime=0))
        compressed[9] = 255  # Stable gzip metadata across Windows/Linux.
        encoded = base64.b64encode(compressed)
        (output/"runtime.json.gz.b64").write_bytes(encoded)
        credit_bytes = jsonbytes(credits)
        (output/"manifest.json").write_bytes(jsonbytes({"schema":1,"species":151,
             "source":report["source"],"normalDataSha256":datahash,
             "payloadSha256":sha(encoded),"decodedSha256":sha(raw),"bytes":len(encoded),
             "reportSha256":sha(report_bytes),"creditsSha256":sha(credit_bytes)}))
        (output/"credits.json").write_bytes(credit_bytes)
    print("SHINY_PMD_SUMMARY", json.dumps({k:v for k,v in report.items() if k!="rows"},ensure_ascii=False))
    return len(forms) == 151


def main():
    p=argparse.ArgumentParser()
    p.add_argument("--sparse-paths",action="store_true")
    p.add_argument("--source",type=Path)
    p.add_argument("--output",type=Path,default=ROOT/"test-results/shiny-pmd-parity")
    p.add_argument("--strict",action="store_true")
    args=p.parse_args()
    if args.sparse_paths:
        print("/LICENSE.md\n/README.md\n/credit_names.txt")
        for i in range(1,152):
            print("/sprite/%04d/" % i)
            print("/portrait/%04d/Normal.png" % i)
            print("/portrait/%04d/credits.txt" % i)
            print("/portrait/%04d/0000/0001/" % i)
        return
    if not args.source:
        p.error("--source required")
    ok=inspect(args.source.resolve(),args.output)
    if args.strict and not ok:
        raise SystemExit("Not all Kanto Shiny frames match the existing normal animation layout; inspect report.json")

if __name__=="__main__":
    main()
