import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../com.jbj.sc-smart-deck.sdPlugin/ui/image-import.js';
const {imageMime,decodeImage,importIcon}=globalThis.SC_IMAGE_IMPORT;
const png=fs.readFileSync(new URL('../com.jbj.sc-smart-deck.sdPlugin/imgs/gear-down.png',import.meta.url));
test('detect PNG independently of file MIME, plus common raster signatures',()=>{
 assert.equal(imageMime(png),'image/png');assert.equal(imageMime(Buffer.from([255,216,255])),'image/jpeg');assert.equal(imageMime(Buffer.from('RIFF0000WEBP')),'image/webp');assert.equal(imageMime(Buffer.from('GIF89a')),'image/gif');assert.equal(imageMime(Buffer.from('BM')),'image/bmp');assert.equal(imageMime(Buffer.from('<svg>')),null);
});
test('normal HTML image decoder works even if createImageBitmap rejects',async()=>{
 let called=false;const file=new Blob([png],{type:'application/octet-stream'});
 const output=await importIcon(file,{loadImage:async url=>{assert.match(url,/^data:image\/png;base64,/);return {naturalWidth:288,naturalHeight:288};},createImageBitmap:async()=>{called=true;throw Error('cannot decode');}});
 assert.equal(called,false);assert.equal(output,'data:image/png;base64,'+png.toString('base64'));
});
test('independent decode fallback and meaningful corrupt-file error',async()=>{
 const blob=new Blob([png]);const bitmap={width:288,height:288};assert.equal(await decodeImage(blob,'data:image/png;base64,x',{loadImage:async()=>{throw Error('bad URL');},createImageBitmap:async()=>bitmap}),bitmap);
 await assert.rejects(decodeImage(blob,'bad',{loadImage:async()=>{throw Error('bad');},createImageBitmap:async()=>{throw Error('bad');}}),/Re-export/);
 await assert.rejects(importIcon(new Blob(['not an image'])),/Unsupported image contents/);
});
test('convert a non-square input with centered aspect ratio and close bitmap',async()=>{
 let args,closed=false;const file=new Blob([png],{type:'image/png'});
 const result=await importIcon(file,{loadImage:async()=>{throw Error('fallback');},createImageBitmap:async()=>({width:600,height:300,close:()=>{closed=true;}}),document:{createElement:()=>({getContext:()=>({drawImage:(...a)=>{args=a;}}),toDataURL:()=> 'data:image/png;base64,AAAA'})}});
 assert.deepEqual(args.slice(1),[0,72,288,144]);assert.equal(result,'data:image/png;base64,AAAA');assert.equal(closed,true);
});

test('Elgato encoded fakepath resolves even with a zero-length File object',()=>{
 const {selectedPath}=globalThis.SC_IMAGE_IMPORT;
 assert.equal(selectedPath('C:\\fakepath\\C%3A%5CUsers%5CExample%5CMy%20Icon.png',{size:0}),'C:\\Users\\Example\\My Icon.png');
 assert.equal(selectedPath('C:\\fakepath\\icon.png',{size:0}),null);
 assert.equal(selectedPath('C:\\Icons\\Gear.png',{}),'C:\\Icons\\Gear.png');
});
