from pathlib import Path
from base64 import b64encode
import io,json,re,zipfile,collections
P=Path('/mnt/data/sc-icon-studio-v12');D=Path('/mnt/data');base=(D/'SC-Smart-Deck-Icon-Studio-v1.1.html').read_text(encoding='utf-8')
r=re.search(r'const EMBEDDED=(.*?);\s*const FILE_INDEX=(.*?);\s*</script>',base,re.S)
assert r
assets=json.loads(r.group(1));index=json.loads(r.group(2))
mask=b64encode((P/'stripe-mask.png').read_bytes()).decode();assets['background_stripes']={'full':'data:image/png;base64,'+mask}
# original white source, otherwise the neutral or first original variant (the same precedence as app gallery)
colors={'white','blue','green','red','orange','yellow','purple'}
def canonical(p):return '/'.join(v for i,v in enumerate(p.split('/')) if i<2 or v.lower() not in colors).lower()
def shade(p):
 parts=p.split('/')[1:]
 for v in parts:
  if v.lower() in colors:return v.lower()
 return 'other'
groups=collections.defaultdict(list)
for p in index:groups[canonical(p)].append(p)
selected=[]
for paths in groups.values():
 white=next((p for p in paths if shade(p)=='white'),None)
 neutral=next((p for p in paths if shade(p)=='other'),None)
 selected.append(white or neutral or paths[0])
assert len(index)==5205 and len(selected)==823
# White gallery with all 823 exact picked sources, never a thumbnail-only or index-only placeholder.
with zipfile.ZipFile(D/'Star Citizen Icons.zip') as source:
 with zipfile.ZipFile(P/'SC-White-Artwork-Source.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for src in selected:z.writestr(src,source.read(src))
 # also confirm absent incorrect duplicate/case mappings
 assert all(p in source.namelist() for p in selected)
white_archive=b64encode((P/'SC-White-Artwork-Source.zip').read_bytes()).decode()
template=(P/'template.v12.1.html').read_text(encoding='utf-8');script=(P/'app.v12.1.js').read_text(encoding='utf-8')
body=(template.replace('__EMBEDDED_ASSETS__',json.dumps(assets,separators=(',',':'))).replace('__ICON_CATALOG__',json.dumps(index,separators=(',',':'))).replace('__APP_JS__',script))
assert '__APP_JS__' not in body
whitetag=f'<script id="embeddedWhiteArchive" type="application/octet-stream">{white_archive}</script>'
white=body.replace('</body></html>',whitetag+'</body></html>')
(D/'SC-Smart-Deck-Icon-Studio-v1.2.1.html').write_text(white,encoding='utf-8')
fullbytes=b64encode((D/'Star Citizen Icons.zip').read_bytes()).decode()
full=body.replace('</body></html>',f'<script id="embeddedOriginalArchive" type="application/octet-stream">{fullbytes}</script></body></html>')
(D/'SC-Smart-Deck-Icon-Studio-v1.2.1-Full-Library.html').write_text(full,encoding='utf-8')
(P/'SC-White-Artwork-Source.zip').stat()
print('bytes: white compact',len(white),'full',len(full),'zip-white',len(white_archive)*3//4,'823 source artwork',len(selected))