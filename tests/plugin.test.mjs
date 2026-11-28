import { test } from 'node:test';
import assert from 'node:assert/strict';
import http2 from 'node:http2';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderMetric, renderAtmosphere } from '../com.jbj.sc-smart-deck.sdPlugin/bin/metric-art.js';
import { encodeVarint, grpcFrame } from '../com.jbj.sc-smart-deck.sdPlugin/bin/proto.js';
const v=(f,n)=>Buffer.concat([encodeVarint(f*8),encodeVarint(n)]);
const m=(f,b)=>Buffer.concat([encodeVarint(f*8+2),encodeVarint(b.length),b]);
const gearFrame = st => m(3,m(2,m(8,m(1,v(2,st)))));
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const plugin=path.join(root,'com.jbj.sc-smart-deck.sdPlugin','bin','plugin.js');
function encodeWs(message){
 const b=Buffer.from(JSON.stringify(message));
 if(b.length<126)return Buffer.concat([Buffer.from([0x81,b.length]),b]);
 if(b.length<65536){const h=Buffer.from([0x81,126,0,0]);h.writeUInt16BE(b.length,2);return Buffer.concat([h,b]);}
 const h=Buffer.alloc(10);h[0]=0x81;h[1]=127;h.writeBigUInt64BE(BigInt(b.length),2);return Buffer.concat([h,b]);
}
function decodeWsChunk(buffer,emit){
 let pos=0;
 while(pos+2<=buffer.length){
   const b0=buffer[pos],b1=buffer[pos+1];let len=b1&127,off=2;
   if(len===126){if(pos+4>buffer.length)break;len=buffer.readUInt16BE(pos+2);off=4;}
   else if(len===127){if(pos+10>buffer.length)break;len=Number(buffer.readBigUInt64BE(pos+2));off=10;}
   const masked=Boolean(b1&128),maskBytes=masked?4:0;
   if(pos+off+maskBytes+len>buffer.length)break;
   const mask=masked?buffer.subarray(pos+off,pos+off+4):null;
   const bytes=Buffer.from(buffer.subarray(pos+off+maskBytes,pos+off+maskBytes+len));
   if(mask)for(let i=0;i<bytes.length;i++)bytes[i]^=mask[i%4];
   if((b0&15)===1)emit(JSON.parse(bytes.toString('utf8')));
   pos+=off+maskBytes+len;
 }
 return buffer.subarray(pos);
}
async function until(predicate,timeout=2400){
 const start=Date.now();
 while(Date.now()-start<timeout){const v=predicate();if(v)return v;await new Promise(r=>setTimeout(r,20));}
 throw Error('Timed out waiting for expected Stream Deck event');
}
test('LIVE end-to-end: telemetry drives icons, button sends profile hotkey, never uses 5.0 RPC', {timeout:15000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'scsmart-'));
 const log=path.join(dir,'keys.txt');fs.writeFileSync(log,'');
 const game=http2.createServer();const sessions=new Set();const calls=[];
 let emitter;
 game.on('session',s=>{sessions.add(s);s.on('close',()=>sessions.delete(s));});
 game.on('stream',(stream,headers)=>{
   calls.push(headers[':path']);
   stream.on('data',()=>{});
   stream.respond({':status':200,'content-type':'application/grpc','grpc-status':'0'});
   if(headers[':path'].endsWith('/TelemetryStream')) {emitter=stream;stream.write(grpcFrame(gearFrame(3)));}
   else stream.end(grpcFrame(v(1,1)));
 });
 await new Promise(resolve=>game.listen(0,'127.0.0.1',resolve));
 const host=http.createServer();let peer,child;const messages=[];
 host.on('upgrade',(req,socket)=>{
   peer=socket;
   const accept=crypto.createHash('sha1').update(req.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
   socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
   let rest=Buffer.alloc(0);
   socket.on('data',data=>{rest=decodeWsChunk(Buffer.concat([rest,data]),msg=>messages.push(msg));});
 });
 await new Promise(resolve=>host.listen(0,'127.0.0.1',resolve));
 try{
   child=spawn(process.execPath,[plugin,'-port',String(host.address().port),'-pluginUUID','com.jbj.sc-smart-deck','-registerEvent','registerPlugin','-info',JSON.stringify({devices:[{id:'test-device',type:2}]})],{
     env:{...process.env,NODE_ENV:'test',SC_SMART_DECK_TEST_ENDPOINT:`http://127.0.0.1:${game.address().port}`,SC_SMART_DECK_TEST_KEY_LOG:log},
     stdio:['ignore','pipe','pipe']
   });
   let output='';child.stderr.on('data',b=>output+=b.toString());
   await until(()=>messages.find(x=>x.event==='registerPlugin'));
   const event=(event,context,settings)=>peer.write(encodeWs({event,action:'com.jbj.sc-smart-deck.ship-toggle',context,device:'test-device',payload:{settings}}));
   event('willAppear','gear',{function:'gear'});
   const expectedDown=`data:image/png;base64,${fs.readFileSync(path.join(root,'com.jbj.sc-smart-deck.sdPlugin','imgs','profile-default-gear-on.png')).toString('base64')}`;
   const expectedUp=`data:image/png;base64,${fs.readFileSync(path.join(root,'com.jbj.sc-smart-deck.sdPlugin','imgs','profile-default-gear-off.png')).toString('base64')}`;
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='gear'&&x.payload.image===expectedDown));
   event('keyDown','gear',{function:'gear'});
   await until(()=>fs.readFileSync(log,'utf8').includes('N|60\n'));
   assert.equal(messages.filter(x=>x.event==='setImage'&&x.context==='gear').at(-1).payload.image,expectedDown,'no optimistic icon change');
   emitter.write(grpcFrame(gearFrame(1)));
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='gear'&&x.payload.image===expectedUp));
   assert.equal(messages.some(x=>x.event==='showOk'),false,'confirmed state changes are silent');
   // The supplied CPLD artwork is illuminated when coupling is active.
   const coupledFrame = active => m(3,m(2,m(8,Buffer.concat([m(1,v(2,1)),m(2,m(1,active ? Buffer.concat([v(1,1),v(2,1)]) : Buffer.alloc(0)))]))));
   const artwork = name => 'data:image/png;base64,'+fs.readFileSync(path.join(root,'com.jbj.sc-smart-deck.sdPlugin','imgs',name+'.png')).toString('base64');
   emitter.write(grpcFrame(coupledFrame(true)));
   event('willAppear','coupling',{function:'decoupled'});
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='coupling'&&x.payload.image===artwork('profile-default-decoupled-on')));
   emitter.write(grpcFrame(coupledFrame(false)));
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='coupling'&&x.payload.image===artwork('profile-default-decoupled-off')));
   event('willAppear','master',{function:'master_nav'});
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='master'&&x.payload.image===artwork('profile-default-master_nav-static')));
   event('keyDown','master',{function:'master_nav'});
   await until(()=>fs.readFileSync(log,'utf8').includes('B|550\n'));
   emitter.write(grpcFrame(m(3,m(2,m(12,v(1,1))))));
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='master'&&x.payload.image===artwork('master_nav-on')));
   event('willAppear','doors',{function:'doors_closed'});
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='doors'));
   event('keyDown','doors',{function:'doors_closed'});
   await until(()=>fs.readFileSync(log,'utf8').includes(';|60\n'));
   const actorFrame=(loc,role=0)=>m(6,m(2,Buffer.concat([v(1,loc),v(2,role)])));
   emitter.write(grpcFrame(actorFrame(3,1)));
   event('willAppear','auto',{function:'context_switch'});
   await new Promise(r=>setTimeout(r,1300));
   assert.equal(messages.some(x=>x.event==='switchToProfile'),false,'no unsolicited profile switch');
   event('keyDown','auto',{function:'context_switch'});
   await until(()=>messages.some(x=>x.event==='switchToProfile'&&x.payload.page===1&&x.payload.profile==='profiles/SC-Context-Test-2'&&x.device==='test-device'));
   event('willDisappear','auto',{});
   event('willAppear','test-auto',{function:'context_switch',testPage:1});
   emitter.write(grpcFrame(actorFrame(3,0)));
   await new Promise(r=>setTimeout(r,200));emitter.write(grpcFrame(actorFrame(3,1)));
   await new Promise(r=>setTimeout(r,1000));
   assert.equal(messages.filter(x=>x.event==='switchToProfile').length,1,'no transient seated switch');
   emitter.write(grpcFrame(actorFrame(1)));
   await until(()=>messages.some(x=>x.event==='switchToProfile'&&x.payload.page===0));
   event('willDisappear','test-auto',{});event('willAppear','foot-auto',{function:'context_switch',testPage:0});
   event('keyDown','foot-auto',{function:'context_switch',testPage:0});
   emitter.write(grpcFrame(actorFrame(3,1)));await new Promise(r=>setTimeout(r,1300));
   assert.equal(messages.filter(x=>x.event==='switchToProfile').length,2,'pause suppresses automatic routing');
   event('willAppear','health',{function:'metric_health'});
   event('willAppear','atmo',{function:'breathable'});
   const floatField=(id,value)=>{const buf=Buffer.alloc(4);buf.writeFloatLE(value);return Buffer.concat([encodeVarint(id*8+5),buf]);};
   const actorVitals= m(1,m(1,Buffer.concat([floatField(1,75),floatField(2,100)])));
   emitter.write(grpcFrame(m(6,Buffer.concat([m(2,v(1,1)),actorVitals,m(3,v(3,1))]))));
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='health'&&x.payload.image===renderMetric('health',75)));
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='atmo'&&x.payload.image===renderAtmosphere('on')));
   event('keyDown','health',{function:'metric_health'});event('keyDown','atmo',{function:'breathable'});
   emitter.write(grpcFrame(m(6,Buffer.concat([m(2,v(1,1)),actorVitals,m(3,Buffer.alloc(0))]))));
   await until(()=>messages.some(x=>x.event==='setImage'&&x.context==='atmo'&&x.payload.image===renderAtmosphere('off')));
   const artFile=path.join(root,'com.jbj.sc-smart-deck.sdPlugin/imgs','gear-down.png');
   peer.write(encodeWs({event:'sendToPlugin',action:'com.jbj.sc-smart-deck.ship-toggle',context:'gear',payload:{request:'readArtworkFile',id:'art-1-1234',path:artFile}}));
   await until(()=>messages.some(x=>x.event==='sendToPropertyInspector'&&x.context==='gear'&&x.payload.event==='artworkFile'&&x.payload.id==='art-1-1234'));
   const imported=messages.filter(x=>x.payload?.event==='artworkFile'&&x.payload.id==='art-1-1234').sort((a,b)=>a.payload.index-b.payload.index);
   assert.deepEqual(Buffer.concat(imported.map(x=>Buffer.from(x.payload.data,'base64'))),fs.readFileSync(artFile));
   assert.ok(calls.every(x=>x.endsWith('/TelemetryStream')),'NO 5.0 TriggerGameAction calls on LIVE');
   assert.equal(output.includes('uncaughtException'),false);
 }finally{
   child?.kill();peer?.destroy();
   await new Promise(resolve=>host.close(resolve));
   for(const s of sessions)s.destroy();
   await new Promise(resolve=>game.close(resolve));
   fs.rmSync(dir,{recursive:true,force:true});
 }
});
