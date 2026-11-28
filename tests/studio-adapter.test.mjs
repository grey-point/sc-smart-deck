import assert from 'node:assert/strict';
import {mkdtempSync,copyFileSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {deflateSync} from 'node:zlib';
import {test} from 'node:test';

test('identical metric shells with different numeric colors and positions cannot collide in cache',async()=>{
 const tmp=mkdtempSync(join(tmpdir(),'studio-cache-'));
 try{
  copyFileSync(new URL('../button-studio/bridge/studio-runtime.js',import.meta.url),join(tmp,'runtime.mjs'));
  const rgba=Buffer.alloc(288*288*4);for(let i=3;i<rgba.length;i+=4)rgba[i]=255;
  const shell={hash:'same-shell',rgbaZ:deflateSync(rgba).toString('base64'),png:null};
  const dynamic={pattern:'{{value}}',lineIndex:0,lineCount:1,textY:150,fontSize:55,lineSpacing:1,tracking:0,color:'#FFFFFF'};
  const item=(meta)=>({...shell,dynamic:{...dynamic,...meta}});
  writeFileSync(join(tmp,'studio-render-data.json'),JSON.stringify({format:'SC-BUTTON-STUDIO-PLUGIN-COMPILED',version:1,functions:[{id:'metric_alpha',digits:0},{id:'metric_beta',digits:0}],states:{'metric_alpha::normal':item({}),'metric_beta::normal':item({color:'#FE0000',textY:200})},glyphs:{'55':{'1':{w:1,h:1,dx:0,dy:0,advance:1,alpha:'/w=='}}}}));
  const {studioMetric,classifyMissingState}=await import(pathToFileURL(join(tmp,'runtime.mjs')).href);
  const a=studioMetric('alpha',1,'normal'),b=studioMetric('beta',1,'normal');
  assert.match(a,/^data:image\/png;base64,/);assert.match(b,/^data:image\/png;base64,/);assert.notEqual(a,b);
  assert.equal(studioMetric('alpha',1,'normal'),a);assert.equal(studioMetric('beta',1,'normal'),b);
  for(const s of ['on','off','moving','tertiary'])assert.equal(classifyMissingState(s,'pilot',true),s);
  for(const s of ['unknown','unavailable']){
   for(const c of ['pilot','gunner','crew','seated'])assert.equal(classifyMissingState(s,c,true),'unknown');
   for(const c of ['pilot','gunner','crew','seated','on-foot','eva','unknown'])assert.equal(classifyMissingState(s,c,false),'unavailable');
   for(const c of ['on-foot','eva','unknown'])assert.equal(classifyMissingState(s,c,true),'unavailable');
  }
 }finally{rmSync(tmp,{recursive:true,force:true});}
});

test('custom annunciators preserve baseline flash timing and blank-frame fallback',async()=>{
 const tmp=mkdtempSync(join(tmpdir(),'studio-flash-'));
 try{
  copyFileSync(new URL('../button-studio/bridge/studio-runtime.js',import.meta.url),join(tmp,'runtime.mjs'));
  const states=Object.fromEntries(['minor','major','minor_flash','major_flash','nominal','no_data'].map(s=>['warning_pwr::'+s,{hash:s,png:'fixture:'+s,dynamic:null}]));
  writeFileSync(join(tmp,'studio-render-data.json'),JSON.stringify({format:'SC-BUTTON-STUDIO-PLUGIN-COMPILED',version:1,functions:[],states,glyphs:{}}));
  const {studioWarning}=await import(pathToFileURL(join(tmp,'runtime.mjs')).href);
  assert.equal(studioWarning('pwr','MINOR FLASH','minor'),'fixture:minor_flash');
  assert.equal(studioWarning('pwr','MINOR FLASH','blank_yellow'),null);
  assert.equal(studioWarning('pwr','MAJOR FLASH','major'),'fixture:major_flash');
  assert.equal(studioWarning('pwr','MAJOR FLASH','blank_red'),null);
  assert.equal(studioWarning('pwr','MINOR FLASH'),null,'missing phase cannot suppress baseline timing');
  assert.equal(studioWarning('pwr','MINOR','minor'),'fixture:minor');
  assert.equal(studioWarning('pwr','MAJOR','major'),'fixture:major');
  assert.equal(studioWarning('pwr','NOMINAL','nominal'),'fixture:nominal');
  assert.equal(studioWarning('pwr',null,'unknown'),'fixture:no_data');
  assert.equal(studioWarning('wpn','MAJOR FLASH','major'),null);
 }finally{rmSync(tmp,{recursive:true,force:true});}
});

test('shared scaled compositor preserves mask shape, position and tint',()=>{
 const src=readFileSync(new URL('../button-studio/src/numeric-compositor.js',import.meta.url),'utf8');
 const draw=new Function(src+';return compositeScaledMetric;')();
 const image=Buffer.alloc(288*288*4);for(let i=3;i<image.length;i+=4)image[i]=255;
 const glyphs={'1':{w:1,alpha:Buffer.alloc(55,255).toString('base64')}};
 assert.equal(draw(image,'1',glyphs,1,55,150,'#FE0000',s=>Buffer.from(s,'base64')),true);
 let red=0;
 for(let i=0;i<image.length;i+=4){assert.equal(image[i+1],0);assert.equal(image[i+2],0);if(image[i])red++;}
 assert.ok(red>0);
 assert.equal(draw(image,'?',glyphs,1,55,150,'#FE0000',s=>Buffer.from(s,'base64')),false);
});
