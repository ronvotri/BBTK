/* Owner service follow-up. Keep the certified map overlay adapter byte-for-byte.
 * No NPC coordinates, map tiles, stairs or source prices are edited here. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,api=root.BBTKTownServices,prepare=api.prepare,plan=W.prototype.planNearestService,canWalk=W.prototype.canWalk;
 const buyer=n=>!!n&&(n.role==='pokemonBuyer'||n.script==='buy pkm.lua'||String(n.name).trim().toLowerCase()==='heather');
 api.prepare=async function(data){await prepare(data);for(const n of data.npcs)if(buyer(n)&&(!data.world?.pack?.studioActors||n.script==='buy pkm.lua')){n.role='pokemonBuyer';n.script='buy pkm.lua';}};
 W.prototype.isPokemonBuyer=function(id){const n=this.npcs.find(n=>n.id===id);return !!n&&(this.data.world?.pack?.studioActors?n.script==='buy pkm.lua':buyer(n));};
 W.prototype.serviceRouteGround=function(x,y,z){const tile=this._landTile?.(x,y,z)||(!this.travelState?.()?this.tileAt(x,y,z):null);return !!tile?.walk&&!tile.solid&&!tile.air&&!this.terrainAt(x,y,z).some(t=>['air','water','underwater'].includes(t))&&canWalk.call(this,x,y,z,this.player);};
 W.prototype.canStartServiceRoute=function(){const t=this.travelState?.();return !this.travelling&&!this.gymBattle&&!this.story?.arena?.active&&!this.story?.underwater&&(!t||(['fly','ride','bike'].includes(t.mode)&&this.serviceRouteGround(this.player.x,this.player.y,this.player.z)));};
 W.prototype.planNearestService=async function(kind,options={}){
  if(!this.canStartServiceRoute())return null;
  if(!this.travelState?.())return plan.call(this,kind,options);
  // Read-only walking projection; do not temporarily change the live save
  // while asynchronous map chunks load. Route is committed only after landing.
  const view=Object.create(this),walking=canWalk;
  view.travelState=()=>null;
  view.canWalk=function(x,y,z,actor){const tile=this._landTile?.(x,y,z)||this.tileAt(x,y,z);return !!tile?.walk&&!tile.solid&&!tile.air&&!this.terrainAt(x,y,z).some(t=>['air','water','underwater'].includes(t))&&walking.call(this,x,y,z,actor);};
  return plan.call(view,kind,options);
 };
})(typeof globalThis!=='undefined'?globalThis:this);
