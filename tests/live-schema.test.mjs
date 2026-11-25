import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {SchemaCache} from '../com.jbj.sc-smart-deck.sdPlugin/bin/schema-cache.js';
import {BASELINE,inspectSection,schemaCapabilities,readInstalledSchema} from '../com.jbj.sc-smart-deck.sdPlugin/bin/live-schema.js';
import {shipIdentity,actorContext,recommendedContext} from '../com.jbj.sc-smart-deck.sdPlugin/bin/state.js';
import {encodeString,encodeVarint} from '../com.jbj.sc-smart-deck.sdPlugin/bin/proto.js';
const v=(f,n)=>Buffer.concat([encodeVarint(f*8),encodeVarint(n)]);
const m=(f,b)=>Buffer.concat([encodeVarint(f*8+2),encodeVarint(b.length),b]);
test('LIVE reference vs later schema, optional presence and context/ship freshness',()=>{
 assert.deepEqual(schemaCapabilities(BASELINE),{masterMode:false,transformation:true,doors:true});
 const frame=m(2,Buffer.concat([encodeString(1,'Scorpius'),encodeString(2,'RSI_Scorpius'),v(4,1),m(8,m(1,v(2,3)))]));
 const pilot=m(2,Buffer.concat([v(1,3),v(2,1)]));
 assert.equal(actorContext(pilot),'pilot');assert.equal(recommendedContext(actorContext(pilot)),'Flight');
 assert.equal(shipIdentity(frame,pilot).key,'RSI_Scorpius');assert.equal(shipIdentity(frame,m(2,v(1,1))),null);assert.equal(shipIdentity(frame,undefined),null);
 const rows=inspectSection(BASELINE,'vehicle',frame);
 assert.equal(rows.find(x=>x.path==='vehicle.state.flight.state.transformation').presence,'absent optional');
 assert.equal(rows.find(x=>x.path==='vehicle.state.lights_enabled').value,false);
 assert.equal(rows.find(x=>x.path==='vehicle.state.doors').presence,'absent message');
 assert.ok(!inspectSection(BASELINE,'actor',m(2,v(4,999))).some(x=>x.path.includes('uec_balance')));
});
test('installed schema inspection rejects PTU and unrelated paths',async()=>{await assert.rejects(readInstalledSchema('C:/PTU/Bin64/StarCitizen.exe'),/LIVE/);});

test('read-only on-disk descriptor scanner validates a synthetic LIVE executable',async()=>{
 const primitive={double:1,float:2,int64:3,uint64:4,int32:5,fixed64:6,fixed32:7,bool:8,string:9,bytes:12,uint32:13,sfixed32:15,sfixed64:16,sint32:17,sint64:18};
 const enumBytes=(name,values)=>Buffer.concat([encodeString(1,name),...Object.entries(values).map(([id,n])=>m(2,Buffer.concat([encodeString(1,n),v(2,Number(id))])))]);
 const fieldBytes=(id,f)=>Buffer.concat([encodeString(1,f.name),v(3,Number(id)),v(4,f.label==='repeated'?3:1),v(5,primitive[f.type]??(BASELINE.enums[f.type]?14:11)),...(!primitive[f.type]?[encodeString(6,'.sc.game.telemetry.v1.'+f.type)]:[]),...(f.label==='optional'?[v(17,1)]:[])]);
 const messageBytes=(name,fields)=>Buffer.concat([encodeString(1,name),...Object.entries(fields).map(([id,f])=>m(2,fieldBytes(id,f))),...Object.entries(BASELINE.enums).filter(([k])=>k.startsWith(name+'.')).map(([k,e])=>m(4,enumBytes(k.split('.').at(-1),e)))]);
 const descriptor=Buffer.concat([encodeString(1,'sc/game/telemetry/v1/test.proto'),encodeString(2,'sc.game.telemetry.v1'),...Object.entries(BASELINE.messages).map(([n,f])=>m(4,messageBytes(n,f))),...Object.entries(BASELINE.enums).filter(([k])=>!k.includes('.')).map(([n,e])=>m(5,enumBytes(n,e))),encodeString(12,'proto3')]);
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'sc-live-schema-'));
 try{const exe=path.join(dir,'LIVE','Bin64','StarCitizen.exe');await fs.mkdir(path.dirname(exe),{recursive:true});await fs.writeFile(exe,Buffer.concat([Buffer.alloc(123),descriptor,Buffer.alloc(8)]));const schema=await readInstalledSchema(exe);assert.equal(schema.source,'Installed LIVE executable');assert.deepEqual(schemaCapabilities(schema),schemaCapabilities(BASELINE));const cacheFile=path.join(dir,'cache.json');const cache=new SchemaCache(cacheFile);await cache.inspect(exe);const restored=await new SchemaCache(cacheFile).restore();assert.equal(restored.source,'Installed LIVE executable (cached)');await fs.appendFile(exe,Buffer.from([1]));assert.equal(await cache.isCurrent(),false);assert.equal(await new SchemaCache(cacheFile).restore(),null);}finally{await fs.rm(dir,{recursive:true,force:true});}
});
