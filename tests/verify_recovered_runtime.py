#!/usr/bin/env python3
"""Recovery-only byte integrity check; never mutate the runtime."""
from pathlib import Path
import hashlib, io, zipfile
root=Path(__file__).resolve().parents[1]
archive=root/'recovery/SC-Smart-Deck-v0.2.43-LIVE.zip'
raw=archive.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='64dacfa9af69b813c7182a8583914da843bc8a89acb683d62dba627df33dd21c'
with zipfile.ZipFile(io.BytesIO(raw)) as outer:
    assert outer.testzip() is None
    with zipfile.ZipFile(io.BytesIO(outer.read('com.jbj.sc-smart-deck.streamDeckPlugin'))) as inner:
        assert inner.testzip() is None
        expected={i.filename:inner.read(i) for i in inner.infolist() if not i.is_dir()}
plugin=root/'com.jbj.sc-smart-deck.sdPlugin'
actual={p.relative_to(root).as_posix():p.read_bytes() for p in plugin.rglob('*') if p.is_file()}
assert len(expected)==233
assert expected.keys()==actual.keys(), 'Plugin tree paths drifted from archived baseline'
different=[p for p in expected if actual[p]!=expected[p]]
assert not different, f'Runtime bytes drifted: {different}'
print('233/233 runtime files byte-identical to original installer.')
