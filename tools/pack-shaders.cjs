/* Exact archived GLSL and one selected original texture; no full archive in dist. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
module.exports=function packShaders(root){
 const registration=require('./local-source-036.cjs').registration(root);
 const dir=path.join(root,'assets/original-library'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 const encoded=fs.readFileSync(path.join(dir,manifest.sources.file));
 assert.equal(sha(encoded),manifest.sources.sha256,'Source archive checksum');
 const raw=zlib.gunzipSync(Buffer.from(encoded.toString('ascii'),'base64'));
 assert.equal(sha(raw),manifest.sources.decodedSha256);
 const {files}=JSON.parse(raw);
 function get(name){const entry=files[name];assert(entry,'Missing original '+name);const bytes=Buffer.from(entry.rawBase64,'base64');assert.equal(sha(bytes),entry.sha256,name);return {bytes,sha256:entry.sha256};}
 const programs={};
 for(const registered of registration.programs){
  const name=registered.name;
  programs[name]={};
  for(const stage of ['vertex','fragment']){
   const file=registered[stage],entry=get(file),source=entry.bytes.toString('utf8');
   assert.equal(sha(Buffer.from(source,'utf8')),entry.sha256,'Lossless GLSL '+file);
   programs[name][stage]={source,path:file,sha256:entry.sha256};
  }
 }
 const file='OTClient/data/images/shaders/rainbow.png',entry=get(file);
 assert.deepEqual(registration.textures,[{program:'map_rainbow',path:file},{program:'outfit_rainbow',path:file}],'Only source-bound Rainbow texture');
 assert.equal(entry.bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const width=entry.bytes.readUInt32BE(16),height=entry.bytes.readUInt32BE(20);
 assert.equal(width,456);assert.equal(height,342);
 const result={schema:1,sourceSha256:manifest.sources.sha256,registration,programs,rainbow:{path:file,sha256:entry.sha256,width,height,src:'data:image/png;base64,'+entry.bytes.toString('base64')}};
 assert(Buffer.byteLength(JSON.stringify(result),'utf8')<280000,'Only selected compact shader assets');
 return result;
};
