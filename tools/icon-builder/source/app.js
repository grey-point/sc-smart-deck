
(() => {
'use strict';
const $ = id => document.getElementById(id);
const COLORS = Object.freeze({white:'#FFFFFF',blue:'#009EE2',green:'#00FE00',red:'#FE0000',orange:'#FE7E00',yellow:'#FEFE00',purple:'#FE00FE'});
const PALETTE_DIRS=new Set(['white','blue','green','red','orange','yellow','purple']);
const DEFAULT = {version:3,stripeColor:'#FE0000',backgroundTreatment:'black',borderLayout:'standalone',pairArt:'',pairLabel:'',pairGap:12,role:'current',artwork:'power',borderStyle:'thick',borderColor:'#FFFFFF',interiorColor:'#00FE00',composition:'original',label:'POWER',font:'uav',size:34,autoFit:false,uppercase:true,spacing:0,textY:220,lineSpacing:1.12,glyphScale:100,symbolCut:176,glyphX:0,glyphY:0};
const PRESETS = {
 power:{artwork:'power',borderStyle:'thick',borderColor:'#FFFFFF',interiorColor:'#00FE00',composition:'original',label:'POWER',role:'current'},
 wings:{artwork:'wings',borderStyle:'thin',borderColor:'#FFFFFF',interiorColor:'#FFFFFF',composition:'original',label:'WING TOGL',role:'action'},
 flight:{artwork:'flight_ready',borderStyle:'thin',borderColor:'#FFFFFF',interiorColor:'#00FE00',composition:'original',label:'FLIGHT READY',role:'current'},
 gear:{artwork:'landing_gear',borderStyle:'thin',borderColor:'#FFFFFF',interiorColor:'#FFFFFF',composition:'original',label:'LANDING GEAR',role:'current'},
 none:{artwork:'power',borderStyle:'none',borderColor:'#FFFFFF',interiorColor:'#FFFFFF',composition:'text',label:'YOUR TEXT',role:'action'}
};
const storage = {getItem(key){try{return window.localStorage.getItem(key)}catch{return null}},setItem(key,value){try{return window.localStorage.setItem(key,value)}catch{return null}}};
const safeJSON = (s,def)=>{if(s==null)return def;try{return JSON.parse(s)??def}catch{return def}};
const isHex = c => /^#[a-f\d]{6}$/i.test(c||'');
const hex = (v,fallback='#FFFFFF') => COLORS[v] || (isHex(v)?v.toUpperCase():fallback);
const clamp=(x,min,max)=>Math.min(max,Math.max(min,Number(x)||0));
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64)||'icon';
const uid = () => Math.random().toString(36).slice(2,11);
const deepCopy = v => JSON.parse(JSON.stringify(v));
const defaults=()=>deepCopy(DEFAULT);
let m = cleanModel({...defaults(),...safeJSON(storage.getItem('sc-studio-current-v1'),{})});
let saved = safeJSON(storage.getItem('sc-studio-recipes-v1'),[]);
let favorites = new Set(safeJSON(storage.getItem('sc-studio-favorites-v1'),[]));
let sets = safeJSON(storage.getItem('sc-studio-states-v1'),null)||{
 on:{border:'#FFFFFF',interior:'#00FE00',label:''},
 off:{border:'#FFFFFF',interior:'#FFFFFF',label:''},
 unknown:{border:'#FFFFFF',interior:'#FEFE00',label:''}
};
const DEFAULT_SWATCHES=Object.values(COLORS);
function loadSwatchPalette(type){const raw=safeJSON(storage.getItem('sc-studio-palette-'+type+'-v1'),null);return Array.isArray(raw)?[...new Set(raw.map(x=>String(x).toUpperCase()).filter(isHex))].slice(0,32):[...DEFAULT_SWATCHES]}
const swatchPalettes={border:loadSwatchPalette('border'),interior:loadSwatchPalette('interior')};
const swatchEditing={border:false,interior:false};
function storeSwatches(type){storage.setItem('sc-studio-palette-'+type+'-v1',JSON.stringify(swatchPalettes[type]))}
let history=[],future=[],activeTab='design',zip=null,fontFaceName=null,fontStatusText='Exact font is not loaded',loadedZip=false,selectedAssetInfo=null,libPage=0,libResults=[],libraryReq=0;
const PAGE=36;
const canvas=$('preview'),ctx=canvas.getContext('2d',{willReadFrequently:true});
const thumbctx=$('thumb').getContext('2d');
const builtins=Object.fromEntries(Object.entries(EMBEDDED).filter(([k])=>!k.startsWith('border_')));
const artImages=new Map();
const artInfo=new Map();
const thumbUrls=new Map(),thumbPending=new Map();
const pendingLoads=new Map();
const colorName = v => Object.entries(COLORS).find(([k,c])=>c.toLowerCase()===hex(v).toLowerCase())?.[0]||hex(v);
const artTitle = id => builtins[id]?.label || pathName(id?.replace(/^archive:/,'')||'') || 'Custom artwork';
const shortLabel = label => String(label||'').replace(/\s+/g,' ').trim();
function toast(message){const e=$('toast');e.textContent=message;e.classList.add('on');clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove('on'),3000)}
function pathName(p){return decodeURIComponent((p.split('/').pop()||'').replace(/\.png$/i,'')).replace(/[_.-]+/g,' ').replace(/\s+/g,' ').trim()}
function image(src){const i=new Image();i.src=src;i.onload=()=>render();return i}
for(const [name,o] of Object.entries(EMBEDDED)){
 if(o.full)artImages.set(name+'.full',image(o.full));
 if(o.symbol)artImages.set(name+'.symbol',image(o.symbol));
}
function displayColorButtons(type){const el=$(type+'Colors');el.replaceChildren();for(const value of swatchPalettes[type]){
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
}
function updateControls(){
 $('role').value=m.role;$('composition').value=m.composition;if(document.activeElement!==$('label'))$('label').value=m.label;$('fontSelect').value='uav';
 $('autoFit').checked=false;$('uppercase').checked=m.uppercase; $('backgroundTreatment').value=m.backgroundTreatment; $('stripeColorPanel').classList.toggle('hidden',m.backgroundTreatment!=='striped');$('stripeColor').value=hex(m.stripeColor,'#FE0000');$('stripeColorText').textContent=hex(m.stripeColor,'#FE0000'); $('borderLayout').value=m.borderLayout; $('fontSizeNumber').value=m.size; $('pairGap').value=m.pairGap; $('pairGapValue').textContent=m.pairGap+' px'; $('pairLabel').value=m.pairLabel||''; updateFontStatus();
 $('selectedArtwork').value=artTitle(m.artwork);$('preset').value='custom';
 for(const b of $('borderStyle').querySelectorAll('button'))b.classList.toggle('selected',b.dataset.value===m.borderStyle);
 for(const type of ['border','interior']){
  $(type+'Color').value=hex(m[type+'Color']);$(type+'ColorText').textContent=hex(m[type+'Color']);
  updateSwatchSelection(type);
 }
 for(const field of ['size','spacing','textY','lineSpacing','glyphScale','symbolCut','glyphX','glyphY']){
  $(field).value=m[field];$(field+'Readout').textContent=m[field]+(field==='size'?'px':field==='glyphScale'?'%':'');
 }
 const edit=['editable','text'].includes(m.composition),glyph=['editable','symbol'].includes(m.composition);
 $('editablePanel').classList.toggle('hidden',!edit);$('glyphPanel').classList.toggle('hidden',!glyph);
 const needsFont=['editable','text'].includes(m.composition)&&Boolean(m.label);
 const fontNotice=$('textRequired');
 fontNotice.hidden=!needsFont||!!fontFaceName;
 if(!fontNotice.hidden)fontNotice.innerHTML='Custom text is active, but the <strong>exact UAV OSD Sans Mono</strong> font is not loaded.  Choose your .ttf or .otf in the field below, or <a href="https://nicholaskruse.com/work/uavosd" target="_blank" rel="noopener noreferrer">get the original font from its designer</a>.  Text rendering and PNG export are unavailable until the correct font is loaded.';
 $('customTextHint').textContent=m.composition==='original'?'Typing here switches to Symbol + editable text; the original lettering is retained until you edit.':'Editable label active.  Your font size is fixed, and long lines generate an overflow warning.';
 $('compositionHint').textContent={original:'Original source symbol and lettering, with source typography preserved.',editable:'Symbol comes from the selected original.  Text is editable and uses the loaded local font if available.',symbol:'Only the original symbol, with its text removed by the cutoff control.',text:'Custom text only.  No symbol.'}[m.composition];
 $('favoriteArt').textContent=(favorites.has(m.artwork)?'★ Remove favorite':'☆ Favorite artwork');
 $('saveNote').textContent='Autosaved on this browser · private'; updateLayoutHint(); updatePairControls();
 render();
}
function historyChange(fn){history.push(deepCopy(m));if(history.length>65)history.shift();future=[];fn();try{storage.setItem('sc-studio-current-v1',JSON.stringify(m))}catch{}updateControls();}
function change(field,val){if(m[field]===val)return;historyChange(()=>m[field]=val)}
function patch(values){historyChange(()=>Object.assign(m,values))}
function undo(){if(!history.length)return;future.push(deepCopy(m));m=history.pop();updateControls();persistCurrent()}
function redo(){if(!future.length)return;history.push(deepCopy(m));m=future.pop();updateControls();persistCurrent()}
function persistCurrent(){try{storage.setItem('sc-studio-current-v1',JSON.stringify(m))}catch{}}
$('undo').onclick=undo;$('redo').onclick=redo;$('reset').onclick=()=>patch(defaults());
$('role').onchange=e=>change('role',e.target.value);
$('preset').onchange=e=>{if(PRESETS[e.target.value])patch({...DEFAULT,...PRESETS[e.target.value]})};
$('borderStyle').onclick=e=>{const t=e.target.closest('button[data-value]');if(t)change('borderStyle',t.dataset.value)};
for(const type of ['border','interior'])$(type+'Color').oninput=e=>change(type+'Color',e.target.value.toUpperCase());
$('composition').onchange=e=>change('composition',e.target.value);
$('label').oninput=e=>{const text=e.target.value; if(m.composition==='original'||m.composition==='symbol')patch({label:text,composition:'editable'});else change('label',text);};
$('fontSelect').onchange=()=>change('font','uav'); $('backgroundTreatment').onchange=e=>change('backgroundTreatment',e.target.value);$('stripeColor').oninput=e=>change('stripeColor',e.target.value.toUpperCase()); $('borderLayout').onchange=e=>change('borderLayout',e.target.value); $('fontSizeNumber').onchange=e=>change('size',clamp(e.target.value,15,70)); $('pairLabel').oninput=e=>change('pairLabel',e.target.value); $('pairGap').oninput=e=>change('pairGap',Number(e.target.value));
$('autoFit').onchange=()=>{};
$('uppercase').onchange=e=>change('uppercase',e.target.checked);
for(const field of ['size','spacing','textY','lineSpacing','glyphScale','symbolCut','glyphX','glyphY'])$(field).oninput=e=>change(field,Number(e.target.value));
function switchTab(name){activeTab=name;for(const b of document.querySelectorAll('[data-tab]'))b.classList.toggle('on',b.dataset.tab===name);for(const p of document.querySelectorAll('.tabpane'))p.classList.toggle('on',p.id==='pane-'+name);if(name==='library')updateLibrary();if(name==='sets')renderStateCards();if(name==='recipes')renderRecipeList()}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>switchTab(b.dataset.tab);
$('browseLibrary').onclick=()=>switchTab('library');
$('fontFile').onchange=async e=>{try{
 const f=e.target.files?.[0];if(!f)return;if(f.size>3e6)throw Error('Font exceeds 3 MB');
 const buffer=await f.arrayBuffer();const names=readFontNames(buffer);
 if(!names.some(x=>/uav/i.test(x)&&/osd/i.test(x)&&/sans/i.test(x)&&/mono/i.test(x)))throw Error('This is not UAV OSD Sans Mono.  Download the exact Sans Mono typeface from its designer.');
 await loadFont(f);toast('Verified original UAV OSD Sans Mono loaded.');
 }catch(err){toast('Font rejected: '+err.message)}finally{e.target.value=''}};
function readFontNames(buffer){
 try{const v=new DataView(buffer),n=v.getUint16(4),decoder=new TextDecoder('utf-16be');let offset=-1;
  for(let i=0;i<n;i++){const p=12+i*16;if(p+16>v.byteLength)break;
   const tag=String.fromCharCode(...new Uint8Array(buffer,p,4));if(tag==='name'){offset=v.getUint32(p+8);break}}
  if(offset<0)return [];const count=v.getUint16(offset+2),base=offset+v.getUint16(offset+4),names=[];
  for(let i=0;i<count;i++){const p=offset+6+i*12;if(p+12>v.byteLength)break;const platform=v.getUint16(p),id=v.getUint16(p+6),length=v.getUint16(p+8),start=base+v.getUint16(p+10);
   if(![1,4,6,16,17].includes(id)||start+length>v.byteLength)continue;
   const bytes=new Uint8Array(buffer,start,length);
   const name=platform===3?decoder.decode(bytes):new TextDecoder('latin1').decode(bytes);names.push(name);
  }return names;
 }catch{return []}
}
async function loadFont(blob){
 const name='SCVerifiedUAVOSDSansMono';const buf=await blob.arrayBuffer();
 const face=new FontFace(name,buf);await face.load();document.fonts.add(face);
 fontFaceName=name;fontStatusText='EXACT UAV OSD SANS MONO · VERIFIED USER FONT';updateControls();
 try{await putDB('localFont',blob)}catch{}
}
async function useInstalledUAV(){
 if(fontFaceName)return true;
 for(const candidate of ['UAV OSD Sans Mono','UAV OSD Sans Mono Regular','UAVOSDSansMono']){
  try{const face=new FontFace('SCVerifiedUAVOSDSansMono',`local("${candidate}")`);await face.load();document.fonts.add(face);
   fontFaceName='SCVerifiedUAVOSDSansMono';fontStatusText='EXACT UAV OSD SANS MONO · INSTALLED';updateControls();return true
  }catch{}
 }updateFontStatus();return false;
}
function updateFontStatus(){const el=$('fontStatus');if(!el)return;const okay=Boolean(fontFaceName);
 el.classList.toggle('error',!okay);el.textContent=okay?fontStatusText:'UAV OSD Sans Mono missing.  Original lettering works.  For typed labels, load the exact font above.  Export is blocked until loaded.';
}
function fontString(size){return `${size}px "${fontFaceName||'SCVerifiedUAVOSDSansMono'}"`}
function requiresUAV(model){return model.composition==='editable'||model.composition==='text'}
function assertFont(model){if(requiresUAV(model)&&!fontFaceName)throw Error('Exact UAV OSD Sans Mono not available.  Load the official font under Artwork & Composition before exporting editable text.')}
function getArt(id){if(builtins[id])return {info:builtins[id],full:artImages.get(id+'.full'),symbol:artImages.get(id+'.symbol')};return artInfo.get(id)}
function tint(img,shade){if(!img?.complete||!img.naturalWidth)return null;const c=document.createElement('canvas');c.width=288;c.height=288;const cc=c.getContext('2d');cc.drawImage(img,0,0,288,288);cc.globalCompositeOperation='source-in';cc.fillStyle=hex(shade);cc.fillRect(0,0,288,288);return c}
function alphaBBox(img,cut=288){const c=document.createElement('canvas');c.width=288;c.height=288;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,288,288);const d=g.getImageData(0,0,288,288).data;let minX=288,minY=288,maxX=-1,maxY=-1;for(let y=0;y<Math.min(cut,288);y++)for(let x=0;x<288;x++){if(d[(y*288+x)*4+3]>8){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}}return maxX<0?null:{x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1}}
function drawFit(gc,img,box,opts={}){if(!img || !(img.width||img.naturalWidth))return;const bounds=alphaBBox(img,opts.cut||288);if(!bounds)return;const k=Math.min(box.w/bounds.w,box.h/bounds.h,2.6)*(opts.scale||1);const w=bounds.w*k,h=bounds.h*k;gc.drawImage(img,bounds.x,bounds.y,bounds.w,bounds.h,box.x+(box.w-w)/2+(opts.dx||0),box.y+(box.h-h)/2+(opts.dy||0),w,h)}
function charWidth(g,t,tracking){return Array.from(t).reduce((s,ch)=>s+g.measureText(ch).width+tracking,0)-tracking}
function drawTracked(g,t,x,y,tracking){const letters=Array.from(t);let pos=x-charWidth(g,t,tracking)/2;for(const ch of letters){g.fillText(ch,pos,y);pos+=g.measureText(ch).width+tracking}}
function wrapText(g,raw,maxWidth,tracking){const result=[];for(const part of raw.replace(/\r/g,'').split('\n')){if(!part.trim()){result.push('');continue}let line='';for(const word of part.split(/\s+/)){let cand=line?line+' '+word:word;if(charWidth(g,cand,tracking)<=maxWidth){line=cand;continue}if(line){result.push(line);line=''}if(charWidth(g,word,tracking)>maxWidth){let broken='';for(const ch of word){if(broken&&charWidth(g,broken+ch,tracking)>maxWidth){result.push(broken);broken=''}broken+=ch}line=broken}else line=word}result.push(line)}return result}
function drawText(g,model,solo=false,warnings=[]){
 const original=String(model.label||'');if(!original)return;
 const str=model.uppercase?original.toUpperCase():original;
 if(!fontFaceName){warnings.push('Exact UAV OSD Sans Mono is required for editable lettering.  Load the original font; no fallback will be rendered.');return}
 const size=clamp(model.size,15,70),tracking=clamp(model.spacing,-1,10);
 const lines=str.replace(/\r/g,'').split('\n');
 const width=model.borderStyle==='thick'?185: model.borderStyle==='fade'?207:model.borderStyle==='thin'?220:248;
 const centerY=solo?144:clamp(model.textY,75,255),dy=size*model.lineSpacing;
 g.font=fontString(size);g.fillStyle=hex(model.interiorColor);g.textBaseline='middle';g.textAlign='left';
 if(lines.length>3)warnings.push(`Text uses ${lines.length} lines; reference supports up to 3.  Nothing was resized.`);
 lines.forEach((line,i)=>{
  const cy=centerY+(i-(lines.length-1)/2)*dy;
  const measured=charWidth(g,line,tracking);
  if(measured>width+0.25)warnings.push(`Line ${i+1} exceeds available width by ${Math.ceil(measured-width)}px.  Font remains ${size}px.`);
  if(cy-size*.53<5||cy+size*.53>283)warnings.push(`Line ${i+1} is clipped vertically.  Font remains ${size}px.`);
  drawTracked(g,line,144,cy,tracking);
 });
}
function borderMaskFor(model){
 if(model.borderStyle==='none')return null;
 const layout=model.borderLayout||'standalone';
 if(layout==='standalone')return 'border_'+model.borderStyle;
 const map={'left-cap':'border_left_cap','right-cap':'border_right_cap','top-cap':'border_top_cap','bottom-cap':'border_bottom_cap','horizontal-middle':'border_horizontal_middle','vertical-middle':'border_vertical_middle'};
 return map[layout]||null;
}
function draw(model,g,warnings=[]){
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.clearRect(0,0,288,288);g.fillStyle='#000000';g.fillRect(0,0,288,288);
 if(model.backgroundTreatment==='striped'){
  const stripes=artImages.get('background_stripes.full');const layer=tint(stripes,model.stripeColor||'#FE0000');if(layer)g.drawImage(layer,0,0);
 }
 if(model.backgroundTreatment==='illuminated'){
  const pan=artImages.get('illum_panel.full');
  if(pan?.complete&&pan.naturalWidth){const b=tint(pan,'#232323');if(b){
    g.save();if(model.borderStyle==='thick'&&model.borderLayout==='standalone'){
      g.beginPath();g.roundRect(42,42,204,204,18);g.clip();
    }g.drawImage(b,0,0);g.restore();
  }}
 }
 if(model.borderStyle!=='none'){
  const asset=borderMaskFor(model),frame=asset&&artImages.get(asset+'.full');
  const layer=tint(frame,model.borderColor);if(layer)g.drawImage(layer,0,0);
  if(model.borderLayout!=='standalone'&&model.borderStyle!=='thin')warnings.push('Shared-edge geometry uses original thin FOV frames.  No original '+model.borderStyle+' shared frame is documented; showing the source-derived thin cap.');
  if(['top-cap','bottom-cap','vertical-middle'].includes(model.borderLayout))warnings.push('Vertical frame is rotated from original FOV artwork; derived geometry, not an original vertical source.');
 }
 const asset=getArt(model.artwork);
 if(!asset&&model.composition!=='text'){warnings.push('Source art not loaded.  Import the Star Citizen Icons ZIP.');return}
 if(model.composition==='text'){drawText(g,model,true,warnings);return}
 const source=asset?.full,symbol=asset?.symbol||asset?.full;
 if(model.composition==='original'){
  const colored=tint(source,model.interiorColor);
  // Original lettering must never change nominal size when swapping borders.
  if(colored)g.drawImage(colored,0,0,288,288);
  return;
 }
 const colored=tint(symbol||source,model.interiorColor);
 if(colored){let box;
  if(model.composition==='symbol')box=model.borderStyle==='thick'?{x:58,y:48,w:170,h:183}:{x:38,y:33,w:212,h:218};
  else box=model.borderStyle==='thick'?{x:77,y:37,w:134,h:140}:{x:65,y:27,w:158,h:153};
  drawFit(g,colored,box,{cut:model.symbolCut,scale:clamp(model.glyphScale,40,175)/100,dx:model.glyphX,dy:model.glyphY});
 }
 if(model.composition==='editable')drawText(g,model,false,warnings);
}
function render(){
 const warnings=[];draw(m,ctx,warnings);
 thumbctx.clearRect(0,0,288,288);thumbctx.drawImage(canvas,0,0);
 $('previewAlert').style.display=warnings.length?'block':'none';$('previewAlert').textContent=[...new Set(warnings)].join('  ');
 $('previewName').textContent=artTitle(m.artwork);$('previewSource').textContent=builtins[m.artwork]?'Featured original':'Source archive';
 const t=m.composition==='original'?artTitle(m.artwork):m.composition==='symbol'?'symbol only':shortLabel(m.label)||'no label';
 $('shorthand').textContent=`${m.borderStyle==='none'?'no border':colorName(m.borderColor)+' '+m.borderStyle+' border'} · ${m.borderLayout||'standalone'} · ${m.backgroundTreatment} panel · ${colorName(m.interiorColor)} interior · ${t} · ${m.role}`;
 $('favoriteArt').textContent=favorites.has(m.artwork)?'★ Remove favorite':'☆ Favorite artwork';
 renderPair();
}
function updateLayoutHint(){const k=m.borderLayout||'standalone';$('layoutHint').textContent=k==='standalone'?'Complete original frame.  All lines and inner outlines inherit one border color.':
  ['left-cap','right-cap','horizontal-middle'].includes(k)?'Original FOV-inspired open-sided thin geometry.  No vertical join stroke is drawn.':'Vertical geometry is derived by rotating original FOV frames; visual approval pending.';
}
function dataUrlToImage(data){const im=new Image();im.src=data;im.onload=()=>render();return im}
// Connected-component extraction takes the original complete frame away as a
// single component, including the thick caution frame's inner outline.
function inferCutoff(pixels){const rows=[];for(let y=0;y<288;y++){let count=0;for(let x=0;x<288;x++)if(pixels[(y*288+x)*4+3]>15)count++;rows.push(count)}const runs=[];let start=-1;for(let y=18;y<255;y++){if(rows[y]>3&&start<0)start=y;if(start>=0&&(rows[y]<=3||y===254)){if(y-start>=5)runs.push([start,y]);start=-1}}return runs.length>1?clamp(runs[1][0]-6,60,225):170}
function extractInterior(src,sourcePath=""){const source=document.createElement('canvas');source.width=source.height=288;const g=source.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,288,288);const imageData=g.getImageData(0,0,288,288),d=imageData.data;
 // Separate any source-derived border, including fade gradients or open caps.
 const file=sourcePath.toLowerCase();
 const frameName=file.includes('freeview')?'border_fade':file.includes('decrease-field-of-view')?'border_left_cap':file.includes('increase-field-of-view')?'border_right_cap':null;
 if(frameName){const frame=artImages.get(frameName+'.full');if(frame?.complete&&frame.naturalWidth){
  const cc=document.createElement('canvas');cc.width=cc.height=288;const gg=cc.getContext('2d',{willReadFrequently:true});gg.drawImage(frame,0,0);const px=gg.getImageData(0,0,288,288).data;
  for(let i=0;i<288*288;i++)if(px[i*4+3]>10)d[i*4+3]=0;
 }}
 if(file.includes('esp-on-icon')){for(let i=0;i<288*288;i++){const k=i*4;if(d[k]<65&&d[k+1]<65&&d[k+2]<65)d[k+3]=0;}}
 const n=288*288,active=new Uint8Array(n),seen=new Uint8Array(n),queue=new Int32Array(n);let largest=[],maxSize=0,frameFound=false;
 for(let i=0;i<n;i++){const k=i*4;active[i]=Math.max(d[k],d[k+1],d[k+2])*d[k+3]>255?1:0}
 for(let i=0;i<n;i++){
 if(!active[i]||seen[i])continue;let head=0,tail=1,minX=288,minY=288,maxX=-1,maxY=-1;queue[0]=i;seen[i]=1;
 while(head<tail){const p=queue[head++],x=p%288,y=(p/288)|0;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if(nx<0||nx>=288||ny<0||ny>=288||(!dx&&!dy))continue;const k=ny*288+nx;if(active[k]&&!seen[k]){queue[tail++]=k;seen[k]=1}}
 }
 if(tail>maxSize){maxSize=tail;largest=Array.from(queue.subarray(0,tail));frameFound=minX<=21&&minY<=21&&maxX>=266&&maxY>=266}
 }
 const border=new Uint8Array(n);if(frameFound&&maxSize>700)for(const k of largest)border[k]=1;
 for(let i=0;i<n;i++){const j=i*4,a=Math.max(d[j],d[j+1],d[j+2]);d[j]=255;d[j+1]=255;d[j+2]=255;d[j+3]=border[i]?0:Math.round(a*d[j+3]/255)}
 g.putImageData(imageData,0,0);
 return {full:dataUrlToImage(source.toDataURL('image/png')),borderDetected:frameFound&&maxSize>700,suggestedCut:inferCutoff(d)};
}
async function selectArtwork(id){if(builtins[id]){patch({artwork:id,label:builtins[id].defaultLabel,composition:'original',symbolCut:builtins[id].suggestedCut||170});switchTab('design');return}
 if(!id.startsWith('archive:'))return;
 if(!zip){toast('Load your Star Citizen Icons.zip first to select archive artwork.');$('zipFile').click();return}
 const token=++libraryReq;try{
 await ensureArtLoaded(id);
 if(token!==libraryReq)return;
 patch({artwork:id,composition:'original',label:pathName(id.slice(8)).toUpperCase(),symbolCut:artInfo.get(id)?.suggestedCut||170});
 switchTab('design');if(!artInfo.get(id).borderDetected)toast('Art loaded.  No full original border detected; verify the preview.');
 }catch(err){toast('Could not load this icon: '+err.message)}
}
async function ensureArtLoaded(id){
 if(!id?.startsWith('archive:')||artInfo.has(id)||!zip)return;
 const p=canonicalSource(id),blob=await zip.blob(p),bm=await createImageBitmap(blob);
 try{const mask=extractInterior(bm,p);artInfo.set(id,{info:{label:pathName(p),style:'library',source:p},full:mask.full,symbol:mask.full,borderDetected:mask.borderDetected,suggestedCut:mask.suggestedCut});}
 finally{bm.close()}
 render();
}
// ZIP reader: local, read-only, no network, handles standard Windows ZIP files.
class ZipSource{
 constructor(buf){this.buf=buf;this.dv=new DataView(buf);this.files=new Map();this.parse()}
 parse(){const v=this.dv;let e=-1;for(let i=v.byteLength-22;i>=Math.max(0,v.byteLength-65558);i--){if(v.getUint32(i,true)===0x06054b50){e=i;break}}if(e<0)throw Error('Not a valid ZIP archive');const count=v.getUint16(e+10,true);let off=v.getUint32(e+16,true);if(count===65535||off===0xffffffff)throw Error('ZIP64 archives are not supported');const decoder=new TextDecoder('utf-8');
 for(let i=0;i<count;i++){if(v.getUint32(off,true)!==0x02014b50)throw Error('Invalid ZIP central directory');const method=v.getUint16(off+10,true),size=v.getUint32(off+20,true),nameLen=v.getUint16(off+28,true),extra=v.getUint16(off+30,true),comment=v.getUint16(off+32,true),loc=v.getUint32(off+42,true);const path=decoder.decode(new Uint8Array(this.buf,off+46,nameLen));this.files.set(path,{method,size,loc});off+=46+nameLen+extra+comment}
 }
 async blob(name){const f=this.files.get(name);if(!f)throw Error('Not found in original archive: '+name);if(f.size>8e6)throw Error('Icon entry is unexpectedly large');const v=this.dv;if(v.getUint32(f.loc,true)!==0x04034b50)throw Error('Invalid ZIP local file');const off=f.loc+30+v.getUint16(f.loc+26,true)+v.getUint16(f.loc+28,true);const bytes=new Uint8Array(this.buf,off,f.size);
 if(f.method===0)return new Blob([bytes],{type:'image/png'});
 if(f.method!==8)throw Error('Unsupported ZIP compression method '+f.method);
 if(typeof DecompressionStream==='undefined')throw Error('This browser cannot decompress ZIP; use recent Chrome or Edge');
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
 return new Blob([await new Response(stream).arrayBuffer()],{type:'image/png'});
 }
}
async function initZip(file,persist=true){if(file.size>90e6)throw Error('Archive too large (90 MB maximum)');$('archiveStatus').textContent='Reading original image archive…';const buffer=await file.arrayBuffer();const reader=new ZipSource(buffer);const count=[...reader.files.keys()].filter(p=>p.toLowerCase().endsWith('.png')).length;
 if(count<4000)throw Error(`Archive contains only ${count} PNGs.  Select the original Star Citizen Icons.zip.`);
 zip=reader;loadedZip=true;$('archiveStatus').textContent=`${gallery.length.toLocaleString()} unique artworks selected from ${count.toLocaleString()} original files.`;
 $('libraryBadge').textContent=`${gallery.length.toLocaleString()} unique artworks loaded`;
 if(persist)try{await putDB('iconArchive',file)}catch{toast('Archive loaded for this session.  Local browser cache unavailable.')}
 updateLibrary();if(m.artwork.startsWith('archive:'))await ensureArtLoaded(m.artwork);return count;
}
$('loadZip').onclick=()=>$('zipFile').click();
$('zipFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{const count=await initZip(f);toast(`${count.toLocaleString()} original PNGs indexed and loaded.`)}catch(err){toast('Archive import failed: '+err.message);$('archiveStatus').textContent='Import did not succeed.  Try the original ZIP.'}finally{e.target.value=''}};
const DB='sc-smart-icon-studio';
function db(){return new Promise((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>request.result.createObjectStore('assets');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
async function putDB(key,value){const d=await db();await new Promise((res,rej)=>{const tx=d.transaction('assets','readwrite');tx.objectStore('assets').put(value,key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});d.close()}
async function getDB(key){const d=await db();const result=await new Promise((res,rej)=>{const tx=d.transaction('assets');const req=tx.objectStore('assets').get(key);req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)});d.close();return result}
function classification(p){const parts=p.split('/').slice(1);const names=Object.keys(COLORS).map(x=>x[0].toUpperCase()+x.slice(1));const shade=parts.find(x=>names.includes(x))||'Other';let category=parts[0]||'Other';if(category==='Unused')category='Unused / '+(parts[1]||'Misc');if(category==='Custom'&&parts.length>2)category='Custom / '+parts[1];return {shade,category}}
const iconCatalog=FILE_INDEX.map(p=>({source:p,canonical:canonicalPath(p),title:pathName(p),...classification(p)}));
const groups=new Map();for(const item of iconCatalog){const key=item.canonical.toLowerCase();
 if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item)}
const builtByPath=new Map(Object.entries(builtins).map(([k,v])=>['Star Citizen Icons/Custom/'+v.source,k]));
const gallery=[...groups.values()].map(variants=>{
 const white=variants.find(x=>x.shade==='White');const neutral=variants.find(x=>x.shade==='Other' || x.shade==='Custom');
 const chosen=white||neutral||variants[0];
 return {...chosen,id:'archive:'+chosen.canonical,quality:white?'Original white':neutral?'Neutral / verify':'Derived white',variants,featured:Boolean(builtByPath.get(chosen.source)),embedded:builtByPath.get(chosen.source)||null};
});
const byCanonical=new Map(gallery.map(x=>[x.id.toLowerCase(),x]));
const catItems=[...new Set(gallery.map(x=>x.category))].sort((a,b)=>a.localeCompare(b));
for(const x of catItems){const opt=document.createElement('option');opt.value=x;opt.textContent=x;$('categoryFilter').append(opt)}
function canonicalSource(id){const item=byCanonical.get(canonicalArtId(id).toLowerCase());return item?.source||id.replace(/^archive:/,'')}
let debounce;
$('search').oninput=()=>{clearTimeout(debounce);debounce=setTimeout(()=>{libPage=0;updateLibrary()},100)};
for(const id of ['categoryFilter','favoritesOnly'])$(id).onchange=()=>{libPage=0;updateLibrary()};
$('prevPage').onclick=()=>{libPage=Math.max(0,libPage-1);updateLibrary()};
$('nextPage').onclick=()=>{libPage++;updateLibrary()};
function libId(item){return item.embedded||item.id}
function updateLibrary(){const query=$('search').value.trim().toLowerCase().replace(/[-_]/g,' ');const terms=query.split(/\s+/).filter(Boolean);
 libResults=gallery.filter(it=>{if($('categoryFilter').value!=='all'&&it.category!==$('categoryFilter').value)return false;if($('favoritesOnly').checked&&!favorites.has(libId(it))&&!favorites.has(it.id))return false;const search=(it.title+' '+it.category+' '+it.source).toLowerCase().replace(/[-_]/g,' ');return terms.every(term=>search.includes(term))});
 libResults.sort((a,b)=>Number(b.featured)-Number(a.featured)||Number(favorites.has(libId(b)))-Number(favorites.has(libId(a)))||a.title.localeCompare(b.title));
 const pages=Math.max(1,Math.ceil(libResults.length/PAGE));libPage=Math.min(libPage,pages-1);
 $('libSummary').textContent=`${libResults.length.toLocaleString()} unique white artworks · ${loadedZip?'all images ready to edit':'original archive required for full previews'}`;
 $('pageStatus').textContent=`Page ${libPage+1} / ${pages}`;$('prevPage').disabled=!libPage;$('nextPage').disabled=libPage>=pages-1;
 const frag=document.createDocumentFragment(),previews=[];
 for(const item of libResults.slice(libPage*PAGE,(libPage+1)*PAGE)){const id=libId(item);const b=document.createElement('button');b.className='libItem'+(m.artwork===id?' active':'');b.title=item.source;b.dataset.id=id;
 const preview=document.createElement('div');preview.className='placeholder';preview.textContent=loadedZip?'Loading…':'Import ZIP';b.append(preview);
 const name=document.createElement('div');name.className='iname';name.textContent=item.title;b.append(name);
 const info=document.createElement('div');info.className='labelmini';info.textContent=item.category+' · '+item.quality;b.append(info);
 if(favorites.has(id)){const star=document.createElement('span');star.className='star';star.textContent='★';b.append(star)}
 b.onclick=()=>selectArtwork(id);b.oncontextmenu=e=>{e.preventDefault();toggleFavorite(id)};
 frag.append(b);previews.push([item,b,preview]);
 }
 $('libraryGrid').replaceChildren(frag);
 for(const [item,b,preview] of previews)queueThumb(item,b,preview);
}
async function queueThumb(item,element,placeholder){const id=libId(item);if(item.embedded){const full=builtins[id]?.full;if(full)attachThumb(element,placeholder,full);return}if(!zip)return;
 try{let src=thumbUrls.get(item.source);if(!src){if(thumbPending.has(item.source))src=await thumbPending.get(item.source);else{
  const work=zip.blob(item.source).then(b=>URL.createObjectURL(b));thumbPending.set(item.source,work);src=await work;thumbPending.delete(item.source);
  thumbUrls.set(item.source,src);if(thumbUrls.size>250){const old=thumbUrls.keys().next().value;URL.revokeObjectURL(thumbUrls.get(old));thumbUrls.delete(old)}
 }}if(element.isConnected)attachThumb(element,placeholder,src)}catch(err){placeholder.textContent='N/A'}
}
function attachThumb(element,placeholder,src,quality='Original white'){
 if(!element.isConnected)return;const im=new Image();im.alt='';im.onload=()=>{
  if(!element.isConnected)return;const c=document.createElement('canvas');c.width=c.height=100;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,100,100);
  const pixels=g.getImageData(0,0,100,100),p=pixels.data;for(let i=0;i<p.length;i+=4){
   const lum=Math.max(p[i],p[i+1],p[i+2]);const gray=Math.abs(p[i]-p[i+1])<2&&Math.abs(p[i+1]-p[i+2])<2;
   const strength=gray?Math.round((p[i]+p[i+1]+p[i+2])/3):lum;
   p[i]=p[i+1]=p[i+2]=strength;
  }g.putImageData(pixels,0,0);placeholder.replaceWith(c);
 };im.onerror=()=>{placeholder.textContent='N/A'};im.src=src;
}
function toggleFavorite(id){if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{storage.setItem('sc-studio-favorites-v1',JSON.stringify([...favorites]))}catch{}$('favoriteArt').textContent=favorites.has(m.artwork)?'★ Remove favorite':'☆ Favorite artwork';if(activeTab==='library')updateLibrary()}
$('favoriteArt').onclick=()=>toggleFavorite(m.artwork);
$('customArt').onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;if(f.size>4e6)throw Error('PNG exceeds 4 MB');const bitmap=await createImageBitmap(f);const masked=extractInterior(bitmap,f.name);bitmap.close();const id='custom:'+uid();artInfo.set(id,{full:masked.full,symbol:masked.full,info:{label:f.name.replace(/\.png$/i,''),source:f.name,style:'custom'},borderDetected:masked.borderDetected});patch({artwork:id,composition:'original',label:f.name.replace(/\.png$/i,'').toUpperCase(),symbolCut:masked.suggestedCut});switchTab('design');toast('Custom artwork imported.  Export a recipe to preserve it across browsers.')}catch(err){toast(err.message)}finally{e.target.value=''}};

function canonicalPath(p){const parts=String(p).split('/');return parts.filter((v,i)=>i<2||!PALETTE_DIRS.has(v.toLowerCase())).join('/')}
function canonicalArtId(id){if(typeof id!=='string'||!id.startsWith('archive:'))return id;
 return 'archive:'+canonicalPath(id.slice(8))}
function cleanModel(x){const d=defaults();let src=x||{};
 if(src.border&&src.interior)src={...src,borderStyle:src.border.style,borderLayout:src.border.layout,borderColor:src.border.color,interiorColor:src.interior.color,artwork:src.interior.assetId||src.interior.artwork,composition:src.interior.composition||src.composition,label:src.text?.value??src.interior.label,size:src.text?.fontSizePx??src.size,spacing:src.text?.trackingPx??src.spacing,textY:src.text?.y??src.textY,lineSpacing:src.text?.lineSpacing??src.lineSpacing,uppercase:src.text?.uppercase??src.uppercase,backgroundTreatment:src.background?.treatment||'black',stripeColor:src.background?.stripeColor||'#FE0000',pairArt:src.group?.pairArt||'',pairLabel:src.group?.pairLabel||'',pairGap:src.group?.gap??12,role:src.role||'action'};
 const allowed=['role','artwork','borderStyle','borderLayout','borderColor','interiorColor','composition','label','font','size','uppercase','spacing','textY','lineSpacing','glyphScale','symbolCut','glyphX','glyphY','backgroundTreatment','stripeColor','pairArt','pairLabel','pairGap'];
 for(const k of allowed)if(src[k]!==undefined)d[k]=src[k];
 d.borderColor=hex(d.borderColor);d.interiorColor=hex(d.interiorColor);d.stripeColor=hex(d.stripeColor,'#FE0000');
 if(!['thin','thick','none','fade'].includes(d.borderStyle))d.borderStyle='thin';
 if(!['standalone','left-cap','right-cap','top-cap','bottom-cap','horizontal-middle','vertical-middle'].includes(d.borderLayout))d.borderLayout='standalone';
 if(!['black','illuminated','striped'].includes(d.backgroundTreatment))d.backgroundTreatment='black';
 if(!['original','editable','symbol','text'].includes(d.composition))d.composition='original';
 d.artwork=canonicalArtId(d.artwork);d.pairArt=canonicalArtId(d.pairArt);
 d.label=String(d.label||'').slice(0,72);d.pairLabel=String(d.pairLabel||'').slice(0,72);
 d.font='uav';d.autoFit=false;d.size=clamp(Number(d.size)||34,15,70);
 d.spacing=clamp(d.spacing,-1,10);d.textY=clamp(d.textY||220,80,252);
 d.symbolCut=clamp(d.symbolCut||176,90,235);d.glyphScale=clamp(d.glyphScale||100,40,175);
 d.lineSpacing=clamp(d.lineSpacing||1.12,.75,1.5);d.glyphX=clamp(d.glyphX,-65,65);d.glyphY=clamp(d.glyphY,-65,65);d.pairGap=clamp(d.pairGap,0,32);
 d.version=3;return d;
}
function openEdges(layout){return {'left-cap':['right'],'right-cap':['left'],'top-cap':['bottom'],'bottom-cap':['top'],'horizontal-middle':['left','right'],'vertical-middle':['top','bottom']}[layout]||[]}
function recipe(){return {format:'SC-SMART-DECK-ICON-RECIPE',version:3,
 canvas:{width:288,height:288,color:'#000000'},background:{treatment:m.backgroundTreatment,stripeColor:m.stripeColor},
 border:{style:m.borderStyle,color:m.borderColor,layout:m.borderLayout,openEdges:openEdges(m.borderLayout)},
 interior:{assetId:m.artwork,color:m.interiorColor,composition:m.composition},
 text:{value:m.label,font:'local-uav-osd-sans-mono',fontSizePx:m.size,trackingPx:m.spacing,lineSpacing:m.lineSpacing,y:m.textY,align:'center',uppercase:m.uppercase},
 role:m.role,group:m.borderLayout==='standalone'?null:{id:'paired-'+slug(m.label||artTitle(m.artwork)),orientation:m.borderLayout.includes('top')||m.borderLayout.includes('bottom')||m.borderLayout.includes('vertical')?'vertical':'horizontal',pairArt:m.pairArt,pairLabel:m.pairLabel,gap:m.pairGap},
 rendering:{glyphScale:m.glyphScale,symbolCut:m.symbolCut,glyphX:m.glyphX,glyphY:m.glyphY},
 source:{artwork:m.artwork,origin:builtins[m.artwork]?'embedded original':m.artwork.startsWith('archive:')?'original owner archive':'local',...(m.artwork.startsWith('custom:')&&artInfo.get(m.artwork)?.full?.src?{assetData:artInfo.get(m.artwork).full.src}:{})},
 note:'Canvas always black.  Complete border is one graphic.  Typed text requires original UAV OSD Sans Mono and never auto-resizes.'}}
function importRecipeJSON(x){if(x.format!=='SC-SMART-DECK-ICON-RECIPE')throw Error('Not an SC Smart Deck icon recipe');
 if(!(x.version===2||x.version===3))throw Error('Unsupported recipe version');
 if(x.version===2&&x.background!=='#000000')throw Error('Original canvas must be black');
 if(x.version===3&&x.canvas?.color!=='#000000')throw Error('Canvas must be black');
 const model=x.version===2?x.recipe:{border:x.border,interior:x.interior,text:x.text,background:x.background,role:x.role,composition:x.interior?.composition,group:x.group};
 if(!model)throw Error('Missing recipe body');
 let n=cleanModel(model);
 if(x.version===3&&x.rendering)n=cleanModel({...n,...x.rendering});
 if(typeof x.source?.assetData==='string'&&x.source.assetData.startsWith('data:image/png;base64,')&&x.source.assetData.length<2e6&&n.artwork.startsWith('custom:')){
  const im=dataUrlToImage(x.source.assetData);artInfo.set(n.artwork,{info:{label:'Imported artwork',style:'custom',source:'recipe'},full:im,symbol:im,borderDetected:false});}
 m=n;history=[];future=[];persistCurrent();updateControls();
 if(m.artwork.startsWith('archive:')){if(!zip)toast('Recipe loaded.  Import original icon ZIP to view its artwork.');else ensureArtLoaded(m.artwork).catch(e=>toast(e.message))}
 else toast('Recipe imported.  Font size preserved exactly.');
}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
async function canvasBlob(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG conversion failed')),'image/png'))}
const baseFilename=()=>`SC-${slug(m.artwork.replace(/^archive:/,''))}-${m.borderStyle}-${slug(colorName(m.borderColor))}-${slug(colorName(m.interiorColor))}`;
async function downloadPNG(){assertFont(m);download(await canvasBlob(canvas),baseFilename()+'.png');toast('288 × 288 PNG exported.')}
$('downloadPng').onclick=()=>downloadPNG().catch(e=>{
 if(!fontFaceName&&requiresUAV(m)){switchTab('design');$('fontFile').scrollIntoView({block:'center',behavior:'smooth'});$('fontFile').focus();}
 toast('Export blocked: '+e.message);
});
function exportRecipe(){download(new Blob([JSON.stringify(recipe(),null,2)],{type:'application/json'}),baseFilename()+'.json')}
$('downloadRecipe').onclick=exportRecipe;$('exportJson').onclick=exportRecipe;
function copyText(t){if(navigator.clipboard&&window.isSecureContext){return navigator.clipboard.writeText(t)}const el=document.createElement('textarea');el.value=t;document.body.append(el);el.select();document.execCommand('copy');el.remove();return Promise.resolve()}
$('copyRecipe').onclick=()=>copyText($('shorthand').textContent+'\n'+JSON.stringify(recipe(),null,2)).then(()=>toast('Recipe copied.')).catch(e=>toast('Clipboard denied: '+e.message));
$('importJsonButton').onclick=()=>$('importJson').click();
$('importJson').onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;importRecipeJSON(JSON.parse(await f.text()))}catch(err){toast('Import failed: '+err.message)}finally{e.target.value=''}};
$('applyJson').onclick=()=>{try{importRecipeJSON(JSON.parse($('recipeJsonEditor').value))}catch(err){toast('JSON error: '+err.message)}};
function saveRecipe(){const name=$('recipeName').value.trim()||shortLabel(m.label)||artTitle(m.artwork);const item={id:uid(),name,updated:Date.now(),recipe:recipe()};saved.unshift(item);if(saved.length>100)saved=saved.slice(0,100);storage.setItem('sc-studio-recipes-v1',JSON.stringify(saved));$('recipeName').value='';renderRecipeList();toast('Recipe saved in this browser.')}
$('saveRecipe').onclick=saveRecipe;
function renderRecipeList(){const root=$('recipeList');root.replaceChildren();if(!saved.length){root.textContent='No saved recipes yet.';root.className='empty';return}root.className='';for(const it of saved){const row=document.createElement('div');row.style='display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 0;border-bottom:1px solid #273846';const t=document.createElement('div');t.style='flex:1;overflow-wrap:anywhere';t.textContent=it.name;const load=document.createElement('button');load.className='btn mini';load.textContent='Load';load.onclick=()=>{importRecipeJSON(it.recipe);switchTab('design')};const del=document.createElement('button');del.className='btn mini';del.textContent='Delete';del.onclick=()=>{saved=saved.filter(x=>x.id!==it.id);storage.setItem('sc-studio-recipes-v1',JSON.stringify(saved));renderRecipeList()};row.append(t,load,del);root.append(row)}}
function renderStateCards(){const root=$('stateCards');root.replaceChildren();for(const state of ['on','off','unknown']){
 const o=sets[state],box=document.createElement('div');box.className='setCard';const mini=document.createElement('canvas');mini.width=mini.height=288;mini.dataset.state=state;const body=document.createElement('div');body.className='setBody';const title=document.createElement('p');title.className='setName';title.textContent=state.toUpperCase()+' · '+({on:'Confirmed ON',off:'Confirmed OFF',unknown:'No reliable telemetry'}[state]);
 const fields=document.createElement('div');fields.className='cols2';for(const kind of ['border','interior']){const wrapper=document.createElement('div');const lab=document.createElement('label');lab.textContent=kind==='border'?'Border':'Interior';const col=document.createElement('input');col.type='color';col.value=hex(o[kind]);col.oninput=e=>{o[kind]=e.target.value.toUpperCase();persistSets();renderSetPreview(state,mini)};wrapper.append(lab,col);fields.append(wrapper)}
 const l=document.createElement('input');l.type='text';l.value=o.label||'';l.placeholder='Optional state-specific label';l.setAttribute('aria-label',state+' label');l.style.marginTop='9px';l.oninput=e=>{o.label=e.target.value.slice(0,72);persistSets();renderSetPreview(state,mini)};body.append(title,fields,l);box.append(mini,body);root.append(box);renderSetPreview(state,mini)
 }}
function persistSets(){try{storage.setItem('sc-studio-states-v1',JSON.stringify(sets))}catch{}}
function variantModel(s){const o=sets[s];return {...m,borderColor:o.border,interiorColor:o.interior,label:o.label?.trim()||m.label,role:s==='unknown'?'neutral':'current'}}
function renderSetPreview(s,c){try{draw(variantModel(s),c.getContext('2d'))}catch{}}
$('resetStates').onclick=()=>{sets={on:{border:'#FFFFFF',interior:'#00FE00',label:''},off:{border:'#FFFFFF',interior:'#FFFFFF',label:''},unknown:{border:'#FFFFFF',interior:'#FEFE00',label:''}};persistSets();renderStateCards()};
// Small standards-compliant STORE ZIP writer.  No third-party code or network.
const encoder=new TextEncoder();
const crcTable=(()=>{const a=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;a[i]=c>>>0}return a})();
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function zipPack(files){const parts=[],central=[];let offset=0;for(const f of files){const name=encoder.encode(f.name),data=f.data instanceof Uint8Array?f.data:encoder.encode(f.data),crc=crc32(data),h=new Uint8Array(30+name.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0,true);v.setUint16(8,0,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);parts.push(h,data);
 const c=new Uint8Array(46+name.length),cv=new DataView(c.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);c.set(name,46);central.push(c);offset+=h.length+data.length}
 const centralSize=central.reduce((s,c)=>s+c.length,0),e=new Uint8Array(22),v=new DataView(e.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
 return new Blob([...parts,...central,e],{type:'application/zip'})
}
$('exportStates').onclick=async()=>{try{assertFont(m);const files=[];const manifest={format:'SC-SMART-DECK-ICON-SET',version:1,size:288,background:'#000000',source:recipe(),states:{}};for(const state of ['on','off','unknown']){const c=document.createElement('canvas');c.width=c.height=288;draw(variantModel(state),c.getContext('2d'));const data=new Uint8Array(await(await canvasBlob(c)).arrayBuffer());const name=`${slug(m.label||artTitle(m.artwork))}-${state}.png`;files.push({name,data});manifest.states[state]={file:name,meaning:state==='unknown'?'state not confirmed':'telemetry-confirmed '+state,colors:sets[state]}}files.push({name:'manifest.json',data:JSON.stringify(manifest,null,2)});download(zipPack(files),`SC-${slug(m.label||'state-icon')}-state-set.zip`);toast('Exported ON / OFF / UNKNOWN PNGs + manifest.')}catch(e){toast('Export failed: '+e.message)}};

const capPartner={'left-cap':'right-cap','right-cap':'left-cap','top-cap':'bottom-cap','bottom-cap':'top-cap','horizontal-middle':'right-cap','vertical-middle':'bottom-cap'};
function partnerModel(){const art=m.pairArt||m.artwork;return {...m,artwork:art,label:m.pairLabel||artTitle(art),borderLayout:capPartner[m.borderLayout]||'right-cap'};}
function updatePairControls(){
 const layout=m.borderLayout||'standalone',pair=layout!=='standalone';
 $('pairSection').hidden=!pair;
 if(!pair)return;
 const sel=$('pairSource');if(sel.options.length<=1){
  for(const item of gallery){const o=document.createElement('option');o.value=item.id;o.textContent=item.title+' ('+item.category+')';sel.append(o)}
  for(const [key,val] of Object.entries(builtins)){const o=document.createElement('option');o.value=key;o.textContent=val.label+' [featured]';sel.append(o)}
 }
 let target=m.pairArt||m.artwork;if(![...sel.options].some(x=>x.value===target))target=m.artwork;
 sel.value=target;$('pairLabel').value=m.pairLabel||'';
 $('pairPreview').style.flexDirection=layout==='top-cap'||layout==='bottom-cap'||layout==='vertical-middle'?'column':'row';
 $('pairPreview').style.gap=m.pairGap+'px';
 $('pairStatus').textContent=layout.includes('middle')?'Middle pieces require a third key to complete the group.  The two-key preview shows only one adjacent side.':['top-cap','bottom-cap'].includes(layout)?'Vertical shared geometry is derived from the original FOV caps.':'Horizontal caps use the original white FOV border shapes.';
}
$('pairSource').onchange=async e=>{
 const id=e.target.value;patch({pairArt:id});if(id.startsWith('archive:')&&zip)await ensureArtLoaded(id);renderPair();
};
function renderPair(){
 const a=$('pairCanvas1'),b=$('pairCanvas2');if(!a||!b)return;
 if(m.borderLayout==='standalone')return;
 const left=['left-cap','top-cap','horizontal-middle','vertical-middle'].includes(m.borderLayout);
 const first=left?m:partnerModel(),second=left?partnerModel():m;
 draw(first,a.getContext('2d'));draw(second,b.getContext('2d'));
}
$('exportPair').onclick=async()=>{try{
 if(m.borderLayout==='standalone')throw Error('Choose a shared-edge layout.');
 assertFont(m);assertFont(partnerModel());
 if(!getArt(partnerModel().artwork)&&partnerModel().composition!=='text')throw Error('Load the adjacent artwork first.');
 const left=['left-cap','top-cap','horizontal-middle','vertical-middle'].includes(m.borderLayout);
 const files=[],entries=[];
 for(const [index,mod] of (left?[m,partnerModel()]:[partnerModel(),m]).entries()){
  const c=document.createElement('canvas');c.width=c.height=288;const warnings=[];draw(mod,c.getContext('2d'),warnings);
  if(warnings.some(w=>w.includes('Source art not loaded')))throw Error('One source is missing.');
  const name=`${index+1}-${slug(mod.label||artTitle(mod.artwork))}.png`;
  files.push({name,data:new Uint8Array(await(await canvasBlob(c)).arrayBuffer())});
  entries.push({position:index,filename:name,asset:mod.artwork,layout:mod.borderLayout,label:mod.label});
 }
 const manifest={format:'SC-SMART-DECK-MULTI-KEY',version:1,size:288,orientation:m.borderLayout.includes('top')||m.borderLayout.includes('bottom')||m.borderLayout.includes('vertical')?'vertical':'horizontal',gapPreviewOnly:m.pairGap,entries,source:recipe()};
 files.push({name:'manifest.json',data:JSON.stringify(manifest,null,2)});
 download(zipPack(files),`SC-${slug(m.label||'paired-icons')}-pair.zip`);toast('Exported two 288px PNGs + pairing manifest.');
 }catch(e){toast('Pair export failed: '+e.message)}
};
// Restore cached material or activate the self-contained full-library edition.
(async()=>{
 try{const blob=await getDB('localFont');if(blob)await loadFont(blob);else await useInstalledUAV()}catch{await useInstalledUAV()}
 const fullArchive=$('embeddedOriginalArchive');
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
 }catch(e){console.error('Bundled library failed',e);$('archiveStatus').textContent='Bundled artwork failed to load: '+e.message+'.  You can still import the original ZIP.';toast('Library error: '+e.message)}}
 try{const blob=await getDB('iconArchive');if(blob){await initZip(blob,false);toast('Your original icon library was restored from local cache.')}}catch(e){console.warn('Archive restore skipped:',e)}
})();
window.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();if(k==='s'){e.preventDefault();switchTab('recipes');saveRecipe()}else if(k==='e'){e.preventDefault();downloadPNG()}else if(k==='z'&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)){e.preventDefault();e.shiftKey?redo():undo()}});
updateControls();
})();
