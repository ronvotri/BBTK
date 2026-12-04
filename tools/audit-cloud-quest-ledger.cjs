/* Read-only Cloud quest evidence audit. No original disk, Lua execution, gameplay, save, or deploy. */
'use strict';
function auditLedger({snapshot,npc,campaign,chests,mapManifest}) {
 const check=(ok,label)=>{if(!ok)throw new Error(label);};
 const unique=(rows,key,label)=>{const m=new Map();for(const row of rows){check(!m.has(row[key]),'Duplicate '+label+': '+row[key]);m.set(row[key],row);}return m;};
 const isSha=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
 check(snapshot.schema===1&&npc.schema===1&&chests.schema===1&&mapManifest.schema===1,'Unsupported evidence schema');
 check(snapshot.sourceFreshness.changed.length===0&&snapshot.sourceFreshness.missing.length===0,'Local snapshot records source drift');
 const inv=unique(snapshot.sourceInventory,'path','inventory path');
 for(const row of inv.values())check(isSha(row.sha256),'Invalid inventory hash: '+row.path);
 const expected=unique(snapshot.missions,'storage','mission storage');
 const runtimeRows=[...campaign.matchAll(/\{key:'([^']+)',storage:(\d+),[^\n]*?done:(\d+)/g)].map(m=>({key:m[1],storage:Number(m[2]),completedStage:Number(m[3])}));
 const runtime=unique(runtimeRows,'storage','runtime mission storage');
 check(runtime.size===expected.size&&runtime.size===7,'Mission crosswalk size mismatch');
 check(new Set(runtimeRows.map(x=>x.key)).size===runtime.size,'Duplicate runtime quest key');
 for(const [storage,mission] of expected){const row=runtime.get(storage);check(row&&row.key===mission.runtime.key&&row.completedStage===mission.runtime.completedStage,'Mission stage/key drift: '+storage);}
 const eltie=expected.get(50005);
 check(eltie?.xmlEndStage===2&&eltie.runtime.completedStage===5&&snapshot.sourceConflicts.some(c=>c.storage===50005&&c.xmlEndStage===2&&c.luaFinalStage===5),'Eltie XML/Lua exception missing');
 for(const [storage,mission] of expected)if(storage!==50005)check(mission.xmlEndStage===mission.runtime.completedStage,'Unreviewed XML/runtime end stage mismatch: '+storage);
 check(snapshot.webTrackedQuests===expected.size+1&&snapshot.extraWebQuest.includes('Oak'),'Oak offline quest boundary');
 const npcRows=unique(npc.rows,'path','NPC path');
 check(npcRows.size===npc.scripts&&npcRows.size===31,'NPC ledger count mismatch');
 const snapshotNpcs=[...inv.keys()].filter(p=>/^data\/npc\/scripts\/[^/]+\.lua$/.test(p));
 check(snapshotNpcs.length===npcRows.size&&snapshotNpcs.every(p=>npcRows.has(p)),'NPC inventory coverage drift');
 for(const [p,row] of npcRows)check(inv.get(p)?.sha256===row.sha256,'NPC source hash drift: '+p);
 for(const [p,row] of Object.entries(mapManifest.sources)){check(isSha(row.sha256),'Invalid map source hash: '+p);if(inv.has(p))check(inv.get(p).sha256===row.sha256,'Map source hash drift: '+p);}
 check(chests.sourceMapSha256===mapManifest.sources['data/world/poke.otbm'].sha256,'Map fingerprint mismatch');
 const q=unique(chests.quests,'uid','quest UID');
 const expectedPlaced=[50004,50013,55000,55001,55002],expectedUnplaced=[1000,55003];
 check(q.size===expectedPlaced.length+expectedUnplaced.length,'Unexpected chest registration count');
 for(const uid of expectedPlaced)check(q.get(uid)?.placements.length===1&&q.get(uid).status==='PLACED'&&q.get(uid).placements[0].uid===uid,'Original placement drift: '+uid);
 for(const uid of expectedUnplaced)check(q.get(uid)?.placements.length===0&&q.get(uid).status==='ABSENT_IN_ORIGINAL_MAP','Unverified UID has invented original placement: '+uid);
 for(const row of q.values()){const p='data/actions/scripts/'+row.script;check(mapManifest.sources[p]&&inv.get(p)?.sha256===mapManifest.sources[p].sha256,'Quest script hash drift: '+p);}
 const venom=chests.containers.filter(x=>x.key==='1273,964,9');
 check(venom.length===1&&venom[0].sid===1748&&venom[0].status==='UNBOUND_EMPTY'&&!venom[0].uid&&!venom[0].script,'Owner Venom binding must remain separate from raw original map evidence');
 check(inv.has('data/XML/quests.xml'),'Original XML hash absent from local inventory');
 return {inventoryFiles:inv.size,missions:runtime.size,npcScripts:npcRows.size,originalPlacedUids:expectedPlaced,originalUnplacedUids:expectedUnplaced,questXmlSnapshotSha256:inv.get('data/XML/quests.xml').sha256};
}
function exerciseNegativeChecks(input){
 const clone=x=>JSON.parse(JSON.stringify(x));const cases=[
 ['duplicate mission',x=>x.snapshot.missions.push(x.snapshot.missions[0])],
 ['runtime stage drift',x=>{x.campaign=x.campaign.replace(/(storage:50005,done:)5/,'$19');}],
 ['NPC hash drift',x=>{x.npc.rows[0].sha256='0'.repeat(64);}],
 ['invented UID1000 placement',x=>{x.chests.quests.find(q=>q.uid===1000).placements.push({uid:1000,pos:[1,2,3]});}],
 ['Venom mislabeled as original',x=>{x.chests.containers.find(q=>q.key==='1273,964,9').uid=55003;}],
 ['map fingerprint drift',x=>{x.chests.sourceMapSha256='0'.repeat(64);}]
 ];
 for(const [name,mutate] of cases){const x=clone(input);mutate(x);let rejected=false;try{auditLedger(x);}catch{rejected=true;}if(!rejected)throw Error('Negative fixture accepted: '+name);}
 return cases.map(x=>x[0]);
}
function main(){
 const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
 const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
 const snapshot=json('docs/generated/quest-source-recheck-036.json'),npc=json('docs/generated/npc-source-coverage-036.json'),campaign=read('src/campaign.js').toString('utf8'),mapManifest=json('assets/map-chests-036/manifest.json');
 const chestRaw=read('assets/map-chests-036/'+mapManifest.payload.file);
 assert.equal(sha(chestRaw),mapManifest.payload.sha256,'Packed chest evidence checksum');
 assert.equal(chestRaw.length,mapManifest.payload.bytes);
 const chests=JSON.parse(chestRaw),input={snapshot,npc,campaign,chests,mapManifest};
 const report=auditLedger(input),negativeFixtures=exerciseNegativeChecks(input);
 const inv=new Map(snapshot.sourceInventory.map(x=>[x.path,x.sha256])),archived=new Map(),expected=new Map();
 function remember(p,hash){if(expected.has(p))assert.equal(expected.get(p),hash,'Conflicting source metadata: '+p);expected.set(p,hash);}
 function unpack(dir,field,prefix){
  const manifest=json(dir+'/manifest.json'),meta=manifest[field],packed=read(dir+'/'+meta.file);
  assert.equal(sha(packed),meta.sha256,dir+' packed hash');
  const raw=zlib.gunzipSync(Buffer.from(packed.toString('ascii'),'base64'));assert.equal(sha(raw),meta.decodedSha256,dir+' decoded hash');
  const data=JSON.parse(raw);assert.equal(data.schema,1,dir+' schema');
  for(const [name,entry] of Object.entries(data.files)){
   const p=prefix+name;assert(!archived.has(p),'Duplicate archived path: '+p);
   const bytes=Buffer.from(entry.rawBase64,'base64');assert.equal(sha(bytes),entry.sha256,'Archived raw hash: '+p);
   archived.set(p,entry);remember(p,entry.sha256);
   if(/^(data|mods)\//.test(p)&&/\.(lua|xml)$/i.test(p))assert.equal(inv.get(p),entry.sha256,'Archived source vs local snapshot: '+p);
  }
 }
 unpack('assets/original-library','sources','');unpack('assets/source-spells','pack','data/');
 for(const [p,entry] of Object.entries(mapManifest.sources))remember(p,entry.sha256);
 assert.equal(expected.size,snapshot.sourceFreshness.checkedArchivedFiles,'Freshness evidence coverage drift');
 for(const row of npc.rows){assert.equal(archived.get(row.path)?.sha256,row.sha256,'NPC archive mismatch: '+row.path);for(const file of [...row.implementation,...row.verification])assert(fs.existsSync(path.join(root,file)),'Missing evidence path: '+file);}
 for(const q of chests.quests){const p='data/actions/scripts/'+q.script;assert.equal(archived.get(p)?.sha256,mapManifest.sources[p].sha256,'Chest script archive mismatch: '+p);}
 const eltie=Buffer.from(archived.get('data/npc/scripts/eltie.lua').rawBase64,'base64').toString('latin1');
 const stages=[...eltie.matchAll(/doPlayerSetStorageValue\(cid,\s*50005,\s*(\d+)\)/g)].map(m=>Number(m[1]));
 assert.equal(Math.max(...stages),5,'Actual archived Eltie Lua final stage');
 const xml=archived.get('data/XML/quests.xml');
 if(xml)assert.equal(xml.sha256,report.questXmlSnapshotSha256);
 const result={...report,archivedRawFilesChecked:archived.size,combinedSourceHashReferences:expected.size,originalQuestXmlEvidence:xml?'RAW_ARCHIVE_HASH_MATCH':'LOCAL_SNAPSHOT_HASH_ONLY',negativeFixtures,scope:'Archived bytes and ledger consistency only; no D: source freshness, Lua execution, route, physical-device or game parity certification.'};
 fs.mkdirSync(path.join(root,'test-results'),{recursive:true});fs.writeFileSync(path.join(root,'test-results/cloud-quest-ledger-036.json'),JSON.stringify(result,null,2)+'\n');console.log('PASS Cloud quest ledger '+JSON.stringify(result));
}
if(require.main===module)main();
module.exports={auditLedger,exerciseNegativeChecks};
