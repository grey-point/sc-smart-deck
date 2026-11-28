import fs from 'node:fs';
import {inflateSync,deflateSync} from 'node:zlib';
const data=JSON.parse(fs.readFileSync(new URL('./metric-art-data.json',import.meta.url),'utf8'));
const flightMetrics=new Set(["atmo_density","g_force","heading","hydrogen","quantum","radar_altitude","speed","vertical_speed","altitude","boost"]);
const actorMetrics=new Set(["thirst","hunger","oxygen","intoxication","pressure","temp","gravity","heart"]);
const noCustomStates=new Set(["atmo_density","heading","speed","radar_altitude","vertical_speed","quantum","pressure","gravity","heart"]);
const defaults=Object.freeze({
 thirst:{warnBelow:65,orangeBelow:50,criticalBelow:35},
 hunger:{warnBelow:65,orangeBelow:50,criticalBelow:35},
 oxygen:{warnBelow:65,orangeBelow:50,criticalBelow:35},
 health:{warnBelow:65,orangeBelow:50,criticalBelow:35},
 hydrogen:{warnBelow:75,orangeBelow:50,criticalBelow:25},
 boost:{warnBelow:50,criticalBelow:25},
 altitude:{warnBelow:2500,criticalBelow:1000},
 g_force:{warnAbove:3.5,criticalAbove:5},
 external_temp:{warnBelow:0,warnAbove:40,criticalBelow:-30,criticalAbove:60},
 radiation:{warnAbove:0,orangeAbove:0.5,criticalAbove:1},
 intoxication:{warnAbove:0,orangeAbove:50,criticalAbove:75},
 temp:{warnBelow:35,warnAbove:37.5,orangeBelow:34,orangeAbove:38.5,criticalBelow:33,criticalAbove:39.5}
});
export const isStyledMetric=id=>Object.hasOwn(defaults,id)||id==='decoys'||id==='noise'||flightMetrics.has(id)||actorMetrics.has(id);
const parse=(x,fallback)=>x===null||x===''||x===undefined?fallback:Number.isFinite(Number(x))?Number(x):fallback;
export function severityFor(id,value,settings={}){
 if(!isStyledMetric(id)||!Number.isFinite(value))return null;
 if(id==='decoys'||id==='noise')return value>=0&&Number.isInteger(value)?'normal':null;
 if(noCustomStates.has(id))return 'normal';
 const d=defaults[id]||{},get=k=>parse(settings[k],d[k]);
 const criticalLow=get('criticalBelow'), orangeLow=get('orangeBelow'), warnLow=get('warnBelow'), criticalHigh=get('criticalAbove'), orangeHigh=get('orangeAbove'), warnHigh=get('warnAbove');
 if((criticalLow!==undefined&&criticalLow!==null&&value<=criticalLow)||(criticalHigh!==undefined&&criticalHigh!==null&&value>=criticalHigh))return 'critical';
 if((orangeLow!==undefined&&orangeLow!==null&&value<=orangeLow)||(orangeHigh!==undefined&&orangeHigh!==null&&value>=orangeHigh))return 'orange';
 if((warnLow!==undefined&&warnLow!==null&&value<=warnLow)||(warnHigh!==undefined&&warnHigh!==null&&value>warnHigh))return 'caution';
 return 'normal';
}
const masks=Object.fromEntries(Object.entries(data.glyphs).map(([ch,g])=>[ch,{w:g.w,mask:inflateSync(Buffer.from(g.mask,'base64'))}]));
const shells=Object.fromEntries(Object.entries(data.shells).map(([k,s])=>[k,Object.fromEntries(Object.entries(s).map(([l,b])=>[l,inflateSync(Buffer.from(b,'base64'))]))]));
const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(type,payload){const t=Buffer.from(type);const b=Buffer.alloc(12+payload.length);b.writeUInt32BE(payload.length);t.copy(b,4);payload.copy(b,8);let c=0xffffffff;for(const x of b.subarray(4,8+payload.length))c=crcTable[(c^x)&255]^(c>>>8);b.writeUInt32BE((c^0xffffffff)>>>0,8+payload.length);return b;}
function png(rgba){const head=Buffer.alloc(13);head.writeUInt32BE(288,0);head.writeUInt32BE(288,4);head[8]=8;head[9]=6;const raw=Buffer.alloc(288*(288*4+1));for(let y=0;y<288;y++)rgba.copy(raw,y*1153+1,y*1152,(y+1)*1152);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw,{level:3})),chunk('IEND',Buffer.alloc(0))]);}
const cache=new Map();
export function displayMetricValue(id,value){return ['external_temp','temp'].includes(id)&&Number.isFinite(value)?value*9/5+32:value;}
export function renderMetric(id,value,settings={}){
 if(value===null||!Number.isFinite(value))return renderValue(id,'unknown','DATA');
 const level=severityFor(id,value,settings);if(!level)return renderValue(id,'unknown','DATA');
 const displayed=displayMetricValue(id,value);const precision=({atmo_density:2,g_force:1,heading:1,pressure:2,gravity:2,temp:0})[id]??0;
 const text=precision?Number(displayed.toFixed(precision)).toFixed(precision):String(Math.round(displayed));if(!/^-?\d+(?:\.\d+)?$/.test(text)||text.length>6||(!flightMetrics.has(id)&&text.length>5))return renderValue(id,'unknown','DATA');
 return renderValue(id,level,text)||renderValue(id,'unknown','DATA');
}
export function renderAtmosphere(state){return state==='on'?renderValue('breathable','normal','SAFE'):state==='off'?renderValue('breathable','critical','DNGR'):renderValue('breathable','unknown','DATA');}
function renderValue(id,level,text){
 const key=id+':'+level+':'+text;if(cache.has(key))return cache.get(key);
 const rgba=Buffer.from((shells[id][level]||shells[id][level==='orange'?'caution':level]||shells[id].unknown));
 if(level==='unknown'||id==='breathable'){const result='data:image/png;base64,'+png(rgba).toString('base64');if(cache.size>=128)cache.delete(cache.keys().next().value);cache.set(key,result);return result;}
 const color=[255,255,255];
 let advance=data.advance,h=data.height,y0=154;
 const renderText=text;
 const advances=[...renderText].map(c=>c==='.'?14:advance);const width=advances.reduce((a,b)=>a+b,0);if(width>(flightMetrics.has(id)&&level==="normal"&&!defaults[id]?250:210))return null;let cursor=Math.round((288-width)/2);
 for(let i=0;i<renderText.length;i++){const g=masks[renderText[i]];if(!g)continue;const left=cursor+Math.floor((advances[i]-g.w)/2);cursor+=advances[i];for(let y=0;y<h;y++)for(let x=0;x<g.w;x++){const a=g.mask[y*g.w+x];if(!a)continue;const n=((y0+y)*288+left+x)*4;for(let c=0;c<3;c++)rgba[n+c]=Math.round((rgba[n+c]*(255-a)+color[c]*a)/255);rgba[n+3]=255;}}
 const result='data:image/png;base64,'+png(rgba).toString('base64');if(cache.size>=128)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
}
