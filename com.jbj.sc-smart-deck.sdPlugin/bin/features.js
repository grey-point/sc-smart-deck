import {nested, numberAt, fields} from './proto.js';
export const METRICS=Object.freeze({"pressure":{"label":"PRESSURE","unit":"raw","path":[1,9],"kind":"float","section":"actor","digits":2},"external_temp":{"label":"EXT TEMP","unit":"°C","path":[3,1],"kind":"float","section":"actor","digits":1},"radiation":{"label":"RADIATION","unit":"raw","path":[3,2],"kind":"float","section":"actor","digits":2},"gravity":{"label":"GRAVITY","unit":"raw","path":[1,8],"kind":"float","section":"actor","digits":2},"intoxication":{"label":"INTOXICATION","unit":"raw","path":[1,10],"kind":"int","section":"actor","digits":0},"g_force":{"label":"G FORCE","unit":"raw","path":[8,3,4,1],"kind":"float","section":"vehicle","digits":1},"atmo_density":{"label":"ATMO DENSITY","unit":"raw","path":[8,3,9],"kind":"float","section":"vehicle","digits":2},"speed":{"label":"SPEED","unit":"m/s","path":[8,3,1],"kind":"float","section":"vehicle","digits":0},"hydrogen":{"label":"H2 FUEL","unit":"%","path":[8,3,2],"kind":"fraction","section":"vehicle","digits":0},"quantum":{"label":"QT FUEL","unit":"%","path":[8,3,3],"kind":"fraction","section":"vehicle","digits":0},"boost":{"label":"BOOST","unit":"%","path":[8,3,5,3],"kind":"fraction","section":"vehicle","digits":0},"altitude":{"label":"ALTITUDE","unit":"m","path":[8,3,6],"kind":"float","section":"vehicle","digits":0},"radar_altitude":{"label":"RADAR ALT","unit":"m","path":[8,3,7],"kind":"float","section":"vehicle","digits":0},"vertical_speed":{"label":"VERT SPEED","unit":"m/s","path":[8,3,8],"kind":"float","section":"vehicle","digits":1},"heading":{"label":"HEADING","unit":"raw","path":[8,3,10],"kind":"float","section":"vehicle","digits":1},"health":{"label":"HEALTH","unit":"%","path":[1,1],"kind":"gauge","section":"actor","digits":0},"oxygen":{"label":"OXYGEN","unit":"%","path":[1,2],"kind":"gauge","section":"actor","digits":0},"hunger":{"label":"NUTRITION","unit":"%","path":[1,3],"kind":"gauge","section":"actor","digits":0},"thirst":{"label":"HYDRATION","unit":"%","path":[1,4],"kind":"gauge","section":"actor","digits":0},"heart":{"label":"HEART RATE","unit":"BPM","path":[1,7],"kind":"float","section":"actor","digits":0},"temp":{"label":"BODY TEMP","unit":"°C","path":[1,5,1],"kind":"float","section":"actor","digits":1},"decoys":{"label":"DECOYS","unit":"","kind":"countermeasure","id":1,"section":"weapons","digits":0},"noise":{"label":"NOISE","unit":"","kind":"countermeasure","id":2,"section":"weapons","digits":0}});
export const WARNINGS=Object.freeze({"pwr":"POWER","wpn":"WEAPONS","thr":"THRUSTERS","shld":"SHIELDS","cool":"COOLING","qdrv":"QUANTUM","radr":"RADAR","prox":"PROXIMITY","hit":"HIT","misl":"MISSILE"});
export const WEAPON_FIELDS=Object.freeze({convergence:1,magnified_ui:2,precision_lines:3,staggered_fire:4,lag_pips:5,single_pips:6,fading_pips:7,gimbals_locked:8});
export class StableContext {
 constructor(delay=750){this.delay=delay;this.value='unknown';this.candidate='unknown';this.since=0;}
 update(raw,now=Date.now()){
  if(raw==='unknown'){this.value='unknown';this.candidate='unknown';this.since=now;return this.value;}
  if(raw!==this.candidate){this.candidate=raw;this.since=now;}
  if(now-this.since>=this.delay)this.value=raw;
  return this.value;
 }
}
export const PAGE_FOR_CONTEXT=Object.freeze({'on-foot':0,pilot:1,gunner:2,crew:3,seated:3,eva:4});
export const TEST_DEVICE_TYPES=Object.freeze([0,1,2,7,8]);
export function targetPage(context){return PAGE_FOR_CONTEXT[context]??null;}
export function profileForDevice(type){return TEST_DEVICE_TYPES.includes(type)?'profiles/SC-Context-Test-'+type:null;}
export function humanShipName(ship){
 if(!ship)return 'NO SHIP';
 const raw=ship.className||ship.name||'';
 const clean=raw.replace(/_\d{6,}$/,'').replace(/^(RSI|AEGS|ANVL|ARGO|BANU|CNOU|CRUS|DRAK|ESPR|GAMA|GRIN|KRIG|MISC|MRAI|ORIG|TMBL|VAND|XIAN|GATAC)_/i,'').replace(/_/g,' ').trim();
 return clean||'UNKNOWN SHIP';
}
function floatAt(b,id){
 if(!b)return null;
 const e=fields(b).get(id)?.find(x=>x.wire===5);
 const n=e?e.value.readFloatLE(0):0;
 return Number.isFinite(n)&&Math.abs(n)<1e30?n:null;
}
export function numericReading(id,section){
 const meta=METRICS[id];if(!meta||!section)return null;
 if(meta.kind==='countermeasure'){
  const entries=(fields(section).get(5)||[]).filter(x=>x.wire===2&&numberAt(x.value,1,0)===meta.id);
  return entries.length===1?numberAt(entries[0].value,2,0):null;
 }
 const root=meta.section==='vehicle'?nested(section,2):section;
 if(meta.kind==='gauge'){const g=nested(root,...meta.path);const current=floatAt(g,1),max=floatAt(g,2);return current!==null&&max>0&&current>=0&&current<=max?100*current/max:null;}
 const parent=nested(root,...meta.path.slice(0,-1));const value=meta.kind==='int'?(parent?numberAt(parent,meta.path.at(-1),0):null):floatAt(parent,meta.path.at(-1));
 if(value===null)return null;
 if(meta.kind==='fraction')return value>=0&&value<=1?value*100:null;
 return value;
}
export function annunciatorReading(id,vehicle){
 const i=Object.keys(WARNINGS).indexOf(id);if(i<0)return null;
 const b=nested(vehicle,2,7);if(!b)return null;
 const value=numberAt(b,i+1,0);
 return ({1:'NOMINAL',2:'OFF',3:'MINOR FLASH',4:'MINOR',5:'MAJOR FLASH',6:'MAJOR'})[value]||null;
}
export function weaponState(id,section){
 const b=nested(section,1);return b&&Object.hasOwn(WEAPON_FIELDS,id)?numberAt(b,WEAPON_FIELDS[id],0)===1?'on':'off':'unknown';
}
export function thresholdStatus(value,settings){
 if(value===null||!Number.isFinite(value))return false;
 const parse=x=>typeof x==='number'&&Number.isFinite(x)?x:typeof x==='string'&&x.trim()&&Number.isFinite(Number(x))?Number(x):null;
 const below=parse(settings.warnBelow),above=parse(settings.warnAbove);return (below!==null&&value<below)||(above!==null&&value>above);
}

export function atmosphereState(actor){const env=nested(actor,3);if(!env)return 'unknown';const v=numberAt(env,3,0);return v===1?'on':v===0?'off':'unknown';}
