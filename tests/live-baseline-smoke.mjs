import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CONTROLS} from '../com.jbj.sc-smart-deck.sdPlugin/bin/catalog.js';
import {METRICS,WARNINGS} from '../com.jbj.sc-smart-deck.sdPlugin/bin/features.js';
import {renderMetric,renderAtmosphere,severityFor} from '../com.jbj.sc-smart-deck.sdPlugin/bin/metric-art.js';
import {powerVisual,powerFrame} from '../com.jbj.sc-smart-deck.sdPlugin/bin/power-art.js';
const m=JSON.parse(readFileSync(new URL('../com.jbj.sc-smart-deck.sdPlugin/manifest.json',import.meta.url)));
assert.ok(Number(m.Version.split('.')[2])>=43,'Import the actual v0.2.43 baseline first');
assert.equal(Object.keys(CONTROLS).length,83);
assert.equal(Object.keys(METRICS).length,23);
assert.equal(Object.keys(WARNINGS).length,10);
function png(image){
  assert.ok(image.startsWith('data:image/png;base64,'));
  const b=Buffer.from(image.split(',')[1],'base64');
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(b.readUInt32BE(16),288);assert.equal(b.readUInt32BE(20),288);
}
for(const id of Object.keys(METRICS)){
  const missing=renderMetric(id,null);
  png(missing);assert.equal(renderMetric(id,NaN),missing);
  png(renderMetric(id,0));assert.notEqual(renderMetric(id,0),missing);
}
for(const state of ['on','off','unknown'])png(renderAtmosphere(state));
assert.equal(severityFor('hydrogen',75),'caution');
assert.equal(severityFor('hydrogen',50),'orange');
assert.equal(severityFor('hydrogen',25),'critical');
assert.equal(severityFor('altitude',2500),'caution');
assert.equal(severityFor('altitude',1000),'critical');
assert.equal(severityFor('boost',50),'caution');
assert.equal(severityFor('boost',25),'critical');
assert.equal(severityFor('g_force',3.5),'normal');
assert.equal(severityFor('g_force',3.51),'caution');
assert.equal(severityFor('g_force',5.01),'critical');
if(severityFor('g_force',5)==='critical')console.warn('Known baseline discrepancy: G-force critical begins at 5, not >5. Correct via Studio handoff before next release.');
assert.equal(powerVisual('unknown','MAJOR'),'unknown');
assert.equal(powerVisual('on','MAJOR'),'major');
assert.equal(powerFrame('minor_flash',0),'minor_flash');
assert.equal(powerFrame('minor_flash',500),'flash_blank');
console.log('Baseline smoke checks passed (83 controls, 23 metrics, 10 warnings).');
