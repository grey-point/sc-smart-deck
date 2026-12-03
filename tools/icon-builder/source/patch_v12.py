from pathlib import Path
from PIL import Image
import numpy as np,json,re,zipfile,io,base64
P=Path('/mnt/data/sc-icon-studio-v12')
APP=Path('/mnt/data/sc-icon-studio-v11/app.v11.js').read_text()
TMPL=Path('/mnt/data/sc-icon-studio-v11/template.v11.html').read_text()

def replace(src,old,new,label):
 n=src.count(old)
 if n!=1: raise ValueError(f'{label}: expected 1 occurrence, got {n}')
 return src.replace(old,new)

# create exact source-derived red stripe mask from provided Warning Tile.png
im=Image.open('/mnt/data/Warning Tile.png').convert('RGBA')
assert im.size==(288,288)
a=np.asarray(im).astype(np.float32)
# filter red even on antialiased edge, while preserving exact source silhouette
alpha=np.clip(a[:,:,0]-np.maximum(a[:,:,1],a[:,:,2]),0,255).astype('uint8')
out=np.zeros((288,288,4),dtype=np.uint8);out[:,:,:3]=255;out[:,:,3]=alpha
Image.fromarray(out,'RGBA').save(P/'stripe-mask.png',optimize=True)
# ui template updates
TMPL=replace(TMPL,'<option value="illuminated">Illuminated · original charcoal panel</option></select>', '<option value="illuminated">Illuminated · original charcoal panel</option><option value="striped">Striped · original warning tile</option></select><div class="field hidden" id="stripeColorPanel" style="margin-top:9px"><label for="stripeColor">Stripe color (black alternates)</label><div class="customColor"><input type="color" id="stripeColor" value="#FE0000" aria-label="Color of stripes"><span id="stripeColorText">#FE0000</span></div></div>', 'background select')
TMPL=replace(TMPL,'<p class="hint">Illuminated fills only the rounded central panel with original', '<p class="hint">Striped uses the full original warning-tile diagonal geometry, recolored independently of borders and interior.  Illuminated fills only the rounded central panel with original','background hint')
TMPL=replace(TMPL,'<div class="swatches" id="borderColors"></div><div class="customColor">','<div class="swatches" id="borderColors"></div><div class="customColor">','border current (sanity)') if False else TMPL
for kind in ['border','interior']:
 start=f'<div class="swatches" id="{kind}Colors"></div><div class="customColor">'
 replacement=f'<div class="swatches" id="{kind}Colors"></div><div class="customColor">'
 # insert AFTER custom color area (id corresponding text span)
 pattern=f'<span id="{kind}ColorText"></span></div>'
 insert=f'''<span id="{kind}ColorText"></span></div><div class="paletteTools"><button class="btn mini" type="button" id="{kind}AddColor" title="Add the current custom color to this palette">+ Save swatch</button><button class="btn mini" type="button" id="{kind}EditPalette" title="Remove individual swatches">Edit colors</button><button class="btn mini" type="button" id="{kind}ResetPalette" title="Restore the seven original colors">Reset defaults</button></div><div class="hint paletteHint" id="{kind}PaletteHint"></div>'''
 TMPL=replace(TMPL,pattern,insert,f'{kind} palette UI')
# place CSS before closing head
CSS='''<style>
.paletteTools{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0 0}.paletteTools .btn{font-size:11px;padding:6px 9px;min-height:29px}.paletteHint{font-size:11px;min-height:18px;margin-top:6px}.swatch.editing{position:relative;outline:1px solid #c87575!important}.swatch.editing:after{content:'×';position:absolute;right:-5px;top:-7px;background:#8e232b;border-radius:50%;color:white;width:14px;height:14px;font-size:12px;line-height:13px;text-align:center;border:1px solid #ee8690}.swatch.editing:hover{outline:2px solid #fd7c82!important}
</style>'''
TMPL=replace(TMPL,'</head>',CSS+'\n</head>','extra css')
TMPL=replace(TMPL,'v1.1</div>', 'v1.2</div>', 'app subtitle')

# modify JS
APP=replace(APP,"const DEFAULT = {version:3,backgroundTreatment:'black'","const DEFAULT = {version:3,stripeColor:'#FE0000',backgroundTreatment:'black'",'default stripe')
old="let history=[],future=[],activeTab='design',zip=null,fontFaceName=null"
new="""const DEFAULT_SWATCHES=Object.values(COLORS);
function loadSwatchPalette(type){const raw=safeJSON(storage.getItem('sc-studio-palette-'+type+'-v1'),null);return Array.isArray(raw)?[...new Set(raw.map(x=>String(x).toUpperCase()).filter(isHex))].slice(0,32):[...DEFAULT_SWATCHES]}
const swatchPalettes={border:loadSwatchPalette('border'),interior:loadSwatchPalette('interior')};
const swatchEditing={border:false,interior:false};
function storeSwatches(type){storage.setItem('sc-studio-palette-'+type+'-v1',JSON.stringify(swatchPalettes[type]))}
let history=[],future=[],activeTab='design',zip=null,fontFaceName=null"""
APP=replace(APP,old,new,'swatch state')
old="""function displayColorButtons(type){let el=$(type+'Colors');el.replaceChildren();for(const [key,value] of Object.entries(COLORS)){
 const b=document.createElement('button');b.className='swatch';b.type='button';b.title=key;b.setAttribute('aria-label',key+' '+type+' color');b.dataset.color=value;b.style.setProperty('--c',value);b.onclick=()=>change(type+'Color',value);el.append(b);
 }}
for(const type of ['border','interior'])displayColorButtons(type);"""
new="""function displayColorButtons(type){const el=$(type+'Colors');el.replaceChildren();for(const value of swatchPalettes[type]){
 const label=Object.entries(COLORS).find(([,v])=>v===value)?.[0]||value;
 const b=document.createElement('button');b.className='swatch'+(swatchEditing[type]?' editing':'');b.type='button';b.title=swatchEditing[type]?'Remove '+label+' from '+type+' presets':'Select '+label;b.setAttribute('aria-label',b.title);b.dataset.color=value;b.style.setProperty('--c',value);
 b.onclick=()=>{if(swatchEditing[type]){swatchPalettes[type]=swatchPalettes[type].filter(x=>x!==value);storeSwatches(type);displayColorButtons(type);updateSwatchSelection(type);toast(label+' removed from '+type+' palette.');}else change(type+'Color',value)};
 el.append(b);
 }
 updateSwatchSelection(type);
}
function updateSwatchSelection(type){for(const b of $(type+'Colors').children)b.classList.toggle('selected',b.dataset.color.toUpperCase()===hex(m[type+'Color']));
 const edit=$(type+'EditPalette');if(edit)edit.textContent=swatchEditing[type]?'Done removing':'Edit colors';
 const hint=$(type+'PaletteHint');if(hint)hint.textContent=swatchEditing[type]?'Click a swatch to remove it.  The current icon color will not change.':swatchPalettes[type].length+' saved colors · custom colors are always available.';
}
for(const type of ['border','interior']){
 displayColorButtons(type);
 $(type+'AddColor').onclick=()=>{const v=$(type+'Color').value.toUpperCase();if(swatchPalettes[type].includes(v)){toast('That color is already saved.');return}if(swatchPalettes[type].length>=32){toast('Maximum 32 saved colors per palette.');return}swatchPalettes[type].push(v);storeSwatches(type);displayColorButtons(type);toast(v+' saved to '+type+' palette.');};
 $(type+'EditPalette').onclick=()=>{swatchEditing[type]=!swatchEditing[type];displayColorButtons(type);};
 $(type+'ResetPalette').onclick=()=>{swatchPalettes[type]=[...DEFAULT_SWATCHES];swatchEditing[type]=false;storeSwatches(type);displayColorButtons(type);toast(type+' swatches reset to original seven.');};
}"""
APP=replace(APP,old,new,'palette renderer')
old=""" $('autoFit').checked=false;$('uppercase').checked=m.uppercase; $('backgroundTreatment').value=m.backgroundTreatment; $('borderLayout').value=m.borderLayout;"""
new=""" $('autoFit').checked=false;$('uppercase').checked=m.uppercase; $('backgroundTreatment').value=m.backgroundTreatment; $('stripeColorPanel').classList.toggle('hidden',m.backgroundTreatment!=='striped');$('stripeColor').value=hex(m.stripeColor,'#FE0000');$('stripeColorText').textContent=hex(m.stripeColor,'#FE0000'); $('borderLayout').value=m.borderLayout;"""
APP=replace(APP,old,new,'control stripe')
old="""  for(const b of $(type+'Colors').children)b.classList.toggle('selected',b.dataset.color.toLowerCase()===hex(m[type+'Color']).toLowerCase());"""
APP=replace(APP,old,"  updateSwatchSelection(type);",'control swatches')
APP=replace(APP,"$('backgroundTreatment').onchange=e=>change('backgroundTreatment',e.target.value);", "$('backgroundTreatment').onchange=e=>change('backgroundTreatment',e.target.value);$('stripeColor').oninput=e=>change('stripeColor',e.target.value.toUpperCase());",'stripe binding')
old=""" if(model.backgroundTreatment==='illuminated'){
  const pan=artImages.get('illum_panel.full');"""
new=""" if(model.backgroundTreatment==='striped'){
  const stripes=artImages.get('background_stripes.full');const layer=tint(stripes,model.stripeColor||'#FE0000');if(layer)g.drawImage(layer,0,0);
 }
 if(model.backgroundTreatment==='illuminated'){
  const pan=artImages.get('illum_panel.full');"""
APP=replace(APP,old,new,'draw stripe')
old="""  $('libSummary').textContent=`${libResults.length.toLocaleString()} unique white artworks · ${loadedZip?'image previews ready':'load ZIP for full previews'}`;"""
new="""  $('libSummary').textContent=`${libResults.length.toLocaleString()} unique white artworks · ${loadedZip?'all images ready to edit':'original archive required for full previews'}`;"""
if old not in APP:
 old=old.lstrip('  ');new=new.lstrip('  ')
APP=replace(APP,old,new,'gallery summary')
APP=replace(APP,"preview.textContent=loadedZip?'Loading…':'ZIP'","preview.textContent=loadedZip?'Loading…':'Import ZIP'",'gallery placeholder')
APP=replace(APP,"d.borderColor=hex(d.borderColor);d.interiorColor=hex(d.interiorColor);","d.borderColor=hex(d.borderColor);d.interiorColor=hex(d.interiorColor);d.stripeColor=hex(d.stripeColor,'#FE0000');",'model stripe normalize')
APP=replace(APP,"'backgroundTreatment','pairArt','pairLabel','pairGap'", "'backgroundTreatment','stripeColor','pairArt','pairLabel','pairGap'",'model allow')
APP=replace(APP,"if(!['black','illuminated'].includes(d.backgroundTreatment))d.backgroundTreatment='black';", "if(!['black','illuminated','striped'].includes(d.backgroundTreatment))d.backgroundTreatment='black';",'background enum')
APP=replace(APP,"backgroundTreatment:src.background?.treatment||'black',pairArt", "backgroundTreatment:src.background?.treatment||'black',stripeColor:src.background?.stripeColor||'#FE0000',pairArt",'import stripe')
APP=replace(APP,"background:{treatment:m.backgroundTreatment}","background:{treatment:m.backgroundTreatment,stripeColor:m.stripeColor}",'export stripe')
# Source ZIP bootstrap selects 5205 variant archive when provided, otherwise embedded white-only subset
old=""" const inline=$('embeddedOriginalArchive');
 if(inline){try{
  $('archiveStatus').textContent='Loading bundled original library…';
  // The full-library edition contains the user's own source ZIP in base64.
  const raw=atob(inline.textContent.trim());const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  inline.remove(); zip=new ZipSource(bytes.buffer);loadedZip=true;
  const count=[...zip.files.keys()].filter(k=>k.toLowerCase().endsWith('.png')).length;
  $('archiveStatus').textContent=`${gallery.length.toLocaleString()} distinct white artworks, indexed from ${count.toLocaleString()} original PNGs.`;
  $('libraryBadge').textContent=`${gallery.length.toLocaleString()} unique artworks`;
  updateLibrary();if(m.artwork.startsWith('archive:'))await ensureArtLoaded(m.artwork);
  return;
 }catch(e){console.warn('Embedded archive unavailable',e);toast('Full library could not initialize: '+e.message)}}"""
new=""" const fullArchive=$('embeddedOriginalArchive');
 const inline=fullArchive||$('embeddedWhiteArchive');
 if(inline){try{
  $('archiveStatus').textContent='Loading the bundled white artwork library…';
  const raw=atob(inline.textContent.trim());const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  inline.remove();zip=new ZipSource(bytes.buffer);loadedZip=true;
  const count=[...zip.files.keys()].filter(k=>k.toLowerCase().endsWith('.png')).length;
  $('archiveStatus').textContent=fullArchive?`${gallery.length.toLocaleString()} unique white artworks ready from ${count.toLocaleString()} original color variants.`:`${gallery.length.toLocaleString()} unique white artworks ready, no extra ZIP required.  Load the complete source ZIP only if you need another color variant.`;
  $('libraryBadge').textContent=`${gallery.length.toLocaleString()} editable originals`;
  updateLibrary();if(m.artwork.startsWith('archive:'))await ensureArtLoaded(m.artwork);
  return;
 }catch(e){console.error('Bundled library failed',e);$('archiveStatus').textContent='Bundled artwork failed to load: '+e.message+'.  You can still import the original ZIP.';toast('Library error: '+e.message)}}"""
APP=replace(APP,old,new,'library bootstrap')
# output
(P/'app.v12.js').write_text(APP)
(P/'template.v12.html').write_text(TMPL)
print('Patched app',len(APP),'template',len(TMPL),'mask',len((P/'stripe-mask.png').read_bytes()))