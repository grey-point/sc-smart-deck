(()=>{
'use strict';
/* Stream Deck's embedded browser does not reliably decode every image through createImageBitmap.
 * Use the normal image decoder first, with an independent bitmap fallback.
 * Sniff actual file contents rather than relying on the operating system's MIME label. */
function imageMime(bytes) {
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 if(b.length>=8&&[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n))return 'image/png';
 if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
 if(b.length>=12&&String.fromCharCode(...b.subarray(0,4))==='RIFF'&&String.fromCharCode(...b.subarray(8,12))==='WEBP')return 'image/webp';
 if(b.length>=6&&['GIF87a','GIF89a'].includes(String.fromCharCode(...b.subarray(0,6))))return 'image/gif';
 if(b.length>=2&&b[0]===66&&b[1]===77)return 'image/bmp';
 return null;
}
function readBytes(file){
 if(typeof file.arrayBuffer==='function')return file.arrayBuffer();
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Could not read the selected file.'));r.readAsArrayBuffer(file);});
}
function dataUrl(bytes,mime){
 let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return 'data:'+mime+';base64,'+btoa(s);
}
function loadImage(url){
 return new Promise((resolve,reject)=>{
  const img=new Image();let timer;
  const finish=(ok)=>{clearTimeout(timer);img.onload=img.onerror=null;ok?resolve(img):reject(Error('Image decoder rejected file'));};
  img.onload=()=>finish(true);img.onerror=()=>finish(false);timer=setTimeout(()=>finish(false),5000);img.src=url;
 });
}
async function decodeImage(blob,url,env=globalThis){
 // Data URLs work even when an embedded webview blocks local object URLs.
 try{return await (env.loadImage||loadImage)(url);}catch{}
 if(typeof env.createImageBitmap==='function'){try{return await env.createImageBitmap(blob);}catch{}}
 if(env.URL?.createObjectURL){const objectUrl=env.URL.createObjectURL(blob);try{return await (env.loadImage||loadImage)(objectUrl);}catch{}finally{env.URL.revokeObjectURL(objectUrl);}}
 throw Error('Image could not be opened. Re-export it as a standard PNG or JPEG and try again.');
}
async function importIcon(file,env=globalThis){
 if(!file||!file.size)throw Error('The selected file is empty.');
 if(file.size>12*1024*1024)throw Error('Image exceeds 12 MB. Export a smaller image.');
 const bytes=new Uint8Array(await readBytes(file)),mime=imageMime(bytes);
 if(!mime)throw Error('Unsupported image contents. Choose a PNG, JPEG, WebP, GIF or BMP file.');
 const url=dataUrl(bytes,mime);
 const blob=new Blob([bytes],{type:mime});
 const img=await decodeImage(blob,url,env);
 try{
  const width=img.naturalWidth||img.width,height=img.naturalHeight||img.height;
  if(!width||!height||width*height>64*1024*1024)throw Error('Invalid or excessively large image dimensions.');
  // Preserve already-sized PNGs byte for byte, after successfully decoding them.
  if(mime==='image/png'&&width===288&&height===288&&url.length<450000)return url;
  const c=env.document.createElement('canvas');c.width=c.height=288;const x=c.getContext('2d');
  if(!x)throw Error('Image canvas unavailable.');
  const scale=Math.min(288/width,288/height),w=width*scale,h=height*scale;
  x.drawImage(img,(288-w)/2,(288-h)/2,w,h);
  const data=c.toDataURL('image/png');if(!/^data:image\/png;base64,/.test(data))throw Error('Image conversion failed.');
  if(data.length>=450000)throw Error('Converted PNG is too large. Try a simpler image.');
  return data;
 }finally{if(typeof img.close==='function')img.close();}
}

function selectedPath(inputValue,file){
 const absolute=s=>typeof s==='string'&&/^[A-Za-z]:[\\/]/.test(s)&&!/^C:\\fakepath\\/i.test(s);
 for(const raw of [inputValue,file?.path,file?.name]){
  if(typeof raw!=='string'||!raw)continue;
  const cleaned=raw.replace(/^C:\\fakepath\\/i,'');
  let decoded=cleaned;try{decoded=decodeURIComponent(cleaned);}catch{}
  if(absolute(decoded))return decoded;
  if(absolute(cleaned))return cleaned;
 }
 return null;
}

globalThis.SC_IMAGE_IMPORT=Object.freeze({imageMime,decodeImage,importIcon,selectedPath});
})();
