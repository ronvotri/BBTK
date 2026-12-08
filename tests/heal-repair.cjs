const fs=require('fs'),path=require('path'),z=require('zlib'),assert=require('assert/strict'),crypto=require('crypto');
const M=require('../src/source-movements.js'),lineage=require('../src/map-import.js');
const repository=path.resolve(__dirname,'..'),digest=raw=>crypto.createHash('sha256').update(raw).digest('hex');
const manifest=require('../assets/source-movements-036/heal-repair-manifest.json');
const raw=fs.readFileSync(path.resolve(repository,'assets/source-movements-036',manifest.payload.file));
assert.equal(digest(raw),manifest.payload.sha256);
const repair=JSON.parse(raw),worldManifest=require('../assets/world-parts.json');
const worldBytes=z.gunzipSync(Buffer.from(worldManifest.parts.map(p=>fs.readFileSync(path.resolve(repository,'assets/world-parts',p),'utf8')).join(''),'base64'));
assert.equal(digest(worldBytes),worldManifest.sha256,'Verify actual exported bytes before accepting any source lineage');
const world=JSON.parse(worldBytes),certificatePath=path.resolve(repository,'assets/map-import-lineage.json');
const certificate=fs.existsSync(certificatePath)?JSON.parse(fs.readFileSync(certificatePath,'utf8')):null;
if(certificate){
 const proofs={};
 for(const name of Object.keys(certificate.proofFiles)){
  const file=path.resolve(repository,name);
  assert(name.startsWith('assets/')&&!name.includes('..')&&!name.includes('\\')&&file.startsWith(repository+path.sep),'Unsafe binding proof path');
  proofs[name]=digest(fs.readFileSync(file));
 }
 for(const name of Object.keys(certificate.adapterProofs||{})){
  assert(['src/world.js','src/campaign.js','src/town-services.js'].includes(name),'Unsafe overlay adapter proof path');
  proofs[name]=digest(fs.readFileSync(path.resolve(repository,name),'utf8').replace(/\r\n/g,'\n'));
 }
 lineage.validate(certificate,world,digest(worldBytes),proofs);
}
const rules=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync(path.resolve(repository,'assets/source-movements-036/movement.json.gz.b64'),'utf8'),'base64'))).rules;
const places=require('../assets/map-places-036/places.json'),data={sourceHealRepair:repair,sourceMovements:rules,sourcePlaces:places};
assert.equal(repair.healers.length,1);
const r=repair.healers[0],npc=world.npcs.find(n=>[n.x,n.y,n.z].join(',')===r.actual.join(',')&&n.script===r.script&&n.name===r.name);
assert(npc);
assert(lineage.matches(world,certificate,'spawn',manifest.source['data/world/spawn.xml'].sha256),'Nurse spawn proof must match original or certified lossless save');
assert(lineage.matches(world,certificate,'map',manifest.source['data/world/poke.otbm'].sha256),'Nurse map proof must match original or certified lossless save');
assert.deepEqual(r.sourceKey,r.temple);
assert.deepEqual([r.machine[0]+1,r.machine[1],r.machine[2]],r.actual);
assert.equal(M.healTown(data,npc),4);assert.equal(M.healRepair(data,npc),r);
for(const change of [{name:'Other'},{script:'other.lua'},{x:npc.x+1},{z:npc.z+1}])assert.equal(M.healRepair(data,{...npc,...change}),null);
const arena=world.npcs.find(n=>n.script==='heal.lua'&&n.z===13);assert(arena);assert.equal(M.healTown(data,arena),null);
console.log('PASS actual world bytes, original/certified source proofs, exact City2 NPC/spawn/machine/temple identity and no Coliseum entitlement');
