/* Lossless editor-save lineage. Historical source proofs remain immutable. */
(function(root){
 'use strict';
 const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const keys={map:'data/world/poke.otbm',spawn:'data/world/spawn.xml'};
 const verified=new WeakMap();
 function sourceHashes(pack){return Object.fromEntries(Object.entries(pack?.report?.source_sha256||{}).map(([k,v])=>[k.replace(/\\+/g,'/'),v]));}
 function validate(certificate,pack,worldSha256,proofs){
  if(!certificate||certificate.schema!==1||!['lossless-editor-save-v1','monster-placement-v1','ground-extension-v1','ground-and-monsters-v1','source-monsters-v1','studio-actors-v2'].includes(certificate.policy)||!digest(worldSha256)||certificate.worldSha256!==worldSha256)throw Error('Invalid map import lineage or world checksum');
  if(['ground-extension-v1','ground-and-monsters-v1','source-monsters-v1','studio-actors-v2'].includes(certificate.policy)&&(!Number.isSafeInteger(certificate.baselineTiles)||certificate.baselineTiles<1||!Number.isSafeInteger(certificate.addedTiles)||certificate.addedTiles<0||certificate.checkedTiles!==certificate.baselineTiles+certificate.addedTiles||certificate.checkedTiles!==pack.report?.tiles||!Number.isSafeInteger(certificate.checkedOverlayFootprints)||certificate.checkedOverlayFootprints<1))throw Error('Incomplete ground extension proof');
  if(['ground-extension-v1','ground-and-monsters-v1','source-monsters-v1','studio-actors-v2'].includes(certificate.policy)){
   const adapters=certificate.adapterProofs;
   if(!adapters||Object.keys(adapters).sort().join(',')!=='src/campaign.js,src/town-services.js,src/world.js')throw Error('Missing offline overlay adapter proofs');
   for(const [name,sha]of Object.entries(adapters))if(!digest(sha)||proofs?.[name]!==sha)throw Error('Map overlay adapter changed: '+name);
  }
  if(['monster-placement-v1','ground-and-monsters-v1','source-monsters-v1','studio-actors-v2'].includes(certificate.policy)&&(!Number.isSafeInteger(certificate.checkedMonsterPlacements)||certificate.checkedMonsterPlacements<1||certificate.checkedMonsterPlacements!==pack.spawns?.length))throw Error('Incomplete monster placement proof');
  if(certificate.policy==='source-monsters-v1'&&certificate.sourcePrototypeCopies!==true)throw Error('Missing source prototype copy proof');
  if(certificate.policy==='studio-actors-v2'&&(certificate.mapAuthoredActors!==true||pack.studioActors!==true||!Number.isSafeInteger(certificate.checkedNpcPlacements)||certificate.checkedNpcPlacements!==pack.npcs?.length||!pack.sourceVariants||!Number.isSafeInteger(certificate.checkedSourceVariants)||certificate.checkedSourceVariants!==Object.keys(pack.sourceVariants).length))throw Error('Incomplete map-authored actor proof');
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
 const api={validate,matches,sourceHashes};root.BBTKMapImport=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
