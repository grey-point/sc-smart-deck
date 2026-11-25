import fs from 'node:fs';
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
  gear: { on: 'gear-down', off: 'gear-up' },
  lights: { on: 'lights-on', off: 'lights-off' },
  vtol: { on: 'vtol-on', off: 'vtol-off' },
  transform: { on:'transform-on', off:'transform-off' },
  master_nav: { on:'master_nav-on', off:'master_nav-off' },
  // Internal ON means decoupled; the supplied CPLD icon is highlighted when coupled.
  decoupled: { on:'decoupled-off', off:'decoupled-on' },
  gsafe: { on:'gsafe-on', off:'gsafe-off' },
  esp: { on:'esp-on', off:'esp-off' },
  cruise: { on:'cruise-on', off:'cruise-off' },
  doors_closed: { on:'doors-closed', off:'doors-open', unknown:'doors_closed-unknown' },
  doors_locked: { on:'locks-locked', off:'locks-unlocked', unknown:'doors_locked-unknown' },
  port_locks: { on:'locks-locked', off:'locks-unlocked', unknown:'port_locks-unknown' },
  power_main: { on:'power_main-on', off:'power_main-off' },
  power_engines: { on:'power-engines-on', off:'power-engines-off' },
  power_shields: { on:'power-shields-on', off:'power-shields-off' },
  power_weapons: { on:'power-weapons-on', off:'power-weapons-off' },
});
// Temporary neutral artwork. Does not assert the current state of an unsupported control.
const staticLabels={master_nav:['SCM / NAV','TOGGLE'],transform:['WING','TOGGLE'],doors_closed:['OPEN / CLOSE','DOORS'],doors_locked:['LOCK / UNLOCK','DOORS'],port_locks:['LOCK / UNLOCK','PORTS']};
const shortLabels={breathable:'ATMOSPHERE',staggered_fire:'STAGGER',gimbals_locked:'GIMBAL LOCK',precision_lines:'PRECISION',magnified_ui:'MAGNIFY',lag_pips:'LAG PIPS',single_pips:'SINGLE PIPS',fading_pips:'FADING PIPS',convergence:'CONVERGE',turret_light:'TURRET LIGHT',speed_limiter:'SPEED LIMIT',gravity_comp:'GRAV COMP',landing_proximity:'LAND PROX',stability:'STABILITY',ifcs_core:'IFCS CORE',wind_comp:'WIND COMP',command_behaviour:'CMD BEHAV',spacebrake_boost:'BRAKE BOOST',hud_scm:'SCM HUD',hud_nav:'NAV HUD',hud_labels:'HUD LABELS',course_prediction:'COURSE PRED',gsafe_boost:'GSAFE BOOST',proximity:'PROX ASSIST',advanced_hud:'ADV HUD',night_vision:'FLIGHT LIGHT',power_coolers:'COOLERS',power_life:'LIFE SUPPORT',power_gravity:'GRAVITY',power_sensors:'SENSORS',power_emitters:'SHIELD EMIT'};
const escapeXml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
function labelImage(lines,footer='',highlight=false){
 const linesSafe=lines.slice(0,3).map(x=>String(x).slice(0,32));
 const text=linesSafe.map((s,i)=>'<text x="144" y="'+(116+i*40-(linesSafe.length-1)*12)+'" font-family="monospace" font-size="'+Math.min(30,Math.floor(244/Math.max(1,s.length)*1.55))+'" font-weight="bold" text-anchor="middle" fill="white">'+escapeXml(s)+'</text>').join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" viewBox="0 0 288 288"><rect width="288" height="288" fill="#000"/><rect x="7" y="7" width="274" height="274" rx="45" stroke="#fff" stroke-width="5" fill="'+(highlight?'#242424':'#000')+'"/>'+text+(footer?'<text x="144" y="235" font-family="monospace" font-size="20" text-anchor="middle" fill="#fff">'+escapeXml(footer)+'</text>':'')+'</svg>';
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
  settings=scopedSettings(settings,ship);
  if(id==='breathable'&&['on','off'].includes(state)){const custom=settings[state==='on'?'imageOn':'imageOff'];if(validImage(custom))return custom;return labelImage(['ATMOSPHERE',state==='on'?'BREATHABLE':'UNBREATHABLE'],state==='on'?'SAFE TO BREATHE':'DO NOT BREATHE',state==='off');}
  if(id==='context')return labelImage([String(gameContext||'unknown').toUpperCase()],'CONTEXT');
  if(id==='ship_identity'){const label=ship?.displayName||ship?.name||ship?.className||'NO SHIP';const words=label.toUpperCase().split(/\s+/);const lines=[];for(const word of words){if(lines.length&&lines.at(-1).length+word.length<15)lines[lines.length-1]+=' '+word;else lines.push(word);}return labelImage(lines,'SHIP');}
  if(state==='unavailable'&&staticLabels[id]) {
    if(validImage(settings.imageStatic))return settings.imageStatic;
    if(validImage(settings.imageUnknown))return settings.imageUnknown;
    return labelImage(staticLabels[id],'NO DATA');
  }
  if(state==='unavailable'&&validImage(settings.imageStatic))return settings.imageStatic;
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
function stateFor(key) { const id=keyFunction(key);if(id==='metric')return telemetry?.metric(key.settings.metric||'hydrogen')!=null?'on':'unknown';if(id==='annunciator')return telemetry?.warning(key.settings.warning||'misl')!=null?'on':'unknown';if(id==='context_switch')return routeStatus(key).armed?'on':'off';return telemetry?.state(id) ?? 'unknown'; }
function configuredHotkey(key) {
  // Explicit blank means disabled; undefined means use the mapped default from the exported profile.
  return typeof key.settings.hotkey === 'string' ? key.settings.hotkey : defaultHotkey(keyFunction(key));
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
    event:'status', state:stateFor(key), hotkey:configuredHotkey(key), control:controlId(key.settings), preview:renderKey(key,stateFor(key)), reading:keyFunction(key)==='metric'?telemetry?.metric(key.settings.metric||'hydrogen')??null:keyFunction(key)==='annunciator'?telemetry?.warning(key.settings.warning||'misl')??null:null,
    defaultArtwork:Object.fromEntries(['on','off','unknown','unavailable'].map(state=>[state,imageFor(keyFunction(key),state,{},telemetry?.context(),telemetry?.ship())])),
    diagnostics: { ...(telemetry?.diagnostics() ?? {}), pluginVersion: '0.2.8', autoContext:routeStatus(key), selectedFunction: keyFunction(key), selectedState: stateFor(key), customOn: validImage(key.settings.imageOn), customOff: validImage(key.settings.imageOff), customUnknown: validImage(key.settings.imageUnknown), sameOnOffImage: imageFor(keyFunction(key),'on',key.settings) === imageFor(keyFunction(key),'off',key.settings) },
    source: 'LIVE telemetry (read only) + Windows foreground hotkey',
  });
}
function routeStatus(key){const r=routing.get(key.device);return {armed:!!r?.armed, supported:!!profileForDevice(devices.get(key.device)), currentPage:key.settings.testPage??null, target:targetPage(telemetry?.context())};}
function switchPage(context,key,page){const profile=profileForDevice(devices.get(key.device));if(!profile||page===null||!key.device||socket?.readyState!==WebSocket.OPEN)return false;socket.send(JSON.stringify({event:'switchToProfile',context,device:key.device,payload:{profile,page}}));return true;}
function checkRoutes(){
 const page=targetPage(telemetry?.context());if(page===null)return;
 for(const [context,key] of keys){if(keyFunction(key)!=='context_switch'||!Number.isInteger(key.settings.testPage))continue;
  const r=routing.get(key.device);if(!r?.armed)continue;
  if(key.settings.testPage===page){r.lastTarget=null;continue;}
  if(r.lastTarget===page||Date.now()-r.lastRequest<1000)continue;
  if(switchPage(context,key,page)){r.lastRequest=Date.now();r.lastTarget=page;}
 }
}
function renderKey(key,state){
 const id=keyFunction(key),settings=key.settings;
 if(id==='context_switch'){const r=routeStatus(key);return labelImage(['AUTO CONTEXT'],r.armed?'ARMED':'PAUSED',r.armed);}
 if(id==='metric'){const m=METRICS[settings.metric]||METRICS.hydrogen;const value=telemetry?.metric(Object.hasOwn(METRICS,settings.metric)?settings.metric:'hydrogen')??null;return labelImage([m.label,value===null?'--':value.toFixed(m.digits)+(m.unit==='%'?'%':'')],value===null?'NO DATA':thresholdStatus(value,settings)?'WARNING':m.unit==='%'?'':m.unit,thresholdStatus(value,settings));}
 if(id==='annunciator'){const warning=Object.hasOwn(WARNINGS,settings.warning)?settings.warning:'misl';const value=telemetry?.warning(warning);return labelImage([WARNINGS[warning],value||'--'],value?'':'NO DATA',!!value&&/MINOR|MAJOR/.test(value));}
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
}
async function onPress(context) {
  const key=keys.get(context);
  if (!key || key.busy) return;
  const now=Date.now();
  if (now-key.lastPress < 300) return;
  key.lastPress=now;
  if(keyFunction(key)==='context_switch'){
    const existing=routing.get(key.device);if(!profileForDevice(devices.get(key.device))){log('Auto test profile unsupported for this device');send('showAlert',context);return;}
    if(Number.isInteger(key.settings.testPage)&&existing?.armed){routing.set(key.device,{armed:false,lastRequest:0});refresh();return;}
    const page=targetPage(telemetry?.context());if(page===null){send('showAlert',context);return;}
    routing.set(key.device,{armed:true,lastRequest:Date.now(),lastTarget:key.settings.testPage===page?null:page});if(key.settings.testPage!==page)switchPage(context,key,page);refresh();return;
  }
  if (key.settings.pressMode === 'display' || (CONTROLS[controlId(key.settings)]?.displayOnly)) return;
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
    if (before === 'on' || before === 'off' || before === 'tertiary') {
      key.pending={from:before,deadline:Date.now()+3500};
    }
  } catch(err) { log(err.message); send('showAlert',context); }
  finally { key.busy=false; }
}
function onEvent(event) {
  const context=event.context;
  if(event.event==='deviceDidConnect'){devices.set(event.device,event.deviceInfo?.type);return;}
  if(event.event==='deviceDidDisconnect'){devices.delete(event.device);routing.delete(event.device);return;}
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
      if(key && event.payload?.request==='readArtworkFile')void serveArtwork(context,event.payload);
      if(key && event.payload?.request==='inspectLiveSchema' && typeof event.payload.path==='string')void telemetry?.inspectInstalled(event.payload.path).then(()=>reportStatus(context,key));
      break;
    }
  }
}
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
