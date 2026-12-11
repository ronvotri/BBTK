/* Source containers plus an owner-confirmed web binding; original OTBM stays intact. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,K=root.BBTKCore.key,indexes=new WeakMap();
 // Owner identified and confirmed this existing Poison cave chest on 2026-12-03.
 // Its missing UID is restored only for this exact source map and native item.
 const venom=Object.freeze({uid:55003,pos:Object.freeze([1273,964,9]),sid:1748,script:'quest/venom.lua',sourceMapSha256:'dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c',provenance:'OWNER_CONFIRMED_2026_12_03'});
 root.BBTKMapChests={ownerConfirmedQuests:Object.freeze([venom])};
 function at(data,key){const source=data.mapChestSource;if(!source)return null;let index=indexes.get(source);if(!index){index=new Map(source.containers.filter(row=>row.status==='UNBOUND_EMPTY'&&!row.contents.length&&!row.uid&&!row.aid).map(row=>[row.key,row]));indexes.set(source,index);}return index.get(key);}
 const originalAt=W.prototype.mapActionAt;W.prototype.mapActionAt=function(x,y,z=this.player.z){
  const action=originalAt.call(this,x,y,z);if(action)return action;
  const k=K(x,y,z),row=at(this.data,k);if(!row)return null;
  const tile=this.tileAt(x,y,z);if(!tile?.art.some(a=>a.startsWith('0:'+row.clientId+':')||a==='native:'+row.sid))return null;
  if(k===venom.pos.join(',')&&row.sid===venom.sid&&!this.data.world?.pack?.studioWorld?.explicitVenom&&(this.data.mapChestSource.sourceMapSha256===venom.sourceMapSha256||(this.data.mapImport?.policy==='studio-world-v3'&&this.data.mapChestSource.sourceMapSha256===root.BBTKMapImport?.sourceHashes(this.data.world.pack)['data/world/poke.otbm']&&root.BBTKMapImport.matches(this.data.world.pack,this.data.mapImport,'map',venom.sourceMapSha256)))){
   const token=k+':'+row.sid+':owner-quest:'+venom.uid;if(this.story?.mapRemoved?.[token])return null;
   return {x,y,z,k,token,item:{sid:row.sid,uid:venom.uid},binding:{kind:'owner-confirmed-quest',value:venom.script},provenance:venom.provenance};
  }
  return {x,y,z,k,token:k+':'+row.sid+':source-container',item:{sid:row.sid},binding:{kind:'source-empty-container',value:'@source-empty-container'},containerKind:row.kind};
 };
 const originalUse=W.prototype.useMapAction;W.prototype.useMapAction=async function(ref){
  if(ref){const live=this.mapActionAt(ref.x,ref.y,ref.z);if(live?.binding.kind==='owner-confirmed-quest'){
   if(this.travelling||this.distance(this.player,live)>1||live.token!==ref.token)return false;
   return originalUse.call(this,live);
  }}
  if(ref?.binding.kind!=='source-empty-container')return originalUse.call(this,ref);
  if(this.travelling||this.distance(this.player,ref)>1)return false;
  const live=this.mapActionAt(ref.x,ref.y,ref.z);if(!live||live.token!==ref.token||live.binding.kind!=='source-empty-container')return false;
  this.message(live.containerKind==='box'?'Hộp trống.':'Rương trống.');return true;
 };
})(typeof globalThis!=='undefined'?globalThis:this);
