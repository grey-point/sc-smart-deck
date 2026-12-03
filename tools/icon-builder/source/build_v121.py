#!/usr/bin/env python3
"""Build SC Icon Studio v1.2.1 locally from the owner's original icon ZIP.

No font is bundled.  The original ZIP remains outside GitHub and is never uploaded.

Example from repository root:
  python tools/icon-builder/source/build_v121.py \
    --archive "/path/to/Star Citizen Icons.zip" \
    --out /path/to/output
"""
import argparse
import base64
import collections
import json
from pathlib import Path
import re
import zipfile

P = Path(__file__).resolve().parent
ROOT = P.parent


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--archive', type=Path, required=True, help='Original Star Citizen Icons.zip')
    parser.add_argument('--out', type=Path, default=Path.cwd(), help='Where to write the HTML files')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    # The last version of the builder in this repo has the original featured assets
    # and full filename index embedded.  It is the source manifest, not the output.
    baseline = (ROOT / 'index.html').read_text(encoding='utf-8')
    result = re.search(r'const EMBEDDED=(.*?);\s*const FILE_INDEX=(.*?);\s*</script>', baseline, re.S)
    if not result:
        raise ValueError('Builder index.html does not contain a valid embedded asset catalog')
    assets = json.loads(result.group(1))
    index = json.loads(result.group(2))
    if len(index) != 5205:
        raise ValueError(f'Expected 5,205 original filenames; found {len(index)}')
    mask_path = P / 'stripe-mask.png'
    mask = base64.b64encode(mask_path.read_bytes()).decode('ascii')
    assets['background_stripes'] = {'full': 'data:image/png;base64,' + mask}

    palette = {'white', 'blue', 'green', 'red', 'orange', 'yellow', 'purple'}
    def canonical(path):
        return '/'.join(part for i, part in enumerate(path.split('/')) if i < 2 or part.lower() not in palette).lower()
    def color(path):
        return next((v.lower() for v in path.split('/')[1:] if v.lower() in palette), 'other')

    groups = collections.defaultdict(list)
    for p in index:
        groups[canonical(p)].append(p)
    chosen = []
    for paths in groups.values():
        white = next((p for p in paths if color(p) == 'white'), None)
        neutral = next((p for p in paths if color(p) == 'other'), None)
        chosen.append(white or neutral or paths[0])
    if len(chosen) != 823:
        raise ValueError(f'Expected 823 canonical images; found {len(chosen)}')

    template = (P / 'template.html').read_text(encoding='utf-8')
    script = (P / 'app.js').read_text(encoding='utf-8')
    base = (template.replace('__EMBEDDED_ASSETS__', json.dumps(assets, separators=(',', ':')))
                    .replace('__ICON_CATALOG__', json.dumps(index, separators=(',', ':')))
                    .replace('__APP_JS__', script))
    if '__APP_JS__' in base:
        raise ValueError('Failed to assemble app source')

    with zipfile.ZipFile(args.archive) as source:
        pngs = [p for p in source.namelist() if p.lower().endswith('.png')]
        if len(pngs) != 5205:
            raise ValueError(f'Expected 5,205 original PNGs; found {len(pngs)}')
        import io
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as white:
            for p in chosen:
                white.writestr(p, source.read(p))
        compact = base64.b64encode(buf.getvalue()).decode('ascii')
        full = base64.b64encode(args.archive.read_bytes()).decode('ascii')

    filenames = [
        ('SC-Smart-Deck-Icon-Studio-v1.2.1.html', 'embeddedWhiteArchive', compact),
        ('SC-Smart-Deck-Icon-Studio-v1.2.1-Full-Library.html', 'embeddedOriginalArchive', full),
    ]
    for filename, tag, data in filenames:
        body = base.replace('</body></html>',
                            f'<script id="{tag}" type="application/octet-stream">{data}</script></body></html>')
        body = body.replace('v1.2</div>', 'v1.2.1</div>')
        (args.out / filename).write_text(body, encoding='utf-8')
        print(f'{filename}: {len(body):,} characters')
    print('Complete: 823 unique white-image source previews, 5,205 original files indexed.')


if __name__ == '__main__':
    main()