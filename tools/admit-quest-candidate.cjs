/* Test-build admission only. No activation, build output or save mutation.
   Caller supplies verified checkout asset bytes; never discover files from
   the candidate or interpret source script paths. */
'use strict';
const {createHash}=require('node:crypto');
const mapImport=require('../src/map-import.js');
const runtime=require('../src/custom-quests.js');
const SCHEMA='bbtk-quest-candidate-envelope-v1',MAX=4*1024*1024;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const hash=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const shape=(v,keys)=>obj(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
function demand(v,m){if(!v)throw Error(m);}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function samePoint(a,b){return Array.isArray(b)&&b.length===3&&['x','y','z'].every((k,i)=>a[k]===b[i]);}
function admitQuestCandidate(envelopeBytes,expectedSha,{worldBytes,dataBytes,itemBytes,certificate,proofs}){
 demand(Buffer.isBuffer(envelopeBytes)&&envelopeBytes.length<=MAX&&hash(expectedSha),'Expected bounded candidate and explicit payload SHA');
 const e=JSON.parse(envelopeBytes.toString('utf8'));
 demand(shape(e,['schema','payloadJson','payloadSha256'])&&e.schema===SCHEMA&&typeof e.payloadJson==='string'
     &&e.payloadSha256===expectedSha&&sha(e.payloadJson)===expectedSha,'Candidate payload hash or approval mismatch');
 const p=JSON.parse(e.payloadJson);
 demand(shape(p,['schema','status','readyToActivate','worldSha256','baseDataSha256','baseItemsSha256','source',
  'reviewSha256','draftSha256','catalogueSha256','bindings','runtime','pending'])
  &&p.schema===SCHEMA&&p.status==='TEST_ONLY'&&p.readyToActivate===false
  &&[p.worldSha256,p.baseDataSha256,p.baseItemsSha256,p.reviewSha256,p.draftSha256,p.catalogueSha256].every(hash),
  'Invalid test-only candidate contract');
 demand([worldBytes,dataBytes,itemBytes].every(Buffer.isBuffer),'Exact checkout asset bytes required');
 demand(sha(worldBytes)===p.worldSha256&&sha(dataBytes)===p.baseDataSha256&&sha(itemBytes)===p.baseItemsSha256,
  'Candidate world or base catalogue bytes changed');
 const pack=JSON.parse(worldBytes.toString('utf8'));
 demand(certificate?.policy==='studio-world-v3','Studio World v3 certificate required');
 mapImport.validate(certificate,pack,p.worldSha256,proofs);
 const source=p.source,actual=mapImport.sourceHashes(pack),lineage=certificate.candidateSource;
 demand(shape(source,['map','sidecars'])&&obj(source.sidecars),'Invalid candidate source provenance');
 for(const [kind,row,name] of [['map',source.map,'data/world/poke.otbm'],['spawn',source.sidecars.spawn,'data/world/spawn.xml']])
  demand(obj(row)&&hash(row.sha256)&&row.sha256===lineage[kind]&&row.sha256===actual[name],'Candidate source mismatch: '+kind);
 if(source.sidecars.house||lineage.house)
  demand(hash(source.sidecars.house?.sha256)&&source.sidecars.house.sha256===lineage.house,'Candidate house source mismatch');
 const data=JSON.parse(dataBytes.toString('utf8').trim().replace(/^const GAME_DATA=/,'').replace(/;$/,''));
 const items=JSON.parse(itemBytes.toString('utf8'));
 demand(Array.isArray(data.species)&&obj(items),'Invalid base catalogue');
 const species=Object.fromEntries(data.species.map(s=>[s.key,s.name]));
 demand(Object.keys(species).length===data.species.length,'Ambiguous base species');
 // Construct the real runtime validator without ever passing a save. No
 // victory proof is accepted here: this callback only declares support.
 runtime.createRuntime(p.runtime,{species,items},{isGridItem:()=>false,verifyBossVictory:()=>false});
 const rows=p.runtime.quests;
 demand(Array.isArray(p.bindings)&&p.bindings.length===rows.length&&Array.isArray(p.pending)&&p.pending.includes('TEST_BUILD_ADMISSION'),
  'Incomplete candidate binding evidence');
 for(const [i,q] of rows.entries()){
  const b=p.bindings[i];
  demand(shape(b,['key','anchors','objectives'])&&b.key===q.key&&shape(b.anchors,['start','turnIn'])
    &&Array.isArray(b.objectives)&&b.objectives.length===q.objectives.length,'Invalid quest binding evidence');
  for(const kind of ['start','turnIn']){
   const a=b.anchors[kind],want=q[kind];
   demand(shape(a,['id','npcName','position'])&&typeof a.id==='string'&&a.id.length&&a.npcName===want.npcName&&equal(a.position,want.position),
    'Candidate NPC evidence differs from definition');
   const matches=pack.npcs.filter(n=>n.name===a.npcName&&samePoint(n,a.position));
   demand(matches.length===1&&matches[0].id===a.id&&pack.npcs.filter(n=>n.id===a.id).length===1,'Exported NPC binding changed');
  }
  for(const [j,o] of q.objectives.entries()){
   const step=b.objectives[j];
   demand(step?.key===o.key&&step.type===o.type,'Candidate objective evidence differs from definition');
   if(o.type==='hunt'||o.type==='catch'){
    let placements=pack.spawns.filter(s=>s.name===o.species);
    if(o.region){const [x1,y1,x2,y2]=o.region.rect;placements=placements.filter(s=>s.z===o.region.floor&&s.x>=x1&&s.x<=x2&&s.y>=y1&&s.y<=y2);}
    demand(shape(step,['key','type','exportedPlacementCount'])&&placements.length>0&&step.exportedPlacementCount===placements.length,'Exported wild placement evidence changed');
   }else if(o.type==='boss'){
    demand(shape(step,['key','type','entry'])&&equal(step.entry,o.entry)&&!pack.npcs.some(n=>samePoint(n,o.entry)),'Boss entry evidence changed');
   }else demand(shape(step,['key','type']),'Invalid collect evidence');
  }
 }
 // Deliberately return a receipt, not a bundle registered in GAME_DATA.
 return {schema:1,phase:'quest-test-build-admission',status:'VERIFIED_TEST_CANDIDATE',
  readyToActivate:false,payloadSha256:expectedSha,worldSha256:p.worldSha256,
  reviewSha256:p.reviewSha256,quests:rows.length,objectives:rows.reduce((n,q)=>n+q.objectives.length,0),
  pending:['ACTUAL_TEST_BUILD_AND_RUNTIME_ATTACHMENT','NATIVE_MAP_ROUTE_AND_DEVICE_QA','RELEASE_APPROVAL_REQUIRED']};
}
module.exports={admitQuestCandidate};
