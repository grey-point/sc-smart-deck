import {test} from 'node:test';
import assert from 'node:assert/strict';
import {StableContext,targetPage,profileForDevice,humanShipName,numericReading,annunciatorReading,weaponState,thresholdStatus} from '../com.jbj.sc-smart-deck.sdPlugin/bin/features.js';
import {encodeVarint} from '../com.jbj.sc-smart-deck.sdPlugin/bin/proto.js';
const v=(f,n)=>Buffer.concat([encodeVarint(f*8),encodeVarint(n)]);
const m=(f,b)=>Buffer.concat([encodeVarint(f*8+2),encodeVarint(b.length),b]);
const f=(id,n)=>{const b=Buffer.alloc(4);b.writeFloatLE(n);return Buffer.concat([encodeVarint(id*8+5),b]);};
test('750ms debounce suppresses observed transient seat role; stale stops routing',()=>{
 const s=new StableContext();assert.equal(s.update('on-foot',0),'unknown');assert.equal(s.update('on-foot',750),'on-foot');
 assert.equal(s.update('pilot',1000),'on-foot');assert.equal(s.update('seated',1225),'on-foot');assert.equal(s.update('pilot',1286),'on-foot');assert.equal(s.update('pilot',2036),'pilot');
 assert.equal(targetPage(s.value),1);assert.equal(s.update('unknown',2100),'unknown');assert.equal(targetPage(s.value),null);assert.equal(profileForDevice(2),'profiles/SC-Context-Test-2');assert.equal(profileForDevice(99),null);
});
test('numeric readings handle ratios, sentinels, missing sections, real zero and repeated countermeasure values',()=>{
 const vehicle=m(2,m(8,m(3,Buffer.concat([f(2,.978),f(6,3.4028234663852886e38)]))));
 assert.ok(Math.abs(numericReading('hydrogen',vehicle)-97.8)<.01);assert.equal(numericReading('altitude',vehicle),null);assert.equal(numericReading('speed',vehicle),0);assert.equal(numericReading('speed',undefined),null);
 assert.equal(numericReading('oxygen',m(1,m(2,Buffer.concat([f(1,.5),f(2,1)])))),50);
 const weapons=Buffer.concat([m(5,Buffer.concat([v(1,1),v(2,12)])),m(5,Buffer.concat([v(1,2),v(2,4)]))]);
 assert.equal(numericReading('decoys',weapons),12);assert.equal(numericReading('noise',weapons),4);assert.equal(numericReading('decoys',Buffer.alloc(0)),null);
 assert.equal(annunciatorReading('misl',m(2,m(7,v(10,6)))),'MAJOR');assert.equal(weaponState('gimbals_locked',m(1,v(8,1))),'on');assert.equal(thresholdStatus(24,{warnBelow:'25'}),true);assert.equal(thresholdStatus(null,{warnBelow:'25'}),false);
 assert.equal(humanShipName({className:'RSI_Scorpius',name:'RSI_Scorpius_123456789'}),'Scorpius');
});
