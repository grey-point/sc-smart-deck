import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeVarint, encodeString, grpcFrame, GrpcDecoder, numberAt, fields } from '../com.jbj.sc-smart-deck.sdPlugin/bin/proto.js';
import { FUNCTION_META, readState, defaultHotkey, defaultHoldMs, actorContext, shipMode } from '../com.jbj.sc-smart-deck.sdPlugin/bin/state.js';
const v=(f,n)=>Buffer.concat([encodeVarint(f*8),encodeVarint(n)]);
const m=(f,b)=>Buffer.concat([encodeVarint(f*8+2),encodeVarint(b.length),b]);
const vehicle = state=>m(2,state);
const actor = (loc,role=1)=>m(2,Buffer.concat([v(1,loc),v(2,role)]));
const seated=actor(3);
const flightState=(field,st)=>m(8,m(1,v(field,st)));
const settings=(field,enabled,active)=>m(8,m(2,m(field,Buffer.concat([v(1,enabled),v(2,active)]))));

test('landing gear / wings / VTOL transition and seated gating',()=>{
  for (const [id,field] of [['gear',2],['vtol',3],['transform',4]]) {
    assert.equal(readState(id,vehicle(flightState(field,1)),seated),'off');
    assert.equal(readState(id,vehicle(flightState(field,2)),seated),'moving');
    assert.equal(readState(id,vehicle(flightState(field,3)),seated),'on');
    assert.equal(readState(id,vehicle(flightState(field,4)),seated),'moving');
    assert.equal(readState(id,vehicle(m(8,m(1,Buffer.alloc(0)))),seated),'unavailable');
  }
  assert.equal(readState('gear',undefined,seated),'unknown');
  assert.equal(readState('gear',vehicle(flightState(2,3)),actor(1)),'unknown');
});

test('SCM, NAV, unknown reserved enum, and player contexts',()=>{
  const mode=n=>vehicle(m(12,v(1,n)));
  assert.equal(readState('master_nav',mode(1),seated),'on');
  assert.equal(readState('master_nav',mode(2),seated),'off');
  assert.equal(readState('master_nav',mode(3),seated),'unknown');
  assert.equal(shipMode(mode(1)),'NAV');
  assert.equal(shipMode(mode(2)),'SCM');
  assert.equal(shipMode(mode(3)),'UNKNOWN');
  assert.equal(actorContext(actor(1)),'on-foot');
  assert.equal(actorContext(actor(2)),'eva');
  assert.equal(actorContext(actor(3,1)),'pilot');
  assert.equal(actorContext(actor(3,2)),'gunner');
  assert.equal(actorContext(actor(3,3)),'crew');
  assert.equal(actorContext(actor(3,0)),'seated');
});

test('IFCS: availability and inverted coupled mode',()=>{
  assert.equal(readState('decoupled',vehicle(settings(1,1,1)),seated),'off');
  assert.equal(readState('decoupled',vehicle(settings(1,1,0)),seated),'on');
  assert.equal(readState('decoupled',vehicle(settings(1,0,0)),seated),'on');
  assert.equal(readState('decoupled',vehicle(m(8,m(2,m(1,Buffer.alloc(0))))),seated),'on');
  assert.equal(readState('decoupled',vehicle(m(8,m(2,Buffer.alloc(0)))),seated),'unavailable');
  assert.equal(readState('decoupled',vehicle(settings(1,0,1)),seated),'off');
  assert.equal(readState('gsafe',vehicle(settings(4,1,1)),seated),'on');
  assert.equal(readState('gsafe',vehicle(settings(4,1,0)),seated),'off');
  assert.equal(readState('esp',vehicle(settings(2,1,1)),seated),'on');
  assert.equal(readState('proximity',vehicle(settings(8,1,1)),seated),'on');
  assert.equal(readState('cruise',vehicle(settings(5,1,1)),seated),'on');
  assert.equal(readState('cruise',vehicle(m(8,m(2,Buffer.alloc(0)))),seated),'unavailable');
  assert.equal(readState('cruise',vehicle(settings(5,0,0)),seated),'off');
  assert.equal(readState('gsafe',vehicle(settings(4,0,0)),seated),'off');
  assert.equal(readState('speed_limiter',vehicle(settings(7,0,1)),seated),'on');
  assert.equal(readState('speed_limiter',vehicle(settings(7,0,0)),seated),'off');
});

test('port locks are not falsely interpreted as separate door locks',()=>{
  const d=m(6,Buffer.concat([v(1,2),v(2,2)]));
  assert.equal(readState('doors_closed',vehicle(d),seated),'on');
  assert.equal(readState('doors_locked',vehicle(d),seated),'on');
  assert.equal(readState('port_locks',vehicle(d),seated),'unavailable');
  assert.equal(readState('doors_closed',vehicle(Buffer.alloc(0)),seated),'unavailable');
  assert.equal(readState('doors_locked',vehicle(m(6,v(2,0))),seated),'unknown');
});

test('power maps to extracted schema',()=>{
  const p=m(9,Buffer.concat([v(1,1),v(2,1),v(3,1),v(4,1),v(5,0),v(8,0)]));
  const s=vehicle(p);
  assert.equal(readState('power_main',s,seated),'on');
  assert.equal(readState('power_engines',s,seated),'on');
  assert.equal(readState('power_weapons',s,seated),'on');
  assert.equal(readState('power_shields',s,seated),'off');
  assert.equal(readState('power_coolers',s,seated),'on');
  assert.equal(readState('power_life',s,seated),'off');
});

test('defaults preserve actual user profile controls',()=>{
  assert.equal(defaultHotkey('transform'),"'");
  assert.equal(defaultHotkey('gear'),'N');
  assert.equal(defaultHotkey('master_nav'),'B');
  assert.equal(defaultHoldMs('master_nav'),550);
  assert.equal(defaultHoldMs('gear'),60);
  assert.equal(defaultHotkey('doors_closed'),';');
  assert.equal(defaultHotkey('doors_locked'),'Alt+[');
  assert.equal(defaultHotkey('port_locks'),"Alt+'");
  assert.equal(defaultHotkey('power_shields'),'O');
  assert.equal(defaultHotkey('power_coolers'),'');
  assert.equal(Object.keys(FUNCTION_META).length,51);
});

test('protobuf decoder retains chunked frames',()=>{
  const bytes=Buffer.concat([v(1,1),encodeString(2,'OK')]);
  const decoder=new GrpcDecoder(b=>assert.equal(numberAt(b,1),1));
  const frame=grpcFrame(bytes);
  decoder.push(frame.subarray(0,3)); decoder.push(frame.subarray(3));
  assert.throws(()=>fields(Buffer.from([0xff])),/Truncated/);
});
