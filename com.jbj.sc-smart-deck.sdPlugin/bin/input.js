import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

const named = Object.freeze({
  SPACE: 0x20, TAB: 0x09, ENTER: 0x0d, ESC: 0x1b, ESCAPE: 0x1b,
  BACKSPACE: 0x08, DELETE: 0x2e, INSERT: 0x2d, HOME: 0x24,
  END: 0x23, PAGEUP: 0x21, PAGEDOWN: 0x22,
  UP: 0x26, DOWN: 0x28, LEFT: 0x25, RIGHT: 0x27,
  "'": 0xde, ';': 0xba, '-': 0xbd, '=': 0xbb,
  '[': 0xdb, ']': 0xdd, '\\': 0xdc, '.': 0xbe, '/': 0xbf,
  ',': 0xbc, '`': 0xc0,
});
const modifiers = Object.freeze({CTRL:0xa2, CONTROL:0xa2, ALT:0xa4, SHIFT:0xa0});

/** Parse only physical Windows virtual-key names; never run arbitrary user input as shell code. */
export function parseHotkey(shortcut) {
  if (typeof shortcut !== 'string' || shortcut.length > 70) return null;
  const tokens = shortcut.split('+').map(x => x.trim().toUpperCase());
  if (!tokens.length || tokens.some(x=>!x)) return null;
  const mods=[];
  for (const t of tokens.slice(0,-1)) {
    const m=modifiers[t];
    if (!m || mods.includes(m)) return null;
    mods.push(m);
  }
  const key=tokens.at(-1);
  let vk = named[key];
  if (vk === undefined && /^[A-Z0-9]$/.test(key)) vk=key.charCodeAt(0);
  if (vk === undefined && /^F(?:[1-9]|1[0-9]|2[0-4])$/.test(key)) vk=0x70+Number(key.slice(1))-1;
  return vk === undefined ? null : [...mods,vk];
}

const helper = fileURLToPath(new URL('../native/SendHotkey.ps1', import.meta.url));

/** Windows SendInput, blocked unless StarCitizen.exe owns foreground focus.
 * LIVE's telemetry API is read-only; this is not TriggerGameAction.
 * The helper is designed for an occasional toggle, not high-frequency combat macros. */
export function sendHotkey(shortcut, { run = execFile, platform = process.platform, holdMs = 60 } = {}) {
  const codes = parseHotkey(shortcut);
  if (!codes) return Promise.resolve({ok:false,reason:'No valid hotkey configured'});
  if (platform !== 'win32') return Promise.resolve({ok:false,reason:'Windows required for keyboard fallback'});
  if (!Number.isInteger(holdMs) || holdMs < 40 || holdMs > 1500) return Promise.resolve({ok:false,reason:'Invalid key hold duration'});
  return new Promise(resolve => run('powershell.exe', [
    '-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',
    '-File', path.resolve(helper), '-Codes', codes.join(','), '-HoldMs', String(holdMs)
  ], {windowsHide:true,timeout:6500,maxBuffer:8192}, (err,stdout,stderr)=>{
    if (err) return resolve({ok:false,reason: String(stderr || stdout || err.message).trim().slice(0,260)});
    resolve({ok:true,reason:'Windows accepted simulated key input; game confirmation requires telemetry'});
  }));
}
