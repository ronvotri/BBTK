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
console.log('PASS lossless map lineage, immutable source guards, stale proofs, changed packs, mutated/unvalidated certificates');
