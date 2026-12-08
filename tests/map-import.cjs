const assert=require('node:assert/strict'),M=require('../src/map-import.js');
const h=c=>c.repeat(64),pack={report:{source_sha256:{'data/world/poke.otbm':h('b'),'data/world/spawn.xml':h('c')}}};
const proof='assets/source-movements-036/heal-repair-manifest.json',proofs={[proof]:h('d')};
const certificate=()=>({schema:1,policy:'lossless-editor-save-v1',worldSha256:h('e'),baselineSource:{map:h('a'),spawn:h('c')},candidateSource:{map:h('b'),spawn:h('c')},checkedObjects:12,checkedAnchors:1,checkedSourceProofs:2,proofFiles:{...proofs}});
assert(M.matches(pack,null,'spawn',h('c')));assert(!M.matches(pack,null,'map',h('a')));
const c=certificate();assert(!M.matches(pack,c,'map',h('a')),'unvalidated certificates never bypass source proofs');
assert(M.validate(c,pack,h('e'),proofs));assert(M.matches(pack,c,'map',h('a')));
assert(!M.matches(pack,c,'map',h('f')));assert(!M.matches(pack,c,'invalid',h('a')));
c.checkedObjects++;assert(!M.matches(pack,c,'map',h('a')),'mutation invalidates previous validation');
for(const change of [{worldSha256:h('f')},{policy:'allow-any-edit'},{checkedObjects:0},{checkedAnchors:0},{checkedSourceProofs:0},{candidateSource:{map:h('f'),spawn:h('c')}},{proofFiles:{}},{proofFiles:{'assets/../private':h('d')}}]){
 assert.throws(()=>M.validate({...certificate(),...change},pack,h('e'),proofs));
}
assert.throws(()=>M.validate(certificate(),pack,h('e'),{[proof]:h('f')}));
assert.throws(()=>M.validate(certificate(),pack,h('f'),proofs));
const p=structuredClone(pack);p.report.source_sha256['data/world/poke.otbm']=h('f');assert.throws(()=>M.validate(certificate(),p,h('e'),proofs));
const placement={...certificate(),policy:'monster-placement-v1',checkedMonsterPlacements:1};
const adapterProofs=Object.fromEntries(['src/world.js','src/campaign.js','src/town-services.js'].map(n=>[n,h('d')])),groundProofs={...proofs,...adapterProofs};
const extended={...certificate(),adapterProofs,policy:'ground-extension-v1',baselineTiles:10,addedTiles:1,checkedTiles:11,checkedOverlayFootprints:12};
assert(M.validate(extended,{...pack,report:{...pack.report,tiles:11}},h('e'),groundProofs));
assert.throws(()=>M.validate({...extended,adapterProofs:{}},{...pack,report:{...pack.report,tiles:11}},h('e'),groundProofs));
assert.throws(()=>M.validate(extended,{...pack,report:{...pack.report,tiles:11}},h('e'),proofs));
assert.throws(()=>M.validate(extended,{...pack,report:{...pack.report,tiles:11}},h('e'),{...groundProofs,'src/campaign.js':h('f')}));
const combined={...extended,policy:'ground-and-monsters-v1',checkedMonsterPlacements:1};
const combinedPack={...pack,spawns:[{name:'abra',x:1,y:1,z:7}],report:{...pack.report,tiles:11}};
assert(M.validate(combined,combinedPack,h('e'),groundProofs));
assert.throws(()=>M.validate({...combined,checkedMonsterPlacements:undefined},combinedPack,h('e'),groundProofs));
assert.throws(()=>M.validate({...combined,addedTiles:undefined},combinedPack,h('e'),groundProofs));
for(const delta of [{addedTiles:-1},{checkedTiles:12},{checkedOverlayFootprints:0},{baselineTiles:9}])assert.throws(()=>M.validate({...extended,...delta},{...pack,report:{...pack.report,tiles:11}},h('e'),groundProofs));
const movedPack={...pack,spawns:[{name:'abra',x:101,y:200,z:7}]};
assert(M.validate(placement,movedPack,h('e'),proofs));
for(const value of [undefined,0,-1,2,1.5])assert.throws(()=>M.validate({...placement,checkedMonsterPlacements:value},movedPack,h('e'),proofs));
(async()=>{
 require('../src/core.js');
 const W=require('../src/world.js'),z=require('node:zlib'),crypto=require('node:crypto'),bytes=Buffer.from(JSON.stringify(pack)),encoded=z.gzipSync(bytes).toString('base64');
 const sha=crypto.createHash('sha256').update(bytes).digest('hex');
 assert.deepEqual(await W.unzip(encoded,sha),pack);
 await assert.rejects(()=>W.unzip(encoded,h('f')),/Imported world checksum mismatch/);
 console.log('PASS lossless map lineage, immutable source guards, stale proofs, changed packs, mutated/unvalidated certificates and runtime decompressed SHA256');
})().catch(e=>{console.error(e);process.exitCode=1;});
