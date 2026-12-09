'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=(r,p)=>fs.readFileSync(path.join(r,p)),json=(r,p)=>JSON.parse(read(r,p));
const unpack=(r)=>{const m=json(r,'assets/world-parts.json'),bytes=z.gunzipSync(Buffer.from(m.parts.map(p=>read(r,'assets/world-parts/'+p).toString()).join(''),'base64'));assert.equal(sha(bytes),m.sha256);return {pack:JSON.parse(bytes),sha:m.sha256};};
const old=unpack('build23-baseline'),candidate=unpack('approved-map'),cert=json('approved-map','assets/map-import-lineage.json'),M=require('../approved-map/src/map-import.js');
const originalProofs={};for(const p of Object.keys(cert.proofFiles))originalProofs[p]=sha(read('approved-map',p));for(const p of Object.keys(cert.adapterProofs))originalProofs[p]=sha(read('approved-map',p).toString().replace(/\r\n/g,'\n'));assert(M.validate(cert,candidate.pack,candidate.sha,originalProofs));
assert.equal(old.sha,'e5a6fdef2ec33378dcc6eb24c2a88ccb7fe69282c0c49a06717518833f7ac60e');
assert.equal(candidate.sha,'17b17f86c86f56de1af2563bc78a393e3cb66d1db8dbb32fc6760b0a3e2fe6b6');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const sig=v=>JSON.stringify(canonical(v));
const a=old.pack,b=candidate.pack;
const rows=(p,k)=>{if(!p.chunks[k])return new Map();const v=JSON.parse(z.gunzipSync(Buffer.from(p.chunks[k],'base64'))),m=new Map();for(let i=0;i<v.length;i+=2)m.set(v[i],p.palette[v[i+1]]);return m;};
const added=[];let originalTiles=0,finalTiles=0;for(const k of new Set([...Object.keys(a.chunks),...Object.keys(b.chunks)])){const before=rows(a,k),after=rows(b,k),[cx,cy,floor]=k.split(',').map(Number);for(const [i,v] of before){assert.deepEqual(after.get(i),v,'Original terrain changed at '+k+'/'+i);originalTiles++;}for(const [i,v] of after){finalTiles++;if(!before.has(i)){assert(v[1]===1&&v[0].length===1||v[1]===0&&!v[0].length,'Non-bare added terrain');added.push({x:cx*32+i%32,y:cy*32+Math.floor(i/32),z:floor,value:v});}}}
assert.equal(originalTiles,cert.baselineTiles);assert.equal(finalTiles,cert.checkedTiles);assert.equal(added.length,cert.addedTiles);
const actor=(p)=>({x:p.x,y:p.y,z:p.z,name:p.name,sourceName:p.sourceName||p.name,script:p.script||null,look:p.look||null,id:p.id||null});
const multiset=(list,fn)=>{const m=new Map();for(const row of list){const k=sig(fn(row));const v=m.get(k)||{row,count:0};v.count++;m.set(k,v);}return m;};
const diff=(aa,bb,fn)=>{const a=multiset(aa,fn),b=multiset(bb,fn),removed=[],added=[];for(const [k,v]of a)for(let i=0;i<v.count-(b.get(k)?.count||0);i++)removed.push(v.row);for(const [k,v]of b)for(let i=0;i<v.count-(a.get(k)?.count||0);i++)added.push(v.row);return{removed,added};};
const npcRuntime=p=>({x:p.x,y:p.y,z:p.z,name:p.name,script:p.script,look:p.look,id:p.id,role:p.role,w:p.w,h:p.h,src:p.src,dialogue:p.dialogue});const npcs=diff(a.npcs,b.npcs,npcRuntime);if(npcs.removed.length||npcs.added.length)console.log('NPC_RUNTIME_DIFF '+JSON.stringify({removed:npcs.removed.map(actor),added:npcs.added.map(actor)}));assert.equal(npcs.removed.length,0);assert.equal(npcs.added.length,0);
// Compare only the legacy projection of the additional native attributes. The exact approved source certificate was validated above; new attributes remain in the imported payload.
const legacySpecials=pack=>Object.fromEntries(Object.entries(pack.specials).flatMap(([pos,raw])=>{const s={...raw};if(s.items){s.items=s.items.map(({nativeAttributes,...item})=>item).filter(item=>Object.keys(item).length!==1||!Object.hasOwn(item,'sid'));if(!s.items.length)delete s.items;}return Object.keys(s).length?[[pos,s]]:[];}));
assert.deepEqual(legacySpecials(a),legacySpecials(b),'Existing legacy special bindings must not change');
for(const name of ['transitions','quests','scripts','itemNames','loot','gymTeams','images','atlases'])assert.equal(sig(a[name]),sig(b[name]),'Non-map runtime binding changed: '+name);
const dif=diff(a.spawns,b.spawns,actor);
const dataPath='assets/restored-npcs.json',restored=json('build23-baseline',dataPath);
const updatedAreas=restored.flatMap(n=>[{x:n.x,y:n.y,z:n.z,radius:n.ownerFixedPlacement?18:4}]);
const oldAreas=json('approved-map',dataPath).map(n=>({...n,radius:4}));
const footprints=[...updatedAreas,...oldAreas,...b.npcs.filter(n=>n.name==='Mark').flatMap(n=>[{x:n.x,y:n.y,z:n.z,radius:7},{x:n.x,y:n.y,z:n.z-1,radius:7}])];
for(const p of added)for(const q of footprints)assert(p.z!==q.z||Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))>q.radius,'New terrain intersects current overlay');
const currentProofs={};for(const p of [...Object.keys(cert.proofFiles),...Object.keys(cert.adapterProofs)]){const bytes=read('build23-baseline',p);currentProofs[p]=sha(p.startsWith('src/')?bytes.toString().replace(/\r\n/g,'\n'):bytes);}
const changes=Object.keys(currentProofs).filter(p=>currentProofs[p]!==originalProofs[p]);assert.deepEqual(changes.sort(),['assets/restored-npcs.json','src/campaign.js','src/town-services.js','src/world.js']);
const selected=b.spawns.filter(p=>/^(aerodactyl|chansey|clefable)(?:$| )/i.test(p.name)).map(({name,x,y,z,sourceName,sourceLevelRange,spawnTimeSeconds,spawnRadius})=>({name,x,y,z,sourceName,sourceLevelRange,spawnTimeSeconds,spawnRadius}));
const brief=rows=>rows.map(({name,x,y,z,sourceName,sourceLevelRange,spawnTimeSeconds,spawnRadius})=>({name,x,y,z,sourceName,sourceLevelRange,spawnTimeSeconds,spawnRadius}));
const report={baselineSha256:old.sha,mapSha256:candidate.sha,sourceCertificateVerified:true,originalTiles,finalTiles,addedTiles:added,oldSpawnCount:a.spawns.length,newSpawnCount:b.spawns.length,npcChanges:npcs,removed:brief(dif.removed),added:brief(dif.added),selected,changedProofs:changes,currentProofs,scope:'Read-only comparison; no production release or claim of complete integrated QA'};
fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/map-integration-audit.json',JSON.stringify(report,null,2));console.log('MAP_INTEGRATION_AUDIT '+JSON.stringify({...report,currentProofs:undefined}));console.log('MAP_INTEGRATION_PROOFS '+JSON.stringify(currentProofs));

const integrated=unpack('.'),rebound=json('.','assets/map-import-lineage.json');
assert.equal(integrated.sha,candidate.sha);assert.deepEqual(integrated.pack,candidate.pack,'Imported map must remain exactly the approved pack');
assert.deepEqual(json('.','docs/BUILD24-APPROVED-MAP-LINEAGE.json'),cert,'Original lineage retained without changes');
const expected={...cert,proofFiles:{...cert.proofFiles},adapterProofs:{...cert.adapterProofs}};
expected.proofFiles['assets/restored-npcs.json']=currentProofs['assets/restored-npcs.json'];
for(const p of Object.keys(expected.adapterProofs))expected.adapterProofs[p]=sha(read('.',p).toString().replace(/\r\n/g,'\n'));
assert.deepEqual(rebound,expected,'Only audited adapter and restored NPC proof rebinding allowed');
const proofFiles={};for(const p of Object.keys(rebound.proofFiles))proofFiles[p]=sha(read('.',p));for(const p of Object.keys(rebound.adapterProofs))proofFiles[p]=sha(read('.',p).toString().replace(/\r\n/g,'\n'));
assert(M.validate(rebound,integrated.pack,integrated.sha,proofFiles));
assert.deepEqual(read('.','assets/restored-npcs.json'),read('build23-baseline','assets/restored-npcs.json'));
for(const p of ['src/campaign.js','src/town-services.js'])assert.deepEqual(read('.',p),read('build23-baseline',p));
console.log('PASS Build24 exact owner-approved map, rebinding only verified updated overlays; original certificate and every approved map byte preserved');
