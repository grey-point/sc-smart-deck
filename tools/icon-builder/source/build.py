#!/usr/bin/env python3
"""Rebuild the lightweight, offline Icon Studio HTML without font files.

Run inside the cloned private repository:
  python tools/icon-builder/source/build.py
Optional local full-library edition:
  python tools/icon-builder/source/build.py --archive "Star Citizen Icons.zip" --full-output "Icon-Studio-Full.html"
"""
from pathlib import Path
import re, json, argparse, base64
HERE=Path(__file__).resolve().parent
BUILDER=HERE.parent
TEMPLATE=HERE/'template.html'
APP=HERE/'app.js'
MASKS=HERE/'masks.json'
INDEX=BUILDER/'index.html'

def build(archive=None,full_output=None):
    old=INDEX.read_text(encoding='utf-8')
    match=re.search(r'const EMBEDDED=(.*?);\s*const FILE_INDEX=(.*?);\s*</script>',old,re.S)
    if not match:raise ValueError('Cannot find embedded asset index in current index.html')
    embedded=json.loads(match.group(1))
    index=json.loads(match.group(2))
    for name,data in json.loads(MASKS.read_text(encoding='utf-8')).items():
        embedded[name]={'full':data}
    html=(TEMPLATE.read_text(encoding='utf-8')
      .replace('__EMBEDDED_ASSETS__',json.dumps(embedded,separators=(',',':')))
      .replace('__ICON_CATALOG__',json.dumps(index,separators=(',',':')))
      .replace('__APP_JS__',APP.read_text(encoding='utf-8')))
    INDEX.write_text(html,encoding='utf-8')
    print(f'Rebuilt lightweight builder ({len(index)} originals indexed, {len(html)} chars)')
    if archive:
        if not full_output:raise ValueError('Provide --full-output for owner-only full library; do not commit the result to GitHub')
        p=Path(archive)
        bytestr=base64.b64encode(p.read_bytes()).decode()
        full=html.replace('</body></html>',f'<script id="embeddedOriginalArchive" type="application/octet-stream">{bytestr}</script></body></html>')
        Path(full_output).write_text(full,encoding='utf-8')
        print(f'Created local full-library edition: {full_output}')
if __name__=='__main__':
  parser=argparse.ArgumentParser()
  parser.add_argument('--archive',type=Path)
  parser.add_argument('--full-output',type=Path)
  args=parser.parse_args()
  build(args.archive,args.full_output)