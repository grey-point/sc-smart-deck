import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {readArtworkFile,artworkChunks,CHUNK_BYTES} from '../com.jbj.sc-smart-deck.sdPlugin/bin/artwork-file.js';
test('backend loads actual disk bytes, detects real image, and bounds chunk transfer',async()=>{
 const source=new URL('../com.jbj.sc-smart-deck.sdPlugin/imgs/gear-down.png',import.meta.url);const bytes=await fs.readFile(source);const dir=await fs.mkdtemp(path.join(os.tmpdir(),'sc-art-'));
 try{const file=path.join(dir,'Icon with spaces.png');await fs.writeFile(file,bytes);const read=await readArtworkFile(file);assert.equal(read.mime,'image/png');assert.deepEqual(read.bytes,bytes);
 const bigger=Buffer.concat([bytes,Buffer.alloc(CHUNK_BYTES*2)]);assert.deepEqual(Buffer.concat(artworkChunks(bigger).map(s=>Buffer.from(s,'base64'))),bigger);
 await fs.writeFile(file,Buffer.alloc(0));await assert.rejects(readArtworkFile(file),/on disk is empty/);await fs.writeFile(file,'bad');await assert.rejects(readArtworkFile(file),/supported image/);await assert.rejects(readArtworkFile('relative.png'),/local drive/);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
