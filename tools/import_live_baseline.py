#!/usr/bin/env python3
"""Import the exact v0.2.43 installer into an isolated checkout."""
import argparse, hashlib, io, json, pathlib, shutil, tempfile, zipfile
from package_live import ROOT, PLUGIN, validate, collect
EXPECTED = "64dacfa9af69b813c7182a8583914da843bc8a89acb683d62dba627df33dd21c"
def main():
    p=argparse.ArgumentParser()
    p.add_argument("installer",type=pathlib.Path)
    p.add_argument("--replace",action="store_true",help="Replace tracked plugin tree in this checkout")
    a=p.parse_args()
    raw=a.installer.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=EXPECTED: raise ValueError("Not the verified v0.2.43 baseline")
    target=ROOT/PLUGIN
    if target.exists() and not a.replace: raise ValueError("Use --replace only in the migration checkout")
    with tempfile.TemporaryDirectory(dir=ROOT) as td:
        stage=pathlib.Path(td)/PLUGIN
        with zipfile.ZipFile(io.BytesIO(raw)) as outer:
            inner=outer.read("com.jbj.sc-smart-deck.streamDeckPlugin")
        with zipfile.ZipFile(io.BytesIO(inner)) as z:
            if z.testzip(): raise ValueError("Corrupt installer")
            for info in z.infolist():
                if info.is_dir(): continue
                parts=pathlib.PurePosixPath(info.filename).parts
                if not parts or parts[0]!=PLUGIN or len(parts)<2 or ".." in parts or "\\" in info.filename:
                    raise ValueError("Unexpected archive path")
                dest=stage.joinpath(*parts[1:])
                dest.parent.mkdir(parents=True,exist_ok=True)
                dest.write_bytes(z.read(info))
        files=collect(stage)
        m=validate(stage,files)
        assert m["Version"]=="0.2.43.0" and len(files)==233
        if target.exists(): shutil.rmtree(target)
        stage.rename(target)
    print("Imported 233 byte-identical files; review git diff and commit.")
if __name__=="__main__": main()
