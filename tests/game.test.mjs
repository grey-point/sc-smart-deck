import { test } from 'node:test';
import assert from 'node:assert/strict';
import http2 from 'node:http2';
import { GameTelemetry } from '../com.jbj.sc-smart-deck.sdPlugin/bin/game.js';
import { encodeVarint, grpcFrame } from '../com.jbj.sc-smart-deck.sdPlugin/bin/proto.js';
const v = (field, value) => Buffer.concat([encodeVarint(field*8),encodeVarint(value)]);
const m = (field, bytes) => Buffer.concat([encodeVarint(field*8+2),encodeVarint(bytes.length),bytes]);
const onWire = m(3,m(2,m(8,m(1,v(2,3)))));

function server() {
  return new Promise(resolve => {
    const srv = http2.createServer();
    const sessions=new Set();
    srv.on('session',session=>{sessions.add(session);session.on('close',()=>sessions.delete(session));});
    srv.sessions=sessions;
    srv.on('stream',(stream,headers) => {
      stream.on('data',()=>{});
      const isStream=headers[':path'].endsWith('TelemetryStream');
      stream.respond({':status':200,'content-type':'application/grpc','grpc-status':'0'});
      if (isStream) stream.end(grpcFrame(onWire));
      else stream.end(grpcFrame(Buffer.concat([v(1,1),encodeString(2,'OK')])));
    });
    srv.listen(0,'127.0.0.1',()=>resolve(srv));
  });
}

test('actual HTTP/2 gRPC LIVE stream, telemetry gear state, without command RPC',async()=>{
  const srv=await server();
  const endpoint=`http://127.0.0.1:${srv.address().port}`;
  let client;
  try {
    const seen=new Promise((resolve,reject)=>{
      const time=setTimeout(()=>reject(new Error('No telemetry update')),1600);
      client=new GameTelemetry(()=>{if(client?.state('gear')==='on'){clearTimeout(time);resolve();}},console.error,endpoint);
    });
    await seen;
    assert.equal(client.state('gear'),'on');
    const snapshot=client.diagnostics();
    assert.equal(snapshot.vehicle,'fresh');
    assert.equal(snapshot.actor,'absent');
    assert.equal(snapshot.flightStatePresent,true);
    assert.equal(snapshot.masterModePresent,false);
    assert.equal(snapshot.landingGearRaw,3);
    assert.equal(snapshot.transformationRaw,null);
    assert.equal(snapshot.masterModeRaw,null);
    assert.equal(snapshot.transformationState,'unavailable');
    assert.equal(snapshot.coupledPresent,false);
    assert.equal(snapshot.states.gear,'on');
    assert.equal(Object.keys(snapshot.states).length,51);
    assert.equal(snapshot.wireLayout.flightState['2'][0].value,'3');
    assert.equal(snapshot.recentChanges.length,1);
    assert.equal(snapshot.schema.capabilities.masterMode,false);
    assert.equal(snapshot.schema.capabilities.transformation,true);
    assert.ok(snapshot.explorer.some(x=>x.path==='vehicle.state.flight.state.gear'&&x.value==='VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED'));
  }finally{
    client?.close();
    for (const session of srv.sessions) session.destroy();
    await new Promise(resolve=>srv.close(resolve));
  }
});
