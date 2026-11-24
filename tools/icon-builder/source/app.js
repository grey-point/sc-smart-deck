(() => {
'use strict';
const $ = id => document.getElementById(id);
const COLORS = Object.freeze({white:'#FFFFFF',blue:'#009EE2',green:'#00FE00',red:'#FE0000',orange:'#FE7E00',yellow:'#FEFE00',purple:'#FE00FE'});
const DEFAULT = {version:2,role:'current',artwork:'power',borderStyle:'thick',borderColor:'#FFFFFF',interiorColor:'#00FE00',composition:'original',label:'POWER',font:'uav',size:34,autoFit:true,uppercase:true,spacing:0,textY:220,lineSpacing:1.12,glyphScale:100,symbolCut:176,glyphX:0,glyphY:0};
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
let m = {...defaults(),...safeJSON(storage.getItem('sc-studio-current-v1'),{})};
let saved = safeJSON(storage.getItem('sc-studio-recipes-v1'),[]);
let favorites = new Set(safeJSON(storage.getItem('sc-studio-favorites-v1'),[]));
let sets = safeJSON(storage.getItem('sc-studio-states-v1'),null)||{
 on:{border:'#FFFFFF',interior:'#00FE00',label:''},
 off:{border:'#FFFFFF',interior:'#FFFFFF',label:''},
 unknown:{border:'#FFFFFF',interior:'#FEFE00',label:''}
};
let history=[],future=[],activeTab='design',zip=null,fontFaceName=null,loadedZip=false,selectedAssetInfo=null,libPage=0,libResults=[],libraryReq=0;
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
function displayColorButtons(type){let el=$(type+'Colors');el.replaceChildren();for(const [key,value] of Object.entries(COLORS)){
 const b=document.createElement('button');b.className='swatch';b.type='button';b.title=key;b.setAttribute('aria-label',key+' '+type+' color');b.dataset.color=value;b.style.setProperty('--c',value);b.onclick=()=>change(type+'Color',value);el.append(b);
 }}
for(const type of ['border','interior'])displayColorButtons(type);
function updateControls(){
 $('role').value=m.role;$('composition').value=m.composition;$('label').value=m.label;$('fontSelect').value=m.font;
 $('autoFit').checked=m.autoFit;$('uppercase').checked=m.uppercase;
 $('selectedArtwork').value=artTitle(m.artwork);$('preset').value='custom';
 for(const b of $('borderStyle').querySelectorAll('button'))b.classList.toggle('selected',b.dataset.value===m.borderStyle);
 for(const type of ['border','interior']){
  $(type+'Color').value=hex(m[type+'Color']);$(type+'ColorText').textContent=hex(m[type+'Color']);
  for(const b of $(type+'Colors').children)b.classList.toggle('selected',b.dataset.color.toLowerCase()===hex(m[type+'Color']).toLowerCase());
 }
 for(const field of ['size','spacing','textY','lineSpacing','glyphScale','symbolCut','glyphX','glyphY']){
  $(field).value=m[field];$(field+'Readout').textContent=m[field]+(field==='size'?'px':field==='glyphScale'?'%':'');
 }
 const edit=['editable','text'].includes(m.composition),glyph=['editable','symbol'].includes(m.composition);
 $('editablePanel').classList.toggle('hidden',!edit);$('glyphPanel').classList.toggle('hidden',!glyph);
 $('compositionHint').textContent={original:'Original source symbol and lettering, with source typography preserved.',editable:'Symbol comes from the selected original.  Text is editable and uses the loaded local font if available.',symbol:'Only the original symbol, with its text removed by the cutoff control.',text:'Custom text only.  No symbol.'}[m.composition];
 $('favoriteArt').textContent=(favorites.has(m.artwork)?'★ Remove favorite':'☆ Favorite artwork');
 $('saveNote').textContent='Autosaved on this browser · private';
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
$('label').oninput=e=>change('label',e.target.value);
$('fontSelect').onchange=e=>change('font',e.target.value);
$('autoFit').onchange=e=>change('autoFit',e.target.checked);
$('uppercase').onchange=e=>change('uppercase',e.target.checked);
for(const field of ['size','spacing','textY','lineSpacing','glyphScale','symbolCut','glyphX','glyphY'])$(field).oninput=e=>change(field,Number(e.target.value));
function switchTab(name){activeTab=name;for(const b of document.querySelectorAll('[data-tab]'))b.classList.toggle('on',b.dataset.tab===name);for(const p of document.querySelectorAll('.tabpane'))p.classList.toggle('on',p.id==='pane-'+name);if(name==='library')updateLibrary();if(name==='sets')renderStateCards();if(name==='recipes')renderRecipeList()}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>switchTab(b.dataset.tab);
$('browseLibrary').onclick=()=>switchTab('library');
$('fontFile').onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;if(f.size>3e6)throw Error('Font exceeds 3 MB');await loadFont(f);toast('Your local font loaded; editable lettering updated.')}catch(err){toast('Font load failed: '+err.message)}finally{e.target.value=''}};
async function loadFont(blob){const name='LocalUAVOSD';let f=new FontFace(name,await blob.arrayBuffer());await f.load();document.fonts.add(f);fontFaceName=name;render();try{await putDB('localFont',blob)}catch{}}
function fontString(size,model){if(model.font==='uav'&&fontFaceName)return `${size}px '${fontFaceName}'`;if(model.font==='condensed')return `600 ${size}px 'Arial Narrow', 'Liberation Sans Narrow', sans-serif`;if(model.font==='system')return `700 ${size}px system-ui, sans-serif`;return `${size}px Consolas, 'Lucida Console', monospace`}
function getArt(id){if(builtins[id])return {info:builtins[id],full:artImages.get(id+'.full'),symbol:artImages.get(id+'.symbol')};return artInfo.get(id)}
function tint(img,shade){if(!img?.complete||!img.naturalWidth)return null;const c=document.createElement('canvas');c.width=288;c.height=288;const cc=c.getContext('2d');cc.drawImage(img,0,0,288,288);cc.globalCompositeOperation='source-in';cc.fillStyle=hex(shade);cc.fillRect(0,0,288,288);return c}
function alphaBBox(img,cut=288){const c=document.createElement('canvas');c.width=288;c.height=288;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,288,288);const d=g.getImageData(0,0,288,288).data;let minX=288,minY=288,maxX=-1,maxY=-1;for(let y=0;y<Math.min(cut,288);y++)for(let x=0;x<288;x++){if(d[(y*288+x)*4+3]>8){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}}return maxX<0?null:{x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1}}
function drawFit(gc,img,box,opts={}){if(!img || !(img.width||img.naturalWidth))return;const bounds=alphaBBox(img,opts.cut||288);if(!bounds)return;const k=Math.min(box.w/bounds.w,box.h/bounds.h,2.6)*(opts.scale||1);const w=bounds.w*k,h=bounds.h*k;gc.drawImage(img,bounds.x,bounds.y,bounds.w,bounds.h,box.x+(box.w-w)/2+(opts.dx||0),box.y+(box.h-h)/2+(opts.dy||0),w,h)}
function charWidth(g,t,tracking){return Array.from(t).reduce((s,ch)=>s+g.measureText(ch).width+tracking,0)-tracking}
function drawTracked(g,t,x,y,tracking){const letters=Array.from(t);let pos=x-charWidth(g,t,tracking)/2;for(const ch of letters){g.fillText(ch,pos,y);pos+=g.measureText(ch).width+tracking}}
function wrapText(g,raw,maxWidth,tracking){const result=[];for(const part of raw.replace(/\r/g,'').split('\n')){if(!part.trim()){result.push('');continue}let line='';for(const word of part.split(/\s+/)){let cand=line?line+' '+word:word;if(charWidth(g,cand,tracking)<=maxWidth){line=cand;continue}if(line){result.push(line);line=''}if(charWidth(g,word,tracking)>maxWidth){let broken='';for(const ch of word){if(broken&&charWidth(g,broken+ch,tracking)>maxWidth){result.push(broken);broken=''}broken+=ch}line=broken}else line=word}result.push(line)}return result}
function drawText(g,model,solo=false){const original=String(model.label||'').trim();if(!original)return;const str=model.uppercase?original.toUpperCase():original;const width=model.borderStyle==='thick'?185:model.borderStyle==='thin'?220:249;let size=clamp(model.size,15,70);const tracking=clamp(model.spacing,-1,10);let lines=[];for(let attempts=0;attempts<75;attempts++){
 g.font=fontString(size,model);lines=wrapText(g,str,width,tracking);
 if(!model.autoFit||(lines.length<=3&&size*model.lineSpacing*lines.length<=(solo?205:109)))break;
 size=Math.max(12,size-1);if(size<=12)break;
 }
 if(lines.length>3){$('previewAlert').textContent='Text exceeds three lines.  Reduce wording or font size.';$('previewAlert').style.display='block';lines=lines.slice(0,3)}
 g.font=fontString(size,model);g.fillStyle=hex(model.interiorColor);g.textBaseline='middle';g.textAlign='left';
 const centerY=solo?144:clamp(model.textY,75,255),dy=size*model.lineSpacing;
 lines.forEach((line,i)=>drawTracked(g,line,144,centerY+(i-(lines.length-1)/2)*dy,tracking));
}
function draw(model,g){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.clearRect(0,0,288,288);g.fillStyle='#000000';g.fillRect(0,0,288,288);
 if(model.borderStyle!=='none'){const layer=tint(artImages.get('border_'+model.borderStyle+'.full'),model.borderColor);if(layer)g.drawImage(layer,0,0)}
 const asset=getArt(model.artwork);
 if(!asset&&model.composition!=='text'){return}
 if(model.composition==='text'){drawText(g,model,true);return}
 const source=asset?.full, symbol=asset?.full;
 if(model.composition==='original'){
  const colored=tint(source,model.interiorColor);if(colored){
   if(builtins[model.artwork] && (builtins[model.artwork].style===model.borderStyle || (model.artwork==='power'&&model.borderStyle==='thick'))){g.drawImage(colored,0,0)}
   else drawFit(g,colored,model.borderStyle==='thick'?{x:45,y:50,w:198,h:186}:model.borderStyle==='thin'?{x:30,y:24,w:228,h:240}:{x:10,y:12,w:268,h:265});
  }
  return;
 }
 const colored=tint(symbol||source,model.interiorColor);
 if(colored){let box;
  if(model.composition==='symbol')box=model.borderStyle==='thick'?{x:58,y:48,w:170,h:183}:{x:38,y:33,w:212,h:218};
  else box=model.borderStyle==='thick'?{x:77,y:37,w:134,h:140}:{x:65,y:27,w:158,h:153};
  drawFit(g,colored,box,{cut:model.symbolCut,scale:clamp(model.glyphScale,40,175)/100,dx:model.glyphX,dy:model.glyphY});
 }
 if(model.composition==='editable')drawText(g,model,false);
}
function render(){
 $('previewAlert').style.display='none';draw(m,ctx);
 if(!getArt(m.artwork)&&m.composition!=='text'){$('previewAlert').textContent='Artwork is not loaded.  Import your original Star Citizen Icons.zip in the Icon Library tab.';$('previewAlert').style.display='block'}thumbctx.clearRect(0,0,288,288);thumbctx.drawImage(canvas,0,0);
 $('previewName').textContent=artTitle(m.artwork);$('previewSource').textContent=builtins[m.artwork]?'Featured original':'Your source archive';
 const t=m.composition==='original'?artTitle(m.artwork):m.composition==='symbol'?'symbol only':shortLabel(m.label)||'no label';
 $('shorthand').textContent=`${m.borderStyle==='none'?'no border':colorName(m.borderColor)+' '+(m.borderStyle==='thick'?'thick border':'border')} · ${colorName(m.interiorColor)} interior · ${t} · ${m.role} state`;
 $('favoriteArt').textContent=favorites.has(m.artwork)?'★ Remove favorite':'☆ Favorite artwork';
}
function dataUrlToImage(data){const im=new Image();im.src=data;im.onload=()=>render();return im}
// Connected-component extraction takes the original complete frame away as a
// single component, including the thick caution frame's inner outline.
function inferCutoff(pixels){const rows=[];for(let y=0;y<288;y++){let count=0;for(let x=0;x<288;x++)if(pixels[(y*288+x)*4+3]>15)count++;rows.push(count)}const runs=[];let start=-1;for(let y=18;y<255;y++){if(rows[y]>3&&start<0)start=y;if(start>=0&&(rows[y]<=3||y===254)){if(y-start>=5)runs.push([start,y]);start=-1}}return runs.length>1?clamp(runs[1][0]-6,60,225):170}
function extractInterior(src){const source=document.createElement('canvas');source.width=source.height=288;const g=source.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,288,288);const imageData=g.getImageData(0,0,288,288),d=imageData.data;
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
 const p=id.slice(8),blob=await zip.blob(p),bm=await createImageBitmap(blob);
 try{const mask=extractInterior(bm);artInfo.set(id,{info:{label:pathName(p),style:'library',source:p},full:mask.full,symbol:mask.full,borderDetected:mask.borderDetected,suggestedCut:mask.suggestedCut});}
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
 zip=reader;loadedZip=true;$('archiveStatus').textContent=`${count.toLocaleString()} original PNGs ready.  Click any result to edit it.`;
 $('libraryBadge').textContent=`${count.toLocaleString()} original icons loaded`;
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
const iconCatalog=FILE_INDEX.map(p=>({id:'archive:'+p,source:p,title:pathName(p),...classification(p),builtin:false}));
const builtByPath=new Map(Object.entries(builtins).map(([k,v])=>['Star Citizen Icons/Custom/'+v.source,k]));
const gallery=iconCatalog.map(v=>({...v,featured:builtByPath.has(v.source),embedded:builtByPath.get(v.source)}));
const catItems=[...new Set(gallery.map(x=>x.category))].sort((a,b)=>a.localeCompare(b));
for(const x of catItems){let opt=document.createElement('option');opt.value=x;opt.textContent=x;$('categoryFilter').append(opt)}
let debounce;
$('search').oninput=()=>{clearTimeout(debounce);debounce=setTimeout(()=>{libPage=0;updateLibrary()},100)};
for(const id of ['categoryFilter','colorFilter','favoritesOnly'])$(id).onchange=()=>{libPage=0;updateLibrary()};
$('prevPage').onclick=()=>{libPage=Math.max(0,libPage-1);updateLibrary()};
$('nextPage').onclick=()=>{libPage++;updateLibrary()};
function libId(item){return item.embedded||item.id}
function updateLibrary(){const query=$('search').value.trim().toLowerCase().replace(/[-_]/g,' ');const terms=query.split(/\s+/).filter(Boolean);
 libResults=gallery.filter(it=>{if($('categoryFilter').value!=='all'&&it.category!==$('categoryFilter').value)return false;if($('colorFilter').value!=='all'&&it.shade!==$('colorFilter').value)return false;if($('favoritesOnly').checked&&!favorites.has(libId(it))&&!favorites.has(it.id))return false;const search=(it.title+' '+it.category+' '+it.shade+' '+it.source).toLowerCase().replace(/[-_]/g,' ');return terms.every(term=>search.includes(term))});
 libResults.sort((a,b)=>Number(b.featured)-Number(a.featured)||Number(favorites.has(libId(b)))-Number(favorites.has(libId(a)))||a.title.localeCompare(b.title));
 const pages=Math.max(1,Math.ceil(libResults.length/PAGE));libPage=Math.min(libPage,pages-1);
 $('libSummary').textContent=`${libResults.length.toLocaleString()} matching originals · ${loadedZip?'image previews ready':'load ZIP for full previews'}`;
 $('pageStatus').textContent=`Page ${libPage+1} / ${pages}`;$('prevPage').disabled=!libPage;$('nextPage').disabled=libPage>=pages-1;
 const frag=document.createDocumentFragment(),previews=[];
 for(const item of libResults.slice(libPage*PAGE,(libPage+1)*PAGE)){const id=libId(item);const b=document.createElement('button');b.className='libItem'+(m.artwork===id?' active':'');b.title=item.source;b.dataset.id=id;
 const preview=document.createElement('div');preview.className='placeholder';preview.textContent=loadedZip?'Loading…':'ZIP';b.append(preview);
 const name=document.createElement('div');name.className='iname';name.textContent=item.title;b.append(name);
 const info=document.createElement('div');info.className='labelmini';info.textContent=item.category+' · '+item.shade;b.append(info);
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
function attachThumb(element,placeholder,src){if(!element.isConnected)return;const im=document.createElement('img');im.loading='lazy';im.alt='';im.src=src;im.onerror=()=>im.replaceWith(placeholder);placeholder.replaceWith(im)}
function toggleFavorite(id){if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{storage.setItem('sc-studio-favorites-v1',JSON.stringify([...favorites]))}catch{}$('favoriteArt').textContent=favorites.has(m.artwork)?'★ Remove favorite':'☆ Favorite artwork';if(activeTab==='library')updateLibrary()}
$('favoriteArt').onclick=()=>toggleFavorite(m.artwork);
$('customArt').onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;if(f.size>4e6)throw Error('PNG exceeds 4 MB');const bitmap=await createImageBitmap(f);const masked=extractInterior(bitmap);bitmap.close();const id='custom:'+uid();artInfo.set(id,{full:masked.full,symbol:masked.full,info:{label:f.name.replace(/\.png$/i,''),source:f.name,style:'custom'},borderDetected:masked.borderDetected});patch({artwork:id,composition:'original',label:f.name.replace(/\.png$/i,'').toUpperCase(),symbolCut:masked.suggestedCut});switchTab('design');toast('Custom artwork imported.  Export a recipe to preserve it across browsers.')}catch(err){toast(err.message)}finally{e.target.value=''}};
function cleanModel(x){const d=defaults();const allowed=['role','artwork','borderStyle','borderColor','interiorColor','composition','label','font','size','autoFit','uppercase','spacing','textY','lineSpacing','glyphScale','symbolCut','glyphX','glyphY'];for(const k of allowed)if(x[k]!==undefined)d[k]=x[k];d.borderColor=hex(d.borderColor);d.interiorColor=hex(d.interiorColor);if(!['thin','thick','none'].includes(d.borderStyle))d.borderStyle='thin';if(!['original','editable','symbol','text'].includes(d.composition))d.composition='original';d.label=String(d.label).slice(0,72);
 d.size=clamp(Number(d.size)||34,15,70);
 d.spacing=clamp(d.spacing,-1,10);
 d.textY=clamp(d.textY||220,80,252);
 d.symbolCut=clamp(d.symbolCut||176,90,235);
 d.glyphScale=clamp(d.glyphScale||100,40,175);
 d.lineSpacing=clamp(d.lineSpacing||1.12,.75,1.5);
 d.glyphX=clamp(d.glyphX,-65,65);d.glyphY=clamp(d.glyphY,-65,65);
 d.version=2;return d}
function recipe(){return {format:'SC-SMART-DECK-ICON-RECIPE',version:2,background:'#000000',size:288,recipe:deepCopy(m),source:{artwork:m.artwork,origin:builtins[m.artwork]?'embedded original':m.artwork.startsWith('archive:')?'original owner archive':'local',...(m.artwork.startsWith('custom:')&&artInfo.get(m.artwork)?.full?.src?{assetData:artInfo.get(m.artwork).full.src}:{})},note:'Complete border is one graphic.  Interior is symbol and lettering only.  Background always black.'}}
function importRecipeJSON(x){if(x.format!=='SC-SMART-DECK-ICON-RECIPE'||x.background!=='#000000')throw Error('Invalid or non-black-background recipe');const model=x.version===2?x.recipe:{borderStyle:x.border?.style,borderColor:x.border?.color,interiorColor:x.interior?.color,artwork:x.interior?.artwork,composition:x.interior?.composition,label:x.interior?.label,size:x.interior?.labelSize,role:x.role};if(!model)throw Error('Missing recipe');
 if(typeof x.source?.assetData==='string'&&x.source.assetData.startsWith('data:image/png;base64,')&&x.source.assetData.length<2e6&&typeof model.artwork==='string'&&model.artwork.startsWith('custom:')){
  const img=dataUrlToImage(x.source.assetData);artInfo.set(model.artwork,{info:{label:'Imported custom artwork',style:'custom',source:'recipe'},full:img,symbol:img,borderDetected:false});
 }
 m=cleanModel(model);history=[];future=[];persistCurrent();updateControls();if(m.artwork.startsWith('archive:')&&!zip){toast('Recipe loaded.  Import the original icon ZIP to see its artwork.')}else{if(m.artwork.startsWith('archive:'))ensureArtLoaded(m.artwork).catch(e=>toast(e.message));toast('Recipe imported successfully.')}}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
async function canvasBlob(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG conversion failed')),'image/png'))}
const baseFilename=()=>`SC-${slug(m.artwork.replace(/^archive:/,''))}-${m.borderStyle}-${slug(colorName(m.borderColor))}-${slug(colorName(m.interiorColor))}`;
async function downloadPNG(){download(await canvasBlob(canvas),baseFilename()+'.png');toast('288 × 288 PNG exported.')}
$('downloadPng').onclick=()=>downloadPNG().catch(e=>toast(e.message));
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
$('exportStates').onclick=async()=>{try{const files=[];const manifest={format:'SC-SMART-DECK-ICON-SET',version:1,size:288,background:'#000000',source:recipe(),states:{}};for(const state of ['on','off','unknown']){const c=document.createElement('canvas');c.width=c.height=288;draw(variantModel(state),c.getContext('2d'));const data=new Uint8Array(await(await canvasBlob(c)).arrayBuffer());const name=`${slug(m.label||artTitle(m.artwork))}-${state}.png`;files.push({name,data});manifest.states[state]={file:name,meaning:state==='unknown'?'state not confirmed':'telemetry-confirmed '+state,colors:sets[state]}}files.push({name:'manifest.json',data:JSON.stringify(manifest,null,2)});download(zipPack(files),`SC-${slug(m.label||'state-icon')}-state-set.zip`);toast('Exported ON / OFF / UNKNOWN PNGs + manifest.')}catch(e){toast('Export failed: '+e.message)}};
// Restore cached material or activate the self-contained full-library edition.
(async()=>{
 try{const blob=await getDB('localFont');if(blob)await loadFont(blob)}catch{}
 const inline=$('embeddedOriginalArchive');
 if(inline){try{
  $('archiveStatus').textContent='Loading bundled original library…';
  // The full-library edition contains the user's own source ZIP in base64.
  const raw=atob(inline.textContent.trim());const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  inline.remove(); zip=new ZipSource(bytes.buffer);loadedZip=true;
  const count=[...zip.files.keys()].filter(k=>k.toLowerCase().endsWith('.png')).length;
  $('archiveStatus').textContent=`${count.toLocaleString()} original PNGs built in and available offline.`;
  $('libraryBadge').textContent=`${count.toLocaleString()} originals built in`;
  updateLibrary();if(m.artwork.startsWith('archive:'))await ensureArtLoaded(m.artwork);
  return;
 }catch(e){console.warn('Embedded archive unavailable',e);toast('Full library could not initialize: '+e.message)}}
 try{const blob=await getDB('iconArchive');if(blob){await initZip(blob,false);toast('Your original icon library was restored from local cache.')}}catch(e){console.warn('Archive restore skipped:',e)}
})();
window.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();if(k==='s'){e.preventDefault();switchTab('recipes');saveRecipe()}else if(k==='e'){e.preventDefault();downloadPNG()}else if(k==='z'&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)){e.preventDefault();e.shiftKey?redo():undo()}});
updateControls();
})();