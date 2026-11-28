import fs from 'node:fs';
import path from 'node:path';
export const PROFILE='profiles/SC-Auto-Pages-241-0';
export const PAGES=Object.freeze(["NAV", "SCM", "EVA", "Power Management", "Power Management Advanced", "Engineering", "Comms", "Targeting"]);
export const CONTEXTS=Object.freeze(['pilot','on-foot','gunner','crew','eva','seated']);
export const DEFAULTS=Object.freeze({enabled:false,routes:Object.freeze({pilot:0,'on-foot':2,gunner:null,crew:null,eva:null,seated:null})});
export function sanitizeConfig(value){
 const routes={...DEFAULTS.routes};for(const id of CONTEXTS){const n=value?.routes?.[id];if(n===null||(Number.isInteger(n)&&n>=0&&n<PAGES.length))routes[id]=n;}
 return {enabled:value?.enabled===true,routes};
}
export function loadConfig(file){try{return sanitizeConfig(JSON.parse(fs.readFileSync(file,'utf8')));}catch{return sanitizeConfig(DEFAULTS);}}
export function saveConfig(file,config){if(!file)return;fs.mkdirSync(path.dirname(file),{recursive:true});const temp=file+'.tmp';fs.writeFileSync(temp,JSON.stringify(config));fs.renameSync(temp,file);}
export class PageRouter{
 constructor(config=DEFAULTS){this.config=sanitizeConfig(config);this.lastContext=null;}
 reset(context){this.lastContext=CONTEXTS.includes(context)?context:null;}
 configure(config,context){this.config=sanitizeConfig(config);this.reset(context);}
 observe(context,visiblePage){
  if(!CONTEXTS.includes(context)){this.lastContext=null;return null;}
  const prev=this.lastContext;this.lastContext=context;
  if(!this.config.enabled||prev===null||prev===context||!Number.isInteger(visiblePage))return null;
  const page=this.config.routes[context];return Number.isInteger(page)&&page!==visiblePage?page:null;
 }
}
