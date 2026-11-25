import fs from 'node:fs/promises';
import path from 'node:path';
import {readInstalledSchema,BASELINE} from './live-schema.js';
const livePath=s=>typeof s==='string'&&/[\\/]LIVE[\\/]Bin64[\\/]StarCitizen\.exe$/i.test(s);
export class SchemaCache{
 constructor(file=process.env.APPDATA?path.join(process.env.APPDATA,'Elgato','StreamDeck','Data','com.jbj.sc-smart-deck','live-schema-v1.json'):null){this.file=file;this.current=null;}
 async fingerprint(exe){if(!livePath(exe))throw Error('Choose the LIVE executable');const real=await fs.realpath(exe);if(!livePath(real))throw Error('Resolved path is not LIVE');const s=await fs.stat(real);if(!s.isFile())throw Error('Not a file');return {exe:real,size:s.size,mtimeMs:s.mtimeMs};}
 async isCurrent(){if(!this.current)return false;try{const f=await this.fingerprint(this.current.exe);return f.size===this.current.size&&f.mtimeMs===this.current.mtimeMs&&f.exe===this.current.exe;}catch{return false;}}
 async restore(){
  if(!this.file)return null;
  try{const st=await fs.stat(this.file);if(st.size>4*1024*1024)return null;const record=JSON.parse(await fs.readFile(this.file,'utf8'));
   if(record.version!==1||!record.schema?.messages||!record.schema?.enums)return null;
   for(const [name,fields] of Object.entries(BASELINE.messages)){const m=record.schema.messages[name];if(!m)return null;for(const [id,f] of Object.entries(fields))if(m[id]?.name!==f.name||m[id]?.type!==f.type)return null;}
   this.current=record.fingerprint;if(!await this.isCurrent()){this.current=null;return null;}
   return {...record.schema,source:'Installed LIVE executable (cached)'};
  }catch{this.current=null;return null;}
 }
 async inspect(exe){const before=await this.fingerprint(exe);const schema=await readInstalledSchema(before.exe);const after=await this.fingerprint(exe);if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Executable changed during inspection');this.current=after;
  if(this.file){try{await fs.mkdir(path.dirname(this.file),{recursive:true});const temp=this.file+'.tmp';await fs.writeFile(temp,JSON.stringify({version:1,fingerprint:after,schema}));await fs.rename(temp,this.file);}catch{}}
  return schema;
 }
}
