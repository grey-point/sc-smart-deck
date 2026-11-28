(() => {
'use strict';
const {importIcon:readIcon,selectedPath}=window.SC_IMAGE_IMPORT;
let artworkRequestId=0;
const artworkRequests=new Map();
function receiveArtwork(p){const req=artworkRequests.get(p.id);if(!req)return;const fail=message=>{clearTimeout(req.timer);artworkRequests.delete(p.id);req.reject(Error(message));};if(p.error){fail(p.error);return;}if(!Number.isInteger(p.total)||p.total<1||p.total>128||!Number.isInteger(p.index)||p.index<0||p.index>=p.total||typeof p.data!=='string'||p.data.length>132000){fail('Invalid image transfer. Try again.');return;}if(req.total!==undefined&&req.total!==p.total){fail('Image transfer changed. Try again.');return;}req.total=p.total;req.mime=p.mime;req.chunks.set(p.index,p.data);if(req.chunks.size===req.total){clearTimeout(req.timer);artworkRequests.delete(p.id);try{const parts=[];for(let i=0;i<req.total;i++){const b=atob(req.chunks.get(i));parts.push(Uint8Array.from(b,c=>c.charCodeAt(0)));}req.resolve(new Blob(parts,{type:req.mime}));}catch{req.reject(Error('Image transfer could not be decoded.'));}}}
function requestArtwork(path){return new Promise((resolve,reject)=>{if(socket?.readyState!==WebSocket.OPEN){reject(Error('Stream Deck is disconnected.'));return;}const id='art-'+(++artworkRequestId)+'-'+Date.now();const timer=setTimeout(()=>{artworkRequests.delete(id);reject(Error('Reading the selected image timed out. Try again.'));},15000);artworkRequests.set(id,{resolve,reject,timer,chunks:new Map()});send('sendToPlugin',{request:'readArtworkFile',id,path});});}
const {controls,groups}=window.SC_CATALOG;
const action='com.jbj.sc-smart-deck.ship-toggle';
const $=id=>document.getElementById(id);
const own=(obj,key)=>Object.hasOwn(obj||{},key);
const directId=s=>s.function==='metric'?(own(controls,'metric_'+s.metric)?'metric_'+s.metric:'metric_hydrogen'):s.function==='annunciator'?(own(controls,'warning_'+s.warning)?'warning_'+s.warning:'warning_misl'):own(controls,s.function)?s.function:'gear';
let socket,context,settings={},selected='gear',ship=null,scope='global',activeTab='control',status={},report={},compact={},requestPending=false,artSignature='',settingsSignature='',pendingUntil=0;
const current=()=>controls[selected];
const styledDefaults={metric_thirst:{warnBelow:25,criticalBelow:10},metric_hunger:{warnBelow:25,criticalBelow:10},metric_oxygen:{warnBelow:25,criticalBelow:10},metric_intoxication:{},metric_pressure:{},metric_temp:{},metric_gravity:{},metric_hydrogen:{warnBelow:25,criticalBelow:10},metric_quantum:{warnBelow:25,criticalBelow:10},metric_boost:{warnBelow:25,criticalBelow:10},metric_atmo_density:{},metric_g_force:{},metric_heading:{},metric_radar_altitude:{},metric_speed:{},metric_vertical_speed:{},metric_altitude:{},metric_external_temp:{warnBelow:0,warnAbove:40,criticalBelow:-30,criticalAbove:60},metric_radiation:{warnAbove:0,criticalAbove:1},metric_health:{warnBelow:75,criticalBelow:25}};
// Threshold storage remains Celsius, including existing custom values.
const displayThreshold=v=>['metric_external_temp','metric_temp'].includes(selected)&&v!==''&&v!=null&&Number.isFinite(Number(v))?String(Number((Number(v)*9/5+32).toFixed(8))):v;
const storeThreshold=v=>['metric_external_temp','metric_temp'].includes(selected)?String((Number(v)-32)*5/9):v;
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
 const old=own(saved,next)?saved[next]:{};const autoPage=settings.autoPage,autoProfileVersion=settings.autoProfileVersion;settings={...old,function:next,functionSettings:saved};if(Number.isInteger(autoPage))settings.autoPage=autoPage;if(autoProfileVersion)settings.autoProfileVersion=autoProfileVersion;delete settings.testPage;selected=next;scope='global';$('artScope').value='global';status={};artSignature='';$('search').value='';populate();renderControl();if(activeTab==='artwork')renderArt();save();
});
function renderControl(){
 const c=current(),isMetric=c.kind==='metric',isRoute=c.kind==='routing',display=!!c.displayOnly;
 $('selectedName').textContent=c.label;$('inputSettings').hidden=isRoute;$('displayHelp').hidden=true;$('thresholds').hidden=!isMetric||['metric_decoys','metric_noise'].includes(selected);$('autoHelp').hidden=!isRoute;
 $('pressMode').value=settings.pressMode==='display'||(settings.pressMode!=='hotkey'&&!(settings.hotkey??c.hotkey))?'display':'hotkey';
 $('hotkeyRow').hidden=$('pressMode').value==='display';
 $('hotkey').value=typeof settings.hotkey==='string'?settings.hotkey:c.hotkey||'';
 $('hotkeyHelp').textContent=c.hotkey?'Profile default: '+c.hotkey+(c.holdMs?' (hold '+c.holdMs+' ms)':'')+'.':'No default assigned. Enter your in-game binding.';
 const defaults=styledDefaults[selected];$('criticalThresholds').hidden=!defaults;for(const id of ['warnBelow','warnAbove','criticalBelow','criticalAbove']){$(id).value=displayThreshold(settings[id]??'');$(id).placeholder=defaults?.[id]===undefined?'Off':String(displayThreshold(defaults[id]));}$('thresholdHelp').textContent=defaults?(['metric_external_temp','metric_temp'].includes(selected)?'Thresholds in °F. Blank uses the indicated provisional default.':'Blank uses the indicated default; defaults are provisional gameplay thresholds. Radiation critical triggers at or above its threshold.'):'Leave blank to disable. Thresholds use the displayed units.';$('units').textContent=c.unit?'('+c.unit+')':'';
 $('controlHint').textContent=c.kind==='toggle'&&!c.displayOnly?'The image follows reported game state, not button presses.':'';
 updateLive();
}
$('pressMode').addEventListener('change',()=>{settings.pressMode=$('pressMode').value;renderControl();save();});
$('hotkey').addEventListener('change',()=>{settings.hotkey=$('hotkey').value.trim();save();});
$('resetHotkey').addEventListener('click',()=>{delete settings.hotkey;renderControl();save();});
for(const id of ['warnBelow','warnAbove','criticalBelow','criticalAbove'])$(id).addEventListener('change',()=>{const v=$(id).value.trim();if(v&&!Number.isFinite(Number(v))){error('Enter a numeric threshold or leave blank.');return;}error('');if(v)settings[id]=storeThreshold(v);else delete settings[id];save();});
const contextNames={pilot:'Pilot seat','on-foot':'On foot',gunner:'Gunner seat',crew:'Crew',eva:'EVA',seated:'Other seated'};
let autoPageSignature='';
function updateAutoPages(){
 const a=status.autoPages;if(!a)return;
 $('autoPageControls').hidden=!a.supported;
 $('autoPageStatus').textContent=!a.supported?'This profile is for the standard 15-key Stream Deck.':(a.enabled?'Enabled':'Paused')+' · '+(a.active?'Auto Pages profile':'Original or other profile');
 const req=a.lastRequest;if(req){const dest=a.pages[req.page]||'Unknown page';const text={sent:'Switch requested; waiting for page',confirmed:'Page confirmed',unconfirmed:'Stream Deck has not confirmed the switch. Check for a profile installation prompt, then retry.', 'not sent':'Switch could not be sent', 'send failed':'Switch command failed'}[req.status]||req.status;$('autoPageStatus').textContent+=' · '+dest+': '+text;}
 if(!a.supported)return;
 const sig=JSON.stringify([a.routes,a.pages,a.enabled]);if(sig===autoPageSignature)return;autoPageSignature=sig;
 $('autoPageEnabled').checked=!!a.enabled;
 $('autoPageRoutes').replaceChildren(...Object.entries(contextNames).map(([id,name])=>{const div=document.createElement('div'),label=document.createElement('label'),select=document.createElement('select');label.textContent=name;select.id='route-'+id;label.htmlFor=select.id;const no=document.createElement('option');no.value='';no.textContent='Do not switch';select.appendChild(no);for(let i=0;i<a.pages.length;i++){const op=document.createElement('option');op.value=String(i);op.textContent=a.pages[i];select.appendChild(op);}select.value=a.routes[id]===null?'':String(a.routes[id]);select.addEventListener('change',saveAutoPages);div.append(label,select);return div;}));
}
function saveAutoPages(){const a=status.autoPages;if(!a?.supported)return;const routes={};for(const id of Object.keys(contextNames)){const v=$('route-'+id)?.value;routes[id]=v==null||v===''?null:Number(v);}const config={enabled:$('autoPageEnabled').checked,routes};send('sendToPlugin',{request:'configureAutoPages',config});}
$('autoPageEnabled').addEventListener('change',saveAutoPages);
$('openAutoPages').addEventListener('click',()=>send('sendToPlugin',{request:'launchAutoPages'}));
function updateLive(){
 updateAutoPages();
 const c=current(),matching=status.control===selected,diag=report||{};
 $('connection').textContent=diag.actor==='fresh'||diag.vehicle==='fresh'?'LIVE connected':'No live telemetry';$('connection').dataset.live=String(diag.actor==='fresh'||diag.vehicle==='fresh');
 $('preview').src=matching&&status.preview?status.preview:'../imgs/unknown.png';
 const state=matching?status.state:'unknown';
 let label=state==='on'?(c.on||'LIVE'):state==='off'?(c.off||'OFF'):state==='moving'?'Update pending':state==='unavailable'?'State not reported':'Waiting for data';
 if(selected.startsWith('power_')&&matching&&status.power){const v=status.power.visual;label=({on:'ON',off:'OFF',minor:'Minor warning',minor_flash:'Minor flashing',major:'Major warning',major_flash:'Major flashing',unknown:'No data'})[v]||label;}
 if(c.kind==='metric')label=matching&&status.reading!=null?String(['metric_external_temp','metric_temp'].includes(selected)?Math.round(status.reading):Number(status.reading.toFixed(2)))+(c.unit?' '+c.unit:''):'No data';
 if(c.kind==='warning')label=matching&&status.reading?status.reading:'No data';
 if(selected==='context')label=diag.context||'Unknown';
 if(selected==='ship_identity')label=diag.ship?.displayName||diag.ship?.name||'No ship';
 if(c.kind==='routing'){const a=status.autoPages;label=a?.active?(a.enabled?'Enabled':'Paused'):(diag.autoContext?.armed?'Armed':'Paused');$('autoStatus').textContent=a?.active?'Press this key to enable or pause page routing.':(diag.autoContext?.supported?'Supported device':'Device support not confirmed')+' · '+label;}
 $('reading').textContent=label;$('gameContext').textContent=[diag.context&&diag.context!=='unknown'?diag.context.replace('-',' '):'No game context',diag.ship?.displayName||diag.ship?.name].filter(Boolean).join(' · ');
}
function artworkScope(){return scope==='ship'&&ship?.key&&own(settings.shipArtwork,ship.key)?settings.shipArtwork[ship.key]:scope==='ship'?{}:settings;}
function setArtwork(field,value){if(scope==='ship'&&ship?.key){const map={...(settings.shipArtwork||{})},entry={...artworkScope()};if(value===undefined)delete entry[field];else entry[field]=value;Object.defineProperty(map,ship.key,{value:entry,enumerable:true,writable:true,configurable:true});settings.shipArtwork=map;}else if(value===undefined)delete settings[field];else settings[field]=value;artSignature='';renderArt();save();}
function renderArt(){
 const c=current(),can=c.kind==='toggle'&&selected!=='breathable'&&!selected.startsWith('power_'),a=artworkScope(),defaults=status.control===selected?status.defaultArtwork||{}:{};
 $('artSettings').hidden=!can;$('generatedHelp').hidden=can;$('artIntro').textContent=c.label;$('generatedHelp').textContent=selected.startsWith('power_')?'Standardized power artwork follows actual power and supported annunciator warnings. Custom state images are overridden.':'Artwork is generated from live readings. Custom state images are not used by this function.';
 if(!can)return;
 $('artScope').options[1].disabled=!ship?.key;$('artScope').options[1].textContent=ship?.key?(ship.displayName||ship.name||ship.key)+' only':'Current ship only';
 $('artScope').value=scope;$('scopeHelp').textContent=scope==='ship'?'Overrides for this ship class. Other ships retain the default.':'Applies unless a ship-specific override exists.';
 const signature=JSON.stringify([selected,scope,ship?.key,defaults,a.imageOn,a.imageOff,a.imageStatic,a.imageUnknown,settings.imageOn,settings.imageOff,settings.imageStatic,settings.imageUnknown]);if(signature===artSignature)return;artSignature=signature;
 const rows=[['imageOn',c.on||'ON','on'],['imageOff',c.off||'OFF','off'],['imageStatic','State not reported','unavailable'],['imageUnknown','Disconnected / unknown','unknown']];
 $('artRows').replaceChildren(...rows.map(([field,title,key])=>{
  const row=document.createElement('div');row.className='art';const img=document.createElement('img');img.alt=title;img.src=a[field]||settings[field]||defaults[key]||'../imgs/unknown.png';const div=document.createElement('div'),strong=document.createElement('strong');strong.textContent=title;div.appendChild(strong);
  const buttons=document.createElement('div');buttons.className='row';const file=document.createElement('input');file.type='file';file.accept='.png,.jpg,.jpeg,.webp,.gif,.bmp,image/png,image/jpeg,image/webp,image/gif,image/bmp';
  const choose=document.createElement('button');choose.type='button';choose.textContent='Choose image';choose.addEventListener('click',()=>file.click());const reset=document.createElement('button');reset.type='button';reset.textContent=scope==='ship'?'Use default':'Reset';reset.disabled=!a[field];reset.addEventListener('click',()=>setArtwork(field,undefined));
  const pathRow=document.createElement('div');pathRow.className='row';pathRow.hidden=true;const pathInput=document.createElement('input');pathInput.type='text';pathInput.placeholder='Paste full image path';const pathLoad=document.createElement('button');pathLoad.type='button';pathLoad.textContent='Load';pathRow.append(pathInput,pathLoad);
  async function applyFile(path,f){const fn=selected,targetScope=scope,targetShip=ship?.key;try{error('');choose.disabled=true;choose.textContent='Importing…';pathLoad.disabled=true;
    // Elgato's picker returns an encoded path with a zero-byte browser File. Read the actual disk file through the plugin.
    const source=path?await requestArtwork(path):f;
    if(!source?.size){pathRow.hidden=false;throw Error('Stream Deck did not provide image contents. In Explorer use Copy as path, then paste it below.');}
    const data=await readIcon(source);if(fn!==selected||targetScope!==scope||(scope==='ship'&&targetShip!==ship?.key))throw Error('Selection changed. Choose the image again.');setArtwork(field,data);error('');
   }catch(e){pathRow.hidden=false;error(e.message);}finally{file.value='';choose.disabled=false;choose.textContent='Choose image';pathLoad.disabled=false;}}
  file.addEventListener('change',()=>{const f=file.files?.[0],path=selectedPath(file.value,f);if(path||f||file.value)void applyFile(path,f);});
  pathLoad.addEventListener('click',()=>{const value=pathInput.value.trim().replace(/^"|"$/g,'');if(!/^[A-Za-z]:[\\/]/.test(value)){error('Paste the full local image path.');return;}void applyFile(value,null);});
  buttons.append(choose,reset,file);div.append(buttons,pathRow);const hint=document.createElement('small');hint.textContent=a[field]?'Custom':scope==='ship'&&settings[field]?'Inherited from all ships':'Bundled';div.appendChild(hint);row.append(img,div);return row;
 }));
}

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
 socket.addEventListener('message',e=>{try{const msg=JSON.parse(e.data);if(msg.event==='didReceiveSettings')loadSettings(msg.payload?.settings||{});if(msg.event==='sendToPropertyInspector'&&msg.payload?.event==='artworkFile')receiveArtwork(msg.payload);if(msg.event==='sendToPropertyInspector'&&msg.payload?.event==='status'){status=msg.payload;report=status.diagnostics||{};const old=ship?.key;ship=report.ship||null;if(scope==='ship'&&!ship)scope='global';updateLive();if(activeTab==='artwork'){if(old!==ship?.key)artSignature='';renderArt();}if(activeTab==='diagnostics')renderDiagnostics();}}catch(e){error(e.message);}});
 socket.addEventListener('close',()=>{$('connection').textContent='Disconnected';$('connection').dataset.live='false';});
};setInterval(requestStatus,1500);
})();
