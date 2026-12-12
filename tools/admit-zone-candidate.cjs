/* Independent No Landing package admission; does not attach to a World. */
'use strict';
const {createHash}=require('node:crypto'),{gunzipSync}=require('node:zlib');
const mapImport=require('../src/map-import.js');
const SCHEMA='bbtk-zone-candidate-envelope-v1',MAX=1024*1024;
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const shape=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const key=k=>typeof k==='string'&&/^bbtk\.zone\.[a-z0-9][a-z0-9-]{0,47}$/.test(k);
function demand(v,m){if(!v)throw Error(m);}
function admitZoneCandidate(bytes,expectedSha,{worldBytes,certificate,proofs}){
 demand(Buffer.isBuffer(bytes)&&bytes.length<=MAX&&hash(expectedSha),'Bounded zone package and explicit SHA required');
 const e=JSON.parse(bytes.toString('utf8'));
 demand(shape(e,['schema','payloadJson','payloadSha256'])&&e.schema===SCHEMA&&typeof e.payloadJson==='string'&&e.payloadSha256===expectedSha&&sha(e.payloadJson)===expectedSha,'Zone payload approval mismatch');
 const p=JSON.parse(e.payloadJson);
 demand(shape(p,['schema','status','readyToActivate','worldSha256','librarySha256','source','runtime','excludedArenaKeys','pending'])&&p.schema===SCHEMA&&p.status==='TEST_ONLY'&&p.readyToActivate===false&&hash(p.worldSha256)&&hash(p.librarySha256),'Invalid test-only zone contract');
 demand(Buffer.isBuffer(worldBytes)&&sha(worldBytes)===p.worldSha256,'Exact world bytes changed');
 const pack=JSON.parse(worldBytes.toString('utf8')),lineage=certificate?.candidateSource;
 demand(certificate?.policy==='studio-world-v3','Studio World v3 certificate required');
 mapImport.validate(certificate,pack,p.worldSha256,proofs);
 const source=p.source,actual=mapImport.sourceHashes(pack);
 demand(shape(source,['map','sidecars'])&&source.sidecars&&typeof source.sidecars==='object'&&!Array.isArray(source.sidecars)&&Object.keys(source.sidecars).every(k=>['spawn','house'].includes(k)),'Invalid zone source provenance');
 for(const [kind,row,name] of [['map',source.map,'data/world/poke.otbm'],['spawn',source.sidecars.spawn,'data/world/spawn.xml']])
  demand(shape(row,['name','sha256'])&&typeof row.name==='string'&&hash(row.sha256)&&row.sha256===lineage[kind]&&row.sha256===actual[name],'Zone source mismatch: '+kind);
 if(source.sidecars.house||lineage.house)demand(hash(source.sidecars.house?.sha256)&&source.sidecars.house.sha256===lineage.house,'Zone house source mismatch');
 const r=p.runtime;
 demand(shape(r,['schema','activation','zones'])&&r.schema==='bbtk-no-landing-runtime-v1'&&r.activation==='REVIEWED_CANDIDATE'&&Array.isArray(r.zones)&&r.zones.length>0&&r.zones.length<=512,'Invalid reviewed No Landing definitions');
 demand(Array.isArray(p.excludedArenaKeys)&&p.excludedArenaKeys.length+r.zones.length<=512&&Array.isArray(p.pending)&&p.pending.includes('TEST_BUILD_ADMISSION'),'Invalid inert Arena evidence');
 const seen=new Set(),chunks=new Map(),evidence=[];let total=0;
 function flags(x,y,z){
  const k=[x>>5,y>>5,z].join(',');
  if(!chunks.has(k)){
   const raw=pack.chunks?.[k];
   if(raw===undefined)chunks.set(k,new Map());
   else{
    demand(typeof raw==='string','Invalid world chunk');
    const rows=JSON.parse(gunzipSync(Buffer.from(raw,'base64'),{maxOutputLength:65536}));
    demand(Array.isArray(rows)&&rows.length<=2048&&rows.length%2===0,'Invalid decoded world chunk');
    const cells=new Map();
    for(let i=0;i<rows.length;i+=2){
     const [index,palette]=rows.slice(i,i+2),entry=pack.palette?.[palette];
     demand(Number.isInteger(index)&&index>=0&&index<1024&&!cells.has(index)&&Number.isInteger(palette)&&Array.isArray(entry)&&Number.isInteger(entry[1]),'Invalid world tile record');
     cells.set(index,entry[1]);
    }
    chunks.set(k,cells);
   }
  }
  return chunks.get(k).get((y%32)*32+x%32);
 }
 for(const row of r.zones){
  demand(shape(row,['key','rect','floors'])&&key(row.key)&&!seen.has(row.key)&&Array.isArray(row.rect)&&row.rect.length===4&&row.rect.every(v=>Number.isInteger(v)&&v>=0&&v<=65535)&&Array.isArray(row.floors)&&row.floors.length>0&&row.floors.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=15&&(!i||v>row.floors[i-1])),'Invalid No Landing geometry');
  seen.add(row.key);const [x1,y1,x2,y2]=row.rect,n=(x2-x1+1)*(y2-y1+1)*row.floors.length;
  demand(x1<=x2&&y1<=y2&&n<=65536&&(total+=n)<=262144,'Zone cell budget exceeded');
  let present=0,walkFlag=0;
  for(const z of row.floors)for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
   const f=flags(x,y,z);if(f===undefined)continue;present++;
   if((f&1)&&!(f&4)&&pack.studioWorld.blocked[[x,y,z].join(',')]!==0)walkFlag++;
  }
  demand(present>0&&walkFlag>0,'Zone has no exported walk-flag tile: '+row.key);
  evidence.push({key:row.key,selectedCells:n,presentTiles:present,walkFlagTiles:walkFlag});
 }
 for(const k of p.excludedArenaKeys){demand(key(k)&&!seen.has(k),'Invalid or duplicate excluded Arena key');seen.add(k);}
 // A walk flag is not proof of safe terrain or a reachable entrance.
 return {schema:1,status:'VERIFIED_TEST_CANDIDATE',readyToActivate:false,payloadSha256:expectedSha,
  worldSha256:p.worldSha256,librarySha256:p.librarySha256,zones:evidence,excludedArenaCount:p.excludedArenaKeys.length,
  pending:['ISOLATED_RUNTIME_ATTACHMENT','REAL_MAP_FLIGHT_QA','RELEASE_APPROVAL_REQUIRED']};
}
module.exports={admitZoneCandidate};
