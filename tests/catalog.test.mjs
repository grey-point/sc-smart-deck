import {test} from 'node:test';import assert from 'node:assert/strict';
import {CONTROLS,GROUPS,controlId,normalizeSettings} from '../com.jbj.sc-smart-deck.sdPlugin/bin/catalog.js';
import {numericReading,atmosphereState} from '../com.jbj.sc-smart-deck.sdPlugin/bin/features.js';
import {encodeVarint} from '../com.jbj.sc-smart-deck.sdPlugin/bin/proto.js';
const v=(f,n)=>Buffer.concat([encodeVarint(f*8),encodeVarint(n)]);
const m=(f,b)=>Buffer.concat([encodeVarint(f*8+2),encodeVarint(b.length),b]);
const fl=(f,n)=>{const b=Buffer.alloc(4);b.writeFloatLE(n);return Buffer.concat([encodeVarint(f*8+5),b]);};
test('direct selectable functions and legacy migration preserve settings',()=>{
 assert.equal(controlId({function:'metric',metric:'health'}),'metric_health');assert.equal(controlId({function:'annunciator',warning:'misl'}),'warning_misl');
 const original={function:'metric_health',warnBelow:'25',imageOn:'existing',testPage:2};assert.deepEqual(normalizeSettings(original),{...original,function:'metric',metric:'health'});assert.equal(controlId(normalizeSettings(original)),'metric_health');
 assert.equal(normalizeSettings({function:'warning_qdrv'}).warning,'qdrv');assert.equal(CONTROLS.metric_health.group,'Character');assert.equal(CONTROLS.breathable.group,'Environment');assert.equal(CONTROLS.metric_pressure.group,'Environment');assert.equal(CONTROLS.metric_decoys.group,'Weapons');assert.equal(Object.keys(CONTROLS).length,83);assert.ok(!CONTROLS.metric&&!CONTROLS.annunciator);assert.ok(Object.values(CONTROLS).every(c=>GROUPS.includes(c.group)&&c.label));assert.equal(controlId({function:'__proto__'}),'gear');
});
test('environment readings distinguish absent environment from reported false',()=>{
 assert.equal(atmosphereState(undefined),'unknown');assert.equal(atmosphereState(m(2,v(1,1))),'unknown');assert.equal(atmosphereState(m(3,Buffer.alloc(0))),'off');assert.equal(atmosphereState(m(3,v(3,1))),'on');assert.equal(numericReading('external_temp',m(3,fl(1,21))),21);assert.equal(numericReading('pressure',m(1,fl(9,1))),1);assert.equal(numericReading('intoxication',m(1,v(10,3))),3);assert.equal(numericReading('radiation',m(2,v(1,1))),null);
});
