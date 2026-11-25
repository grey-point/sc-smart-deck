(() => {
'use strict';
const {controls,groups}=window.SC_CATALOG;
const action='com.jbj.sc-smart-deck.ship-toggle';
const $=id=>document.getElementById(id);
const own=(obj,key)=>Object.hasOwn(obj||{},key);
const directId=s=>s.function==='metric'?(own(controls,'metric_'+s.metric)?'metric_'+s.metric:'metric_hydrogen'):s.function==='annunciator'?(own(controls,'warning_'+s.warning)?'warning_'+s.warning:'warning_misl'):own(controls,s.function)?s.function:'gear';
let socket,context,settings={},selected='gear',ship=null,scope='global',activeTab='control',status={},report={},compact={},requestPending=false,artSignature='',settingsSignature='',pendingUntil=0;
const current=()=>controls[selected];
const error=t=>$('err').textContent=t||'';
function send(event,payload){if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({event,action,context,...(payload?{payload}:{})}));}
function save(){pendingUntil=Date.now()+1200;settingsSignature=JSON.stringify(settings);send('setSettings',settings);send('sendToPlugin',{request:'status'});}
function requestStatus(){send('sendToPlugin',{request:'status'});}
function selectTab(tab){activeTab=tab;for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===tab));for(const id of ['control','artwork','diagnostics'])$(id).hidden=id!==tab;if(tab==='artwork')renderArt();if(tab==='diagnostics')renderDiagnostics();}
for(const b of document.querySelectorAll('[data-tab]'))b.addEventListener('click',()=>selectTab(b.dataset.tab));
function populate(){
 const filter=$('search').value.trim().toLowerCase(), select=$('function');select.replaceChildren();let n=0;
 for(const group of groups){const options=Object.entries(controls).filter(([id,c])=>c.group===group&&(id===selected||!filter||(c.label+' '+group+' '+id.replaceAll('_',' ')).toLowerCase().includes(filter))).sort((a,b)=>a[1].label.localeCompare(b[1].label));if(!options.length)continue;
  const g=document.createElement('optgroup');g.label=group;
  for(const [id,c] of options){const opt=document.createElement('option');opt.value=id;opt.textContent=c.label;g.appendChild(opt);n++;}select.appendChild(g);
 }select.value=selected;$('results').textContent=filter?n+' matching functions (including current selection)':Object.keys(controls).length+' functions';
}
$('search').addEventListener('input',populate);
$('function').addEventListener('change',()=>{const next=$('function').value;if(!own(controls,next)||next===selected)return;
 // Keep per-function user choices if switching back. Never destroy an existing button's original configuration.
 const saved={...(settings.functionSettings||{})};const previous={...settings};delete previous.functionSettings;Object.defineProperty(saved,selected,{value:previous,enumerable:true,writable:true,configurable:true});
 const old=own(saved,next)?saved[next]:{};settings={...old,function:next,functionSettings:saved};delete settings.testPage;selected=next;scope='global';$('artScope').value='global';status={};artSignature='';$('search').value='';populate();renderControl();if(activeTab==='artwork')renderArt();save();
});
function renderControl(){
 const c=current(),isMetric=c.kind==='metric',isRoute=c.kind==='routing',display=!!c.displayOnly;
 $('selectedName').textContent=c.label;$('inputSettings').hidden=display;$('displayHelp').hidden=!display||isRoute;$('thresholds').hidden=!isMetric;$('autoHelp').hidden=!isRoute;
 $('pressMode').value=settings.pressMode==='display'||(settings.pressMode!=='hotkey'&&!(settings.hotkey??c.hotkey))?'display':'hotkey';
 $('hotkeyRow').hidden=$('pressMode').value==='display';
 $('hotkey').value=typeof settings.hotkey==='string'?settings.hotkey:c.hotkey||'';
 $('hotkeyHelp').textContent=c.hotkey?'Profile default: '+c.hotkey+(c.holdMs?' (hold '+c.holdMs+' ms)':'')+'.':'No default assigned. Enter your in-game binding.';
 $('warnBelow').value=settings.warnBelow??'';$('warnAbove').value=settings.warnAbove??'';$('units').textContent=c.unit?'('+c.unit+')':'';
 $('controlHint').textContent=c.kind==='toggle'&&!c.displayOnly?'The image follows reported game state, not button presses.':'';
 updateLive();
}
$('pressMode').addEventListener('change',()=>{settings.pressMode=$('pressMode').value;renderControl();save();});
$('hotkey').addEventListener('change',()=>{settings.hotkey=$('hotkey').value.trim();save();});
$('resetHotkey').addEventListener('click',()=>{delete settings.hotkey;renderControl();save();});
for(const id of ['warnBelow','warnAbove'])$(id).addEventListener('change',()=>{const v=$(id).value.trim();if(v&&!Number.isFinite(Number(v))){error('Enter a numeric threshold or leave blank.');return;}error('');if(v)settings[id]=v;else delete settings[id];save();});
function updateLive(){
 const c=current(),matching=status.control===selected,diag=report||{};
 $('connection').textContent=diag.actor==='fresh'||diag.vehicle==='fresh'?'LIVE connected':'No live telemetry';$('connection').dataset.live=String(diag.actor==='fresh'||diag.vehicle==='fresh');
 $('preview').src=matching&&status.preview?status.preview:'../imgs/unknown.png';
 const state=matching?status.state:'unknown';
 let label=state==='on'?(c.on||'LIVE'):state==='off'?(c.off||'OFF'):state==='moving'?'Moving':state==='unavailable'?'State not reported':'Waiting for data';
 if(c.kind==='metric')label=matching&&status.reading!=null?String(Number(status.reading.toFixed(2)))+(c.unit?' '+c.unit:''):'No data';
 if(c.kind==='warning')label=matching&&status.reading?status.reading:'No data';
 if(selected==='context')label=diag.context||'Unknown';
 if(selected==='ship_identity')label=diag.ship?.displayName||diag.ship?.name||'No ship';
 if(c.kind==='routing'){label=diag.autoContext?.armed?'Armed':'Paused';$('autoStatus').textContent=(diag.autoContext?.supported?'Supported device':'Device support not confirmed')+' · '+label;}
 $('reading').textContent=label;$('gameContext').textContent=[diag.context&&diag.context!=='unknown'?diag.context.replace('-',' '):'No game context',diag.ship?.displayName||diag.ship?.name].filter(Boolean).join(' · ');
}
function artworkScope(){return scope==='ship'&&ship?.key&&own(settings.shipArtwork,ship.key)?settings.shipArtwork[ship.key]:scope==='ship'?{}:settings;}
function setArtwork(field,value){if(scope==='ship'&&ship?.key){const map={...(settings.shipArtwork||{})},entry={...artworkScope()};if(value===undefined)delete entry[field];else entry[field]=value;Object.defineProperty(map,ship.key,{value:entry,enumerable:true,writable:true,configurable:true});settings.shipArtwork=map;}else if(value===undefined)delete settings[field];else settings[field]=value;artSignature='';renderArt();save();}
function renderArt(){
 const c=current(),can=c.kind==='toggle',a=artworkScope(),defaults=status.control===selected?status.defaultArtwork||{}:{};
 $('artSettings').hidden=!can;$('generatedHelp').hidden=can;$('artIntro').textContent=c.label;
 if(!can)return;
 $('artScope').options[1].disabled=!ship?.key;$('artScope').options[1].textContent=ship?.key?(ship.displayName||ship.name||ship.key)+' only':'Current ship only';
 $('artScope').value=scope;$('scopeHelp').textContent=scope==='ship'?'Overrides for this ship class. Other ships retain the default.':'Applies unless a ship-specific override exists.';
 const signature=JSON.stringify([selected,scope,ship?.key,defaults,a.imageOn,a.imageOff,a.imageStatic,a.imageUnknown,settings.imageOn,settings.imageOff,settings.imageStatic,settings.imageUnknown]);if(signature===artSignature)return;artSignature=signature;
 const rows=[['imageOn',c.on||'ON','on'],['imageOff',c.off||'OFF','off'],['imageStatic','State not reported','unavailable'],['imageUnknown','Disconnected / unknown','unknown']];
 $('artRows').replaceChildren(...rows.map(([field,title,key])=>{
  const row=document.createElement('div');row.className='art';const img=document.createElement('img');img.alt=title;img.src=a[field]||settings[field]||defaults[key]||'../imgs/unknown.png';const div=document.createElement('div'),strong=document.createElement('strong');strong.textContent=title;div.appendChild(strong);
  const buttons=document.createElement('div');buttons.className='row';const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';
  const choose=document.createElement('button');choose.type='button';choose.textContent='Choose image';choose.addEventListener('click',()=>file.click());const reset=document.createElement('button');reset.type='button';reset.textContent=scope==='ship'?'Use default':'Reset';reset.disabled=!a[field];reset.addEventListener('click',()=>setArtwork(field,undefined));
  file.addEventListener('change',async()=>{const fn=selected,targetScope=scope,targetShip=ship?.key;try{const f=file.files?.[0];if(!f)return;const data=await readIcon(f);if(fn!==selected||targetScope!==scope||(scope==='ship'&&targetShip!==ship?.key))throw Error('Selection changed. Choose the image again.');setArtwork(field,data);error('');}catch(e){error(e.message);}finally{file.value='';}});
  buttons.append(choose,reset,file);div.appendChild(buttons);const hint=document.createElement('small');hint.textContent=a[field]?'Custom':scope==='ship'&&settings[field]?'Inherited from all ships':'Bundled';div.appendChild(hint);row.append(img,div);return row;
 }));
}
async function readIcon(file){if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Choose PNG, JPEG or WebP.');if(file.size>2*1024*1024)throw Error('Image exceeds 2 MB.');const img=await createImageBitmap(file);try{const c=document.createElement('canvas');c.width=c.height=288;const x=c.getContext('2d'),s=Math.min(288/img.width,288/img.height),w=img.width*s,h=img.height*s;x.drawImage(img,(288-w)/2,(288-h)/2,w,h);const data=c.toDataURL('image/png');if(data.length>450000)throw Error('Resized image is too large.');return data;}finally{img.close();}}
$('artScope').addEventListener('change',()=>{scope=$('artScope').value;artSignature='';renderArt();});
function renderDiagnostics(){
 $('diagStatus').textContent='Actor: '+(report.actor||'unknown')+' · Vehicle: '+(report.vehicle||'unknown')+' · '+(report.context||'unknown');
 $('schemaStatus').textContent=(report.schema?.source||'Reference schema')+' | '+(report.schema?.status||'Waiting');$('inspectSchema').disabled=!!report.schema?.busy;
 const {explorer,wireLayout,...rest}=report;let prev={};compact={...rest,recentChanges:(report.recentChanges||[]).map(({states,...r})=>{const delta=Object.fromEntries(Object.entries(states||{}).filter(([k,v])=>prev[k]!==v));prev=states||{};return {...r,states:delta};})};
 if(document.activeElement!==$('diagText'))$('diagText').value=JSON.stringify(compact.recentChanges,null,2);
 if($('explorerDetails').open)renderExplorer();
}
function renderExplorer(){const q=$('fieldSearch').value.toLowerCase();$('explorer').replaceChildren(...(report.explorer||[]).filter(r=>(r.path+' '+r.value+' '+r.presence).toLowerCase().includes(q)).slice(0,400).map(r=>{const div=document.createElement('div');div.className='entry';const name=document.createElement('strong');name.textContent=r.path;const br=document.createElement('br');const value=document.createElement('span');value.textContent=String(r.value)+' ['+r.presence+']';div.append(name,br,value);return div;}));}
$('fieldSearch').addEventListener('input',renderExplorer);$('explorerDetails').addEventListener('toggle',()=>{if($('explorerDetails').open)renderExplorer();});
$('inspectSchema').addEventListener('click',()=>{const path=$('exePath').value.trim().replace(/^"|"$/g,'');if(!path){error('Enter the LIVE StarCitizen.exe path.');return;}error('');send('sendToPlugin',{request:'inspectLiveSchema',path});});
async function copy(value){const content=JSON.stringify(value,null,2);try{await navigator.clipboard.writeText(content);}catch{const temp=document.createElement('textarea');temp.value=content;document.body.appendChild(temp);temp.select();const ok=document.execCommand('copy');temp.remove();if(!ok){$('copyStatus').textContent='Copy failed. Select text in Recent state changes.';return;}}$('copyStatus').textContent='Copied to clipboard.';}
$('copyDiagnostics').addEventListener('click',()=>{renderDiagnostics();void copy(compact);});$('copyFull').addEventListener('click',()=>void copy(report));
function loadSettings(next){const sig=JSON.stringify(next);if(sig===settingsSignature)return;if(Date.now()<pendingUntil)return;settings=next||{};settingsSignature=sig;selected=directId(settings);scope='global';artSignature='';populate();renderControl();if(activeTab==='artwork')renderArt();}
window.connectElgatoStreamDeckSocket=(port,uuid,event,info,actionInfo)=>{
 context=uuid;try{const v=JSON.parse(actionInfo||'{}');settings=v.payload?.settings||v.settings||{};}catch{settings={};}selected=directId(settings);settingsSignature=JSON.stringify(settings);populate();renderControl();
 socket=new WebSocket('ws://127.0.0.1:'+port);socket.addEventListener('open',()=>{socket.send(JSON.stringify({event,uuid}));send('getSettings');requestStatus();});
 socket.addEventListener('message',e=>{try{const msg=JSON.parse(e.data);if(msg.event==='didReceiveSettings')loadSettings(msg.payload?.settings||{});if(msg.event==='sendToPropertyInspector'&&msg.payload?.event==='status'){status=msg.payload;report=status.diagnostics||{};const old=ship?.key;ship=report.ship||null;if(scope==='ship'&&!ship)scope='global';updateLive();if(activeTab==='artwork'){if(old!==ship?.key)artSignature='';renderArt();}if(activeTab==='diagnostics')renderDiagnostics();}}catch(e){error(e.message);}});
 socket.addEventListener('close',()=>{$('connection').textContent='Disconnected';$('connection').dataset.live='false';});
};setInterval(requestStatus,1500);
})();
