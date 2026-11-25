import {FUNCTION_META} from './state.js';
import {METRICS,WARNINGS} from './features.js';
export const GROUPS=['Character','Environment','Flight','Flight assistance','Flight instruments','Weapons','Ship systems','Warnings','Context'];
const metricNames={"speed":"Speed","hydrogen":"Hydrogen fuel","quantum":"Quantum fuel","boost":"Boost reserves","altitude":"Altitude","radar_altitude":"Radar altitude","vertical_speed":"Vertical speed","heading":"Heading (raw)","health":"Health","oxygen":"Oxygen","hunger":"Nutrition","thirst":"Hydration","heart":"Heart rate","temp":"Body temperature","decoys":"Decoy count","noise":"Noise count","pressure":"Atmospheric pressure (raw)","external_temp":"External temperature","radiation":"Radiation (raw)","gravity":"Gravity (raw)","intoxication":"Intoxication (raw)","g_force":"G-force (raw)","atmo_density":"Atmospheric density (raw)"};
const warningNames={"pwr":"Power warning","wpn":"Weapons warning","thr":"Thruster warning","shld":"Shield warning","cool":"Cooling warning","qdrv":"Quantum drive status","radr":"Radar warning","prox":"Proximity warning","hit":"Hit indicator","misl":"Missile warning"};
const groups={Flight:'Flight',IFCS:'Flight assistance',Ship:'Ship systems',Power:'Ship systems',Weapons:'Weapons',Context:'Context'};
export const CONTROLS=Object.freeze({
 ...Object.fromEntries(Object.entries(FUNCTION_META).filter(([id])=>!['metric','annunciator'].includes(id)).map(([id,m])=>[id,{...m,group:['lights','transform'].includes(id)?'Ship systems':groups[m.group]||m.group,kind:id==='context_switch'?'routing':m.displayOnly?'context':'toggle',runtime:id}])),
 ...Object.fromEntries(Object.entries(METRICS).map(([id,m])=>['metric_'+id,{label:metricNames[id],group:m.section==='vehicle'?'Flight instruments':m.section==='weapons'?'Weapons':['pressure','external_temp','radiation','gravity'].includes(id)?'Environment':'Character',kind:'metric',runtime:'metric',metric:id,unit:m.unit,displayOnly:true,hotkey:''}])),
 ...Object.fromEntries(Object.keys(WARNINGS).map(id=>['warning_'+id,{label:warningNames[id],group:'Warnings',kind:'warning',runtime:'annunciator',warning:id,displayOnly:true,hotkey:''}])),
 breathable:{label:'Breathable atmosphere',group:'Environment',kind:'toggle',runtime:'breathable',displayOnly:true,hotkey:'',on:'BREATHABLE',off:'UNBREATHABLE'}
});
export function controlId(settings={}){
 const id=settings.function;
 if(id==='metric')return Object.hasOwn(METRICS,settings.metric)?'metric_'+settings.metric:'metric_hydrogen';
 if(id==='annunciator')return Object.hasOwn(WARNINGS,settings.warning)?'warning_'+settings.warning:'warning_misl';
 return Object.hasOwn(CONTROLS,id)?id:'gear';
}
export function normalizeSettings(settings={}){
 const id=controlId(settings),c=CONTROLS[id];
 return {...settings,function:c.runtime,...(c.metric?{metric:c.metric}:{}),...(c.warning?{warning:c.warning}:{})};
}
