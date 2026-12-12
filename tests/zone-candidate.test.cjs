'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{createHash}=require('node:crypto'),{gzipSync}=require('node:zlib');
const {admitZoneCandidate}=require('../tools/admit-zone-candidate.cjs');
const H=c=>c.repeat(64),sha=b=>createHash('sha256').update(b).digest('hex');
function fixture(){
 const chunk=gzipSync(JSON.stringify([4+8*32,0,5+8*32,1])).toString('base64');
 const pack={report:{tiles:4,source_sha256:{'data/world/poke.otbm':H('a'),'data/world/spawn.xml':H('b')}},
   studioActors:true,sourceVariants:{},spawns:[{}],npcs:[],chunks:{'3,6,5':chunk,'3,6,7':chunk},palette:[[[],1],[[],4]],
   studioWorld:{schema:1,tileCount:4,mapItems:{},blocked:{},stairs:{},fieldTargets:{},changedTiles:[],containers:[],pcs:[],depots:[]}};
 const worldBytes=Buffer.from(JSON.stringify(pack)),adapterProofs=Object.fromEntries(['src/campaign.js','src/town-services.js','src/world.js'].map(k=>[k,H('d')]));
 const proofFiles={'assets/source-rules.json':H('e')},proofs={...adapterProofs,...proofFiles};
 const certificate={schema:1,policy:'studio-world-v3',worldSha256:sha(worldBytes),baselineSource:{map:H('f'),spawn:H('b')},candidateSource:{map:H('a'),spawn:H('b')},checkedObjects:1,checkedAnchors:1,checkedSourceProofs:1,proofFiles,adapterProofs,checkedMonsterPlacements:1,mapAuthoredActors:true,checkedNpcPlacements:0,checkedSourceVariants:0,mapAuthoredTerrain:true,baselineTiles:4,checkedTiles:4,addedTiles:0,removedTiles:0,modifiedTiles:0,checkedTerrainImages:0,checkedWorldBindings:0,changedTiles:0};
 const payload={schema:'bbtk-zone-candidate-envelope-v1',status:'TEST_ONLY',readyToActivate:false,worldSha256:sha(worldBytes),librarySha256:H('c'),source:{map:{name:'poke.otbm',sha256:H('a')},sidecars:{spawn:{name:'spawn.xml',sha256:H('b')}}},runtime:{schema:'bbtk-no-landing-runtime-v1',activation:'REVIEWED_CANDIDATE',zones:[{key:'bbtk.zone.roof',rect:[100,200,102,200],floors:[5,7]}]},excludedArenaKeys:['bbtk.zone.arena'],pending:['TEST_BUILD_ADMISSION']};
 return {payload,inputs:{worldBytes,certificate,proofs}};
}
function envelope(p){const payloadJson=JSON.stringify(p),payloadSha256=sha(payloadJson);return {bytes:Buffer.from(JSON.stringify({schema:p.schema,payloadJson,payloadSha256})),sha:payloadSha256};}
function admit(p,i){const e=envelope(p);return admitZoneCandidate(e.bytes,e.sha,i);}
test('exact-world admission counts real exported tile flags and excludes Arena',()=>{
 const {payload,inputs}=fixture(),r=admit(payload,inputs);
 a.equal(r.readyToActivate,false);a.equal(r.excludedArenaCount,1);a.deepEqual(r.zones,[{key:'bbtk.zone.roof',selectedCells:6,presentTiles:4,walkFlagTiles:2}]);a.ok(!('runtime' in r));
});
test('reject stale approval, changed bytes, false lineage and missing proof',()=>{
 const {payload,inputs}=fixture(),e=envelope(payload);
 a.throws(()=>admitZoneCandidate(e.bytes,H('0'),inputs),/approval mismatch/);
 a.throws(()=>admit(payload,{...inputs,worldBytes:Buffer.from('{}')}),/world bytes changed/);
 a.throws(()=>admit(payload,{...inputs,proofs:{}}),/adapter changed/);
 payload.source.map.sha256=H('f');a.throws(()=>admit(payload,inputs),/source mismatch/);
});
test('reject active package, all-void, solid-only, overlap keys and invalid floors',()=>{
 for(const [edit,pattern] of [
  [p=>p.readyToActivate=true,/test-only/],
  [p=>p.runtime.zones[0].floors=[6],/no exported walk-flag/],
  [p=>p.runtime.zones[0].rect=[101,200,101,200],/no exported walk-flag/],
  [p=>p.runtime.zones[0].floors=[7,5],/geometry/],
  [p=>p.runtime.zones[0].rect=[0,0,1024,1024],/budget/],
  [p=>p.excludedArenaKeys.push('bbtk.zone.roof'),/duplicate excluded/]
 ]){const {payload,inputs}=fixture();edit(payload);a.throws(()=>admit(payload,inputs),pattern);}
});
