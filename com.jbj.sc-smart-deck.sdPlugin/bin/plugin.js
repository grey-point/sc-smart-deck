import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GameTelemetry } from './game.js';
import { FUNCTION_META, defaultHotkey, defaultHoldMs } from './state.js';
import { sendHotkey } from './input.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const actionId = 'com.jbj.sc-smart-deck.ship-toggle';
const testEndpoint = process.env.NODE_ENV === 'test' && /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.SC_SMART_DECK_TEST_ENDPOINT || '') ? process.env.SC_SMART_DECK_TEST_ENDPOINT : undefined;
const args = Object.fromEntries(process.argv.slice(2).filter((_, i) => i % 2 === 0).map((name, i) => [name, process.argv[i * 2 + 3]]));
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
function imageFor(id, state, settings) {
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
  return bundled('unknown');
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
  return id && FUNCTION_META[id] ? id : 'gear';
}
function stateFor(key) { return telemetry?.state(keyFunction(key)) ?? 'unknown'; }
function configuredHotkey(key) {
  // Explicit blank means disabled; undefined means use the mapped default from the exported profile.
  return typeof key.settings.hotkey === 'string' ? key.settings.hotkey : defaultHotkey(keyFunction(key));
}
function reportStatus(context, key) {
  send('sendToPropertyInspector', context, {
    event:'status', state:stateFor(key), hotkey:configuredHotkey(key),
    diagnostics: { ...(telemetry?.diagnostics() ?? {}), pluginVersion: '0.2.3', selectedFunction: keyFunction(key), selectedState: stateFor(key), customOn: validImage(key.settings.imageOn), customOff: validImage(key.settings.imageOff), customUnknown: validImage(key.settings.imageUnknown), sameOnOffImage: imageFor(keyFunction(key),'on',key.settings) === imageFor(keyFunction(key),'off',key.settings) },
    source: 'LIVE telemetry (read only) + Windows foreground hotkey',
  });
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
    const image=imageFor(keyFunction(key),state,key.settings);
    if (image !== key.lastImage) {
      key.lastImage=image;
      send('setImage',context,{image,target:0});
    }
  }
}
async function onPress(context) {
  const key=keys.get(context);
  if (!key || key.busy) return;
  const now=Date.now();
  if (now-key.lastPress < 300) return;
  key.lastPress=now;
  if (key.settings.pressMode === 'display') return;
  const id=keyFunction(key);
  const shortcut=configuredHotkey(key);
  if (!shortcut.trim()) {
    log(`${id}: no shortcut assigned; display only`);
    send('showAlert',context);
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
  if (event.action && event.action !== actionId) return;
  switch (event.event) {
    case 'willAppear':
      keys.set(context,{settings:event.payload?.settings||{},lastImage:null,pending:null,busy:false,lastPress:0});
      send('setTitle',context,{title:'',target:0});
      refresh();
      break;
    case 'willDisappear': keys.delete(context); break;
    case 'didReceiveSettings': {
      const key=keys.get(context);
      if (key) { key.settings=event.payload?.settings||{}; key.lastImage=null; key.pending=null;refresh();reportStatus(context,key); }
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
