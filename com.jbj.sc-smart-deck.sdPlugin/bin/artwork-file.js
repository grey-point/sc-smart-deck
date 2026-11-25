import fs from 'node:fs/promises';
import path from 'node:path';
import '../ui/image-import.js';
const {imageMime}=globalThis.SC_IMAGE_IMPORT;
export const MAX_IMAGE_BYTES=12*1024*1024;
export const CHUNK_BYTES=96*1024;
export async function readArtworkFile(filePath){
 if(typeof filePath!=='string'||filePath.length>4096||filePath.includes('\0')||!path.isAbsolute(filePath)||/^(?:\\\\|\/\/)/.test(filePath))throw Error('Choose an image on a local drive.');
 if(process.platform==='win32'&&!/^[A-Za-z]:[\\/]/.test(filePath))throw Error('Choose an image on a local drive.');
 if(!/\.(?:png|jpe?g|webp|gif|bmp)$/i.test(filePath))throw Error('Choose PNG, JPEG, WebP, GIF or BMP.');
 let handle;
 try{
  const actual=await fs.realpath(filePath);
  if(process.platform==='win32'&&!/^[A-Za-z]:[\\/]/.test(actual))throw Error('Choose an image on a local drive.');
  const before=await fs.stat(actual);
  if(!before.isFile())throw Error('Selection is not a regular file.');
  if(before.size===0)throw Error('The file on disk is empty.');
  if(before.size>MAX_IMAGE_BYTES)throw Error('Image exceeds 12 MB.');
  handle=await fs.open(actual,'r');
  const stat=await handle.stat();
  if(!stat.isFile()||stat.size!==before.size)throw Error('File changed while opening. Try again.');
  const bytes=Buffer.alloc(stat.size);let offset=0;
  while(offset<bytes.length){const {bytesRead}=await handle.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error('File changed while reading. Try again.');offset+=bytesRead;}
  if((await handle.stat()).size!==stat.size)throw Error('File changed while reading. Try again.');
  const mime=imageMime(bytes);if(!mime)throw Error('The selected file does not contain a supported image.');
  return {bytes,mime};
 }catch(e){if(e.code)throw Error('Could not read the selected image on disk ('+e.code+').');throw e;}
 finally{await handle?.close();}
}
export function artworkChunks(bytes){
 const chunks=[];for(let i=0;i<bytes.length;i+=CHUNK_BYTES)chunks.push(bytes.subarray(i,i+CHUNK_BYTES).toString('base64'));return chunks;
}
