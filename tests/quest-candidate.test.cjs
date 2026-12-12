'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {admitQuestCandidate}=require('../tools/admit-quest-candidate.cjs');
const H=c=>c.repeat(64),sha=b=>createHash('sha256').update(b).digest('hex'),clone=v=>JSON.parse(JSON.stringify(v));
function fixture(){
 const npcs=[{id:'mark',name:'Mark',x:100,y:200,z:5},{id:'joy',name:'Nurse Joy',x:101,y:200,z:5}];
 const spawns=[{name:'pikachu',x:102,y:201,z:5,level:10}];
 const pack={report:{tiles:1,source_sha256:{'data/world/poke.otbm':H('a'),'data/world/spawn.xml':H('b')}},
  studioActors:true,sourceVariants:{},spawns,npcs,
  studioWorld:{schema:1,tileCount:1,mapItems:{},blocked:{},stairs:{},fieldTargets:{},changedTiles:[],containers:[],pcs:[],depots:[]}};
 const worldBytes=Buffer.from(JSON.stringify(pack));
 const dataBytes=Buffer.from('const GAME_DATA='+JSON.stringify({species:[{key:'pikachu',name:'Pikachu'}]})+';');
 const itemBytes=Buffer.from(JSON.stringify({1294:{kind:'material'},2147:{kind:'ball'}}));
 const adapterProofs=Object.fromEntries(['src/campaign.js','src/town-services.js','src/world.js'].map(k=>[k,H('d')]));
 const proofFiles={'assets/source-rules.json':H('e')},proofs={...adapterProofs,...proofFiles};
 const certificate={schema:1,policy:'studio-world-v3',worldSha256:sha(worldBytes),
  baselineSource:{map:H('f'),spawn:H('b')},candidateSource:{map:H('a'),spawn:H('b')},
  checkedObjects:1,checkedAnchors:1,checkedSourceProofs:1,proofFiles,adapterProofs,checkedMonsterPlacements:1,
  mapAuthoredActors:true,checkedNpcPlacements:2,checkedSourceVariants:0,mapAuthoredTerrain:true,
  baselineTiles:1,checkedTiles:1,addedTiles:0,removedTiles:0,modifiedTiles:0,checkedTerrainImages:0,checkedWorldBindings:0,changedTiles:0};
 const q={key:'bbtk.custom.test',title:'Thử thách',referenceId:null,minimumPartnerLevel:1,prerequisites:[],repeatPolicy:'once',
  start:{npcName:'Mark',position:[100,200,5]},turnIn:{npcName:'Nurse Joy',position:[101,200,5]},
  dialogue:{offer:'Đi thôi',progress:'Cố lên',complete:'Xong'},objectives:[
   {key:'hunt',type:'hunt',species:'pikachu',count:1,minimumWildLevel:1,region:null},
   {key:'collect',type:'collect',itemId:1294,count:2},
   {key:'boss',type:'boss',team:[{species:'pikachu',level:20}],arena:{rect:[100,200,105,205],floor:5},entry:[102,202,5],durationSeconds:60}],
  reward:{trainerXp:100,coins:10,items:[{itemId:2147,count:1}]}};
 const payload={schema:'bbtk-quest-candidate-envelope-v1',status:'TEST_ONLY',readyToActivate:false,
  worldSha256:sha(worldBytes),baseDataSha256:sha(dataBytes),baseItemsSha256:sha(itemBytes),
  source:{map:{name:'poke.otbm',sha256:H('a')},sidecars:{spawn:{name:'spawn.xml',sha256:H('b')}}},
  reviewSha256:H('c'),draftSha256:H('d'),catalogueSha256:H('e'),
  runtime:{schema:'bbtk-custom-quests-runtime-v1',activation:'REVIEWED_CANDIDATE',quests:[q]},
  bindings:[{key:q.key,anchors:{start:{id:'mark',...q.start},turnIn:{id:'joy',...q.turnIn}},
   objectives:[{key:'hunt',type:'hunt',exportedPlacementCount:1},{key:'collect',type:'collect'},{key:'boss',type:'boss',entry:[102,202,5]}]}],
  pending:['TEST_BUILD_ADMISSION']};
 return {payload,inputs:{worldBytes,dataBytes,itemBytes,certificate,proofs}};
}
function envelope(p){
 const payloadJson=JSON.stringify(p),payloadSha256=sha(payloadJson);
 return {bytes:Buffer.from(JSON.stringify({schema:p.schema,payloadJson,payloadSha256})),sha:payloadSha256};
}
function admit(p,i){const e=envelope(p);return admitQuestCandidate(e.bytes,e.sha,i);}
test('explicit candidate admission binds exact assets and returns only inert receipt',()=>{
 const {payload,inputs}=fixture();
 const before=JSON.stringify(payload),r=admit(payload,inputs);
 assert.equal(r.status,'VERIFIED_TEST_CANDIDATE');assert.equal(r.readyToActivate,false);
 assert.equal(r.quests,1);assert.equal(r.objectives,3);assert(!('runtime' in r));assert.equal(JSON.stringify(payload),before);
});
test('reject approval mismatch, tampered payload, stale world/items and invalid lineage',()=>{
 const {payload,inputs}=fixture(),e=envelope(payload);
 assert.throws(()=>admitQuestCandidate(e.bytes,H('0'),inputs),/approval mismatch/);
 const tampered=JSON.parse(e.bytes.toString());tampered.payloadJson+=' ';
 assert.throws(()=>admitQuestCandidate(Buffer.from(JSON.stringify(tampered)),e.sha,inputs),/approval mismatch/);
 assert.throws(()=>admit(payload,{...inputs,worldBytes:Buffer.from('{}')}),/bytes changed/);
 assert.throws(()=>admit(payload,{...inputs,itemBytes:Buffer.from('{}')}),/bytes changed/);
 assert.throws(()=>admit(payload,{...inputs,proofs:{}}),/adapter changed/);
 const bad=clone(payload);bad.source.map.sha256=inputs.certificate.baselineSource.map;
 assert.throws(()=>admit(bad,inputs),/source mismatch/);
});
test('reject active drafts, unbound NPCs, fabricated placements and unsupported rewards',()=>{
 const {payload,inputs}=fixture();
 for(const [change,pattern] of [
  [p=>p.readyToActivate=true,/test-only/],
  [p=>p.runtime.activation='NONE',/Reviewed runtime/],
  [p=>p.bindings[0].anchors.start.id='unknown',/NPC binding changed/],
  [p=>p.bindings[0].objectives[0].exportedPlacementCount=2,/placement evidence changed/],
  [p=>p.runtime.quests[0].reward.items=[{itemId:55000,count:1}],/Unsupported custom quest item/],
  [p=>p.runtime.quests[0].objectives[2].arena.rect=[0,0,105,205],/10 tiles/]
 ]){
  const p=clone(payload);change(p);assert.throws(()=>admit(p,inputs),pattern);
 }
});
