/* Source map containers without registered actions. No invented loot/storage. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,K=root.BBTKCore.key,indexes=new WeakMap();
 function at(data,key){const source=data.mapChestSource;if(!source)return null;let index=indexes.get(source);if(!index){index=new Map(source.containers.filter(row=>row.status==='UNBOUND_EMPTY'&&!row.contents.length&&!row.uid&&!row.aid).map(row=>[row.key,row]));indexes.set(source,index);}return index.get(key);}
 const originalAt=W.prototype.mapActionAt;W.prototype.mapActionAt=function(x,y,z=this.player.z){
  const action=originalAt.call(this,x,y,z);if(action)return action;
  const k=K(x,y,z),row=at(this.data,k);if(!row)return null;
  const tile=this.tileAt(x,y,z);if(!tile?.art.some(a=>a.startsWith('0:'+row.clientId+':')||a==='native:'+row.sid))return null;
  return {x,y,z,k,token:k+':'+row.sid+':source-container',item:{sid:row.sid},binding:{kind:'source-empty-container',value:'@source-empty-container'},containerKind:row.kind};
 };
 const originalUse=W.prototype.useMapAction;W.prototype.useMapAction=async function(ref){
  if(ref?.binding.kind!=='source-empty-container')return originalUse.call(this,ref);
  if(this.travelling||this.distance(this.player,ref)>1)return false;
  const live=this.mapActionAt(ref.x,ref.y,ref.z);if(!live||live.token!==ref.token||live.binding.kind!=='source-empty-container')return false;
  this.message(live.containerKind==='box'?'Hộp trống.':'Rương trống.');return true;
 };
})(typeof globalThis!=='undefined'?globalThis:this);
