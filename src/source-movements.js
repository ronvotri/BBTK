/* Literal original movement/recovery rules; ephemeral ground changes never edit map chunks/save1. */
(function(root){
 'use strict';const key=p=>p.x+','+p.y+','+p.z;
 // Owner balance rule: a successful HM town teleport spends one shared
 // 15-minute game-clock cooldown. This does not alter the source map or Blink.
 const TOWN_TELEPORT_COOLDOWN_MS=15*60*1000;
 const townTeleportRemaining=ms=>Number.isFinite(ms)?Math.max(0,Math.min(TOWN_TELEPORT_COOLDOWN_MS,ms)):0;
 function install(data,pack){
  data.sourceMovements=pack.rules;data.movementGroundIds=new Map();
  for(const [id,entry] of Object.entries(pack.entries)){if(!data.nativeWorld.items[id])data.nativeWorld.items[id]=entry;data.nativeWorld.items[id].movementGround=true;}
  for(const [id,image] of Object.entries(pack.images)){if(!data.content.images[id])data.content.images[id]=image;if(image.ground)data.movementGroundIds.set(image.clientId,Number(id));}
 }
 function temple(data,id){const town=data.sourcePlaces?.towns.find(t=>t.id===Number(id));return town?{x:town.pos[0],y:town.pos[1],z:town.pos[2]}:null;}
 function healRepair(data,npc){if(npc?.script!=='heal.lua')return null;return data.sourceHealRepair?.healers.find(r=>r.name===npc.name&&r.script===npc.script&&r.actual.join(',')===key(npc)&&data.sourceMovements?.healTowns.some(t=>t.town===r.town&&t.npc.join(',')===r.sourceKey.join(','))&&key(temple(data,r.town)||{})===r.temple.join(','))||null;}
 function healTown(data,npc){if(npc?.script!=='heal.lua')return null;return data.sourceMovements?.healTowns.find(t=>t.npc.join(',')===key(npc))?.town||healRepair(data,npc)?.town||null;}
 function groundId(world,tile){
  if(!tile)return null;for(const art of tile.art){const parts=art.split(':');if(parts[0]==='native'&&world.data.content.images[parts[1]]?.ground)return Number(parts[1]);if(parts[0]==='0'){const id=world.data.movementGroundIds?.get(Number(parts[1]));if(id!==undefined)return id;}}return null;
 }
 function actorGate(world,item,actor){
  const aid=Number(item?.aid)||0,type=!actor||actor===world.player?0:(world.npcs||[]).includes(actor)?2:1;
  if(aid>=191&&aid<=193)return type===aid-191;if(aid>=194&&aid<=196)return type!==aid-194;
  if(type!==0)return true;if(!aid)return true;
  if(aid>=186&&aid<=188)return (world.storyState().sex||0)===aid-186;
  if(aid>=180&&aid<=185)return aid===180;if(aid>=150&&aid<180)return aid<=151;
  if(aid>=100&&aid<150)return (world.storyState().vocation||1)===aid-100||aid===100;
  if(aid>=1000&&aid<=50000)return (world.team?.[world.active]?.level||world._restoreLevel||10)>=aid-1000;
  return Number(world.storageValue(aid))>0;
 }
 function doorGate(world,item,actor){const rules=world.data.sourceMovements,offset=rules?.levelDoors[item.sid],special=rules?.specialDoors.includes(item.sid);if(!offset&&!special)return null;if(actor&&actor!==world.player)return false;const aid=Number(item.aid)||0;if(special)return aid===100||aid!==0&&Number(world.storageValue(aid))>0;if(aid===189||aid===190)return true;if(aid>=186&&aid<=188)return (world.storyState().sex||0)===aid-186;if(aid>=180&&aid<=185)return aid===180;if(aid>=150&&aid<180)return aid<=151;if(aid>=100&&aid<150)return aid===100||(world.storyState().vocation||1)===aid-100;return aid!==0&&(world.team?.[world.active]?.level||world._restoreLevel||10)>=aid-offset;}
 if(root.BBTKCore){const W=root.BBTKCore.World,states=new WeakMap(),baseTile=W.prototype.tileAt;
  const state=w=>{let s=states.get(w);if(!s){s={tiles:new Map(),actors:new Map()};states.set(w,s);}return s;};
  // Save1 stores remaining milliseconds. Cap old 30-minute values without
  // restarting shorter timers or adding a field to an unused legacy save.
  const storyState=W.prototype.storyState;W.prototype.storyState=function(){const s=storyState.call(this);if(Object.hasOwn(s,'townTeleportCooldown'))s.townTeleportCooldown=townTeleportRemaining(s.townTeleportCooldown);return s;};
  W.prototype.sourceMovementStats=function(){const s=states.get(this);return {tiles:s?.tiles.size||0,actors:s?.actors.size||0,maxTiles:512,maxActors:512};};
  W.prototype.sourceTemple=function(id){return temple(this.data,id);};
  W.prototype.sourceHealTown=function(npc){return healTown(this.data,npc);};
  const gate=W.prototype.mapGateAllowed;W.prototype.mapGateAllowed=function(item,actor=null){const allowed=doorGate(this,item,actor);return allowed===null?gate.call(this,item,actor):allowed;};
  // Offline collision adapter: an original NPC (Mr Mime in First Town) occupies
  // a temple. Retain its source placement and land at most one cardinal tile away.
  W.prototype.sourceTempleLanding=function(id){const p=this.sourceTemple(id);if(!p||!this.canWalk(p.x,p.y,p.z))return null;const clear=q=>this.canWalk(q.x,q.y,q.z)&&!this.occupiedNpc(q.x,q.y,q.z)&&!this.wild.some(a=>a.alive&&key(a)===key(q));if(clear(p))return p;for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const q={x:p.x+dx,y:p.y+dy,z:p.z},k=key(q);if(clear(q)&&!this.data.world.pack.transitions[k]&&!this.data.fieldActions?.stairs?.[k]&&!this.data.sourceMovements.valley.destinations[k]&&!this.terrainAt(q.x,q.y,q.z).some(t=>['water','air','underwater'].includes(t)))return q;}return null;};
  W.prototype.registerSourceTown=function(id){const pos=this.sourceTemple(id);if(!pos)return false;this.storyState().town=Number(id);this.storyState().home=pos;return true;};
  function teleportEligible(w,id){const rule=w.data.sourceMovements?.teleport;if(!rule?.townIds.includes(Number(id))||!Number.isInteger(Number(id))||!w.summoned||w.team[w.active]?.hp<=0||!w.hasHM('Teleport')||w.travelState()||w.gymBattle||w.storyState().arena?.active||w.storyState().townTeleportCooldown>0||Number(w.storageValue(60008))>=0)return false;const [x,y,z]=rule.blockedCenter,[rx,ry]=rule.blockedRadius;return !(w.player.z===z&&Math.abs(w.player.x-x)<=rx&&Math.abs(w.player.y-y)<=ry);}
  W.prototype.canTownTeleport=function(id){return !this.travelling&&teleportEligible(this,id);};
  W.prototype.teleportToTown=async function(id){
   if(this.storyState().townTeleportCooldown>0){this.message('Teleport đang hồi · '+Math.ceil(this.storyState().townTeleportCooldown/60000)+' phút.');return false;}if(!this.canTownTeleport(id))return false;const dest=this.sourceTemple(id),member=this.team[this.active],origin=key(this.player);if(!dest)return false;this.travelling=true;
   try{await this.data.world.around(dest.x,dest.y,dest.z);const landing=this.sourceTempleLanding(id);if(this.team[this.active]!==member||key(this.player)!==origin||!teleportEligible(this,id)||!landing)return false;
    this.setAutoAttack(false);Object.assign(this.player,landing);this.path=[];this.cancelTarget();this.placePet();const s=this.storyState();s.storage[60003]=-1;s.safariOrigin=null;this.safariExitAt=0;s.townTeleportCooldown=TOWN_TELEPORT_COOLDOWN_MS;this.nativeEffect(this.data.sourceMovements.teleport.effect,landing);return true;
   }catch{this.message('Không đọc được điểm dịch chuyển.');return false;}finally{this.travelling=false;}
  };
  const heal=W.prototype.healAt;W.prototype.healAt=function(id){const ok=heal.call(this,id);if(!ok)return false;const npc=this.npcs.find(n=>n.id===(id||'delia')),town=this.sourceHealTown(npc);if(town)this.registerSourceTown(town);return true;};
  W.prototype.tileAt=function(x,y,z){const base=baseTile.call(this,x,y,z),change=states.get(this)?.tiles.get(x+','+y+','+z);if(!base||!change)return base;const cid=this.data.content.images[change.base]?.clientId;return {...base,art:base.art.filter(a=>a!=='native:'+change.base&&!a.startsWith('0:'+cid+':')).concat('native:'+change.to)};};
  function update(w){
   const rules=w.data.sourceMovements;if(!rules)return;const s=state(w);
   for(const [k,c] of s.tiles){let guard=0;while(c.until<=w.clock&&guard++<3){const decay=rules.snow.decays[c.to];if(!decay){s.tiles.delete(k);break;}c.to=decay.to;if(c.to===c.base){s.tiles.delete(k);break;}c.until+=rules.snow.decays[c.to]?.ms||Infinity;}}
   const actors=[w.player,...(w.summoned?[w.pet]:[]),...(w.npcs||[]),...(w.wild||[]).filter(a=>a.alive)].filter(a=>a.z===w.player.z&&Math.max(Math.abs(a.x-w.player.x),Math.abs(a.y-w.player.y))<=18).slice(0,512),live=new Set(actors);
   for(const [actor,prior] of s.actors)if(!live.has(actor))s.actors.delete(actor);
   const occupants=new Set(actors.map(key)),reverse=Object.fromEntries(Object.entries(rules.pressure).map(([a,b])=>[b,Number(a)]));
   for(const actor of actors){const k=key(actor),prior=s.actors.get(actor);s.actors.set(actor,k);if(prior===undefined||prior===k)continue;
    if(!occupants.has(prior)){const p=prior.split(',').map(Number),old=s.tiles.get(prior),sid=old?.to??groundId(w,baseTile.call(w,...p));if(reverse[sid]){const base=old?.base??sid;s.tiles.set(prior,{base,to:reverse[sid],until:Infinity});}
     const edit=w.story?.mapEdits?.[prior],closed=rules.closingDoors[edit?.to];if(closed&&w.data.content.images[closed]&&!w.furnitureAt?.(...p)&&!w.wild.some(a=>w.isCatchable(a)&&key(a)===prior))edit.to=closed;
    }
    const sid=s.tiles.get(k)?.to??groundId(w,baseTile.call(w,actor.x,actor.y,actor.z)),to=rules.snow.steps[sid]||rules.pressure[sid];
    if(to){const base=s.tiles.get(k)?.base??sid;s.tiles.delete(k);s.tiles.set(k,{base,to,until:w.clock+(rules.snow.decays[to]?.ms||Infinity)});if(s.tiles.size>512)s.tiles.delete(s.tiles.keys().next().value);}
    const dest=rules.valley.destinations[k];if(actor===w.player&&dest&&!w.travelling&&!w._sourceValleyPending){const tile=baseTile.call(w,actor.x,actor.y,actor.z),cid=w.data.content.images[rules.valley.itemId]?.clientId;
     if(tile?.art.some(a=>a==='native:'+rules.valley.itemId||a.startsWith('0:'+cid+':'))){const origin={...actor};w._sourceValleyPending=true;w.relocate(dest).then(ok=>{if(ok){w.nativeEffect(rules.valley.effect,origin);w.nativeEffect(rules.valley.effect,w.player);s.actors.set(w.player,key(w.player));if(w.summoned)s.actors.set(w.pet,key(w.pet));}}).finally(()=>{w._sourceValleyPending=false;});}
    }
   }
   while(s.tiles.size>512)s.tiles.delete(s.tiles.keys().next().value);
  }
  const move=W.prototype.move;W.prototype.move=function(dx,dy){update(this);const ok=move.call(this,dx,dy);if(ok)update(this);return ok;};
  const tick=W.prototype.tick;W.prototype.tick=function(ms){const result=tick.call(this,ms);update(this);return result;};
  const canWalk=W.prototype.canWalk;W.prototype.canWalk=function(x,y,z,actor=null){const items=this.data.content?.mapItems[x+','+y+','+z]||[],pairs=this.data.sourceMovements?.pressure||{};if(items.some(i=>(pairs[i.sid]||Object.values(pairs).includes(i.sid))&&!actorGate(this,i,actor)))return false;return canWalk.call(this,x,y,z,actor);};
 }
 root.BBTKSourceMovements={install,temple,healRepair,healTown,actorGate,doorGate,TOWN_TELEPORT_COOLDOWN_MS,townTeleportRemaining};if(typeof module!=='undefined')module.exports=root.BBTKSourceMovements;
})(typeof globalThis!=='undefined'?globalThis:this);
