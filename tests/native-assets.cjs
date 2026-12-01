const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),assert=require('assert');
const root=path.resolve(__dirname,'../assets/native-v1'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'))),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(manifest.schema,1);assert.equal(manifest.namespace.projectiles.category,3);assert.equal(manifest.namespace.projectiles.luaToDatOffset,1);assert.equal(manifest.namespace.outfits.luaToDatOffset,0);
assert.equal(manifest.source['OTClient/data/things/854/tibia.dat'].sha256,'0126481ad8e7365e5810e7d5aba6f3b02145d9c2ef1849cedcab1527eec71e4e');
assert.equal(manifest.source['OTClient/data/things/854/tibia.spr'].sha256,'302b69d0e28c1dcc9a4220943092f8694cca345eadc8c9f15f35744065c72064');
const policyBytes=fs.readFileSync(path.join(root,manifest.animationPolicy.file));assert.equal(sha(policyBytes),manifest.animationPolicy.sha256);const policy=JSON.parse(policyBytes);assert.equal(policy.clientVersion,854);assert.equal(Object.keys(policy.outfits).length,1078);assert(policy.outfits[256].animateAlways);assert(!policy.outfits[177].animateAlways);assert.equal(policy.outfits[177].frames,1);
let layers=0,frames=0;
for(const [name,pack]of Object.entries(manifest.packs)){
 const b=fs.readFileSync(path.join(root,pack.file));assert.equal(b.length,pack.bytes);assert(b.length<25*1024*1024);assert.equal(sha(b),pack.sha256);assert(pack.file.includes(pack.sha256.slice(0,12)));
 const decoded=zlib.gunzipSync(Buffer.from(b.toString(),'base64'));assert.equal(sha(decoded),pack.decodedSha256);const data=JSON.parse(decoded);assert.equal(data.namespace,name);assert.equal(Object.keys(data.entries).length,pack.entries);
 if(name==='projectiles')assert.deepEqual(Object.keys(data.entries).map(Number),Array.from({length:37},(_,i)=>i),'Lua projectile0 is valid; no missing/extra category IDs');
 for(const [id,e]of Object.entries(data.entries)){
  assert(e);const m=e.meta;assert.deepEqual(m,manifest.entries[m.category+':'+m.datId]);assert.equal(m.datId,Number(id)+(name==='projectiles'?1:0));assert.equal(m.category,{projectiles:3,outfits:1,items:0}[name]);
  const [px,py,pz]=m.patterns;assert.equal(m.sheet[0],m.frames*px*m.w);assert.equal(m.sheet[1],py*pz*m.h);assert.equal(m.sourceSpriteIds.length,m.frames*px*py*pz*m.layers*(m.w/32)*(m.h/32));assert.equal(e.sheets.length,m.layers);
  if(name==='items'&&!Object.values(manifest.skillWalls||{}).includes(Number(id)))assert(m.frames>1);else if(name==='items')assert.equal(m.reason,'source temporary wall item');
  e.sheets.forEach((uri,i)=>{assert(uri.startsWith('data:image/png;base64,'));const png=Buffer.from(uri.split(',')[1],'base64');assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(sha(png),m.layerSha256[i]);assert.equal(png.readUInt32BE(16),m.sheet[0]);assert.equal(png.readUInt32BE(20),m.sheet[1]);layers++;});frames+=m.frames*px*py*pz;
 }
}
for(const p of Object.values(manifest.previews))assert.equal(sha(fs.readFileSync(path.join(root,p.file))),p.sha256);
assert.equal(manifest.counts.projectiles,37);assert.equal(manifest.counts.outfits,75);assert.equal(manifest.counts.animatedMapItems,258);assert.equal(manifest.counts.skillWallItems,4);assert.deepEqual(manifest.skillWalls,{'1497':2128,'1498':2129,'6238':6237,'6239':6238});assert.equal(manifest.missing.length,0);assert(manifest.timing.includes('unknown'));assert(manifest.pendingHelpers.length>0);
console.log('PASS authentic native pack checksums, all 37 projectile IDs including zero, original frames/patterns/layers/PNG dimensions, 75 outfits and 258 animated map/content items',{layers,frames});
