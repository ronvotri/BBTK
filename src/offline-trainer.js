/* Basic offline trainer. Policy reads detached confirmed frames only.
 * It submits the same three intent types as a network opponent. */
(function(root){
 'use strict';
 const dirs=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]],same=(a,b)=>a.x===b.x&&a.y===b.y;
 // Tactical preferences only; the canonical 25 nature stat rules remain unchanged.
 const style=n=>['brave','adamant','naughty','rash','lonely'].includes(n)?'bold': ['timid','jolly','hasty','naive'].includes(n)?'mobile':['calm','careful','bold','impish','relaxed','sassy'].includes(n)?'guard':'balanced';
 const point=p=>({x:p.x,y:p.y,z:0});
 function pathTo(rows,from,enemy,goal){
  const tile=p=>rows[p.y]?.[p.x],open=p=>tile(p)==='.'&&!same(p,enemy),seen=new Set([from.x+','+from.y]),queue=[{x:from.x,y:from.y,first:null}];
  for(let i=0;i<queue.length;i++){
   const p=queue[i];if(goal(p))return p.first;
   for(const [dx,dy] of dirs){
    const q={x:p.x+dx,y:p.y+dy};if(!open(q))continue;
    if(dx&&dy){const a={x:p.x+dx,y:p.y},b={x:p.x,y:p.y+dy};if(same(a,enemy)||same(b,enemy)||!((tile(a)==='.'&&tile(b)==='.')||(tile(a)==='#'&&tile(b)==='#')))continue;}
    const key=q.x+','+q.y;if(seen.has(key))continue;seen.add(key);queue.push({...q,first:p.first??{type:'move',dx,dy}});
   }
  }
  return null;
 }
 function create({catalog,profile,arena,kit,pokemonSizes,team}){
  const W=root.BBTKCore.World.prototype;let rows=arena.rows;const los={tileAt:(x,y)=>rows[y]?.[x]===undefined?null:{solid:rows[y][x]!=='.'}};
  const attack=m=>m.usable&&!m.move?.manualOnly&&!['selfdestruction','explosion'].includes(root.BBTKCombat.norm(m.name||m.move?.move||''))&&['damage','area-damage','sequence','timed-area','charged-area','recurrent-area','storm-area','status','area-status','transform'].includes(m.kind);
  const ready=(side,m,now)=>m.usable&&now>=side.castAt&&now>=side.swapAt&&!side.timeline&&now>=(side.team[side.slot].recharge[m.index]||0);
  const moves=(s,slot)=>(s.form?root.BBTKLANDirectCombat.describeCombatKit(catalog[s.key],{profile,level:team?.[slot]?.level??255}):kit[slot]).active.map(m=>({...m,move:profile(catalog[s.key]).active[m.slot]}));
  function choose(frame){
   if(frame.outcome||frame.closed)return null;
   rows=root.BBTKLANDirectCombat.arenaRowsWithWalls(arena.rows,frame.walls||[]);
   const s=frame.guest,t=frame.host,now=frame.clockMs+50;
   const canCopy=!!root.BBTKLANDirectCombat.transformTarget(catalog,t.baseKey??t.key),attackable=m=>attack(m)&&(m.kind!=='transform'||canCopy);
   const alive=s.team.map((m,i)=>({i,hp:m.hp,canAttack:kit[i].active.some(attackable)})).filter(m=>m.hp>0&&m.i!==s.slot);
   const swap=()=>{const next=alive.find(m=>m.canAttack)??alive[0];return next&&now>=s.nextAt?{type:'switch',slot:next.i}:null;};
   if(s.hp<=0)return swap();
   if(t.hp<=0)return null;
   const statuses=s.team[s.slot].statuses||{};
   if(['sleep','freeze','paralyze','fear'].some(k=>statuses[k]?.until>now))return null;
   // React to confirmed damage geometry, not hidden RNG or future inputs.
   const hazard=t.timeline,C=root.BBTKLANDirectCombat;
   if(now>=s.nextAt&&!(statuses.root?.until>now)&&hazard?.target===s.member&&!hazard.hit){
    let danger=[];
    const due=at=>Number.isFinite(at)&&at>=now&&at<=now+750;
    const enemyMove=!hazard.passive?profile(catalog[t.key]).active.find(m=>m.index===hazard.index):null;
    if(hazard.mode==='fixed-area'){
     if(Array.isArray(hazard.pulses))danger=hazard.pulses.filter(p=>p.kind!=='flash'&&due(p.at));
     else if(enemyMove&&(hazard.widthTier||hazard.pump||hazard.powergem)){
      danger=(C.fixedAreaPlan(enemyMove,{...hazard.origin,dir:hazard.dir},null,null,hazard.widthTier)||[]).slice(hazard.next||0).filter(p=>p.kind!=='flash'&&due(hazard.born+p.delay));
     }
    }else if(hazard.mode==='charged-area'&&enemyMove&&due(hazard.at)){
     danger=(C.chargedAreaPlan(enemyMove,{...point(t),dir:hazard.dir})||[]).filter(p=>p.kind!=='flash'&&p.delay===1000);
    }
    const unsafe=p=>danger.some(c=>same(c,p));
    if(unsafe(s)){
     const grid=C.arenaRowsWithWalls(rows,frame.clones||[]);
     const escape=pathTo(grid,s,t,p=>!unsafe(p));
     if(escape)return escape;
    }
   }
   const learned=moves(s,s.slot),offense=learned.filter(m=>attackable(m)&&!(root.BBTKCombat.norm(m.name)==='teamslice'&&(frame.clones||[]).filter(c=>c.owner===s.member&&c.hp>0&&c.until>now).length<2));
   // Self healing never requires an enemy within attack range. Avoid
   // wasting a recovery or voluntary sleep while healthy.
   const heal=learned.find(m=>m.kind==='heal'&&ready(s,m,now)&&s.hp<=(root.BBTKLANDirectCombat.healSpec(m.move)?.selfSleep?30:45));
   if(heal&&!(statuses.silence?.until>now))return {type:'cast',slot:heal.slot};
   if(!offense.length&&alive.some(m=>m.canAttack))return swap();
   const valid=(p,m)=>{
    const a=point(p),b=point(t);
    if(W.distance(a,b)>W.combatMoveRange(m.move)||!W.lineOfSight.call(los,a,b))return false;
    if(m.kind==='transform'&&!root.BBTKLANDirectCombat.transformTarget(catalog,t.baseKey??t.key))return false;
    if(root.BBTKLANDirectCombat.bodySlamSpec(m.move)&&!root.BBTKLANDirectCombat.bodySlamLanding(m.move,rows,a,b))return false;
    if((m.kind==='area-status'||m.kind==='area-damage')&&!root.BBTKBalance.sourceAreaCells(m.move,a,b)?.some(c=>c.x===b.x&&c.y===b.y&&c.z===b.z))return false;
    if(m.kind==='timed-area'&&!root.BBTKLANDirectCombat.fixedAreaPlan(m.move,a,b,{species:catalog[s.key],member:team?.[s.slot],sizes:pokemonSizes})?.some(c=>c.kind!=='flash'&&c.x===b.x&&c.y===b.y&&c.z===b.z))return false;
    if(m.kind==='charged-area'&&!root.BBTKLANDirectCombat.chargedAreaPlan(m.move,a,b)?.some(c=>c.kind!=='flash'&&c.x===b.x&&c.y===b.y&&c.z===b.z))return false;
    if(m.kind==='recurrent-area'&&!root.BBTKLANDirectCombat.recurrentCells(m.move,a,catalog[s.key].name,{species:catalog[s.key],member:team?.[s.slot],sizes:pokemonSizes})?.some(c=>c.x===b.x&&c.y===b.y&&c.z===b.z))return false;
    if(m.kind==='storm-area'&&!root.BBTKLANDirectCombat.stormCells(m.move,a,{species:catalog[s.key],member:team?.[s.slot],sizes:pokemonSizes})?.some(c=>c.x===b.x&&c.y===b.y&&c.z===b.z))return false;
    return true;
   };
   const priority=m=>m.move?.kind!=='control'&&['damage','area-damage','sequence','timed-area','charged-area','recurrent-area','storm-area'].includes(m.kind)?0:1;
   const nature=s.team[s.slot].nature,stance=style(nature),range=m=>W.combatMoveRange(m.move);
   const preference=m=>stance==='bold'?range(m):stance==='mobile'?-range(m):0;
   const buff=learned.find(m=>m.kind==='buff'&&ready(s,m,now));
   const canBuff=buff&&!Object.values(s.team[s.slot].buffs).some(b=>b.until>now);
   if(stance==='guard'&&s.hp<=40&&canBuff)return {type:'cast',slot:buff.slot};
   // Rank legal offensive casts by the existing combat type chart.
   // Do not change damage, RNG, cooldowns or the shared simulation.
   const effectiveness=m=>priority(m)===0&&m.move?.type?root.BBTKBalance.effectiveness(m.move.type,catalog[t.key]):1;
   // Only use public roster and confirmed frame data. A substantial
   // matchup improvement is required to avoid repeated tactical swaps.
   const bestType=list=>Math.max(0,...list.filter(m=>priority(m)===0).map(effectiveness));
   const current=bestType(offense);
   if(team&&t.hp>0&&!s.timeline&&!s.form&&!offense.some(m=>m.kind==='transform')&&now>=s.nextAt&&now>=s.swapAt&&now>=s.castAt){
    const options=alive.filter(m=>m.hp>=35&&catalog[team[m.i]?.key]).map(m=>{
     const p=profile(catalog[team[m.i].key]);
     const available=kit[m.i].active.map(k=>({...k,move:p.active[k.slot]})).filter(attackable);
     return {...m,score:bestType(available)};
    }).sort((a,b)=>b.score-a.score||b.hp-a.hp||a.i-b.i);
    const next=options[0];
    if(next&&next.score>=1&&next.score>=Math.max(current*2,1)&&next.score>current)return {type:'switch',slot:next.i};
   }
   const cast=offense.filter(m=>ready(s,m,now)&&valid(s,m)&&effectiveness(m)>0).sort((a,b)=>priority(a)-priority(b)||effectiveness(b)-effectiveness(a)||preference(a)-preference(b)||a.slot-b.slot)[0];
   if(cast)return {type:'cast',slot:cast.slot};
   if(canBuff)return {type:'cast',slot:buff.slot};
   const viable=offense.filter(m=>effectiveness(m)>0);
   // During cooldown, ranged fighters may take one legal retreat step.
   // Keep an effective attack in range and never retreat while rooted.
   if(now>=s.nextAt&&!s.timeline&&!(statuses.root?.until>now)&&stance!=='bold'){
    const ranged=viable.filter(m=>priority(m)===0&&range(m)>=3&&valid(s,m));
    const distance=W.distance(point(s),point(t));
    const desired=stance==='mobile'?3:2;
    if(ranged.length&&distance<desired){
     const grid=root.BBTKLANDirectCombat.arenaRowsWithWalls(rows,frame.clones||[]);
     const retreat=pathTo(grid,s,t,p=>W.distance(point(p),point(t))>distance&&ranged.some(m=>valid(p,m)));
     if(retreat){
      const next={x:s.x+retreat.dx,y:s.y+retreat.dy};
      if(W.distance(point(next),point(t))>distance&&ranged.some(m=>valid(next,m)))return retreat;
     }
    }
   }
   if(statuses.root?.until>now||now<s.nextAt||!viable.length||viable.some(m=>valid(s,m)))return null;
   return pathTo(root.BBTKLANDirectCombat.arenaRowsWithWalls(rows,frame.clones||[]),s,t,p=>viable.some(m=>valid(p,m)));
  }
  return Object.freeze({choose});
 }
 root.BBTKOfflineTrainer=Object.freeze({create,pathTo,style});
 if(typeof module!=='undefined')module.exports=root.BBTKOfflineTrainer;
})(typeof globalThis!=='undefined'?globalThis:this);
