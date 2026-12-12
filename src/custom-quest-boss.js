/* Opt-in, isolated custom quest boss attempts. Not in the shipped build.
   Reuses the existing practice World save/return guards. Private attempt
   identities and actual Gym spawn/defeat hooks, not a user-supplied win flag.
   This is local offline consistency, not an anti-cheat system. */
(function(root){
 'use strict';
 const attempts=new WeakMap(),sandboxes=new WeakMap();
 const copy=v=>JSON.parse(JSON.stringify(v)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const pos=a=>[a.x,a.y,a.z],at=(w,p)=>same(pos(w.player),p),key=(x,y,z)=>x+','+y+','+z;
 const Q=()=>root.BBTKCustomQuestWorld;
 function canStart(w,id){
  const row=Q()?.bossObjective(w,id),o=row?.objective;
  return !!(o&&!attempts.has(w)&&!w._practiceEntryPending&&!w.target?.alive&&!w.pendingCast&&w.summoned&&w.team[w.active]?.hp>0&&
    at(w,o.entry)&&typeof w.data.world?.around==='function'&&typeof w.returnFromPractice==='function');
 }
 function arenaTiles(w,o){
  const [x1,y1,x2,y2]=o.arena.rect,z=o.arena.floor,[ex,ey]=o.entry;
  const tiles=new Set(),pack=w.data.world.pack;
  for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
   const k=key(x,y,z),tile=w.tileAt(x,y,z),terrain=w.terrainAt?.(x,y,z)||[];
   if(!tile?.walk||tile.solid||tile.sourceBlocked||!w.canWalk(x,y,z))continue;
   if(tile.safe||pack.transitions?.[k]||w.data.fieldActions?.stairs?.[k]||
      terrain.some(t=>['water','air','underwater','rope'].includes(t)))continue;
   tiles.add(k);
  }
  if(!tiles.has(key(ex,ey,z))||w.occupiedNpc(ex,ey,z))return null;
  // Require at least one connected, clear opponent placement within the
  // normal 2..5 tile Gym spawn radius. Walls and void remain impassable.
  const connected=new Set([key(ex,ey,z)]),queue=[[ex,ey]];
  let opponent=false;
  for(let i=0;i<queue.length;i++){
   const [x,y]=queue[i],distance=Math.max(Math.abs(x-ex),Math.abs(y-ey));
   if(distance>=2&&distance<=5)opponent=true;
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy,k=key(nx,ny,z);
    if(tiles.has(k)&&!connected.has(k)){connected.add(k);queue.push([nx,ny]);}
   }
  }
  return opponent?connected:null;
 }
 async function begin(w,id){
  if(!canStart(w,id))return null;
  const row=Q().bossObjective(w,id),o=row.objective,originalMember=w.team[w.active];
  w._practiceEntryPending=true;
  let s=null,p=null;
  try{
   await w.data.world.around(...o.entry);
   // Recheck everything after loading. This own pending flag is not a
   // gameplay permission and is cleared before the synchronous checks.
   w._practiceEntryPending=false;
   const current=Q().bossObjective(w,id);
   if(!canStart(w,id)||w.team[w.active]!==originalMember||current?.step!==row.step||!same(current.objective,o))return null;
   const allowed=arenaTiles(w,o);
   if(!allowed){w.message('Danger Room chưa có lối vào và vị trí đối thủ hợp lệ.');return null;}
   const snapshot=copy(w.save()),seed=copy(snapshot);
   seed.player={x:o.entry[0],y:o.entry[1],z:o.entry[2],hp:100,dir:2};
   seed.story=seed.story||{};seed.story.arena=null;seed.story.travel=null;seed.story.underwater=false;
   seed.story.safariOrigin=null;seed.story.digitalRealmOrigin=null;
   seed.story.storage={...(seed.story.storage||{}),60002:-1,60003:-1,60008:-1,60009:-1};
   for(const member of seed.team){member.hp=100;member.statuses={};member.recharge={};}
   const data={...w.data,start:o.entry.slice(),spawns:[],npcs:[],itemCatalog:copy(w.data.itemCatalog||{})};
   p=new root.BBTKCore.World(data,seed);
   if(!at(p,o.entry))return null;
   p._practice={original:w,snapshot:copy(snapshot),opponent:row.title,outcome:null,questBoss:true};
   p.wild=[];p.path=[];p.setAutoAttack?.(false);p.healCooldowns?.();p.placePet();p.events=[];
   const battle={npc:'quest-boss:'+id+':'+o.key,name:row.title,origin:{...p.player},z:o.entry[2],
    team:o.team.map(m=>({name:m.species,level:m.level})),index:0};
   s={original:w,p,id,step:o.key,stepIndex:row.step,objective:copy(o),snapshot,allowed,battle,
    deadline:p.clock+o.durationSeconds*1000,defeated:0,current:null,invalid:false,won:false,returned:false,consumed:false};
   attempts.set(w,s);sandboxes.set(p,s);
   p.gymBattle=battle;
   p.nextGymOpponent();
   if(s.invalid||!s.current||p.gymBattle!==battle)throw Error('Cannot create first authored opponent');
   p.message('Thử thách nhiệm vụ · bản sao đội đã hồi phục. Đồ, EXP và HP thật được giữ nguyên.');
   return p;
  }catch{
   if(s){attempts.delete(w);sandboxes.delete(p);}
   w.message('Chưa thể mở thử thách nhiệm vụ. Tiến độ được giữ nguyên.');return null;
  }finally{w._practiceEntryPending=false;}
 }
 function allowsTile(p,x,y,z){
  const s=sandboxes.get(p);return s?s.allowed.has(key(x,y,z)):undefined;
 }
 function observeSpawn(p,battle,enemy){
  const s=sandboxes.get(p);if(!s)return;
  const member=s.objective.team[s.defeated];
  if(s.invalid||p._practice?.outcome||battle!==s.battle||battle.index!==s.defeated||s.current||
     !member||enemy.name!==member.species||enemy.level!==member.level||enemy.gym!==true||
     !p.wild.includes(enemy)||!s.allowed.has(key(enemy.x,enemy.y,enemy.z)))s.invalid=true;
  else s.current=enemy;
 }
 function observeDefeat(p,battle,target){
  const s=sandboxes.get(p);if(!s)return;
  if(s.invalid||p._practice?.outcome||battle!==s.battle||battle.index!==s.defeated||target!==s.current||
      target.alive||target.hp!==0||p.clock>=s.deadline||!s.allowed.has(key(p.player.x,p.player.y,p.player.z)))s.invalid=true;
  else{s.defeated++;s.current=null;}
 }
 function observeVictory(p,battle){
  const s=sandboxes.get(p);if(!s)return undefined;
  s.won=!s.invalid&&!p._practice?.outcome&&battle===s.battle&&s.defeated===s.objective.team.length&&
    battle.index===s.defeated&&!s.current&&p.clock<s.deadline;
  return s.won;
 }
 function expire(p){
  const s=sandboxes.get(p);if(!s||p._practice?.outcome)return;
  if(s.invalid||!s.allowed.has(key(p.player.x,p.player.y,p.player.z))||p.clock>=s.deadline){
   p._practice.outcome=p.clock>=s.deadline?'timeout':'cancelled';
   p.gymBattle=null;p.cancelTarget();p.setAutoAttack?.(false);
   for(const a of p.wild)a.alive=false;
  }
 }
 function remainingSeconds(p){
  const s=sandboxes.get(p);return s?Math.max(0,Math.ceil((s.deadline-p.clock)/1000)):undefined;
 }
 function returnStarted(p){
  const s=sandboxes.get(p);if(!s)return;
  if(!p._practice.outcome){p._practice.outcome='cancelled';p.gymBattle=null;p.cancelTarget();p.setAutoAttack?.(false);}
 }
 function returned(p,w){
  const s=sandboxes.get(p);
  if(s&&s.original===w&&attempts.get(w)===s)s.returned=true;
 }
 function consumeVictory(w,id,step,proof){
  const s=attempts.get(w);
  if(!s||s.p!==proof||sandboxes.get(proof)!==s||s.id!==id||s.step!==step||s.consumed||!s.returned||
     !s.won||s.invalid||proof._practice?.outcome!=='win'||!same(w.save(),s.snapshot))return false;
  const current=Q().bossObjective(w,id);
  if(current?.step!==s.stepIndex||!same(current.objective,s.objective))return false;
  s.consumed=true;
  return true;
 }
 function finish(w,p){
  const s=sandboxes.get(p);
  if(!s||s.original!==w||attempts.get(w)!==s)return null;
  if(!s.returned)return {ok:false,code:'RETURN_NOT_READY'};
  let result={ok:false,code:p._practice.outcome==='timeout'?'BOSS_TIMEOUT':p._practice.outcome==='loss'?'BOSS_LOST':'BOSS_CANCELLED'};
  try{
   if(s.won&&p._practice.outcome==='win')result=Q().completeBoss(w,s.id,s.step,p);
   return result;
  }finally{attempts.delete(w);sandboxes.delete(p);}
 }
 function abandon(w,p){
  const s=sandboxes.get(p);if(!s||s.original!==w||attempts.get(w)!==s||s.returned)return false;
  attempts.delete(w);sandboxes.delete(p);return true;
 }
 const api=Object.freeze({canStart,begin,allowsTile,observeSpawn,observeDefeat,observeVictory,expire,remainingSeconds,returnStarted,returned,consumeVictory,finish,abandon});
 root.BBTKCustomQuestBoss=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
