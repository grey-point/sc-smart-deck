import {isPower,POWER_WARNING,powerVisual,powerFrame} from './power-art.js';
import fs from 'node:fs';
import { renderMetric, renderAtmosphere, isStyledMetric, displayMetricValue } from './metric-art.js';
import {PROFILE as AUTO_PROFILE,PAGES as AUTO_PAGES,PageRouter,loadConfig,saveConfig} from './page-router.js';
import {readArtworkFile,artworkChunks} from './artwork-file.js';
import {CONTROLS,controlId,normalizeSettings} from './catalog.js';
import {METRICS,WARNINGS,thresholdStatus,targetPage,profileForDevice} from './features.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GameTelemetry } from './game.js';
import { FUNCTION_META, defaultHotkey, defaultHoldMs } from './state.js';
import { sendHotkey } from './input.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const actionId = 'com.jbj.sc-smart-deck.ship-toggle';
const testEndpoint = process.env.NODE_ENV === 'test' && /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.SC_SMART_DECK_TEST_ENDPOINT || '') ? process.env.SC_SMART_DECK_TEST_ENDPOINT : undefined;
const args = Object.fromEntries(process.argv.slice(2).filter((_, i) => i % 2 === 0).map((name, i) => [name, process.argv[i * 2 + 3]]));
const devices=new Map();
try{for(const d of JSON.parse(args['-info']||'{}').devices||[])devices.set(d.id,d.type);}catch{}
const routing=new Map();
const pageRouters=new Map();
const pageRequests=new Map();
const configFile=process.env.APPDATA?path.join(process.env.APPDATA,'Elgato','StreamDeck','Data','com.jbj.sc-smart-deck','auto-pages-v2.json'):null;
let autoConfig=loadConfig(configFile);
if(configFile&&!fs.existsSync(configFile)){try{const prior=JSON.parse(fs.readFileSync(path.join(path.dirname(configFile),'auto-pages-v1.json'),'utf8'));const remap=[0,1,2,3,4,5,null,6,7];autoConfig=new PageRouter({enabled:prior.enabled,routes:Object.fromEntries(Object.entries(prior.routes||{}).map(([k,v])=>[k,v===null?null:remap[v]??null]))}).config;saveConfig(configFile,autoConfig);}catch{}}
function routerFor(device){if(!pageRouters.has(device))pageRouters.set(device,new PageRouter(autoConfig));return pageRouters.get(device);}
function configureAuto(config){const current=telemetry?.context();const clean=new PageRouter(config).config;autoConfig=clean;for(const r of pageRouters.values())r.configure(clean,current);try{saveConfig(configFile,clean);}catch(e){log('Auto page settings could not be saved: '+e.message);}}
function isAutoPage(key){return key.settings.autoProfileVersion==='2.0.41'&&Number.isInteger(key.settings.autoPage)&&key.settings.autoPage>=0&&key.settings.autoPage<AUTO_PAGES.length&&devices.get(key.device)===0;}
function visibleAutoPage(device){const pages=new Set([...keys.values()].filter(k=>k.device===device&&isAutoPage(k)).map(k=>k.settings.autoPage));return pages.size===1?[...pages][0]:null;}
function requestStatusFor(device){const r=pageRequests.get(device);if(!r)return null;return {...r,status:r.status==='sent'&&Date.now()-r.at>10000?'unconfirmed':r.status};}
function autoStatus(key){return {supported:devices.get(key.device)===0,active:isAutoPage(key),enabled:autoConfig.enabled,routes:autoConfig.routes,pages:AUTO_PAGES,currentPage:isAutoPage(key)?key.settings.autoPage:null,visiblePage:visibleAutoPage(key.device),lastRequest:requestStatusFor(key.device)};}
function requestAutoPage(context,key,page,reason='transition'){const record={at:Date.now(),reason,profile:AUTO_PROFILE,page,context:telemetry?.context()||'unknown',status:'sent'};if(devices.get(key.device)!==0||!key.device||!Number.isInteger(page)||page<0||page>=AUTO_PAGES.length||socket?.readyState!==WebSocket.OPEN){pageRequests.set(key.device,{...record,status:'not sent'});return false;}pageRequests.set(key.device,record);try{socket.send(JSON.stringify({event:'switchToProfile',context:uuid,device:key.device,payload:{profile:AUTO_PROFILE,page}}));return true;}catch(e){pageRequests.set(key.device,{...record,status:'send failed',error:e.message});return false;}}
function checkAutoPages(){const ctx=telemetry?.context()||'unknown';for(const device of devices.keys()){
 if(devices.get(device)!==0)continue;
 const visible=[...keys].filter(([,key])=>key.device===device&&isAutoPage(key));const distinct=new Set(visible.map(([,key])=>key.settings.autoPage));const page=distinct.size===1?visible[0][1].settings.autoPage:null;
 const request=pageRequests.get(device);if(request?.status==='sent'&&page===request.page)pageRequests.set(device,{...request,status:'confirmed',confirmedAt:Date.now()});
 const destination=routerFor(device).observe(ctx,page);if(destination!==null&&visible.length)requestAutoPage(visible[0][0],visible[0][1],destination);
}}
function launchAuto(context,key){if(devices.get(key.device)!==0){send('showAlert',context);return;}
 configureAuto({...autoConfig,enabled:true});const ctx=telemetry?.context();const page=autoConfig.routes[ctx]??0;requestAutoPage(context,key,page,'manual launch');refresh();reportStatus(context,key);
}
const port = Number(args['-port']);
const uuid = args['-pluginUUID'];
const registerEvent = args['-registerEvent'];
if (!Number.isInteger(port) || port < 1 || port > 65535 || !uuid || !registerEvent) {
  console.error('Stream Deck must launch plugin with -port, -pluginUUID, and -registerEvent');
  process.exit(1);
}

// Bundled artwork is extracted from the user's existing Star Citizen icon library.
// Unpaired states intentionally remain UNKNOWN until the owner assigns images.
const imagePaths = Object.freeze({
  gear: { on:'profile-default-gear-on', off:'profile-default-gear-off', static:'profile-default-gear-static', unknown:'profile-default-gear-unknown' },
  lights: { on:'profile-default-lights-on', off:'profile-default-lights-off', static:'profile-default-lights-static', unknown:'profile-default-lights-unknown' },
  vtol: { on:'profile-default-vtol-on', off:'profile-default-vtol-off', static:'profile-default-vtol-static', unknown:'profile-default-vtol-unknown' },
  transform: { on:'transform-on', off:'transform-off', static:'profile-default-transform-static', unknown:'profile-default-transform-unknown' },
  master_nav: { on:'master_nav-on', off:'master_nav-off', static:'profile-default-master_nav-static', unknown:'profile-default-master_nav-unknown' },
  decoupled: { on:'profile-default-decoupled-off', off:'profile-default-decoupled-on', static:'profile-default-decoupled-static', unknown:'profile-default-decoupled-unknown' },
  gsafe: { on:'profile-default-gsafe-on', off:'profile-default-gsafe-off', static:'profile-default-gsafe-static', unknown:'profile-default-gsafe-unknown' },
  esp: { on:'profile-default-esp-on', off:'profile-default-esp-off', static:'profile-default-esp-static', unknown:'profile-default-esp-unknown' },
  cruise: { on:'cruise-on', off:'cruise-off' },
  doors_closed: { on:'profile-default-doors_closed-on', off:'profile-default-doors_closed-off', static:'profile-default-doors_closed-static', unknown:'profile-default-doors_closed-unknown' },
  doors_locked: { on:'door-locks-locked', off:'door-locks-unlocked' },
  port_locks: { on:'locks-locked', off:'locks-unlocked' },
  power_main: { on:'power_main-on', off:'power_main-off', static:'power_main-static' },
  power_engines: { on:'power-engines-on', off:'power-engines-off', static:'power-engines-static' },
  power_shields: { on:'power-shields-on', off:'power-shields-off', static:'power-shields-static' },
  power_weapons: { on:'power-weapons-on', off:'power-weapons-off', static:'power-weapons-static' },
  night_vision: { on:'profile-default-night_vision-on', off:'profile-default-night_vision-off', static:'profile-default-night_vision-static', unknown:'profile-default-night_vision-unknown' },
});
// Dedicated static artwork for controls with a supplied neutral toggle icon.
const shortLabels={breathable:'ATMOSPHERE',staggered_fire:'STAGGER',gimbals_locked:'GIMBAL LOCK',precision_lines:'PRECISION',magnified_ui:'MAGNIFY',lag_pips:'LAG PIPS',single_pips:'SINGLE PIPS',fading_pips:'FADING PIPS',convergence:'CONVERGE',turret_light:'TURRET LIGHT',speed_limiter:'SPEED LIMIT',gravity_comp:'GRAV COMP',landing_proximity:'LAND PROX',stability:'STABILITY',ifcs_core:'IFCS CORE',wind_comp:'WIND COMP',command_behaviour:'CMD BEHAV',spacebrake_boost:'BRAKE BOOST',hud_scm:'SCM HUD',hud_nav:'NAV HUD',hud_labels:'HUD LABELS',course_prediction:'COURSE PRED',gsafe_boost:'GSAFE BOOST',proximity:'PROX ASSIST',advanced_hud:'ADV HUD',night_vision:'FLIGHT LIGHT',power_coolers:'COOLERS',power_life:'LIFE SUPPORT',power_gravity:'GRAVITY',power_sensors:'RADAR',power_emitters:'SHIELD EMIT'};
const escapeXml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
function labelImage(lines,footer='',highlight=false){
 const linesSafe=lines.slice(0,3).map(x=>String(x).slice(0,32));
 const text=linesSafe.map((s,i)=>'<text x="144" y="'+(116+i*40-(linesSafe.length-1)*12)+'" font-family="monospace" font-size="'+Math.min(30,Math.floor(244/Math.max(1,s.length)*1.55))+'" font-weight="bold" text-anchor="middle" fill="white">'+escapeXml(s)+'</text>').join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" viewBox="0 0 288 288"><rect width="288" height="288" fill="#000"/><rect x="7" y="7" width="274" height="274" rx="45" stroke="#fff" stroke-width="5" fill="'+(highlight?'#242424':'#000')+'"/>'+text+(footer?'<text x="144" y="235" font-family="monospace" font-size="20" text-anchor="middle" fill="#fff">'+escapeXml(footer)+'</text>':'')+'</svg>';
 return 'data:image/svg+xml,'+encodeURIComponent(svg);
}

const warningIcons={
  pwr:'M144 74a44 44 0 1 0 0 88 44 44 0 1 0 0-88zm0-26v52M144 162v12',
  wpn:'M110 84 L90 124 M130 84 L110 124 M150 84 L130 124',
  thr:'M144 78 L178 108 L156 108 L144 150 L132 108 L110 108 Z',
  shld:'M144 78 L190 96 L182 140 C176 172 157 193 144 202 C131 193 112 172 106 140 L98 96 Z',
  cool:'M144 82 L144 206 M102 106 L186 182 M186 106 L102 182',
  qdrv:'M114 180 L174 108 M144 82 L194 144 L144 206 L94 144 Z',
  radr:'M108 172 A36 36 0 0 1 180 172 M120 160 A24 24 0 0 1 168 160 M144 112 L144 172 M144 172 L173 143',
  prox:'M102 144 A42 42 0 1 1 186 144 A42 42 0 1 1 102 144 M144 144 L194 94',
  hit:'M144 86 L144 202 M86 144 L202 144 M104 104 L184 184 M184 104 L104 184',
  misl:'M144 78 L162 118 L150 118 L150 182 L138 182 L138 118 L126 118 Z'
};
const warningLabels={pwr:'POWER',wpn:'WEAPONS',thr:'THRUST',shld:'SHIELD',cool:'COOL',qdrv:'Q DRIVE',radr:'RADAR',prox:'PROX',hit:'HIT',misl:'MISSILE'};
function warningVisual(value){return ({'NOMINAL':'nominal','OFF':'off','MINOR FLASH':'minor_flash','MINOR':'minor','MAJOR FLASH':'major_flash','MAJOR':'major'})[value]||'unknown';}
function warningFrame(visual,now=Date.now()){if(visual==='minor_flash')return Math.floor(now/500)%2?'blank_yellow':'minor'; if(visual==='major_flash')return Math.floor(now/250)%2?'blank_red':'major'; return visual;}
function renderWarning(id,value){
 const visual=warningFrame(warningVisual(value));
 const style={
  nominal:{stroke:'#ffffff',fill:'#000000',band:'none',label:value==='OFF'?'OFF':'NOM'},
  off:{stroke:'#ffffff',fill:'#000000',band:'none',label:'OFF'},
  minor:{stroke:'#ffff00',fill:'#000000',band:'none',label:'MINOR'},
  major:{stroke:'#ff0000',fill:'#000000',band:'striped',label:'MAJOR'},
  blank_yellow:{stroke:'#ffff00',fill:'#000000',band:'striped',label:''},
  blank_red:{stroke:'#ff0000',fill:'#000000',band:'striped',label:''},
  unknown:{stroke:'#555555',fill:'#000000',band:'striped',label:'DATA'}
 }[visual]||{stroke:'#555555',fill:'#000',band:'striped',label:'DATA'};
 const icon=warningIcons[id]||warningIcons.misl;
 const name=warningLabels[id]||String(id).toUpperCase();
 const border=style.band==='striped'
  ? `<rect x="8" y="8" width="272" height="272" rx="42" fill="${style.stroke}"/><path d="M24 8h28l-28 28z M86 8h32l32 32h-32z M184 8h32l32 32h-32z M248 8h24v24z M8 24v28l28-28z M8 86v32l32-32z M8 184v32l32-32z M8 248v24h24z M24 280h32l32-32H56z M122 280h32l32-32h-32z M220 280h28l24-24v-4z M280 24v32l-32 32V56z M280 122v32l-32 32v-32z M280 220v28l-28 32h-4v-28z" fill="#000"/>`
  : `<rect x="8" y="8" width="272" height="272" rx="42" fill="#000" stroke="${style.stroke}" stroke-width="6"/>`;
 const interior=style.band==='striped' ? `<rect x="43" y="43" width="202" height="202" fill="#000" stroke="${style.stroke}" stroke-width="4"/>` : '';
 const iconBlock=visual.startsWith('blank') ? '' : `<path d="${icon}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
 const title=`<text x="144" y="236" font-family="monospace" font-size="24" font-weight="bold" text-anchor="middle" fill="#fff">${escapeXml(name)}</text>`;
 const status=style.label?`<text x="144" y="265" font-family="monospace" font-size="18" font-weight="bold" text-anchor="middle" fill="#fff">${escapeXml(style.label)}</text>`:'';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" viewBox="0 0 288 288">${border}${interior}${iconBlock}${title}${status}</svg>`;
 return 'data:image/svg+xml,'+encodeURIComponent(svg);
}

function scopedSettings(settings,ship){
 const entry=ship?.key&&Object.hasOwn(settings.shipArtwork||{},ship.key)?settings.shipArtwork[ship.key]:null;
 return entry&&typeof entry==='object'?{...settings,...Object.fromEntries(Object.entries(entry).filter(([k,v])=>['imageOn','imageOff','imageUnknown','imageStatic'].includes(k)&&validImage(v)))}:settings;
}

const imageCache = new Map();
function bundled(name) {
  if (!imageCache.has(name)) {
    const file=path.join(root,'imgs',`${name}.png`);
    imageCache.set(name, fs.existsSync(file) ? `data:image/png;base64,${fs.readFileSync(file).toString('base64')}` : null);
  }
  return imageCache.get(name);
}
function validImage(x) {
  return typeof x === 'string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x) && x.length < 500000;
}
function imageFor(id, state, settings, gameContext, ship) {
  if(isPower(id))return bundled(['on','off','minor','minor_flash','major','flash_blank'].includes(state)?id+'-'+state:'unknown');
  settings=scopedSettings(settings,ship);
  if(id==='breathable')return renderAtmosphere(state)||bundled('unknown');
  if(id==='context')return !gameContext||gameContext==='unknown'?bundled('unknown'):labelImage([String(gameContext).toUpperCase()],'CONTEXT');
  if(id==='ship_identity'){if(!ship||state==='unknown')return bundled('unknown');const label=ship.displayName||ship.name||ship.className;if(!label)return bundled('unknown');const words=label.toUpperCase().split(/\s+/);const lines=[];for(const word of words){if(lines.length&&lines.at(-1).length+word.length<15)lines[lines.length-1]+=' '+word;else lines.push(word);}return labelImage(lines,'SHIP');}
  if(state==='unavailable') {
    if(validImage(settings.imageStatic))return settings.imageStatic;
    if(validImage(settings.imageUnknown))return settings.imageUnknown;
    return bundled(imagePaths[id]?.static) || bundled('unavailable');
  }
  if (state === 'moving') return bundled('moving');
  const stateKey=state === 'tertiary' ? 'Tertiary' : state === 'on' ? 'On' : state === 'off' ? 'Off' : 'Unknown';
  const custom=settings[`image${stateKey}`];
  if (validImage(custom)) return custom;
  const known=bundled(imagePaths[id]?.[state]);
  if (known) return known;
  if (state !== 'on' && state !== 'off' && state !== 'tertiary') {
    return bundled(imagePaths[id]?.unknown) || bundled(state === 'unavailable' ? 'unavailable' : 'unknown');
  }
  // A defined state without supplied artwork should never silently acquire an unrelated symbol.
  return shortLabels[id] ? labelImage([shortLabels[id]],state.toUpperCase(),state==='on') : bundled('unknown');
}

const keys = new Map();
let socket;
let telemetry;
let lastError = '';
function log(message) {
  const str = `[SC Smart Deck] ${new Date().toISOString()} ${message}`;
  if (str === lastError) return;
  lastError = str;
  console.error(str);
}
function send(event, context, payload) {
  if (socket?.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({ event, context, payload }));
}
function keyFunction(key) {
  const id=key.settings.function;
  return id==='breathable'||(id&&Object.hasOwn(FUNCTION_META,id)) ? id : 'gear';
}
function stateFor(key) { const id=keyFunction(key);if(id==='metric')return telemetry?.metric(key.settings.metric||'hydrogen')!=null?'on':'unknown';if(id==='annunciator')return telemetry?.warning(key.settings.warning||'misl')!=null?'on':'unknown';if(id==='context_switch')return (isAutoPage(key)?autoConfig.enabled:routeStatus(key).armed)?'on':'off';return telemetry?.state(id) ?? 'unknown'; }
function configuredHotkey(key) {
  // Explicit blank means disabled; undefined means use the mapped default from the exported profile.
  return typeof key.settings.hotkey === 'string' ? key.settings.hotkey : (CONTROLS[controlId(key.settings)]?.hotkey??defaultHotkey(keyFunction(key)));
}
const artworkBusy=new Set();
async function serveArtwork(context,payload){
 const id=payload.id;if(typeof id!=='string'||!/^art-[0-9]+-[0-9]+$/.test(id))return;
 if(artworkBusy.has(context)){send('sendToPropertyInspector',context,{event:'artworkFile',id,error:'Another image is being read. Try again.'});return;}
 artworkBusy.add(context);try{const {bytes,mime}=await readArtworkFile(payload.path);const chunks=artworkChunks(bytes);for(let index=0;index<chunks.length;index++){if(!keys.has(context))break;send('sendToPropertyInspector',context,{event:'artworkFile',id,index,total:chunks.length,mime,data:chunks[index]});}}
 catch(e){send('sendToPropertyInspector',context,{event:'artworkFile',id,error:String(e.message).slice(0,180)});}
 finally{artworkBusy.delete(context);}
}
function reportStatus(context, key) {
  send('sendToPropertyInspector', context, {
    event:'status', power:isPower(keyFunction(key))?powerStatus(keyFunction(key),stateFor(key)):null, autoPages:autoStatus(key), state:stateFor(key), hotkey:configuredHotkey(key), control:controlId(key.settings), preview:renderKey(key,stateFor(key)), reading:keyFunction(key)==='metric'?displayMetricValue(key.settings.metric,telemetry?.metric(key.settings.metric||'hydrogen')??null):keyFunction(key)==='annunciator'?telemetry?.warning(key.settings.warning||'misl')??null:null,
    defaultArtwork:Object.fromEntries(['on','off','unknown','unavailable'].map(state=>[state,imageFor(keyFunction(key),state,{},telemetry?.context(),telemetry?.ship())])),
    diagnostics: { ...(telemetry?.diagnostics() ?? {}), pluginVersion: '0.2.43', autoPages:autoStatus(key), autoContext:routeStatus(key), selectedFunction: keyFunction(key), selectedState: stateFor(key), power:isPower(keyFunction(key))?powerStatus(keyFunction(key),stateFor(key)):null, customOn: validImage(key.settings.imageOn), customOff: validImage(key.settings.imageOff), customUnknown: validImage(key.settings.imageUnknown), sameOnOffImage: imageFor(keyFunction(key),'on',key.settings) === imageFor(keyFunction(key),'off',key.settings) },
    source: 'LIVE telemetry (read only) + Windows foreground hotkey',
  });
}
function routeStatus(key){const r=routing.get(key.device);return {armed:!!r?.armed, supported:!!profileForDevice(devices.get(key.device)), currentPage:key.settings.testPage??null, target:targetPage(telemetry?.context())};}
function switchPage(context,key,page){const profile=profileForDevice(devices.get(key.device));if(!profile||page===null||!key.device||socket?.readyState!==WebSocket.OPEN)return false;socket.send(JSON.stringify({event:'switchToProfile',context:uuid,device:key.device,payload:{profile,page}}));return true;}
function checkRoutes(){
 const page=targetPage(telemetry?.context());if(page===null)return;
 for(const [context,key] of keys){if(keyFunction(key)!=='context_switch'||!Number.isInteger(key.settings.testPage))continue;
  const r=routing.get(key.device);if(!r?.armed)continue;
  if(key.settings.testPage===page){r.lastTarget=null;continue;}
  if(r.lastTarget===page||Date.now()-r.lastRequest<1000)continue;
  if(switchPage(context,key,page)){r.lastRequest=Date.now();r.lastTarget=page;}
 }
}
function powerStatus(id,state){const channel=POWER_WARNING[id];const warning=channel?telemetry?.warning(channel)??null:null;return {channel,warning,visual:powerVisual(state,warning)};}
function renderKey(key,state){
 const id=keyFunction(key),settings=key.settings;
 if(isPower(id)){const {visual}=powerStatus(id,state);return imageFor(id,powerFrame(visual),settings);}
 if(id==='context_switch'){if(isAutoPage(key))return labelImage(['AUTO PAGE'],autoConfig.enabled?'ON':'PAUSED',autoConfig.enabled);const r=routeStatus(key);return labelImage(['AUTO CONTEXT'],r.armed?'ARMED':'PAUSED',r.armed);}
 if(id==='metric'){const m=METRICS[settings.metric]||METRICS.hydrogen;const value=telemetry?.metric(Object.hasOwn(METRICS,settings.metric)?settings.metric:'hydrogen')??null;if(isStyledMetric(settings.metric))return renderMetric(settings.metric,value,settings)||bundled('unknown');return value===null?bundled('unknown'):labelImage([m.label,value.toFixed(m.digits)+(m.unit==='%'?'%':'')],thresholdStatus(value,settings)?'WARNING':m.unit==='%'?'':m.unit,thresholdStatus(value,settings));}
 if(id==='annunciator'){const warning=Object.hasOwn(WARNINGS,settings.warning)?settings.warning:'misl';const value=telemetry?.warning(warning);return renderWarning(warning,value||'unknown');}
 return imageFor(id,state,settings,telemetry?.context(),telemetry?.ship());
}
function refresh() {
  for (const [context,key] of keys) {
    const state=stateFor(key);
    if (key.pending) {
      if (state !== key.pending.from && state !== 'unknown' && state !== 'unavailable') {
        key.pending=null;
        // The confirmed telemetry-driven icon is the only success indication.
      } else if (Date.now() >= key.pending.deadline) {
        key.pending=null; // Never assert success, but some ships omit this field entirely.
        log(`No fresh state confirmation for ${keyFunction(key)} after keypress`);
      }
    }
    const image=renderKey(key,state);
    if (image !== key.lastImage) {
      key.lastImage=image;
      send('setImage',context,{image,target:0});
    }
  }
  checkRoutes();
  checkAutoPages();
}
async function onPress(context) {
  const key=keys.get(context);
  if (!key || key.busy) return;
  const now=Date.now();
  if (now-key.lastPress < 300) return;
  key.lastPress=now;
  if(keyFunction(key)==='context_switch'){
    if(isAutoPage(key)){configureAuto({...autoConfig,enabled:!autoConfig.enabled});refresh();reportStatus(context,key);return;}
    const existing=routing.get(key.device);if(!profileForDevice(devices.get(key.device))){log('Auto test profile unsupported for this device');send('showAlert',context);return;}
    if(Number.isInteger(key.settings.testPage)&&existing?.armed){routing.set(key.device,{armed:false,lastRequest:0});refresh();return;}
    const page=targetPage(telemetry?.context());if(page===null){send('showAlert',context);return;}
    routing.set(key.device,{armed:true,lastRequest:Date.now(),lastTarget:key.settings.testPage===page?null:page});if(key.settings.testPage!==page)switchPage(context,key,page);refresh();return;
  }
  if (key.settings.pressMode === 'display') return;
  const id=keyFunction(key);
  const shortcut=configuredHotkey(key);
  if (!shortcut.trim()) {
    // Unassigned shortcuts are display-only, not errors.
    log(`${id}: no shortcut assigned; display only`);
    return;
  }
  const before=stateFor(key);
  key.busy=true;
  try {
    const holdMs=defaultHoldMs(id);
    const result=(process.env.NODE_ENV === 'test' && process.env.SC_SMART_DECK_TEST_KEY_LOG)
      ? (fs.appendFileSync(process.env.SC_SMART_DECK_TEST_KEY_LOG, `${shortcut}|${holdMs}\n`), {ok:true})
      : await sendHotkey(shortcut, {holdMs});
    if (!keys.has(context)) return;
    if (!result.ok) {
      log(`Keyboard fallback for ${id}: ${result.reason}`);
      send('showAlert',context);
      return;
    }
    // Unknown or unavailable telemetry is not a reason to block the keyboard.
    // No optimistic icon changes: only actual telemetry updates may change the image.
    if (!['metric','annunciator','breathable','context','ship_identity'].includes(id) && (before === 'on' || before === 'off' || before === 'tertiary')) {
      key.pending={from:before,deadline:Date.now()+3500};
    }
  } catch(err) { log(err.message); send('showAlert',context); }
  finally { key.busy=false; }
}
function onEvent(event) {
  const context=event.context;
  if(event.event==='deviceDidConnect'){devices.set(event.device,event.deviceInfo?.type);return;}
  if(event.event==='deviceDidDisconnect'){devices.delete(event.device);routing.delete(event.device);pageRouters.delete(event.device);pageRequests.delete(event.device);return;}
  if (event.action && event.action !== actionId) return;
  switch (event.event) {
    case 'willAppear':
      keys.set(context,{device:event.device,settings:normalizeSettings(event.payload?.settings||{}),lastImage:null,pending:null,busy:false,lastPress:0});
      send('setTitle',context,{title:'',target:0});
      refresh();
      break;
    case 'willDisappear': {const key=keys.get(context);keys.delete(context);if(key&&keyFunction(key)==='context_switch'&&!Number.isInteger(key.settings.testPage)&&routing.get(key.device)?.armed&&Date.now()-routing.get(key.device).lastRequest>2000)routing.delete(key.device);break;}
    case 'didReceiveSettings': {
      const key=keys.get(context);
      if (key) { key.settings=normalizeSettings(event.payload?.settings||{}); key.lastImage=null; key.pending=null;refresh();reportStatus(context,key); }
      break;
    }
    case 'keyDown': void onPress(context); break;
    case 'propertyInspectorDidAppear': {
      const key=keys.get(context); if(key)reportStatus(context,key);
      break;
    }
    case 'sendToPlugin': {
      const key=keys.get(context);
      if(key && event.payload?.request==='status')reportStatus(context,key);
      if(key && event.payload?.request==='configureAutoPages' && devices.get(key.device)===0){configureAuto(event.payload.config);refresh();reportStatus(context,key);}
      if(key && event.payload?.request==='launchAutoPages')launchAuto(context,key);
      if(key && event.payload?.request==='readArtworkFile')void serveArtwork(context,event.payload);
      if(key && event.payload?.request==='inspectLiveSchema' && typeof event.payload.path==='string')void telemetry?.inspectInstalled(event.payload.path).then(()=>reportStatus(context,key));
      break;
    }
  }
}
// Update visible warning frames without changing routing or issuing game inputs.
const flashTimer=setInterval(()=>{for(const [context,key] of keys){const id=keyFunction(key);if(!isPower(id)&&id!=='annunciator')continue;const state=stateFor(key);const image=renderKey(key,state);if(image!==key.lastImage){key.lastImage=image;send('setImage',context,{image,target:0});}}},125);
flashTimer.unref();
socket = new WebSocket(`ws://127.0.0.1:${port}`);
socket.addEventListener('open', () => {
  socket.send(JSON.stringify({ event: registerEvent, uuid }));
  telemetry = new GameTelemetry(refresh, log, testEndpoint);
});
socket.addEventListener('message', message => {
  try { onEvent(JSON.parse(message.data)); } catch (error) { log(error.message); }
});
socket.addEventListener('close', () => { telemetry?.close(); process.exit(0); });
socket.addEventListener('error', error => log(`Stream Deck connection: ${error.message || 'error'}`));
process.on('SIGTERM', () => { telemetry?.close(); socket.close(); process.exit(0); });
