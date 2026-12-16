/* Source-backed visuals for the shared arena. Presentation only.
 * Immediate casts and confirmed fixed target-sequence impacts have separate
 * adapters; unsupported timed areas, special mechanisms and unreviewed
 * passive dispatch are never guessed. */
(function(root){
 'use strict';
 function plan(move,caster,target){
  if(!move)return null;
  const C=root.BBTKLANDirectCombat,B=root.BBTKBalance,s=B.sourceSpec(move);
  if(C.bodySlamSpec(move))return {kind:'body-slam',magic:[{id:154,x:target.x,y:target.y,z:target.z,delay:0}],projectiles:[]};
  if(C.selfDestructionSpec(move))return {kind:'selfdestruction',magic:B.sourceAreaCells(move,caster,target).map(p=>({id:165,...p,delay:0})),projectiles:[]};
  const dynamic=C.specialCombatSpec(move);
  if(dynamic)return {kind:'dynamic-special',magic:dynamic.art.map(id=>({id,x:caster.x,y:caster.y,z:caster.z,delay:0})),projectiles:dynamic.special==='teamslice'?[{id:18,from:{...caster},to:{...target},delay:0},{id:18,from:{...target},to:{...caster},delay:300}]:[]};
  if(!s||s.timed||s.sequence||s.special||s.projectiles?.length&&!C.parsedPrioritySpec(move))return null;
  const buff=C.buffSpec(move),heal=C.healSpec(move),cleanse=C.supportUtilitySpec(move),direct=C.reviewed(move),status=C.statusSpec(move),extra=C.extraEffect(move),area=extra?.kind==='area-damage',areaStatus=extra?.kind==='area-status';
  if(!buff&&!heal&&!cleanse&&!direct&&!status&&!area&&!areaStatus&&extra?.kind!=='damage')return null;
  const from={...caster,dir:B.facingFor(caster,target)},to=buff||heal||cleanse||areaStatus?from:target;
  const magic=(B.sourceVisualPlan(move,from,to)??[]).filter(e=>Number.isInteger(e.id)&&e.delay===0);
  if((buff||cleanse)&&Number.isInteger(s.supportAreaEffect))for(const [dx,dy]of root.BBTKContent.areaOffsets(B.movingMatrices.area_3x3,false,0,64))magic.push({id:s.supportAreaEffect,x:from.x+dx,y:from.y+dy,z:from.z,delay:0});

  // Creature impact is separate from the original launch art.
  if(area&&Number.isInteger(s.area?.impact)&&s.area.impact!==s.area.effect&&B.sourceAreaCells(move,from,target)?.some(p=>p.x===target.x&&p.y===target.y&&p.z===target.z))magic.push({id:s.area.impact,x:target.x,y:target.y,z:target.z,delay:0});
  const projectiles=Number.isInteger(s.projectile)&&s.projectileReviewed===true&&!buff&&!C.pluckSludgeSparkSpec(move)?.skySludge?[{id:s.projectile,from:{x:from.x,y:from.y,z:from.z},to:{x:to.x,y:to.y,z:to.z}}]:[];
  if(extra?.parsedTarget&&s.projectileReviewed===true)for(const p of s.projectiles)projectiles.push({id:p.id,from:{x:from.x,y:from.y,z:from.z},to:{x:to.x,y:to.y,z:to.z}});
  return {kind:heal?'heal':buff?'buff':cleanse?'cleanse':status?'status':area?'area-damage':areaStatus?'area-status':'damage',magic,projectiles};
 }

 // Same fixed target sequences already approved by the shared combat engine.
 // Source-parity.js distinguishes ordinary per-hit projectiles from the
 // two-leg sky route. Do not turn a source flash into an impact.
 const directShots=new Set(['magicalleaf','iciclespear','swift','razorleaf','bubblebeam','bonemerang','extremespeed','psypulse','triattack']);
 const launchShots=new Set(['psychiccut','meteormash']);
 const skyShots=new Set(['thunderbolt','rockslide']);
 function sequencePlan(move,caster,target,count=undefined){
  if(!move)return null;
  const C=root.BBTKLANDirectCombat,B=root.BBTKBalance,s=B.sourceSpec(move);
  if(C.extraEffect(move)?.kind!=='sequence')return null;
  const grapple=C.grappleSpec(move);
  if(grapple){const n=count??grapple.max;if(!Number.isInteger(n)||n<grapple.min||n>grapple.max)return null;return {hits:B.sourceTargetPlan(move,caster,target,n),flashes:[],projectile:null,sky:false,grapple:grapple.grapple};}
  const multi=C.multiHitSpec(move);
  if(multi){const p=C.multiHitEvents(move,caster,target,count??5);return p?{hits:p.filter(e=>e.kind==='hit'),flashes:p.filter(e=>e.kind==='flash'),projectile:multi.multi==='bone'?5:12,sky:false,multi:multi.multi}:null;}
  if(!s?.sequence)return null;
  const name=root.BBTKCombat.norm(move.move),jump=!!C.hiJumpSpec(move),dash=!!(C.jumpKickSpec(move)||C.extremeSpeedSpec(move)),p=B.sourceTargetPlan(move,caster,target);
  if(!p?.length||p.some(e=>!['hit','flash',...(dash?['dash']:[])].includes(e.kind)||e.kind==='flash'&&!['caster','target',...(name==='focuspunch'?['hit']:[])].includes(e.anchor)))return null;
  if(s.projectile!==undefined&&(!Number.isInteger(s.projectile)||!s.projectileReviewed||!directShots.has(name)&&!skyShots.has(name)&&!launchShots.has(name)&&!jump))return null;
  return {hits:p.filter(e=>e.kind==='hit'),flashes:p.filter(e=>e.kind==='flash'&&Number.isInteger(e.effect)),projectile:s.projectile??null,sky:skyShots.has(name),launchShot:launchShots.has(name),...(jump?{hiJump:true}:{})};
 }
 function createSequenceFX(){
  const roles=['host','guest'],other=r=>r==='host'?'guest':'host',position=a=>({x:a.x,y:a.y,z:0});
  let digest=null,lastTick=-1,active={};
  function reset(){digest=null;lastTick=-1;active={};}
  function update(f,results,moveFor,passiveMoveFor=()=>null){
   if(digest!==f.digest||f.tick<lastTick){reset();digest=f.digest;}
   const output={magic:[],projectiles:[]};
   if(f.tick===lastTick)return output;
   lastTick=f.tick;
   const matched=new Set();
   function consume(role,record){
    if(!record)return;
    const a=f[role],b=f[other(role)];
    if(a.member!==record.member||b.member!==record.target)return;
    for(const r of results){
     if(matched.has(r)||r.role!==role||r.type!=='impact'||r.moveIndex!==record.index||r.target!==record.target||record.next>=record.plan.hits.length)continue;
     matched.add(r);const pulse=record.plan.hits[record.next++];
     // Even an evaded impact consumes its ordinal. Never predict a hit.
     if(!r.accepted)continue;
     const from=position(a),to=position(b);
     record.hitPoint=to;
     if(Number.isInteger(pulse.effect))output.magic.push({id:pulse.effect,...to,delay:0});
     if(Number.isInteger(record.plan.projectile)&&!record.plan.launchShot&&!(record.plan.multi==='fury'&&pulse.delay===0)){
      const id=record.plan.projectile;
      if(record.plan.hiJump){
       const shot=r.jumpShot;if(shot?.id===21&&shot.delay===0&&shot.from?.z===0&&Number.isInteger(shot.from.x)&&Number.isInteger(shot.from.y)&&shot.to?.x===to.x&&shot.to?.y===to.y&&shot.to?.z===0)output.projectiles.push(shot);
      }else if(record.plan.sky){
       const sky={x:to.x-10,y:to.y-10,z:0};
       output.projectiles.push({id,from,to:sky,delay:0},{id,from:sky,to,delay:200,owner:{role,member:a.member,target:b.member}});
      }else output.projectiles.push({id,from,to,delay:0});
     }
    }
   }
   // The engine resolves older timelines before new casts, even when the
   // result array lists a newly submitted intent first. Consume old impacts
   // before installing a new sequence. A same-skill recast is cooldown-gated.
   for(const role of roles){
    const old=active[role],a=f[role],b=f[other(role)];
    if(old&&(a.member!==old.member||b.member!==old.target))delete active[role];
    consume(role,active[role]);
    const cast=results.find(r=>r.role===role&&['cast','passive'].includes(r.type)&&r.accepted);
    if(cast){
     const move=(cast.type==='passive'?passiveMoveFor:moveFor)(a.key,cast.moveIndex),C=root.BBTKLANDirectCombat,multi=C.multiHitSpec(move),grapple=C.grappleSpec(move),p=sequencePlan(move,position(a),position(b),grapple?cast.grappleCount:multi?cast.multiCount:undefined);
     delete active[role];
     if(p&&cast.target===b.member&&(!grapple||Number.isInteger(cast.grappleCount)&&cast.grappleCount>=grapple.min&&cast.grappleCount<=grapple.max)&&(!multi||Number.isInteger(cast.multiCount)&&cast.multiCount>=2&&cast.multiCount<=5)&&(!p.hiJump||Number.isInteger(cast.jumpCount)&&cast.jumpCount>=2&&cast.jumpCount<=4)){
      if(p.hiJump)p.hits=p.hits.slice(0,cast.jumpCount);
      const record={member:a.member,target:b.member,index:cast.moveIndex,plan:p,born:f.clockMs,next:0,flash:0};
      active[role]=record;if(p.launchShot&&Number.isInteger(p.projectile))output.projectiles.push({id:p.projectile,from:position(a),to:position(b),delay:0});consume(role,record);
     }
    }
    const record=active[role];if(!record)continue;
    // Flashes retain launch coordinates and are not tied to target HP loss.
    // Stop future phases after a caster KO, switch or replacement cast.
    if(a.hp>0)while(record.flash<record.plan.flashes.length&&record.born+record.plan.flashes[record.flash].delay<=f.clockMs){
     const p=record.plan.flashes[record.flash++],pos=p.anchor==='hit'?record.hitPoint:p;if(pos)output.magic.push({id:p.effect,x:pos.x,y:pos.y,z:pos.z,delay:0});
    }
    if(a.hp<=0||b.hp<=0&&record.next<record.plan.hits.length||record.next===record.plan.hits.length&&record.flash===record.plan.flashes.length)delete active[role];
   }
   return output;
  }
  return Object.freeze({update,reset});
 }

 // Follow only confirmed buff banks, never UI wall time or a guessed proc.
 // Initial active art comes from plan(); this tracker supplies initial
 // passive art, source repeat pulses, and accepted area-status helper art.
 function createSupportFX(){
  const roles=['host','guest'],other=r=>r==='host'?'guest':'host';
  const pos=a=>({x:a.x,y:a.y,z:0});
  let digest=null,lastTick=-1,repeat={host:new Map(),guest:new Map()};
  function reset(){digest=null;lastTick=-1;repeat={host:new Map(),guest:new Map()};}
  function update(f,results,moveFor,passiveMoveFor=()=>null){
   if(digest!==f.digest||f.tick<lastTick){reset();digest=f.digest;}
   const out={magic:[],projectiles:[]};if(f.tick===lastTick)return out;
   lastTick=f.tick;const now=f.clockMs,C=root.BBTKLANDirectCombat,B=root.BBTKBalance;
   for(const r of results){
    if(!r.accepted||r.reason!=='ok'||!roles.includes(r.role)||!['cast','passive'].includes(r.type))continue;
    const role=r.role,a=f[role],b=f[other(role)],passive=r.type==='passive';
    const m=(passive?passiveMoveFor:moveFor)(a.key,r.moveIndex);if(!m)continue;
    const spec=B.sourceSpec(m),buff=C.buffSpec(m);
    if(C.specialCombatSpec(m)?.special==='followme'&&a.hp>0&&r.target===a.member){
     const bank=a.team[a.slot]?.buffs||{};if(bank.followVisual?.until===now+4000)repeat[role].set(192,{member:a.member,kinds:['followVisual'],next:now+1000,until:now+4000});
    }else if(C.specialCombatSpec(m)?.special==='charm'&&a.hp>0&&r.target===a.member){
     const bank=a.team[a.slot]?.buffs||{},kinds=['attack','defense'].filter(k=>bank[k]?.until===now+10000&&bank[k].value===.30);
     if(kinds.length)repeat[role].set(149,{member:a.member,kinds,next:now+1000,until:now+10000});
    }else if(buff&&a.hp>0&&r.target===a.member){
     const bank=a.team[a.slot]?.buffs||{},kinds=Object.keys(buff.values);
     if(!kinds.some(k=>bank[k]?.until===now+buff.ms&&bank[k].value===buff.values[k]))continue;
     if(passive){const p=plan(m,pos(a),pos(b));if(p?.kind==='buff')out.magic.push(...p.magic);}
     if(spec.supportRepeat&&Number.isInteger(spec.caster))repeat[role].set(spec.caster,{member:a.member,kinds,next:now+1000,until:now+buff.ms});
    }else if(r.target===b.member&&b.hp>0&&['area-status','area-damage'].includes(C.extraEffect(m)?.kind)){
     // Match the status actually applied on this tick; immunity/KO/failed
     // application cannot create the victim helper effect.
     const states=b.team[b.slot]?.statuses||{},helper=spec.hitStatuses?.[0]??spec.hitStatus;
     if(helper&&Number.isInteger(helper.effect)&&helper.effect!==spec.area?.impact&&states[helper.kind]?.until===now+helper.seconds*1000)out.magic.push({id:helper.effect,...pos(b),delay:0});
    }
   }
   for(const role of roles){
    const a=f[role],bank=a.team[a.slot]?.buffs||{},sleep=a.team[a.slot]?.statuses?.sleep;
    if(a.hp>0&&sleep?.rest&&sleep.until>now&&now>sleep.rest.born&&(now-sleep.rest.born)%1000===0)out.magic.push({id:146,...pos(a),delay:0});
    for(const [id,v]of repeat[role]){
     if(a.hp<=0||a.member!==v.member||v.until<=now||!v.kinds.some(k=>bank[k]?.until>now)){repeat[role].delete(id);continue;}
     if(v.next<=now){out.magic.push({id,...pos(a),delay:0});v.next=now+1000;}
    }
   }
   return out;
  }
  return Object.freeze({update,reset});
 }

 // Storm decoration is replayed from an accepted cast on confirmed
 // simulation time. This local schedule contains no authority over damage.
 // The source launch coordinates and source projectile namespace are retained.
 function createStormFX(rows,metronomeMatrices=null){
  const roles=['host','guest'],other=r=>r==='host'?'guest':'host',W=root.BBTKCore.World.prototype,positionFor=a=>({x:a.x,y:a.y,z:0});
  const los={tileAt:(x,y)=>rows[y]?.[x]===undefined?null:{solid:rows[y][x]!=='.'}};
  let digest=null,lastTick=-1,active={};
  function reset(){digest=null;lastTick=-1;active={};}
  function update(f,results,moveFor,passiveMoveFor=()=>null){
   if(digest!==f.digest||f.tick<lastTick){reset();digest=f.digest;}
   const out={magic:[],projectiles:[]};if(f.tick===lastTick)return out;
   lastTick=f.tick;const now=f.clockMs,C=root.BBTKLANDirectCombat;
   for(const role of roles){
    const a=f[role],b=f[other(role)],old=active[role],valid=r=>a.hp>0&&b.hp>0&&a.member===r.member&&b.member===r.target;
    if(old&&!valid(old))delete active[role];
    const cast=results.find(r=>['cast','passive'].includes(r.type)&&r.role===role&&r.accepted);
    if(cast){
     delete active[role];
     const s=cast.storm,move=(cast.type==='passive'?passiveMoveFor:moveFor)(a.key,cast.moveIndex);
     if(s&&s.born===now&&cast.target===b.member&&a.hp>0&&b.hp>0&&s.origin.x===a.x&&s.origin.y===a.y&&s.origin.z===0){
      const art=C.stormArtSchedule(move,s.origin,s.tier,f.digest,a.member,cast.moveIndex,s.born);
      if(art){
       const events=[];
       for(const p of art){
        if(rows[p.y]?.[p.x]!=='.'||!W.lineOfSight.call(los,s.origin,p))continue;
        const to={x:p.x,y:p.y,z:p.z};
        events.push({at:s.born+p.launchDelay,shot:{id:p.projectile,from:{x:p.x-10,y:p.y-10,z:p.z},to,delay:0,storm:true,owner:{role,member:a.member,target:b.member}}},{at:s.born+p.delay,magic:{id:p.effect,...to,delay:0}});
       }
       events.sort((x,y)=>x.at-y.at);active[role]={member:a.member,target:b.member,events,next:0};
      }
     }else if(C.compositeSpec(move)&&cast.composite&&cast.target===b.member&&a.hp>0&&b.hp>0){
      const q=cast.composite,origin=q.origin,owner={role,member:a.member,target:b.member},events=[];
      if(q.born===now&&origin?.x===a.x&&origin?.y===a.y&&origin?.z===0&&Number.isInteger(q.dir)&&q.dir>=0&&q.dir<=3){
       for(const p of C.compositeSchedule(move,origin,q.dir,f.digest,a.member,cast.moveIndex,q.born)||[]){
        if(rows[p.cell.y]?.[p.cell.x]!=='.'||!W.lineOfSight.call(los,origin,p.cell))continue;
        if(Number.isInteger(p.shot))events.push({at:now+p.delay,shot:{id:p.shot,from:{...origin},to:p.cell,delay:0,storm:true,owner}});
        if(Number.isInteger(p.art))events.push({at:now+p.delay,magic:{id:p.art,...p.cell,delay:0}});
       }
       if(events.length)active[role]={member:a.member,target:b.member,events:events.sort((x,y)=>x.at-y.at),next:0};
      }
     }else if(C.snapshotAreaSpec(move)&&cast.snapshotArea&&cast.target===b.member&&a.hp>0&&b.hp>0){
      const q=cast.snapshotArea,origin=q.origin;
      if(q.born===now&&origin?.x===a.x&&origin?.y===a.y&&origin?.z===0){
       const plan=C.snapshotArtSchedule(move,origin,f.digest,a.member,cast.moveIndex,q.born),owner={role,member:a.member,target:b.member};
       const events=(plan||[]).filter(p=>rows[p.cell.y]?.[p.cell.x]==='.'&&W.lineOfSight.call(los,origin,p.cell)).map(p=>p.magic?{at:now+p.delay,magic:p.magic}:{at:now+p.delay,shot:{...p.shot,storm:true,owner}});
       if(events.length)active[role]={member:a.member,target:b.member,events,next:0};
      }
     }else if(C.shootSpec(move)&&cast.shoot&&cast.target===b.member&&a.hp>0&&b.hp>0){
      const q=cast.shoot,rule=C.shootSpec(move),origin=q.origin;
      if(q.born===now&&origin?.x===a.x&&origin?.y===a.y&&origin?.z===0&&Number.isInteger(q.dir)&&q.dir>=0&&q.dir<=3){
       const plan=C.shootSchedule(move,origin,q.dir,f.digest,a.member,cast.moveIndex,q.born),events=[];
       if(Number.isInteger(rule.caster))events.push({at:now,magic:{id:rule.caster,...origin,delay:0}});
       for(const p of plan||[]){
        if(rows[p.y]?.[p.x]!=='.'||!W.lineOfSight.call(los,origin,p))continue;
        const to={x:p.x,y:p.y,z:p.z},owner={role,member:a.member,target:b.member};
        for(const [delay,shot,art]of [[p.first,p.shot1,p.art1],[p.second,p.shot2,p.art2]]){
         if(delay===null)continue;
         if(shot&&Number.isInteger(rule.projectile))events.push({at:now+delay,shot:{id:rule.projectile,from:{...origin},to,delay:0,storm:true,owner}});
         if(art&&Number.isInteger(rule.art))events.push({at:now+delay,magic:{id:rule.art,...to,delay:0}});
        }
       }
       events.sort((x,y)=>x.at-y.at);if(events.length)active[role]={member:a.member,target:b.member,events,next:0};
      }
     }else if(C.pluckSludgeSparkSpec(move)?.skySludge&&cast.target===b.member&&a.hp>0&&b.hp>0){
      const from=positionFor(a),to=positionFor(b),sky={x:to.x-10,y:to.y-10,z:to.z},owner={role,member:a.member,target:b.member};
      active[role]={member:a.member,target:b.member,next:0,events:[{at:now,shot:{id:4,from,to:sky,delay:0,storm:true,owner}},{at:now+200,shot:{id:4,from:sky,to,delay:0,storm:true,owner}}]};
     }else if(C.twisterSpec(move)&&cast.target===b.member&&a.hp>0&&b.hp>0){
      const origin=positionFor(a),target=positionFor(b),shots=C.twisterShots(move,origin,target);
      const events=(shots||[]).filter(p=>rows[p.to.y]?.[p.to.x]==='.'&&W.lineOfSight.call(los,origin,p.to)).map(p=>({at:now+p.delay,shot:{...p,delay:0,storm:true,owner:{role,member:a.member,target:b.member}}}));
      if(events.length)active[role]={member:a.member,target:b.member,events,next:0};
     }
    }
    const metronome=results.find(r=>r.role===role&&r.type==='area-phase'&&r.accepted&&r.metronomeLaunch&&r.target===b.member);
    if(metronome&&a.hp>0&&b.hp>0){
     const q=metronome.metronomeLaunch,origin=q.origin,move=moveFor(a.key,metronome.moveIndex),selection=C.metronomeSelection(move,f.digest,a.member,q.castAt,metronomeMatrices),owner={role,member:a.member,target:b.member};
     if(q.born===now&&q.castAt+200===now&&origin?.x===a.x&&origin?.y===a.y&&origin?.z===0&&selection?.branch===q.branch){
      const schedule=C.metronomeSchedule(selection.plan,origin,q.dir,f.digest,a.member,metronome.moveIndex,q.born),field=C.arenaRowsWithWalls(rows,f.walls||[]),metronomeLOS={tileAt:(x,y)=>field[y]?.[x]===undefined?null:{solid:field[y][x]!=='.'}};
      const events=(schedule?.art||[]).filter(p=>field[p.cell.y]?.[p.cell.x]==='.'&&W.lineOfSight.call(metronomeLOS,origin,p.cell)).map(p=>p.magic?{at:now+p.delay,magic:p.magic}:{at:now+p.delay,shot:{...p.shot,storm:true,owner}});
      if(events.length)active[role]={member:a.member,target:b.member,events,next:0};
     }
    }
    const rain=results.find(r=>r.role===role&&r.type==='area-phase'&&r.accepted&&r.rainPulse&&r.target===b.member);
    if(rain&&a.hp>0&&b.hp>0){
     const q=rain.rainPulse,origin=q.origin,move=moveFor(a.key,rain.moveIndex),owner={role,member:a.member,target:b.member},events=[];
     if(origin?.x===a.x&&origin?.y===a.y&&origin?.z===0&&q.born+q.ordinal*800===now)for(const p of C.rainArtSchedule(move,origin,f.digest,a.member,rain.moveIndex,q.born,q.ordinal)||[]){
      if(rows[p.cell.y]?.[p.cell.x]!=='.'||!W.lineOfSight.call(los,origin,p.cell))continue;
      events.push({at:now+p.shotAt,shot:{id:1,from:{x:p.cell.x-10,y:p.cell.y-10,z:0},to:p.cell,delay:0,storm:true,owner}},{at:now+p.artAt,magic:{id:166,...p.cell,delay:0}});
     }
     if(events.length){const prior=active[role];active[role]={member:a.member,target:b.member,events:[...(prior?prior.events.slice(prior.next):[]),...events].sort((x,y)=>x.at-y.at),next:0};}
    }
    const r=active[role];if(!r||!valid(r))continue;
    while(r.next<r.events.length&&r.events[r.next].at<=now){const p=r.events[r.next++];if(p.magic)out.magic.push(p.magic);else out.projectiles.push(p.shot);}
    if(r.next>=r.events.length)delete active[role];
   }
   return out;
  }
  return Object.freeze({update,reset});
 }

 // Fixed sweeps and live-facing charged phase art are emitted by the deterministic engine and verified on both
 // peers before the UI sees it. Rendering never schedules a damage event.
 function confirmedAreaFX(results,frame){
  const magic=[],projectiles=[];
  for(const r of results)if(['area-phase','cast','passive','impact'].includes(r.type)&&r.accepted&&['host','guest'].includes(r.role)&&Array.isArray(r.magic)&&r.magic.length<=40)
   for(const e of r.magic)if(Number.isInteger(e.id)&&Number.isInteger(e.x)&&Number.isInteger(e.y)&&e.z===0&&e.delay===0)magic.push(e);
  if(frame)for(const r of results){
   const p=r.teamSlice,a=frame[r.role],b=frame[r.role==='host'?'guest':'host'];
   if(r.type!=='cast'||!r.accepted||!p||!a||!b||r.target!==b.member||p.from?.z!==0||p.to?.z!==0||![p.from.x,p.from.y,p.to.x,p.to.y].every(Number.isInteger))continue;
   const owner={role:r.role,member:a.member,target:b.member};projectiles.push({id:18,from:p.from,to:p.to,delay:0,owner},{id:18,from:p.to,to:p.from,delay:300,owner});
  }
  return {magic,projectiles};
 }
 root.BBTKArenaSourceFX=Object.freeze({plan,sequencePlan,createSequenceFX,createSupportFX,createStormFX,confirmedAreaFX});
 if(typeof module!=='undefined')module.exports=root.BBTKArenaSourceFX;
})(typeof globalThis!=='undefined'?globalThis:this);
