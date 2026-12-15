/* Lossless editor-save lineage. Historical source proofs remain immutable. */
(function(root){
 'use strict';
 const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const keys={map:'data/world/poke.otbm',spawn:'data/world/spawn.xml'};
 const verified=new WeakMap();
 function sourceHashes(pack){return Object.fromEntries(Object.entries(pack?.report?.source_sha256||{}).map(([k,v])=>[k.replace(/\\+/g,'/'),v]));}
 function validate(certificate,pack,worldSha256,proofs){
  if(!certificate||certificate.schema!==1||!['lossless-editor-save-v1','monster-placement-v1','ground-extension-v1','ground-and-monsters-v1','source-monsters-v1','studio-actors-v2','studio-world-v3'].includes(certificate.policy)||!digest(worldSha256)||certificate.worldSha256!==worldSha256)throw Error('Invalid map import lineage or world checksum');
  if(['ground-extension-v1','ground-and-monsters-v1','source-monsters-v1','studio-actors-v2'].includes(certificate.policy)&&(!Number.isSafeInteger(certificate.baselineTiles)||certificate.baselineTiles<1||!Number.isSafeInteger(certificate.addedTiles)||certificate.addedTiles<0||certificate.checkedTiles!==certificate.baselineTiles+certificate.addedTiles||certificate.checkedTiles!==pack.report?.tiles||!Number.isSafeInteger(certificate.checkedOverlayFootprints)||certificate.checkedOverlayFootprints<1))throw Error('Incomplete ground extension proof');
  if(['ground-extension-v1','ground-and-monsters-v1','source-monsters-v1','studio-actors-v2','studio-world-v3'].includes(certificate.policy)){
   const adapters=certificate.adapterProofs;
   if(!adapters||Object.keys(adapters).sort().join(',')!=='src/campaign.js,src/town-services.js,src/world.js')throw Error('Missing offline overlay adapter proofs');
   for(const [name,sha]of Object.entries(adapters))if(!digest(sha)||proofs?.[name]!==sha)throw Error('Map overlay adapter changed: '+name);
  }
  if(['monster-placement-v1','ground-and-monsters-v1','source-monsters-v1','studio-actors-v2','studio-world-v3'].includes(certificate.policy)&&(!Number.isSafeInteger(certificate.checkedMonsterPlacements)||certificate.checkedMonsterPlacements<1||certificate.checkedMonsterPlacements!==pack.spawns?.length))throw Error('Incomplete monster placement proof');
  if(certificate.policy==='source-monsters-v1'&&certificate.sourcePrototypeCopies!==true)throw Error('Missing source prototype copy proof');
  if(['studio-actors-v2','studio-world-v3'].includes(certificate.policy)&&(certificate.mapAuthoredActors!==true||pack.studioActors!==true||!Number.isSafeInteger(certificate.checkedNpcPlacements)||certificate.checkedNpcPlacements!==pack.npcs?.length||!pack.sourceVariants||!Number.isSafeInteger(certificate.checkedSourceVariants)||certificate.checkedSourceVariants!==Object.keys(pack.sourceVariants).length))throw Error('Incomplete map-authored actor proof');
  if(certificate.policy==='studio-world-v3'){
   const b=pack.studioWorld;
   if(certificate.mapAuthoredTerrain!==true||!b||b.schema!==1||!b.mapItems||!b.blocked||!b.stairs||!b.fieldTargets||!Array.isArray(b.changedTiles)||!Array.isArray(b.containers)||!Array.isArray(b.pcs)||!Array.isArray(b.depots))throw Error('Incomplete authored world bindings');
   for(const name of ['baselineTiles','checkedTiles','addedTiles','removedTiles','modifiedTiles','checkedTerrainImages','checkedWorldBindings','changedTiles'])if(!Number.isSafeInteger(certificate[name])||certificate[name]<0)throw Error('Incomplete terrain source proof: '+name);
   const point=k=>typeof k==='string'&&/^\d+,\d+,\d+$/.test(k)&&k.split(',').every((n,i)=>Number(n)<= (i===2?15:65535));
   if(b.settlements!==undefined||certificate.checkedTowns!==undefined){
    const {towns,houses}=b.settlements||{};
    if(!Array.isArray(towns)||!Array.isArray(houses)||towns.length!==certificate.checkedTowns||houses.length!==certificate.checkedHouses)throw Error('Missing town or house proof');
    const position=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isInteger)&&point(p.join(','));
    const ids=new Set(),homes=new Set(),tiles=new Set();
    for(const t of towns){
     if(!Number.isSafeInteger(t.id)||t.id<1||ids.has(t.id)||!position(t.pos)||typeof t.name!=='string'||!t.name.trim())throw Error('Invalid map town');
     ids.add(t.id);
    }
    for(const h of houses){
     if(!Number.isSafeInteger(h.id)||h.id<1||homes.has(h.id)||!ids.has(h.townId)||!Array.isArray(h.tiles)||(h.entry!==null&&!position(h.entry)))throw Error('Invalid map house');
     homes.add(h.id);
     for(const k of h.tiles){
      if(!point(k)||tiles.has(k))throw Error('Invalid house footprint');
      tiles.add(k);
     }
    }
    if(tiles.size!==certificate.checkedHouseTiles)throw Error('House tile count mismatch');
   }
   if(new Set(b.changedTiles).size!==b.changedTiles.length||!b.changedTiles.every(point))throw Error('Invalid changed terrain identities');
   for(const field of ['mapItems','blocked','stairs','fieldTargets'])if(Array.isArray(b[field])||Object.keys(b[field]).some(k=>!point(k)))throw Error('Invalid authored binding position');
   if(Object.values(b.blocked).some(v=>v!==0))throw Error('Invalid native collision override');
   if(certificate.baselineTiles+certificate.addedTiles-certificate.removedTiles!==certificate.checkedTiles||certificate.checkedTiles!==pack.report?.tiles||b.tileCount!==certificate.checkedTiles||b.changedTiles.length!==certificate.changedTiles||Object.keys(b.mapItems).length!==certificate.checkedWorldBindings)throw Error('Authored terrain count mismatch');
  }
  if(!Number.isSafeInteger(certificate.checkedObjects)||certificate.checkedObjects<1||!Number.isSafeInteger(certificate.checkedAnchors)||certificate.checkedAnchors<1||!Number.isSafeInteger(certificate.checkedSourceProofs)||certificate.checkedSourceProofs<1)throw Error('Incomplete map import proof');
  const hashes=sourceHashes(pack),baseline=certificate.baselineSource,target=certificate.candidateSource;
  for(const [kind,key]of Object.entries(keys))if(!digest(baseline?.[kind])||!digest(target?.[kind])||hashes[key]!==target[kind])throw Error('Map import source mismatch: '+kind);
  const files=certificate.proofFiles;
  if(!files||Object.keys(files).length<1)throw Error('Missing runtime binding proofs');
  for(const [name,sha]of Object.entries(files))if(!name.startsWith('assets/')||name.includes('..')||name.includes('\\')||!digest(sha)||proofs[name]!==sha)throw Error('Map import binding changed: '+name);
  verified.set(certificate,JSON.stringify(certificate));return true;
 }
 function matches(pack,certificate,kind,expected){
  if(!keys[kind]||!digest(expected))return false;
  const actual=sourceHashes(pack)[keys[kind]];
  return actual===expected||!!(certificate&&verified.get(certificate)===JSON.stringify(certificate)&&certificate.baselineSource?.[kind]===expected&&certificate.candidateSource?.[kind]===actual);
 }
 function installWorld(data,pack){
  if(!pack.studioWorld)return;
  if(data.mapImport?.policy!=='studio-world-v3'||verified.get(data.mapImport)!==JSON.stringify(data.mapImport))throw Error('Uncertified authored world');
  const b=pack.studioWorld,sha=sourceHashes(pack)[keys.map];
  if(b.settlements){
   const places=data.sourcePlaces||{},known=new Map((places.towns||[]).map(t=>[t.id,t]));
   const towns=b.settlements.towns.map(t=>{
    const original=known.get(t.id);
    return original&&!t.authored?original:{id:t.id,sourceName:t.name,name:t.name,pos:t.pos.slice()};
   });
   const byTile=new Map();
   for(const h of b.settlements.houses)for(const k of h.tiles)byTile.set(k,h);
   data.sourcePlaces={...places,towns,houses:b.settlements.houses};
   data.houseAt=(x,y,z)=>byTile.get([x,y,z].join(','))||null;
  }
  if(data.content)data.content={...data.content,mapItems:{...b.mapItems}};
  data.sourceRules={...data.sourceRules,tiles:{...b.blocked}};
  data.fieldActions={...data.fieldActions,targets:{...b.fieldTargets},stairs:{...b.stairs}};
  data.services={...data.services,pcs:b.pcs.map(p=>({...p}))};
  data.depotPlaces={schema:1,sourceMapSha256:sha,depots:b.depots};
  const quests=(data.mapChestSource?.quests||[]).map(q=>{const placements=Object.entries(b.mapItems).flatMap(([k,items])=>items.filter(i=>i.uid===q.uid).map(i=>({pos:k.split(',').map(Number),...i,contents:b.containers.find(r=>r.key===k&&r.uid===q.uid)?.contents||[]})));return {...q,placements,...(placements.length?{status:'PLACED'}:{})};});
  data.mapChestSource={...data.mapChestSource,sourceMapSha256:sha,containers:b.containers,quests};
 }
 const api={validate,matches,sourceHashes,installWorld};root.BBTKMapImport=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
