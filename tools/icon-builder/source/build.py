import json,re,zipfile,base64,io
import numpy as np
from PIL import Image
from pathlib import Path
src=Path('/mnt/data/SC-Smart-Deck-Icon-Builder-v0.2.html').read_text()
m=re.search(r'const ASSETS=(\{.*?\});\s*const COLORS=',src,re.S)
assert m, 'Could not extract original assets'
assets=json.loads(m.group(1))
def infer_cut(image):
    from PIL import Image
    ar=np.asarray(image.convert('RGBA').getchannel('A'))
    count=(ar>15).sum(axis=1)
    runs=[]; start=None
    for y in range(18,255):
        if count[y]>3 and start is None: start=y
        if start is not None and (count[y]<=3 or y==254):
            if y-start>=5:runs.append((start,y))
            start=None
    return max(60,min(225,runs[1][0]-6)) if len(runs)>1 else 170
for k,asset in assets.items():
    if k.startswith('border_'):continue
    png=base64.b64decode(asset['full'].split(',',1)[1])
    asset['suggestedCut']=infer_cut(Image.open(io.BytesIO(png)))
print('auto glyph cutoffs:',[(k,v.get('suggestedCut')) for k,v in assets.items() if 'suggestedCut' in v])
with zipfile.ZipFile('/mnt/data/Star Citizen Icons.zip') as z:
    paths=sorted(x for x in z.namelist() if x.lower().endswith('.png'))
assert len(paths)==5205,len(paths)
template=Path('/mnt/data/sc-icon-studio-v1/app.template.html').read_text()
js=Path('/mnt/data/sc-icon-studio-v1/app.js').read_text()
html=template.replace('__EMBEDDED_ASSETS__',json.dumps(assets,separators=(',',':'),ensure_ascii=False)).replace('__ICON_CATALOG__',json.dumps(paths,separators=(',',':'),ensure_ascii=False)).replace('__APP_JS__',js)
out=Path('/mnt/data/SC-Smart-Deck-Icon-Studio-v1.0.html');out.write_text(html,encoding='utf-8')
Path('/mnt/data/sc-icon-studio-v1/index.html').write_text(html,encoding='utf-8')
print('HTML size',len(html),'assets',len(assets),'library',len(paths),'output',out)