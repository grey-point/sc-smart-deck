import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHotkey, sendHotkey } from '../com.jbj.sc-smart-deck.sdPlugin/bin/input.js';
test('actual exported profile hotkey parser',()=>{
  assert.deepEqual(parseHotkey('N'),[0x4e]);
  assert.deepEqual(parseHotkey("'"),[0xde]);
  assert.deepEqual(parseHotkey('Alt+['),[0xa4,0xdb]);
  assert.deepEqual(parseHotkey("Alt+'"),[0xa4,0xde]);
  assert.deepEqual(parseHotkey('Shift+H'),[0xa0,0x48]);
  assert.deepEqual(parseHotkey('Ctrl+Alt+F12'),[0xa2,0xa4,0x7b]);
  assert.equal(parseHotkey(''),null);
  assert.equal(parseHotkey('rm -rf /'),null);
  assert.equal(parseHotkey('Ctrl+Ctrl+K'),null);
  assert.equal(parseHotkey('Alt+'),null);
});
test('sends validated keys to Windows helper without invoking a shell',async()=>{
 let seen;
 const run=(file,args,opts,cb)=>{seen={file,args,opts};cb(null,'','');};
 const x=await sendHotkey('Alt+[',{run,platform:'win32'});
 assert.equal(x.ok,true);
 assert.equal(seen.file,'powershell.exe');
 assert.deepEqual(seen.args.slice(-2),['-Codes','164,219']);
 assert.equal(seen.opts.windowsHide,true);
 const bad=await sendHotkey('; $(evil)',{run,platform:'win32'});
 assert.equal(bad.ok,false);
 assert.deepEqual(await sendHotkey('N',{platform:'linux'}),{ok:false,reason:'Windows required for keyboard fallback'});
});
