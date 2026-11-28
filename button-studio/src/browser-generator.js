function validInstallerVersion(v){return typeof v==='string'&&/^0\.3\.\d{1,5}\.\d{1,5}$/.test(v)&&Number(v.split('.')[2])<=65535&&Number(v.split('.')[3])<43200;}
async function buildBrowserProfile(profile,metadata,byName){
 const profileFiles=new Map(profile.files.map(([name,data])=>[name,fromBase64Bytes(data)])),seen=new Set();
 for(const item of metadata.profileImages||[]){
  const target=profile.mapping[item.id],bytes=byName.get(item.file);
  if(!target||seen.has(item.id)||item.file!=='profile-images/'+item.id+'.png'||!(bytes instanceof Uint8Array)||bytes.length>2000000||!profileFiles.has(target))throw Error('Invalid profile image mapping');
  profileFiles.set(target,bytes);seen.add(item.id);
 }
 return zipPack([...profileFiles].map(([name,data])=>({name,data})));
}
// Browser packaging only. Runtime patching is performed once at build time by
// the same verified Python bridge; all artwork comes from the Studio transfer.
function base64Bytes(bytes){let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s);}
function fromBase64Bytes(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}
async function generateBrowserInstaller(transfer){
 if(!globalThis.crypto?.subtle||typeof CompressionStream!=='function')throw Error('Use a current browser over HTTPS to generate plugins.');
 const base=JSON.parse(document.getElementById('dataPluginBase').textContent);
 if(base.format!=='SC-STUDIO-PREPARED-RUNTIME'||base.version!=='0.2.43.6')throw Error('Invalid prepared runtime');
 const {metadata,atlas,files}=transfer;
 if(metadata.pluginVersion!=='0.2.43'||metadata.functions.length>100||metadata.states.length>1000)throw Error('Incompatible transfer');
 const byName=new Map(files.map(x=>[x.name,x.data]));
 if(byName.size!==files.length)throw Error('Duplicate transfer file');
 const functions=new Map(metadata.functions.map(f=>[f.id,f]));
 if(functions.size!==metadata.functions.length)throw Error('Duplicate function');
 const compiled={format:'SC-BUTTON-STUDIO-PLUGIN-COMPILED',version:1,studioVersion:metadata.studioVersion,functions:metadata.functions,states:{},glyphs:atlas};
 for(const item of metadata.states){
  const key=item.functionId+'::'+item.state,fn=functions.get(item.functionId);
  if(!fn||Object.hasOwn(compiled.states,key)||!/^[a-z0-9_-]{1,60}$/.test(item.state))throw Error('Invalid or duplicate state');
  const bytes=byName.get(item.file),raw=byName.get(item.rgbaFile);
  if(!(bytes instanceof Uint8Array)||!(raw instanceof Uint8Array)||bytes.length>2000000||raw.length>2000000)throw Error('Invalid state artwork');
  if(item.dynamic&&(fn.kind!=='metric'||item.dynamic.fontSize<15||item.dynamic.fontSize>70||!atlas[String(item.dynamic.fontSize)]))throw Error('Invalid numeric configuration');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  compiled.states[key]={hash:digest.slice(0,24),png:'data:image/png;base64,'+base64Bytes(bytes),rgbaZ:base64Bytes(raw),dynamic:item.dynamic};
 }
 const entries=base.files.map(([name,data])=>({name,data:fromBase64Bytes(data)}));
 // The original profile template is verified at maintainer build time. Replace only mapped PNG members.
 const profileEntry=entries.find(e=>e.name===base.profile.path);if(!profileEntry)throw Error('Missing bundled profile');
 profileEntry.data=new Uint8Array(await (await buildBrowserProfile(base.profile,metadata,byName)).arrayBuffer());
 const manifestEntry=entries.find(e=>e.name==='com.jbj.sc-smart-deck.sdPlugin/manifest.json');
 if(!manifestEntry||!validInstallerVersion(metadata.installerVersion))throw Error('Invalid installer version');
 const manifest=JSON.parse(new TextDecoder().decode(manifestEntry.data));manifest.Version=metadata.installerVersion;
 manifestEntry.data=new TextEncoder().encode(JSON.stringify(manifest,null,2));
 const path='com.jbj.sc-smart-deck.sdPlugin/bin/studio-render-data.json';
 if(entries.some(e=>e.name===path))throw Error('Unexpected existing render data');
 entries.push({name:path,data:JSON.stringify(compiled)});
 return zipPack(entries);
}
