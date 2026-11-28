#!/usr/bin/env python3
"""Rebuild the standalone Button Studio from its GitHub source, offline.
No network dependency and no changes to installed Stream Deck profiles."""
from pathlib import Path
import base64, gzip

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / 'release'
OUT.mkdir(parents=True, exist_ok=True)
font = (ROOT / 'UAV-OSD-Sans-Mono.ttf').read_bytes()
assert font[:4] in (b'\x00\x01\x00\x00', b'true', b'OTTO')

def source_text(name):
    plain = ROOT / name
    if plain.exists():
        return plain.read_text(encoding='utf-8')
    chunks = sorted((ROOT / 'data-parts').glob(name + '.gz.b64.*'))
    if not chunks:
        raise FileNotFoundError(f'Missing source data: {name}')
    encoded = ''.join(p.read_text(encoding='ascii') for p in chunks)
    return gzip.decompress(base64.b64decode(encoded, validate=True)).decode('utf-8')

def prepared_plugin_data():
    import hashlib, io, json, sys, zipfile
    sys.path.insert(0, str(ROOT.parent / 'bridge'))
    from apply_button_studio import prepared_runtime
    from auto_pages_profile import browser_profile_template
    original = (ROOT.parent.parent / 'recovery' / 'SC-Smart-Deck-v0.2.43-LIVE.zip').read_bytes()
    assert hashlib.sha256(original).hexdigest() == '64dacfa9af69b813c7182a8583914da843bc8a89acb683d62dba627df33dd21c'
    with zipfile.ZipFile(io.BytesIO(original)) as outer:
        with zipfile.ZipFile(io.BytesIO(outer.read('com.jbj.sc-smart-deck.streamDeckPlugin'))) as old:
            additions = prepared_runtime(old)
            entries = {name: old.read(name) for name in old.namelist()}
            entries.update(additions)
            return json.dumps({'format':'SC-STUDIO-PREPARED-RUNTIME','version':'0.2.43.6','profile':browser_profile_template(old),'files':[[name,base64.b64encode(data).decode('ascii')] for name,data in sorted(entries.items())]},separators=(',',':'))

html = source_text('index.template.html')
replacements = {
    '__CSS__': source_text('style.css'),
    '__SCRIPT__': source_text('numeric-compositor.js') + '\n' + source_text('browser-generator.js') + '\n' + source_text('app.js'),
    '__PLUGIN_BASE__': prepared_plugin_data(),
    '__APPROVED_DEFAULTS__': source_text('approved-defaults.json').replace('<', '\\u003c'),
    '__CATALOG__': source_text('catalog.json'),
    '__DEPLOYMENT__': source_text('deployment.json'),
    '__DEPLOYMENT_ARTWORK__': source_text('deployment-artwork.json'),
    '__R5_AUDIT__': source_text('r5-audit.json'),
    '__MANIFEST__': source_text('artwork-manifest.json'),
    '__ASSETS__': source_text('assets.json'),
    '__FONT__': base64.b64encode(font).decode('ascii'),
}
for placeholder, body in replacements.items():
    assert placeholder in html, placeholder
    html = html.replace(placeholder, body)
assert not any(p in html for p in replacements)
output = OUT / 'index.html'
output.write_text(html, encoding='utf-8')
print(f'Built {output} ({output.stat().st_size:,} bytes)')
