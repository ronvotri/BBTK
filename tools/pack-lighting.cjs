/* Build-time extraction of original DAT 8.54 light attributes; no sprite or GLSL payload. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const names=['items','outfits','magicEffects','distanceProjectiles'];
module.exports=function packLighting(root){
 const dir=path.join(root,'assets/original-library'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 const encoded=fs.readFileSync(path.join(dir,manifest.things.file));
 assert.equal(sha(encoded),manifest.things.sha256,'Original DAT archive integrity');
 const raw=zlib.gunzipSync(Buffer.from(encoded.toString('ascii'),'base64'));
 assert.equal(sha(raw),manifest.things.decodedSha256);
 const {categories}=JSON.parse(raw);assert.deepEqual(categories.map(c=>Object.keys(c).length),manifest.things.categoryCounts);
 const lights={};
 // OTClient's 7.80–8.54 DAT numbering shifts all ordinary attributes after
 // chargeable (8) by one. Raw 22 corresponds to ThingAttrLight (21).
 // Preserve both original uint16 words even when a client stores uint8.
 for(const [i,name] of names.entries()){
  const rows={};
  for(const [id,thing] of Object.entries(categories[i])){
   if(!Object.hasOwn(thing.attrs||{},'22'))continue;
   const b=Buffer.from(thing.attrs['22'],'base64');
   assert.equal(b.length,4,name+':'+id);
   rows[id]=[b.readUInt16LE(0),b.readUInt16LE(2)];
  }
  lights[name]=rows;
 }
 const result={schema:1,clientVersion:854,sourceSha256:manifest.things.sha256,categories:lights};
 assert(Buffer.byteLength(JSON.stringify(result),'utf8')<32768,'Compact light registry budget');
 return result;
};
