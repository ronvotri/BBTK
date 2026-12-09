/* Original 8.54 frame selection. Rendering state is transient, never part of save v1. */
(function(root){
 'use strict';
 const mod=(v,n)=>((Math.trunc(v||0)%n)+n)%n;
 function install(data,packs,policy){
  data.nativeWorld={projectiles:packs.projectiles?.entries||{},items:packs.items?.entries||{},outfits:packs.outfits?.entries||{},policy};return data.nativeWorld;
 }
 function rect(meta,frame,x=0,y=0,z=0){
  const [px,py,pz]=meta.patterns;return {sx:(mod(frame,meta.frames)*px+mod(x,px))*meta.w,sy:(mod(z,pz)*py+mod(y,py))*meta.h,w:meta.w,h:meta.h,frame:mod(frame,meta.frames),x:mod(x,px),y:mod(y,py),z:mod(z,pz)};
 }
 const artIdentities=new WeakMap();
 function artIdentity(data,key){
  if(typeof key!=='string'||!data.nativeWorld)return null;
  let cache=artIdentities.get(data);
  if(!cache||cache.native!==data.nativeWorld||cache.images!==data.content?.images){cache={native:data.nativeWorld,images:data.content?.images,keys:new Map()};artIdentities.set(data,cache);}
  if(cache.keys.has(key))return cache.keys.get(key);
  const match=key.match(/^0:(\d+):(\d+):(\d+)$/)||key.match(/^native:(\d+)$/);let value=null;
  if(match){
   const serverId=key.startsWith('native:')?Number(match[1]):null,id=serverId===null?match[1]:data.content?.images?.[serverId]?.clientId;
   const entry=id===undefined?null:data.nativeWorld.items[id];
   if(entry&&(entry.meta.frames>=2||entry.movementGround))value={id:String(id),serverId,entry,px:match[2]===undefined?null:Number(match[2]),py:match[3]===undefined?null:Number(match[3])};
  }
  // IDs and pattern metadata are immutable in the installed original pack.
  // Bound negative/positive descriptors; no decoded images retained here.
  if(cache.keys.size>=8192)cache.keys.clear();cache.keys.set(key,value);return value;
 }
 function art(data,key,clock,tileX=0,tileY=0,tileZ=0){
  const d=artIdentity(data,key);if(!d)return null;
  const m=d.entry.meta,frame=Math.floor(Math.max(0,clock)/(data.nativeWorld.policy?.timing.itemFrameMs||500));
  return {id:d.id,serverId:d.serverId,entry:d.entry,cell:rect(m,frame,d.px??tileX,d.py??tileY,tileZ)};
 }
 function creatureFrame(data,look,frames,actor,moving,clock){
  if(actor?.fainted||frames<2)return 0;
  if(actor?.nativeOutfitAction){const action=actor.nativeOutfitAction;return Math.min(frames-1,Math.floor(Math.max(0,clock-action.born)*frames/(action.until-action.born)));}
  if(data.nativeWorld?.policy?.outfits[look]?.animateAlways){const step=Math.max(1,Math.floor(1000/frames));return Math.floor(Math.max(0,clock)/step)%frames;}
  return moving?1+Math.floor(Math.max(0,clock)/125)%(frames-1):0;
 }
 // LRU budgets use decoded RGBA bytes, not compressed data-URI length.
 class Cache{
  constructor(maxEntries,maxBytes){this.maxEntries=maxEntries;this.maxBytes=maxBytes;this.bytes=0;this.entries=new Map();}
  get(key){const e=this.entries.get(key);if(!e)return null;this.entries.delete(key);this.entries.set(key,e);return e.value;}
  set(key,value,bytes){this.delete(key);if(bytes>this.maxBytes)return false;this.entries.set(key,{value,bytes});this.bytes+=bytes;while(this.entries.size>this.maxEntries||this.bytes>this.maxBytes)this.delete(this.entries.keys().next().value);return true;}
  delete(key){const e=this.entries.get(key);if(!e)return;this.bytes-=e.bytes;this.entries.delete(key);this.onDelete?.(e.value,key);}
 }
 function tickNpcs(world){
  if(!world.data.nativeWorld||world.gymBattle||world.travelling||world.path?.length)return;
  const policy=world.data.nativeWorld.policy,states=world._nativeNpcMotion||(world._nativeNpcMotion=new Map());
  for(const npc of world.npcs||[]){
   if(world.npcAvailable&&!world.npcAvailable(npc)||npc.ownerFixedPlacement||npc.z!==world.player.z||world.distance(world.player,npc)>14)continue;
   const source=policy.npcs[npc.name],speed=Number(source?.speed||0),interval=Number(source?.walkinterval||0);if(!(speed>0&&interval>0))continue;
   let state=states.get(npc);if(!state){state={x:npc.x,y:npc.y,z:npc.z,next:world.clock+interval,seed:0,turn:0};for(const c of String(npc.id))state.seed=(state.seed*31+c.charCodeAt(0))>>>0;states.set(npc,state);if(states.size>128)states.delete(states.keys().next().value);}
   // Hold for interaction/approach. No RNG is consumed from combat or source dialogue.
   if(world.distance(world.player,npc)<=3){state.next=world.clock+interval;continue;}
   if(state.next>world.clock)continue;state.next=world.clock+interval;
   const directions=[[0,-1],[1,0],[0,1],[-1,0]],start=(state.seed+state.turn++)%4;
   for(let i=0;i<4;i++){
    const dir=(start+i)%4,[dx,dy]=directions[dir],x=npc.x+dx,y=npc.y+dy,z=npc.z;
    // A one-tile home radius is a deliberate offline bound. Keep exact source interval/speed-zero behavior.
    if(Math.max(Math.abs(x-state.x),Math.abs(y-state.y))>1||!world.canWalk(x,y,z,npc)||world.occupiedNpc(x,y,z)||world.data.world?.pack?.transitions?.[x+','+y+','+z]||world.data.world?.pack?.specials?.[x+','+y+','+z]?.floorChange)continue;
    const actors=[world.player,...(world.summoned?[world.pet]:[]),...(world.wild||[]).filter(a=>a.alive||world.isCatchable(a))];if(actors.some(a=>a.z===z&&a.x===x&&a.y===y))continue;
    Object.assign(npc,{x,y,dir,stepDuration:Math.min(interval,Math.max(250,Math.min(1500,150000/speed)))});break;
   }
  }
 }
 if(root.BBTKCore){const W=root.BBTKCore.World,tick=W.prototype.tick;W.prototype.tick=function(ms){const result=tick.call(this,ms);tickNpcs(this);return result;};}
 root.BBTKNativeWorld={install,rect,art,creatureFrame,Cache,tickNpcs};if(typeof module!=='undefined')module.exports=root.BBTKNativeWorld;
})(typeof globalThis!=='undefined'?globalThis:this);
