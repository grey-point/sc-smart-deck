#!/usr/bin/env python3
"""Deterministic SC Smart Deck packaging; no icon rendering or mutation."""
import argparse, hashlib, io, json, pathlib, re, subprocess, tempfile, zipfile
ROOT = pathlib.Path(__file__).resolve().parents[1]
PLUGIN = "com.jbj.sc-smart-deck.sdPlugin"
UUID = "com.jbj.sc-smart-deck"
def archive(entries):
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name, data in sorted(entries.items()):
            i = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            i.compress_type = zipfile.ZIP_DEFLATED
            i.external_attr = 0o100644 << 16
            z.writestr(i, data, compresslevel=9)
    return out.getvalue()
def collect(folder):
    files = {}
    for p in sorted(folder.rglob("*")):
        if p.is_symlink(): raise ValueError("Symlinks are not permitted: " + str(p))
        if p.is_file(): files[p.relative_to(folder).as_posix()] = p.read_bytes()
    return files
def validate(folder, files):
    m = json.loads(files["manifest.json"])
    if m["UUID"] != UUID or not re.fullmatch(r"\d+\.\d+\.\d+\.\d+", m["Version"]):
        raise ValueError("Invalid plugin identity/version")
    if m["Nodejs"]["Version"] != "24": raise ValueError("Unexpected Node runtime")
    required = [m["CodePath"], "package.json"]
    for a in m["Actions"]:
        required += [a["PropertyInspectorPath"], a["Icon"]+".png"]
        required += [s["Image"]+".png" for s in a["States"]]
        if not a["UUID"].startswith(UUID+"."): raise ValueError("Action UUID mismatch")
    required += [m["Icon"]+".png",m["CategoryIcon"]+".png"]
    required += [p["Name"]+".streamDeckProfile" for p in m.get("Profiles",[])]
    missing = sorted(set(required)-files.keys())
    if missing: raise ValueError("Missing manifest references: "+", ".join(missing))
    for name,data in files.items():
        if name.endswith(".png") and not data.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError("Invalid PNG: "+name)
        if name.endswith(".js"):
            subprocess.run(["node","--check",str(folder/name)],check=True)
        if name.endswith(".streamDeckProfile"):
            with zipfile.ZipFile(io.BytesIO(data)) as profile:
                if profile.testzip(): raise ValueError("Corrupt profile: "+name)
    return m
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--source",type=pathlib.Path,default=ROOT/PLUGIN)
    parser.add_argument("--out",type=pathlib.Path,default=ROOT/"dist")
    args=parser.parse_args()
    files=collect(args.source)
    m=validate(args.source,files)
    version=".".join(m["Version"].split(".")[:3])
    inner=archive({PLUGIN+"/"+n:b for n,b in files.items()})
    outer=archive({UUID+".streamDeckPlugin":inner})
    args.out.mkdir(parents=True,exist_ok=True)
    dest=args.out/("SC-Smart-Deck-v"+version+"-LIVE.zip")
    dest.write_bytes(outer)
    (args.out/(dest.name+".sha256")).write_text(hashlib.sha256(outer).hexdigest()+"  "+dest.name+"\n")
    with zipfile.ZipFile(io.BytesIO(inner)) as z:
        assert z.testzip() is None
        assert all(z.read(PLUGIN+"/"+n)==b for n,b in files.items())
    print(f"Validated {len(files)} files; {sum(n.endswith('.png') for n in files)} PNGs; {dest}")
if __name__=="__main__": main()
