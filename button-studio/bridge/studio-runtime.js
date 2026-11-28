// SC Smart Deck Button Studio v2.1.9 adapter. Generated content is read-only, local, no network.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {inflateSync,deflateSync} from 'node:zlib';
const BASE=path.dirname(fileURLToPath(import.meta.url));
let data=null;
try{data=JSON.parse(fs.readFileSync(path.join(BASE,'studio-render-data.json'),'utf8'));}catch{}
const DATA=(data?.format==='SC-BUTTON-STUDIO-PLUGIN-COMPILED'&&data.version===1)?data:null;
const states=new Map(Object.entries(DATA?.states||{}));
const funcs=new Map((DATA?.functions||[]).map(x=>[x.id,x]));
const cache=new Map(),cachedRaw=new Map();
function readableState(id,state){return states.get(id+'::'+state)||null;}
const table=Array.from({length:256},(_,i)=>{let n=i;for(let k=0;k<8;k++)n=(n&1)?(0xedb88320^(n>>>1)):(n>>>1);return n>>>0;});
function chunk(name,bytes){const label=Buffer.from(name),out=Buffer.alloc(12+bytes.length);out.writeUInt32BE(bytes.length,0);label.copy(out,4);bytes.copy(out,8);let crc=0xffffffff;for(const b of out.subarray(4,8+bytes.length))crc=table[(crc^b)&255]^(crc>>>8);out.writeUInt32BE((crc^0xffffffff)>>>0,8+bytes.length);return out;}
function png(raw){const head=Buffer.alloc(13);head.writeUInt32BE(288,0);head.writeUInt32BE(288,4);head[8]=8;head[9]=6;const filtered=Buffer.alloc(288*(1152+1));for(let y=0;y<288;y++)raw.copy(filtered,1+y*1153,y*1152,y*1152+1152);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(filtered,{level:3})),chunk('IEND',Buffer.alloc(0))]);}
function getRaw(item){if(!cachedRaw.has(item.hash))cachedRaw.set(item.hash,inflateSync(Buffer.from(item.rgbaZ,'base64')));return cachedRaw.get(item.hash);}
function output(item,sample=null,fn=null){const formatted=sample===null?'':(fn?.displayTransform==='c_to_f'?Number(sample)*9/5+32:Number(sample)).toFixed(Math.max(0,Math.min(3,Number(fn?.digits)||0)));const key=JSON.stringify([item.hash,formatted,sample,item.dynamic,fn?.displayUnit??fn?.unit??'']);if(cache.has(key))return cache.get(key);let result;if(!item.dynamic){result=item.png;}else{
 const d=item.dynamic,raw=Buffer.from(getRaw(item));const shown=Number(sample);
 if(!Number.isFinite(shown))return null;
 const converted=fn?.displayTransform==='c_to_f'?shown*9/5+32:shown;
 const precision=Math.max(0,Math.min(3,Number(fn?.digits)||0));const value=d.layout==='native-55'?(d.precision?Number(converted.toFixed(d.precision)).toFixed(d.precision):String(Math.round(converted))):converted.toFixed(precision);
 const text=d.pattern.replace(/\{\{value\}\}/g,value).replace(/\{\{unit\}\}/g,fn?.displayUnit??fn?.unit??'');
 const glyphSet=DATA.glyphs[String(d.fontSize)]||{};const letters=[...text];const track=Number(d.tracking)||0;
 const advances=letters.map(ch=>glyphSet[ch]?.advance??0);if(letters.some((ch,i)=>!(ch in glyphSet)&&ch!==' '))return null;
 // Native deployed templates use the same integer pixel compositor as the Studio.
 if(d.layout==='native-55'){
  const width=advances.reduce((sum,n)=>sum+n,0);
  if(!/^-?\d+(?:\.\d+)?$/.test(text)||text.length>d.maxLength||width>d.maxWidth)return null;
  let cursor=Math.round((288-width)/2);
  for(let i=0;i<letters.length;i++){const g=glyphSet[letters[i]];if(!g)return null;const left=cursor+Math.floor((advances[i]-g.w)/2);cursor+=advances[i];const alpha=Buffer.from(g.alpha,'base64');
   for(let yy=0;yy<55;yy++)for(let xx=0;xx<g.w;xx++){const a=alpha[yy*g.w+xx],px=left+xx,py=154+yy;if(!a||px<0||px>=288)continue;const n=(py*288+px)*4;for(let c=0;c<3;c++)raw[n+c]=Math.round((raw[n+c]*(255-a)+255*a)/255);raw[n+3]=255;}}
  result='data:image/png;base64,'+png(raw).toString('base64');if(cache.size>96)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
 }
 if(d.layout==='scaled-mask-v1'){
  if(!compositeScaledMetric(raw,text,glyphSet,d.advance,d.fontSize,d.textY,d.color,s=>Buffer.from(s,'base64')))return null;
  result='data:image/png;base64,'+png(raw).toString('base64');if(cache.size>96)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
 }
 // Match Studio's ink-based horizontal alignment, rather than the font's
 // nominal advance width (which includes asymmetric side bearings).
 let nominal=0,inkLeft=Infinity,inkRight=-Infinity;
 for(let i=0;i<letters.length;i++){
  const g=glyphSet[letters[i]];
  if(g?.w){inkLeft=Math.min(inkLeft,nominal+(g.dx??0));inkRight=Math.max(inkRight,nominal+(g.dx??0)+g.w);}
  nominal+=advances[i]+(i===letters.length-1?0:track);
 }
 let cursor=Number.isFinite(inkLeft)?144-(inkLeft+inkRight)/2:144-nominal/2;
 const ycenter=Number(d.textY)+(Number(d.lineIndex)-(Number(d.lineCount)-1)/2)*Number(d.fontSize)*Number(d.lineSpacing);
 const fg=/^#[0-9A-Fa-f]{6}$/.test(d.color)?[1,3,5].map(i=>parseInt(d.color.slice(i,i+2),16)):[255,255,255];
 for(let i=0;i<letters.length;i++){
  const g=glyphSet[letters[i]],left=Math.round(cursor+(g?.dx??0)),top=Math.round(ycenter+(g?.dy??0));cursor+=advances[i]+track;if(!g||!g.w||!g.h)continue;const alpha=Buffer.from(g.alpha,'base64');
  for(let yy=0;yy<g.h;yy++){const py=top+yy;if(py<0||py>=288)continue;for(let xx=0;xx<g.w;xx++){const px=left+xx;if(px<0||px>=288)continue;const a=alpha[yy*g.w+xx];if(!a)continue;const j=(py*288+px)*4;for(let k=0;k<3;k++)raw[j+k]=Math.round((raw[j+k]*(255-a)+fg[k]*a)/255);raw[j+3]=255;}}
 }
 result='data:image/png;base64,'+png(raw).toString('base64');}
 if(cache.size>96)cache.delete(cache.keys().next().value);cache.set(key,result);return result;}
function testRule(v,r){const t=Number(r.value);return r.op==='lt'?v<t:r.op==='lte'?v<=t:r.op==='gt'?v>t:r.op==='gte'?v>=t:false;}
function metricState(fn,value,pluginSeverity){if(value===null||!Number.isFinite(value)||(['decoys','noise'].includes(fn.metric)&&(!Number.isInteger(value)||value<0)))return 'no_data';if(Array.isArray(fn.rules)){for(let i=fn.rules.length-1;i>=0;i--)if(testRule(value,fn.rules[i]))return fn.rules[i].id;return 'normal';}return pluginSeverity==='orange'?'warning':pluginSeverity||'normal';}
export function studioMetric(metric,value,pluginSeverity){const id='metric_'+metric,fn=funcs.get(id);if(!fn)return null;const state=metricState(fn,value,pluginSeverity);const item=readableState(id,state);if(!item)return null;return output(item,value,fn)||((state!=='no_data'&&readableState(id,'no_data'))?output(readableState(id,'no_data')):null);}
const warningMap={'NOMINAL':'nominal','OFF':'off','MINOR FLASH':'minor_flash','MINOR':'minor','MAJOR FLASH':'major_flash','MAJOR':'major'};
// The plugin owns warning phase timing. No Studio override may hide a blank phase.
export function studioWarning(warning,value,frame){
 const state=warningMap[value]||'no_data';
 if((state==='minor_flash'&&frame!=='minor')||(state==='major_flash'&&frame!=='major'))return null;
 const id='warning_'+warning,item=readableState(id,state);
 return item?output(item):null;
}
export function studioState(id,state){const item=readableState(id,state==='moving'?'updating':state);return item?output(item):null;}
export const studioInfo=Object.freeze({available:!!DATA,version:DATA?.studioVersion||null,overrides:states.size});

// Public, testable missing-state semantics shared by every Studio-backed control.
// Returning known/transition states untouched prevents optimistic state claims.
export function classifyMissingState(raw,context,vehicleFresh){
 if(raw!=='unknown'&&raw!=='unavailable')return raw;
 return vehicleFresh===true&&['pilot','gunner','crew','seated'].includes(context)
  ? 'unknown' // LIVE vehicle present but this function lacks a usable reading.
  : 'unavailable'; // No applicable vehicle telemetry for the current context.
}
