import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const bytes=fs.readFileSync(path.join(root,'assets/data.js'));
const encoded=gzipSync(bytes,{level:9}).toString('base64'),folder=path.join(root,'assets/data-parts');
fs.mkdirSync(folder,{recursive:true});const parts=[];
for(let i=0,start=0;start<encoded.length;i++,start+=96000){const name=String(i).padStart(3,'0')+'.b64';parts.push(name);fs.writeFileSync(path.join(folder,name),encoded.slice(start,start+96000));}
const manifest={encoding:'gzip+base64',parts,sha256:createHash('sha256').update(bytes).digest('hex'),uncompressed_bytes:bytes.length};
fs.writeFileSync(path.join(root,'assets/data-parts.json'),JSON.stringify(manifest,null,2));
console.log('Packed '+parts.length+' source asset chunks. Run npm test before committing.');
