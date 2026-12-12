/* Bounded ARPG balance for six active skills. Original moves/effects remain traceable. */
(function(root){
 const W=root.BBTKCore.World,norm=root.BBTKCombat.norm,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const chart={normal:{rock:.5,steel:.5,ghost:0},fire:{fire:.5,water:.5,rock:.5,dragon:.5,grass:2,ice:2,bug:2,steel:2},water:{fire:2,ground:2,rock:2,water:.5,grass:.5,dragon:.5},grass:{water:2,ground:2,rock:2,fire:.5,grass:.5,poison:.5,flying:.5,bug:.5,dragon:.5,steel:.5},electric:{water:2,flying:2,electric:.5,grass:.5,dragon:.5,ground:0},ice:{grass:2,ground:2,flying:2,dragon:2,fire:.5,water:.5,ice:.5,steel:.5},fighting:{normal:2,ice:2,rock:2,dark:2,steel:2,poison:.5,flying:.5,psychic:.5,bug:.5,ghost:0},poison:{grass:2,poison:.5,ground:.5,rock:.5,ghost:.5,steel:0},ground:{fire:2,electric:2,poison:2,rock:2,steel:2,grass:.5,bug:.5,flying:0},flying:{grass:2,fighting:2,bug:2,electric:.5,rock:.5,steel:.5},psychic:{fighting:2,poison:2,psychic:.5,steel:.5,dark:0},bug:{grass:2,psychic:2,dark:2,fire:.5,fighting:.5,poison:.5,flying:.5,ghost:.5,steel:.5},rock:{fire:2,ice:2,flying:2,bug:2,fighting:.5,ground:.5,steel:.5},ghost:{psychic:2,ghost:2,dark:.5,normal:0},dragon:{dragon:2,steel:.5},dark:{psychic:2,ghost:2,fighting:.5,dark:.5,steel:.5},steel:{ice:2,rock:2,fire:.5,water:.5,electric:.5,steel:.5}};
 function effectiveness(type,s){return [s.type1,s.type2].filter(t=>t&&t!=='none').reduce((n,t)=>n*(chart[type]?.[t]??1),1);}
 function recipe(move){
  const n=norm(move.move),calls=(move.originalRule?.mechanics||[]).join(' '),control=move.kind==='control';let status=null;
  if(n==='wakeupslap')status=null;else if(/sleep|hypnosis|sing$|darkvoid|lovelykiss/.test(n)||/doSleep/.test(calls))status='sleep';else if(/freeze|blizzard|icebeam|icepunch/.test(n)||/doFreeze/.test(calls))status='freeze';else if(n==='stunspore')status='slow';else if(/thunderwave|glare|nuzzle/.test(n))status='paralyze';else if(/poison|toxic/.test(n)||/doPoison/.test(calls))status='poison';else if(/confus|supersonic/.test(n)||/doConfusion/.test(calls))status='confusion';else if(/taunt|silence/.test(n)||/doSilence/.test(calls))status='silence';else if(/leechseed/.test(n))status='seed';else if(/wrap|bind|stringshot/.test(n))status='root';else if(/leer|screech/.test(n))status='exposed';else if(/growl|charm/.test(n))status='weaken';else if(/smokescreen|sandattack/.test(n))status='blind';else if(/roar|whirlwind|scare/.test(n)||/doScare/.test(calls))status='fear';else if(/doFire/.test(calls)||/flame|ember|firepunch/.test(n))status='burn';
  const source=move.originalRule?.sourcePower?.filter(n=>Number.isFinite(n)&&n>0)||[],power=source.length?source.reduce((a,b)=>a+b,0)/source.length:6+Math.min(12,(move.cd||10)*.18);
  return {status,chance:control?1:status==='freeze'? .15 : .25,power:clamp(power,4,18),drain:/drain|leechlife|absorb/.test(n),recoil:/takedown|doubleedge|volttackle|submission/.test(n),selfDestruct:/selfdestruct|explosion/.test(n),aoe:move.target===false&&move.kind!=='support'};
 }
 const profile=root.BBTKCombat.profile;
 function balancedMove(m){const reviewed=sourceSpec(m),kind=reviewed?.forceKind||(reviewed?.supportBuffs?'support':m.kind);const move={...m,kind};return {...move,cd:Math.round(clamp((m.cd||12)*.55,kind==='control'?12:kind==='support'?15:5,kind==='support'?28:26)),balance:recipe(move)};}
 function balancedProfile(species){const result=profile(species);if(!species.moves.some(m=>m.originalRule))return result;return {...result,active:result.active.map(balancedMove)};}
 W.prototype.reviewedOwnedMove=function(move){return balancedMove(move);};
 root.BBTKCombat.profile=balancedProfile;W.prototype.combatProfile=function(){return balancedProfile(this.form());};
 W.prototype.incomingDamage=function(amount,special=false,type='normal',attacker=null){amount*=(root.BBTKNature?.multiplier(attacker,special?'spatk':'atk')??1)*(1+(this.wildBuffValue?.(attacker,'attack')||0))*(1+(this.wildShinyPower?.(attacker)||0)/100);const species=this.form(),rawDef=special?species.spdef||species.def:species.def,def=(this.dittoCombatStat?.(special?'spdef':'def',rawDef)??rawDef)*(root.BBTKNature?.multiplier(this.team[this.active],special?'spdef':'def')??1),hp=this.dittoCombatStat?.('hp',species.hp||45)??(species.hp||45),rawMult=effectiveness(type,species),mult=rawMult===0&&this.wildBuffValue?.(attacker,'immuneBreak')>0?1:rawMult;if(mult===0)return 0;const bulk=clamp(85/(55+hp)*100/(70+(def||40)*(1+(this.sourceTraitValue?.('bonus_def')||0)/100))/(1+(this.sourceTraitValue?.('bonus_hp')||0)/100),.35,1.4),guard=Math.min(.55,Math.min(.30,this.passiveStats().guard+(this.guardUntil>this.clock&&this.guardMember===this.active? .20 : 0))+(this.sourceBuffValue('defense')||0));const base=clamp(Math.round(amount*bulk*Math.min(3,mult)*(1-guard)/(1+(this.team[this.active].boost||0)*.002)),2,20),environment=this.data.content?(root.BBTKWeather?.battleFactor(this,type,attacker,this.pet)??1):1;return Math.round(base*environment);};
 W.prototype.actorStatuses=function(actor){return actor===this.pet?(this.team[this.active].statuses||(this.team[this.active].statuses={})):actor.statuses||(actor.statuses={});};
 W.prototype.statusBlocked=function(actor,action='act'){const statuses=this.actorStatuses(actor);return ['sleep','freeze','paralyze','fear',...(action==='move'?['root']:['silence'])].some(k=>statuses[k]?.remaining>0);};
 W.prototype.applyStatus=function(actor,status,duration=3000){if(!actor?.alive&&actor!==this.pet)return false;if(actor===this.pet&&this.sourceBuffValue('invisible'))return false;const s=actor===this.pet?this.form():this.catalog[actor.name];if(status==='poison'&&[s.type1,s.type2].some(t=>['poison','steel'].includes(t))||status==='burn'&&s.type1==='fire'||status==='freeze'&&s.type1==='ice')return false;const statuses=this.actorStatuses(actor);if((actor.statusImmuneUntil||0)>this.clock&&['sleep','freeze','paralyze'].includes(status))return false;statuses[status]={remaining:duration,tick:1000};actor.statusImmuneUntil=this.clock+duration+5000;return true;};
 // Reviewed against packed actions/scripts/moves.lua, not the sorted candidate list.
 // Projectile IDs belong to a DIFFERENT DAT category; never use them as magic IDs.
 // This first pass ports visual placement and the verified single-target scope.
 // Area damage/timing and projectile sprite import are still separate work.
 // Source-reviewed target sequences: hit weights are relative Lua base values,
 // NOT additional damage multipliers. Visual-only events never damage.
 const hit=(delay,effect,weight)=>({delay,effect,weight,kind:'hit'});
 const flash=(delay,effect,anchor='target',dx=0,dy=0)=>({delay,effect,anchor,dx,dy,kind:'flash'});
 const sequence=(events,extra={})=>({single:true,sequence:events,...extra});
 // Fixed launch-origin area patterns reviewed against literal source loops.
 // areaEffect hits every cell; impact is the separate elemental helper on a
 // creature only; flash is visual-only and may have a source anchor offset.
 const line=(count,interval,areaEffect=null,flash=null,extra={})=>({timed:{pattern:'line',count,interval,areaEffect,flash,...extra}});
 const ring=(interval,areaEffect,helpers=[])=>({timed:{pattern:'ring',interval,areaEffect},helpers});
 const rays=(count,diagonals,interval,areaEffect)=>({timed:{pattern:'rays',count,diagonals,interval,areaEffect}});
 // Exact reviewed literal matrices from moves.lua's preamble. Larger masks
 // (48/44 cells) are allowed only for this explicit reviewed table, not for
 // the automatic straight-line recognizer. 2=center; 1/3=affected cells.
 const movingMatrices=Object.freeze({
  area_1_dir:[[1,1,1],[0,2,0]],
  area_1x1:[[1,1,1],[1,2,1],[1,1,1]],
  area_M:[[0,1,1,1,0],[1,1,0,1,1],[1,0,2,0,1],[1,1,0,1,1],[0,1,1,1,0]],
  area_MM:[[0,1,0,0,0,0,0,0,0,1,0],[1,1,0,0,1,1,1,0,0,1,1],[0,0,0,1,1,1,1,1,0,0,0],[0,0,1,1,0,0,0,1,1,0,0],[0,1,1,0,0,0,0,0,1,1,0],[0,1,1,0,0,2,0,0,1,1,0],[0,1,1,0,0,0,0,0,1,1,0],[0,0,1,1,0,0,0,1,1,0,0],[0,0,0,1,1,1,1,1,0,0,0],[1,1,0,0,1,1,1,0,0,1,1],[0,1,0,0,0,0,0,0,0,1,0]],
  area1:[[1,0,0,0,0,1,0,0,0,0,1],[0,1,0,0,0,1,0,0,0,1,0],[0,0,1,0,0,1,0,0,1,0,0],[0,0,0,1,0,1,0,1,0,0,0],[0,0,0,0,1,1,1,0,0,0,0],[1,1,1,1,1,2,1,1,1,1,1],[0,0,0,0,1,1,1,0,0,0,0],[0,0,0,1,0,1,0,1,0,0,0],[0,0,1,0,0,1,0,0,1,0,0],[0,1,0,0,0,1,0,0,0,1,0],[1,0,0,0,0,1,0,0,0,0,1]],
  area2:[[0,0,1,1,1,0,1,1,1,0,0],[0,0,0,1,1,0,1,1,0,0,0],[0,0,0,0,1,0,1,0,0,0,0],[1,0,0,0,0,0,0,0,0,0,1],[1,1,0,0,0,0,0,0,0,1,1],[0,0,0,0,0,2,0,0,0,0,0],[1,1,0,0,0,0,0,0,0,1,1],[1,0,0,0,0,0,0,0,0,0,1],[0,0,0,0,1,0,1,0,0,0,0],[0,0,0,1,1,0,1,1,0,0,0],[0,0,1,1,1,0,1,1,1,0,0]],
  area3:[[0,1,0,0,1,0,1,0,0,1,0],[1,0,1,0,1,0,1,0,1,0,1],[0,1,0,1,1,0,1,1,0,1,0],[0,0,1,0,1,0,1,0,1,0,0],[0,0,0,1,0,0,0,1,0,0,0],[0,0,0,0,0,2,0,0,0,0,0],[0,0,0,1,0,0,0,1,0,0,0],[0,0,1,0,1,0,1,0,1,0,0],[0,1,0,1,1,0,1,1,0,1,0],[1,0,1,0,1,0,1,0,1,0,1],[0,1,0,0,1,0,1,0,0,1,0]],
  area_N:[[0,1,1,1,0],[1,0,0,0,1],[1,0,2,0,1],[1,0,0,0,1],[0,1,1,1,0]],
  area_NN:[[0,0,1,1,1,0,0],[0,1,0,0,0,1,0],[1,0,0,0,0,0,1],[1,0,0,2,0,0,1],[1,0,0,0,0,0,1],[0,1,0,0,0,1,0],[0,0,1,1,1,0,0]],
  area_NNNN:[[0,0,0,0,1,1,1,0,0,0,0],[0,0,1,1,0,0,0,1,1,0,0],[0,1,1,0,0,0,0,0,1,1,0],[0,1,0,0,0,0,0,0,0,1,0],[1,0,0,0,0,0,0,0,0,0,1],[1,0,0,0,0,2,0,0,0,0,1],[1,0,0,0,0,0,0,0,0,0,1],[0,1,0,0,0,0,0,0,0,1,0],[0,1,1,0,0,0,0,0,1,1,0],[0,0,1,1,0,0,0,1,1,0,0],[0,0,0,0,1,1,1,0,0,0,0]],
  area_NNN:[[0,0,0,1,1,1,0,0,0],[0,0,1,0,0,0,1,0,0],[0,1,0,0,0,0,0,1,0],[1,0,0,0,0,0,0,0,1],[1,0,0,0,2,0,0,0,1],[1,0,0,0,0,0,0,0,1],[0,1,0,0,0,0,0,1,0],[0,0,1,0,0,0,1,0,0],[0,0,0,1,1,1,0,0,0]],
  area_2x2:[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]],
  area_3x3:[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,2,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]]
 });
 const phase=(delay,area,effect,type=null,weight=1,impact=null)=>({delay,matrix:typeof area==='string'?movingMatrices[area]:area,effect,type,weight,impact});
 const moving=(phases,extra={})=>({timed:{pattern:'moving',phases,...extra}});
 const bladeFlash=[[0,1,-1],[0,2,1],[0,1,2],[0,-1,1]];
 const spread1=[[1],[2]],spread2=[[1,1,1],[0,0,0],[0,2,0]],spread3=[[1,0,1,0,1],[0,0,0,0,0],[0,0,0,0,0],[0,0,2,0,0]],spread4=[[1,0,1,0,1],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,2,0,0]];
 // Reviewed ranged Lua matrices and native art anchors. Projectile ids remain metadata.
 const beam6=[[1],[1],[1],[1],[1],[1],[2]],beam5=[[1],[1],[1],[1],[1],[2]],flame3=[[1,1,1],[1,1,1],[1,1,1],[0,2,0]];
 const beam=(a,b,element,impact,helpers=[])=>({directions:[[a,0,-1],[b,6,0],[a,0,6],[b,-1,0]],area:{matrix:beam6,directional:true,effect:null,impact,element},helpers});
 const solarArea=[[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[0,2,0]];
 const solarArt=[
  [[55,1,-1],[53,1,-5],[53,1,-4],[53,1,-3],[53,1,-2],[56,1,-6]],
  [[57,2,1],[54,3,1],[54,4,1],[54,5,1],[54,6,1],[58,7,1]],
  [[59,1,2],[53,1,3],[53,1,4],[53,1,5],[53,1,6],[60,1,7]],
  [[61,-1,1],[54,-6,1],[54,-5,1],[54,-4,1],[54,-3,1],[54,-2,1],[62,-7,1]]
 ];
 const pumpArea=[[0,0,1,0,0,0,1,0,0],[0,1,1,0,0,0,1,1,0],[1,1,1,0,0,0,1,1,1],[0,0,0,0,0,0,0,0,0],[0,0,0,0,2,0,0,0,0],[0,0,0,0,0,0,0,0,0],[1,1,1,0,0,0,1,1,1],[0,1,1,0,0,0,1,1,0],[0,0,1,0,0,0,1,0,0]];
 // Verified target callbacks from the 0.1.17 source audit.
 const repeatedHits=(delays,effect,weight,extra={})=>sequence(delays.map(delay=>hit(delay,effect,weight)),extra);
 function randomTargetEvents(kind,count){
  if(kind==='bone')return Array.from({length:count},(_,i)=>hit(i*300,155,4));
  if(kind==='jump')return Array.from({length:count},(_,i)=>hit(i*300,186,6));
  if(kind==='wrap'||kind==='bind')return Array.from({length:count},(_,i)=>hit((i+1)*800,168,kind==='wrap'?3:4));
  // Lua's five-hit branch tests the undefined 'hit', not 'hits'. Do not
  // invent the missing 350ms visual. Only four-hit casts add the 200ms flash.
  const events=[hit(0,count%2===0?120:121,3),...Array.from({length:count-1},(_,i)=>hit((i+1)*150,null,2))];
  if(count===4)events.push(flash(200,120));
  return events.sort((a,b)=>a.delay-b.delay);
 }
 const variableHits=(kind,max,extra={})=>sequence(randomTargetEvents(kind,max),{randomHits:kind,maxHits:max,...extra});
 const powerGemArea=[[0,1,1,1,1,1,0],[1,0,0,3,0,0,1]];
 // Reviewed area_4x4: 68 hit cells, center 2 is excluded. Only this
 // explicit source mask uses cap72; existing automatic parser remains cap40.
 const stormArea=[[0,0,1,1,1,1,1,0,0],[0,1,1,1,1,1,1,1,0],[1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1],[1,1,1,1,2,1,1,1,1],[1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1],[0,1,1,1,1,1,1,1,0],[0,0,1,1,1,1,1,0,0]];
 const storm=(element,art,impact,projectile,helpers=[])=>({timed:{pattern:'storm',element,art,impact,extraEffects:[art,impact]},projectile,helpers});
 const stormOffsets=()=>root.BBTKContent.areaOffsets(stormArea,false,0,72);
 const randInt=(random,min,max)=>min+Math.min(max-min,Math.max(0,Math.floor(random()*(max-min+1))));
 function triAttackRoll(random){
  const branch=randInt(random,1,5),type=['fire','electric','ice','normal','normal'][branch-1];
  return {type,weight:randInt(random,5,branch<=3?8:10),status:({fire:'burn',electric:'paralyze',ice:'freeze'})[type]||null,chance:type==='ice'?.15:.25};
 }
 function stormArtPlan(caster,spec,random){
  const events=[];
  for(const [dx,dy]of stormOffsets()){
   const pos={x:caster.x+dx,y:caster.y+dy,z:caster.z},time=randInt(random,0,250);
   if(randInt(random,1,3)<2)events.push({...pos,delay:200+time,effect:spec.timed.art,kind:'stormFlash',projectile:spec.projectile,launchDelay:time});
   if(randInt(random,1,2)===1)events.push({...pos,delay:500+time,effect:spec.timed.art,kind:'stormFlash',projectile:spec.projectile,launchDelay:300+time});
  }
  return events;
 }
 // Literal area_shoot and twister masks, rotated using the same Lua helper.
 const shootArea=[[0,1,0,1,0,1,0],[1,0,1,0,1,0,1],[0,1,0,1,0,1,0],[0,0,1,0,1,0,0],[0,0,0,1,0,0,0],[0,0,1,0,1,0,0],[0,0,0,1,0,0,0],[0,0,0,2,0,0,0]];
 const twisterArt=[[0,1,0,1,0,1,0],[1,0,1,0,1,0,1],[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,2,0,0,0]];
 const shoot=(element,art,impact,projectile,speed,directional)=>({timed:{pattern:'shoot',element,art,impact,speed,directional,extraEffects:[art,impact]},...(projectile===null?{}:{projectile})});
 const shootOffsets=(spec,dir)=>spec.timed.matrix?root.BBTKContent.areaOffsets(spec.timed.matrix,!!spec.timed.directional,dir,72):spec.timed.directional?root.BBTKContent.areaOffsets(shootArea,true,dir):stormOffsets();
 // getAreaForDir pads the 8x7 source to a 9x9 square before rotation.
 const shootCenter=dir=>[[4,8],[2,4],[4,2],[8,4]][dir]||[4,8];
 // Source support helpers use source duration and explicit magic ID. The
 // original server's large stat multipliers are deliberately bounded offline.
 const support=(seconds,fx,buffs,repeat=false,helpers=[])=>({supportBuffs:buffs,supportSeconds:seconds,supportRepeat:repeat,...(fx===null?{}:{caster:fx}),helpers});
 const statusArea=(matrix,status,seconds,fx=null,casterFX=null,helpers=[])=>({area:{matrix,directional:false,effect:fx,impact:null},statusOnly:status,sourceStatusSeconds:seconds,...(casterFX===null?{}:{caster:casterFX}),helpers});
 // A center marker 3 includes the target tile itself. Keep the explosion
 // geometry at the attacked creature, not at the launching companion.
 const bomb1=[[1,1,1],[1,3,1],[1,1,1]],bomb2=[[0,1,1,1,0],[1,1,1,1,1],[1,1,3,1,1],[1,1,1,1,1],[0,1,1,1,0]];
 const sacredArea=[[0,1,1,0,0],[0,0,1,0,1],[1,1,3,1,1],[1,0,1,0,0],[0,0,1,1,0]];
 const bomb=(matrix,element,effect,projectile,helpers=[])=>({area:{matrix,directional:false,anchor:'target',effect,impact:null,element},sourceElement:element,projectile,helpers});
 const aimedArea=(matrix,element,effect,impact=null,helpers=[])=>({area:{matrix,directional:true,effect,impact,element},sourceElement:element,helpers});
 const singleStatus=(status,projectile,seconds,focusSeconds,effect=null)=>({single:true,statusOnly:status,sourceStatusSeconds:seconds,focusStatusSeconds:focusSeconds,projectile,...(effect===null?{}:{target:effect})});
 // Separate displacement from damage. Snapshot the launch target tile; never
 // teleport onto an occupied creature, across walls or map transitions.
 const dash=delay=>({delay,kind:'dash',anchor:'target',dx:0,dy:0,effect:null});
 const xArea=[[1,0,1],[0,1,0],[1,2,1]];
 const crusherArt=[[0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,1,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0],[0,1,0,0,0,2,0,0,0,1,0],[0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,1,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0]];
 const crusherArea=[[0,0,0,0,0,1,0,0,0,0,0],[0,1,0,0,1,1,1,0,0,1,0],[0,0,1,0,0,1,0,0,1,0,0],[0,0,0,1,0,1,0,1,0,0,0],[0,1,0,0,1,1,1,0,0,1,0],[1,1,1,1,1,2,1,1,1,1,1],[0,1,0,0,1,1,1,0,0,1,0],[0,0,0,1,0,1,0,1,0,0,0],[0,0,1,0,0,1,0,0,1,0,0],[0,1,0,0,1,1,1,0,0,1,0],[0,0,0,0,0,1,0,0,0,0,0]];
 const skyA=[[0,0,0,1,0,1,0,0,0],[0,0,1,0,1,0,1,0,0],[0,1,0,1,0,1,0,1,0],[1,0,1,0,1,0,1,0,1],[0,1,0,1,3,1,0,1,0],[1,0,1,0,1,0,1,0,1],[0,1,0,1,0,1,0,1,0],[0,0,1,0,1,0,1,0,0],[0,0,0,1,0,1,0,0,0]];
 const skyB=[[0,0,1,0,1,0,1,0,0],[0,1,0,1,0,1,0,1,0],[1,0,1,0,1,0,1,0,1],[0,1,0,1,0,1,0,1,0],[1,0,1,0,3,0,1,0,1],[0,1,0,1,0,1,0,1,0],[1,0,1,0,1,0,1,0,1],[0,1,0,1,0,1,0,1,0],[0,0,1,0,1,0,1,0,0]];
 const drillArea=[[1,0,1],[0,1,0],[1,0,1],[0,1,0],[1,0,1],[0,1,0],[1,0,1],[0,2,0]];
 const zArea=[[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[0,2,0]];
 const fixedArea=(matrix,element,effect,directional,delay=0,extra={})=>({timed:{pattern:'fixedArea',matrix,element,areaEffect:effect,directional,delay,...extra}});
 const layer=(matrix,element,art,impact,speed,weight)=>({matrix,element,art,impact,speed,weight});
 const composite=(layers,directional,projectile,helpers=[])=>({timed:{pattern:'composite',layers,directional,extraEffects:layers.flatMap(l=>[l.art,l.impact])},projectile,helpers});
 const matrixCenter=(matrix,dir,directional)=>{
  let cx=0,cy=0;matrix.forEach((r,y)=>r.forEach((v,x)=>{if(v===2||v===3){cx=x+1;cy=y+1;}}));
  if(!directional)return [cx,cy];
  const n=Math.max(matrix.length,...matrix.map(r=>r.length)),size=n%2===0?n+1:n;
  return [[cx,cy],[size+1-cy,cx],[cx,size+1-cy],[cy,cx]][dir]||[cx,cy];
 };
 const reviewedFX=Object.freeze({
  silverwind:{...line(7,150,null,[105,106,103,104],{width:3,flashEvery:2,flashOffset:true}),sourceElement:'bug'},
  bonerush:{special:'boneRush',single:true,sourceElement:'ground',forceKind:'damage'},
  teamslice:{special:'teamSlice',single:true,sourceElement:'bug',forceKind:'damage'},
  elementalhands:{special:'hands',caster:152,forceKind:'support'},
  elementalpunch:{special:'punch',target:152,single:true,forceKind:'damage'},
  metronome:{special:'metronome',caster:192,forceKind:'damage'},
  selfdestruction:{special:'selfdestruction',area:{matrix:movingMatrices.area_3x3,effect:165,impact:null},forceKind:'damage'},
  shredderteam:{special:'clones',caster:128,forceKind:'support'},
  sleeptalk:{special:'sleepTalk',single:true,target:152,forceKind:'damage'},
  charm:{special:'charm',caster:149,forceKind:'support',sourceAdapter:'original spells/scripts/Normal/charm.lua; missing doAddCharmTime helper'},
  mirrorcoat:{special:'mirror',caster:126,forceKind:'support'},
  mosswall:{special:'wall',wallIds:[6239,6238,6239,6238],forceKind:'support'},
  mimicwall:{special:'wall',wallIds:[1497,1498,1497,1498],forceKind:'support'},
  venoshock:{...storm('poison',144,144,4),hitStatuses:[{kind:'slow',chance:1,seconds:10,effect:141,element:'ground',speedFactor:.5},{kind:'poison',chance:1,seconds:15,effect:143}],projectileReviewed:true,reviewedHelpers:['doSlowArea','doPoisonArea']},
  pinmissile:{...shoot('bug',null,22,10,7,true),projectileReviewed:true},
  nightdaze:{...shoot('dark',178,null,31,8,false),projectileReviewed:true},
  discharge:{...shoot('electric',112,null,33,5,false),timed:{...shoot('electric',112,null,33,5,false).timed,matrix:movingMatrices.area_3x3},caster:198,projectileReviewed:true},
  rollingkick:{...shoot('fighting',151,153,21,8,false),projectileReviewed:true},
  petaldance:{...shoot('grass',null,175,23,8,true),projectileReviewed:true},
  spikecannon:{...shoot('normal',null,22,10,8,true),projectileReviewed:true},
  fissure:{...shoot('ground',187,null,null,10,false),hitStatus:{kind:'slow',chance:1,seconds:10,effect:141,speedFactor:.5},reviewedHelpers:['doSlowArea']},
  frostbreath:{...shoot('ice',null,29,8,5,true),timed:{...shoot('ice',null,29,8,5,true).timed,matrix:[[1,1,1,1,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]]},hitStatus:{kind:'freeze',chance:.2,seconds:7,effect:142},projectileReviewed:true,reviewedHelpers:['doFreezeArea']},
  magnetbomb:{...bomb(bomb1,'steel',32,24),projectileReviewed:true},
  fighterspirit:support(7,25,{attack:.25,defense:.25,passiveChance:.5},true),
  ancientfury:{...support(7,null,{attack:.30,defense:.30}),specialOutfits:{eldercharizard:773,shinyblastoise:774},outfitSeconds:7},
  acidarmor:{...support(5,null,{protect:.5}),outfit:997,outfitSeconds:4.9},
  healarea:{heal:{source:.4,balanced:.4,focus:1.5},area:{matrix:movingMatrices.area_3x3,effect:23,impact:null},forceKind:'support'},
  gigadrain:{single:true,caster:139,projectile:15,projectileReviewed:true,sourceElement:'grass',sourceDrain:true,forceKind:'damage'},
  extremespeed:{...sequence([hit(0,153,7),dash(300)],{sourceElement:'normal',distancePower:true}),projectile:20,projectileReviewed:true,sourceInvisible:50},
  confusion:{area:{matrix:movingMatrices.area_3x3,directional:false,effect:135,impact:null},sourceElement:'psychic',forceKind:'damage',helpers:['doConfusionArea']},
  round:{caster:148,area:{matrix:movingMatrices.area_2x2,effect:147,impact:null},sourceElement:'normal',hitStatus:{kind:'confusion',chance:1,seconds:10,effect:148},reviewedHelpers:['doConfusionArea']},
  rocknrock:{...moving(['area_1x1','area_N','area_NN','area_NNN','area_NNNN','area_NNN','area_NN','area_N','area_1x1'].map((m,i)=>phase(i*350,m,166,'normal')),{repeat:true}),hitStatus:{kind:'confusion',chance:1,seconds:10,effect:148},reviewedHelpers:['doConfusionArea']},
  roar:{...statusArea(movingMatrices.area_3x3,'fear',7),forceKind:'control',hitStatuses:[{kind:'fear',chance:1,seconds:7,effect:191}],reviewedHelpers:['doScareArea']},
  sandattack:{...line(6,175,null,[49,50,51,52],{flashEvery:2}),statusOnly:'slow',sourceStatusSeconds:10,hitStatus:{kind:'slow',chance:1,seconds:10,effect:141,element:'ground',speedFactor:.5},forceKind:'control',reviewedHelpers:['doSlowArea']},
  darkvoid:{...statusArea(stormArea,'sleep',8,198),area:{matrix:stormArea,directional:false,effect:198,impact:null,maxCells:72,chance:5},focusStatusSeconds:12,extraAreaEffects:[128],reviewedHelpers:['doSleepArea']},
  triflames:{...aimedArea([[0,0,0,1,0,0,0],[0,0,0,1,0,0,0],[1,0,0,1,0,0,1],[0,1,0,1,0,1,0],[0,0,1,1,1,0,0],[0,0,0,1,0,0,0],[0,0,0,2,0,0,0]],'fire',164),hitStatus:{kind:'burn',chance:1,seconds:20,effect:145},reviewedHelpers:['doFireArea']},
  eruption:{area:{matrix:movingMatrices.area_1x1,effect:null,impact:164},sourceElement:'fire',hitStatus:{kind:'burn',chance:1,seconds:5,effect:145},specialOutfits:{cyndaquil:547,quilava:597,typhlosion:625,shinytyphlosion:831},outfitSeconds:1.1,reviewedHelpers:['doFireArea','doSetCreatureOutfit']},
  electroball:{caster:198,area:{matrix:movingMatrices.area_1x1,directional:false,effect:null,impact:125,element:'electric'},sourceElement:'electric',forceKind:'damage'},
  supervines:{events:[[79,1,-1],[80,2,1],[81,1,2],[82,-1,1]].map(([id,dx,dy])=>({id,dx,dy,anchor:'caster'})),area:{matrix:[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]],directional:false,effect:null,impact:175,element:'grass'},sourceElement:'grass'},
  bulletpunch:{directions:[[87,0,-1],[88,2,0],[89,1,3],[90,-1,0]],area:{matrix:flame3,directional:true,effect:null,impact:null,element:'steel'},sourceElement:'steel'},
  takedown:{...line(7,150,null,153,{flashEvery:2}),sourceElement:'normal',forceKind:'damage'},
  miracleeye:{supportBuffs:{immuneBreak:1},supportSeconds:5,caster:138,forceKind:'support'},
  splash:{caster:173,area:{matrix:movingMatrices.area_1x1,directional:false,effect:null,impact:174,element:'water'},sourceElement:'water',forceKind:'damage'},
  crabhammer:{single:true,target:156,sourceElement:'water'},
  signalbeam:{directions:[[75,1,-1],[76,3,1],[77,1,3],[78,-1,1]],area:{matrix:[[0,1,1,1,0],[0,1,1,1,0],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]],directional:true,effect:null,impact:null,element:'bug'},sourceElement:'bug'},
  aurorabeam:{directions:[[63,1,-1],[64,6,1],[63,1,6],[64,-1,1]],area:{matrix:beam6,directional:true,effect:null,impact:169,element:'ice'},sourceElement:'ice',hitStatus:{kind:'freeze',chance:.20,seconds:7,effect:142},reviewedHelpers:['doFreezeArea']},
  zapcannon:{directions:[[69,0,-1],[70,6,0],[69,0,6],[70,-1,0]],area:{matrix:solarArea,directional:true,effect:114,impact:125,element:'electric'},sourceElement:'electric',hitStatus:{kind:'slow',chance:1,seconds:5,effect:125,element:'electric',speedFactor:.5},reviewedHelpers:['doSlowArea']},
  protection:{supportBuffs:{defense:.25},supportSeconds:7,supportFocusSeconds:15,supportAreaEffect:25,caster:180,supportRepeat:true,forceKind:'support'},
  emergencycall:{sourceCleanse:['sleep','slow','confusion','fear','burn','poison','seed','root'],supportAreaEffect:24,forceKind:'support'},
  followme:{sourceFollow:true,supportSeconds:5,supportVisualSeconds:4,caster:192,forceKind:'support'},
  darkaccurate:{supportBuffs:{immuneBreak:1},supportSeconds:5,caster:126,forceKind:'support'},
  seedbomb:{timed:{pattern:'snapshot',mode:'seed',element:'grass',art:176,impact:null,extraEffects:[176]},sourceElement:'grass',forceKind:'damage',projectile:0,projectileReviewed:true},
  watersport:{timed:{pattern:'snapshot',mode:'sport',element:'water',art:173,impact:174,extraEffects:[173,174]},sourceElement:'water',forceKind:'damage',projectile:1,projectileReviewed:true},
  raindance:{...moving([phase(0,'area_3x3',null,'water',1)],{rain:true,repeat:true,extraEffects:[166]}),sourceElement:'water',forceKind:'damage',projectile:1,projectileReviewed:true},
  recover:{heal:{source:.5,sourcePrimary:.8,balanced:.35,balancedPrimary:.50,focus:1.5,primaryTypes:['psychic','ghost']},caster:139,forceKind:'support'},
  softboiled:{heal:{source:.5,balanced:.35,focus:1.5},caster:132,forceKind:'support'},
  roost:{heal:{source:.5,balanced:.35,focus:1.5},caster:28,forceKind:'support'},
  rest:{heal:{source:1,balanced:1,selfSleep:7,variants:{snorlax:{seconds:10,look:258,outfitSeconds:10},bigsnorlax:{seconds:10,look:748,outfitSeconds:7},tauros:{seconds:7,look:987,outfitSeconds:7},dewgong:{seconds:7,look:986,outfitSeconds:7}}},caster:146,forceKind:'support'},
  nightmare:{single:true,target:131,sourceElement:'ghost',sleepStrike:{power:14,focusPower:21,heal:0},forceKind:'damage'},
  dreameater:{single:true,target:131,sourceElement:'psychic',sleepStrike:{power:12,focusPower:18,heal:.30,focusHeal:.45},forceKind:'damage'},
  bodyslam:sequence([dash(0),hit(0,154,11)],{sourceElement:'normal',dash:true}),
  jumpkick:sequence([flash(0,128,'caster'),hit(0,null,7),dash(200)],{sourceElement:'fighting',dash:true,distancePower:true,helpers:['doSetCreatureOutfit']}),
  metalclaw:{single:true,target:123,variantTarget:156,variantNames:['scizor','krabby','shinykrabby','kingler','shinykingler'],sourceElement:'steel'},
  wrap:{...variableHits('wrap',8,{minHits:4,rootEach:true,sourceElement:'normal'}),forceKind:'damage'},
  bind:{...variableHits('bind',6,{minHits:3,rootEach:true,sourceElement:'normal'}),forceKind:'damage'},
  smokescreen:{...moving([phase(0,'area_2x2',141)],{repeat:true,recur:true,recurMin:4,recurInterval:800,statusOnly:'slow'}),statusOnly:'slow',helpers:['doSlowArea']},
  blazekick:fixedArea(xArea,'fire',164,true,200,{directionArt:[[151,-1,0],[151,1,0],[151,0,1],[151,-1,0]],extraEffects:[151]}),
  crusherstomp:{...fixedArea(crusherArea,'ground',154,false,0,{artMatrix:crusherArt,artEffect:185,extraEffects:[185]}),helpers:['doSlowArea']},
  airslash:fixedArea(movingMatrices.area_2x2,'flying',null,false,0,{offsetArt:[[103,1,0],[104,2,1],[105,1,2],[106,0,1]],extraEffects:[103,104,105,106]}),
  xscissor:fixedArea(xArea,'bug',null,true,0,{directionArt:[[103,1,0],[104,2,1],[105,1,2],[106,0,1]],extraEffects:[103,104,105,106]}),
  wingattack:fixedArea(movingMatrices.area_1_dir,'flying',null,true,0,{directionArt:[[91,1,-1],[92,2,1],[93,1,2],[94,-1,1]],extraEffects:[91,92,93,94]}),
  skystorm:composite([layer(skyA,'dragon',158,null,10,18),layer(skyB,'dragon',171,172,10,15)],false,[8,1]),
  drillrun:composite([layer(drillArea,'rock',null,186,5,8),layer(zArea,'ground',null,null,0,8)],true,26),
  firetornado:composite([layer(skyA,'fire',163,145,10,17),layer(skyB,'flying',171,171,8,16)],false,[2,30],['doFireArea']),
  bulletseed:shoot('grass',176,null,0,8,true),
  rockblast:shoot('rock',null,186,36,15,true),
  multipunch:shoot('fighting',152,153,31,8,true),
  vitalthrow:shoot('fighting',153,null,27,10,true),
  inferno:{...shoot('fire',159,null,null,25,false),helpers:['doFireArea']},
  greatlove:{...shoot('normal',150,null,13,5,false),forceKind:'damage',helpers:['doConfusionArea']},
  mortalgas:{...shoot('poison',161,143,11,7,false),helpers:['doSlowArea','doPoisonArea']},
  flameburst:{...shoot('fire',164,null,2,8,true),helpers:['doFireArea']},
  eggbomb:bomb(bomb1,'normal',165,9),
  waterball:bomb(bomb2,'water',174,1),
  fireball:bomb(bomb2,'fire',164,2,['doFireArea']),
  sacredfire:bomb(sacredArea,'fire',182,2,['doFireArea']),
  mudbomb:bomb(bomb1,'ground',144,4,['doSlowArea']),
  sludgebomb:bomb(bomb1,'poison',143,4,['doPoisonArea']),
  icywind:aimedArea([[1,0,1,0,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]],'ice',169,169,['doFreezeArea']),
  hypervoice:aimedArea([[1,1,1,1,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]],'normal',147,null,['doSlowArea']),
  earthpower:{directions:Array.from({length:4},()=>[185,1,1]),area:{matrix:movingMatrices.area_1x1,directional:false,effect:null,impact:null,element:'ground'},sourceElement:'ground'},
  wakeupslap:{target:121,single:true,wakeSleep:true,sourceElement:'fighting'},
  supersonic:singleStatus('confusion',25,3,4.5),
  lovelykiss:singleStatus('confusion',13,3,4.5),
  hypnosis:singleStatus('sleep',25,3,4.5,135),
  sing:{...statusArea(movingMatrices.area_3x3,'sleep',3,147),focusStatusSeconds:4.5,helpers:['doSleepArea','doFocus']},
  rage:support(10,24,{attack:.20},true),
  // Lua doIncreasesDEF(cid, 10, 1, 25), same existing bounded +1 DEF adapter as Harden.
  agility:{...support(10,25,{defense:.20},true),requiresUnprotected:true},
  strafe:support(10,23,{defense:.20},true),
  harden:support(10,179,{defense:.20},true),
  calmmind:support(7,136,{attack:.35},true),
  defensecurl:support(7,180,{defense:.20},true),
  focus:support(7,139,{focus:.35}),
  wardog:support(7,30,{attack:.20,defense:.10},true),
  protect:support(6,179,{protect:.50}),
  reflect:support(6,137,{reflect:.20}),
  magiccoat:support(6,126,{reflect:.20}),
  irondefenses:support(5,180,{defense:.35},true,['doSetCreatureOutfit']),
  furiouslegs:support(7,24,{attack:.30},true,['doAddChancePassive']),
  ultimatechampion:support(7,23,{defense:.30},true,['doAddChancePassive']),
  // Archived Hide spell: CONDITION_INVISIBLE 2900ms, FX128; shared actor-local visibility adapter.
  invisible:support(2.9,128,{invisible:1},false,['doInvisible:render']),
  meanlook:statusArea(movingMatrices.area_3x3,'fear',3,null,null,['doScareArea']),
  poisonpowder:statusArea(movingMatrices.area_2x2,'poison',6,26,null,['doPoisonArea']),
  taunt:statusArea(movingMatrices.area_3x3,'silence',3,null,192,['doSilenceArea']),
  sunnyday:{...statusArea(movingMatrices.area_3x3,'silence',3,null,190,['doSilenceArea']),selfStatusArea:true},
  leafstorm:shoot('grass',175,175,6,8,false),
  aeroblast:shoot('flying',171,null,30,10,false),
  epicenter:shoot('ground',185,null,null,10,false),
  brine:shoot('water',174,null,1,8,true),
  thrash:shoot('normal',186,null,36,5,true),
  megahorn:shoot('bug',null,null,26,8,true),
  multikick:shoot('fighting',151,153,21,8,true),
  twister:{timed:{pattern:'twister',extraEffects:[171,172]},projectile:[8,3]},
  stomp:{area:{matrix:[[1,0,1,0,1],[0,1,1,1,0],[1,1,3,1,1],[0,1,1,1,0],[1,0,1,0,1]],directional:false,effect:154,impact:null,element:'ground'},helpers:['doSlowArea']},
  dizzypunch:{target:152,single:true,helpers:['doConfusion']},
  electricstorm:storm('electric',125,125,33,['doSlowArea']),
  shadowstorm:storm('ghost',127,127,14),
  blizzard:storm('ice',170,169,8,['doFreezeArea']),
  eggrain:storm('ghost',165,165,9),
  rocktomb:storm('rock',172,172,7),
  triattack:repeatedHits([400,800,1200],184,5,{typedSequence:true,projectile:14,helpers:['doFire','doSlow','doFreeze']}),
  thunderbolt:repeatedHits([0,300],125,5,{projectile:33}),
  magicalleaf:repeatedHits([0,200,400],175,3,{projectile:23}),
  bonemerang:repeatedHits([100,600],155,7,{projectile:5}),
  iciclespear:repeatedHits([0,300],null,5,{projectile:8}),
  swift:repeatedHits([0,300],null,4,{projectile:28}),
  psypulse:repeatedHits([100,300],136,4,{projectile:2}),
  psychiccut:repeatedHits([100,250,400],124,3,{projectile:2}),
  rockslide:repeatedHits([0,300],172,5,{projectile:7}),
  sludge:{target:144,projectile:4,single:true,helpers:['doSlow','doPoison']},
  psystrike:sequence([flash(0,135,'caster'),flash(0,135),hit(700,128,16)],{projectile:14,helpers:['doConfusion','doFire']}),
  focuspunch:sequence([flash(0,132,'caster'),hit(300,186,17),{...flash(500,152),anchor:'hit'}]),
  boneslash:variableHits('bone',5,{projectile:5}),
  hijumpkick:variableHits('jump',4,{projectile:21,helpers:['doInvisible']}),
  furyattack:variableHits('fury',5,{projectile:12,sequenceEffects:[120,121]}),
  powergem:{timed:{pattern:'powergem',areaEffect:115,impact:172}},
  hurricane:{...moving([phase(0,'area_1x1',null,'flying',2)],{repeat:true,recur:true,recurMin:10,recurInterval:800,interrupt:true}),helpers:['doSetCreatureOutfit']},
  rollout:{...moving([phase(0,'area_1x1',null,'rock',2,172)],{repeat:true,recur:true,recurMin:10,recurInterval:800,interrupt:true}),helpers:['doSetCreatureOutfit']},
  solarbeam:moving([phase(0,[[2]],null),phase(1000,solarArea,null,'grass',1,175)],{solar:true,liveDir:true,directional:true,extraEffects:[189,53,54,55,56,57,58,59,60,61,62]}),
  hydropump:{timed:{pattern:'pump',extraEffects:[33,34,35,36,173,174]}},
  focusblast:{timed:{pattern:'focus',extraEffects:[200]}},
  razorleaf:sequence([hit(0,175,5),hit(200,175,5)],{projectile:3}),
  bubblebeam:sequence([hit(0,null,5),hit(300,null,5)],{projectile:1}),
  skyuppercut:{target:153,projectile:27,single:true},
  icebeam:beam(67,68,'ice',169,['doFreezeArea']),
  hyperbeam:beam(65,66,'normal',null),
  chargebeam:beam(69,70,'electric',125,['doSlowArea']),
  flamethrower:{directions:[[83,1,-1],[84,3,1],[85,1,3],[86,-1,1]],area:{matrix:flame3,directional:true,effect:null,impact:null,element:'fire'},helpers:['doFireArea']},
  psybeam:{area:{matrix:beam5,directional:true,effect:null,directionEffects:[73,74,73,74],impact:null,element:'psychic'},helpers:['doConfusionArea']},
  thundershock:{target:125,projectile:33,single:true},
  quickattack:{target:153,single:true},tackle:{target:153,single:true},irontail:{target:118,single:true},
  ember:{target:145,projectile:2,single:true},acid:{target:167,projectile:11,single:true},
  poisonsting:{target:167,projectile:12,single:true},
  absorb:{caster:139,single:true},
  stringshot:{projectile:24,single:true},
  // Original Grass/vine whip.lua: four directional nine-frame sheets; damage helper uses 'none' (no extra impact art).
  vinewhip:{directions:[[79,1,-1],[80,2,1],[81,1,2],[82,-1,1]],area:{matrix:[[1,1,1],[1,1,1],[1,1,1],[0,2,0]],directional:true,effect:null,impact:null,element:'grass'}},
  watergun:{directions:[[71,0,-1],[72,6,0],[71,0,6],[72,-1,0]],area:{matrix:[[1],[1],[1],[1],[1],[1],[2]],directional:true,effect:null,impact:174,element:'water'}},
  gust:{sweep:171,timed:{count:7,interval:200,visualEvery:2}},
  shadowpunch:sequence([hit(0,127,9),flash(200,152)]),
  shadowclaw:sequence([hit(0,127,7.5),flash(200,122)]),
  doubleslap:sequence([hit(0,120,3),hit(200,null,3)]),
  icefang:sequence([hit(0,169,7),flash(200,131)],{helpers:['doFreeze']}),
  firefang:sequence([hit(0,145,7),flash(200,131)],{helpers:['doFire']}),
  firepunch:sequence([hit(0,145,8),flash(200,152)],{helpers:['doFire']}),
  icepunch:sequence([hit(0,169,8),flash(200,152)],{helpers:['doPauseCreature']}),
  thunderfang:sequence([hit(0,125,7),flash(200,131)],{helpers:['doSlow']}),
  thunderpunch:sequence([hit(0,125,8),flash(200,152)],{helpers:['doSlow']}),
  meteormash:sequence([flash(0,27),hit(100,152,12)],{projectile:25}),
  volttackle:sequence([flash(0,114,'caster'),hit(0,125,12),flash(200,153)],{helpers:['doSlow']}),
  superfang:sequence([flash(0,129,'caster',0,1),hit(300,131,15)],{helpers:['doScare']}),
  triplekick:sequence([hit(0,121,4),hit(150,null,3),hit(300,null,2)]),
  triplepunch:sequence([hit(0,121,3),hit(150,null,3),hit(300,null,3)]),
  furyswipes:sequence([hit(0,122,6),hit(500,122,6)]),
  darkpulse:{...line(7,200,null,178,{flashEvery:2}),helpers:['doConfusionArea']},
  stickmerang:line(7,200,null,157,{flashEvery:2}),
  energyball:line(7,150,null,189,{flashEvery:2,impact:175}),
  skullbash:line(7,200,null,154,{flashEvery:2}),
  psyshock:line(7,150,198),
  toxic:{...line(5,175,161,null,{impact:143}),helpers:['doPoisonArea']},
  waterpulse:{...line(7,200,166,174,{flashEvery:2,impact:174}),helpers:['doConfusionArea']},
  darkwheel:ring(80,113),flamewheel:ring(100,164,['doFireArea']),
  crunch:rays(3,2,250,132),
  venomgale:{timed:{pattern:'rays',count:6,diagonals:5,interval:250,areaEffect:131,impact:143}},
  fury:line(7,150,null,[105,106,103,104],{width:3,flashEvery:2,flashOffset:true}),
  fireblast:{...line(6,200,163,[37,38,39,40],{width:3}),helpers:['doFireArea']},
  aircutter:line(6,250,null,[91,92,93,94],{width:3,flashOffset:true}),
  bulldoze:line(6,250,null,[45,46,47,48],{width:3,flashOffset:true}),
  ancientpower:line(6,200,134,32,{width:3,impact:172}),
  sludgewave:{...line(6,200,161,null,{width:3,impact:143}),helpers:['doFireArea']},
  muddywater:{...line(6,200,144,[33,34,35,36],{width:3,flashEach:true,impact:174}),helpers:['doSlowArea']},
  overheat:{...line(7,200,163,165,{flashEvery:2}),helpers:['doFireArea']},
  hydrocannon:line(6,200,174,[41,42,43,44],{width:3,hydro:true,impact:174}),
  whirlwind:moving([phase(100,spread1,171),phase(300,spread2,171),phase(500,spread3,171),phase(700,spread4,171)],{directional:true}),
  squishylicking:{...moving([phase(100,spread1,181),phase(400,spread2,181),phase(700,[[1,1,1],[0,0,0],[0,0,0],[0,2,0]],181),phase(1000,spread4,181)],{directional:true}),helpers:['doSlowArea']},
  furycutter:moving([phase(100,'area_1_dir',null),phase(400,'area_1_dir',null)],{directional:true,liveDir:true,repeat:true,flashBase:91}),
  redfury:moving([phase(100,'area_1_dir',null),phase(400,'area_1_dir',null)],{directional:true,liveDir:true,repeat:true,flashBase:99}),
  nightslash:moving([phase(0,'area_1x1',115),phase(900,'area_1x1',115)],{repeat:true,flashAll:95}),
  magmastorm:{...moving([phase(0,'area_1x1',165),phase(350,'area_M',163),phase(700,'area_MM',164),phase(1200,'area_1x1',165),phase(1550,'area_M',163),phase(1900,'area_MM',164)],{repeat:true}),helpers:['doFireArea']},
  psyusion:{...moving([phase(100,'area1',135,null,14),phase(600,'area2',134,null,18),phase(1100,'area3',136,null,16),phase(1600,'area1',135,null,14)],{repeat:true}),helpers:['doConfusionArea']},
  synchronoise:{...moving(Array.from({length:8},(_,i)=>phase(100+200*i,['area_1x1','area_N','area_NN','area_NNN'][i%4],[134,135,136,133][i%4],i%2?'psychic':'ghost',6)),{repeat:true}),helpers:['doConfusionArea']},
  earthquake:{...moving([phase(0,'area_2x2',154,'ground',2)],{repeat:true,recur:true,bigOnix:true,interrupt:true}),helpers:['doSlowArea']},
  poisongas:{...moving([phase(0,'area_2x2',161,'poison',2,143)],{repeat:true,recur:true,interrupt:true}),helpers:['doSlowArea','doPoisonArea']}
 });
 const slowHelper=(seconds,element='stun')=>({kind:'slow',seconds,chance:1,effect:element==='electric'?125:141,element,speedFactor:.5});
 const freezeHelper=seconds=>({kind:'freeze',seconds,chance:.2,effect:142});
 const dotHelper=(kind,seconds)=>({kind,seconds,chance:1,effect:kind==='burn'?145:kind==='poison'?143:176});
 const confuseHelper=(seconds,chance=1,effect=149)=>({kind:'confusion',seconds,chance,effect});
 const sourceHelperBindings={
  taunt:[{kind:'silence',seconds:10,chance:1,effect:31}],sleeppower:[{kind:'sleep',seconds:7,chance:1,effect:146}],sing:[{kind:'sleep',seconds:7,chance:1,effect:146}],sunnyday:[{kind:'silence',seconds:10,chance:1,effect:31}],darkpulse:[confuseHelper(3,.5)],chargebeam:[slowHelper(5,'electric')],electricstorm:[slowHelper(10,'electric')],thunderfang:[slowHelper(10,'electric')],thunderpunch:[slowHelper(10,'electric')],thunderwave:[slowHelper(10,'electric')],thunder:[slowHelper(5,'electric')],volttackle:[slowHelper(10,'electric')],dynamicpunch:[confuseHelper(7)],
  fireblast:[dotHelper('burn',15)],firefang:[dotHelper('burn',20)],firepunch:[dotHelper('burn',10)],firetornado:[{...dotHelper('burn',15),chance:.5}],fireball:[dotHelper('burn',10)],flameburst:[dotHelper('burn',10)],flamewheel:[dotHelper('burn',15)],flamethrower:[dotHelper('burn',10)],inferno:[dotHelper('burn',15)],magmastorm:[dotHelper('burn',20)],overheat:[dotHelper('burn',10)],sacredfire:[dotHelper('burn',15)],
  nightshade:[confuseHelper(10)],confuseray:[confuseHelper(5)],leechseed:[dotHelper('seed',15)],crusherstomp:[slowHelper(5)],earthquake:[slowHelper(3)],mudbomb:[slowHelper(10,'ground')],mudshot:[slowHelper(15,'ground')],mudslap:[slowHelper(15,'ground')],stomp:[slowHelper(10)],
  smokescreen:[slowHelper(5,'ground')],stunspore:[slowHelper(10)],poisonpowder:[dotHelper('poison',15)],icebeam:[freezeHelper(5)],icefang:[freezeHelper(7)],icepunch:[{...freezeHelper(5),chance:1}],iceshards:[freezeHelper(5)],icywind:[freezeHelper(5)],blizzard:[freezeHelper(7)],dizzypunch:[confuseHelper(7,.4)],greatlove:[confuseHelper(7,1,150)],hypervoice:[slowHelper(10,'hyper voice')],lick:[slowHelper(10)],meanlook:[{kind:'fear',seconds:7,chance:1,effect:129}],squishylicking:[slowHelper(10)],superfang:[{kind:'fear',seconds:5,chance:1,effect:129}],
  sludgebomb:[dotHelper('poison',10)],sludgewave:[dotHelper('burn',5)],sludge:[slowHelper(7,'ground'),dotHelper('poison',10)],toxicspikes:[dotHelper('poison',20)],toxic:[dotHelper('poison',10)],crosspoison:[dotHelper('poison',10)],gunkshot:[dotHelper('poison',10)],mortalgas:[slowHelper(10,'ground'),dotHelper('poison',15)],poisonfang:[dotHelper('poison',20)],poisongas:[slowHelper(3,'ground'),dotHelper('poison',5)],psybeam:[confuseHelper(5)],psystrike:[confuseHelper(7),dotHelper('burn',20)],psyusion:[confuseHelper(10)],synchronoise:[confuseHelper(10)],confusion:[confuseHelper(10)],muddywater:[slowHelper(7,'ground')],waterpulse:[confuseHelper(3,.5)]
 };
 const sourceSpecCache=new WeakMap();
 const sourceSpec=move=>{if(move?._sourceSpec)return move._sourceSpec;if(!move?.originalRule||typeof move.move!=='string')return null;const name=norm(move.move)==='sleeppowder'?'sleeppower':norm(move.move),base=reviewedFX[name]||root.BBTKContent.sourceVisualForRule(move.originalRule);if(!base)return null;let bucket=sourceSpecCache.get(base);if(!bucket){bucket=new Map();sourceSpecCache.set(base,bucket);}if(bucket.has(name))return bucket.get(name);let bound={...base};if(name==='stunspore'&&base.statusOnly==='paralyze')bound.statusOnly='slow';if(name==='icywind')bound.helperGeometry={matrix:[[1,0,1,0,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]],directional:false,when:'cast'};if(name==='muddywater')bound.helperGeometry={matrix:[[1,3,1]],directional:true,when:'pulse'};if(base.projectile!==undefined||base.projectiles?.length)bound.projectileReviewed=true;if(['furiouslegs','ultimatechampion','fighterspirit'].includes(name)){bound.supportBuffs={...base.supportBuffs,passiveChance:.5};bound.reviewedHelpers=base.helpers||[];bound.helpers=[];}if(['jumpkick','hijumpkick','hurricane','rollout','irondefenses','invisible','triattack'].includes(name)){bound.reviewedHelpers=base.helpers||[];bound.helpers=[];}if(sourceHelperBindings[name]){bound.hitStatuses=sourceHelperBindings[name];if(bound.statusOnly&&bound.hitStatuses.length===1&&bound.hitStatuses[0].kind===bound.statusOnly)bound.sourceStatusSeconds=bound.hitStatuses[0].seconds;bound.reviewedHelpers=base.helpers||[];bound.helpers=[];}bucket.set(name,bound);return bound;};
 function facingFor(caster,target){const dx=target.x-caster.x,dy=target.y-caster.y;return dx||dy?(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0)):(caster.dir??2);}
 function sourceAreaCells(move,caster,target=null){const area=sourceSpec(move)?.area;if(!area)return null;const dir=target?facingFor(caster,target):caster.dir??2,origin=area.anchor==='target'?target:caster;if(!origin||origin.z!==caster.z)return [];return root.BBTKContent.areaOffsets(area.matrix,area.directional,dir,area.maxCells||64).map(([dx,dy])=>({x:origin.x+dx,y:origin.y+dy,z:origin.z}));}
 function timedVariant(spec,name){
  const n=norm(String(name||''));
  if(spec.timed.hydro&&['blastoise','shinyblastoise'].includes(n))return 'twin';
  if(spec.timed.bigOnix&&n==='bigonix')return 'big';
  return '';
 }
 W.prototype.sourceCasterName=function(caster){
  if(caster===this.pet||!(caster.name||caster.sourceName||caster.key))return this.form().name;
  const raw=norm(String(caster.sourceName||''));
  if(raw==='bigonix'||raw==='shinyblastoise')return caster.sourceName;
  return this.catalog[caster.name]?.name||caster.name||caster.sourceName||caster.key;
 };
 function movingPhases(spec,variant='',count=undefined){
  const t=spec.timed;
  if(t.rain)return Array.from({length:count??6},(_,i)=>({...t.phases[0],delay:i*800}));
  count=count??(t.recurMin||17)+2;
  if(!t.recur)return t.phases;
  const base=t.phases[0],matrix=variant==='big'&&t.bigOnix?movingMatrices.area_3x3:base.matrix;
  return Array.from({length:count},(_,i)=>({...base,matrix,delay:i*(t.recurInterval||500)}));
 }
 function movingOffsets(spec,p,dir){
  const t=spec.timed,events=root.BBTKContent.areaOffsets(p.matrix,!!t.directional,dir,64).map(([x,y])=>({x,y,delay:p.delay,effect:p.effect,impact:p.impact,type:p.type}));
  if(t.solar){
   if(p.delay===0)return [{x:0,y:0,delay:0,effect:189,kind:'flash'}];
   for(const [effect,x,y]of solarArt[dir])events.push({x,y,delay:p.delay,effect,kind:'flash'});
  }
  const add=i=>{const [,x,y]=bladeFlash[i];events.push({x,y,delay:p.delay,effect:(t.flashAll??t.flashBase)+i,kind:'flash'});};
  if(t.flashAll!==undefined)for(let i=0;i<4;i++)add(i);
  else if(t.flashBase!==undefined)add(dir);
  return events;
 }
 const timedOffsetCache=new WeakMap();
 function timedOffsets(spec,dir,variant=''){
  let cache=timedOffsetCache.get(spec);if(!cache){cache=new Map();timedOffsetCache.set(spec,cache);}
  const key=dir+':'+variant;if(cache.has(key))return cache.get(key);
  const t=spec.timed,[dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][dir]||[0,1],events=[];
  if(!t.pattern){
   // Keep the original Gust plan unchanged.
   for(let i=0;i<t.count;i++)events.push({x:dx*(i+1),y:dy*(i+1),delay:i*t.interval,effect:i%t.visualEvery===0?spec.sweep:null});
  }else if(t.pattern==='moving'){
   for(const p of movingPhases(spec,variant))events.push(...movingOffsets(spec,p,dir));
  }else{
   const cell=(x,y,delay)=>events.push({x,y,delay,effect:t.areaEffect??null,impact:t.impact??null});
   const flash=(x,y,delay,id)=>{if(id!==null&&id!==undefined)events.push({x,y,delay,effect:id,kind:'flash'});};
   if(t.pattern==='snapshot'){
    for(const [x,y]of root.BBTKContent.areaOffsets(movingMatrices.area_3x3,false,0,64))cell(x,y,t.mode==='seed'?400:250);
   }else if(t.pattern==='fixedArea'){
    for(const [x,y]of root.BBTKContent.areaOffsets(t.matrix,!!t.directional,dir,64))events.push({x,y,delay:t.delay,effect:t.areaEffect??null,impact:null,type:t.element});
    for(const [id,x,y]of t.offsetArt||[])flash(x,y,0,id);
    if(t.directionArt){const [id,x,y]=t.directionArt[dir];flash(x,y,0,id);}
    if(t.artMatrix)for(const [x,y]of root.BBTKContent.areaOffsets(t.artMatrix,false,0,64))flash(x,y,0,t.artEffect);
   }else if(t.pattern==='composite'){
    for(const l of t.layers)for(const [x,y]of root.BBTKContent.areaOffsets(l.matrix,!!t.directional,dir,64))events.push({x,y,delay:0,effect:null,impact:l.impact,type:l.element});
   }else if(t.pattern==='storm'||t.pattern==='shoot'){
    // Static preview is only acquisition geometry, not a random visual plan.
    for(const [x,y]of t.pattern==='shoot'?shootOffsets(spec,dir):stormOffsets())cell(x,y,t.pattern==='shoot'?0:400);
   }else if(t.pattern==='twister'){
    // Damage occurs immediately on area_shoot; distant magic is visual-only.
    for(const [x,y]of root.BBTKContent.areaOffsets(shootArea,true,dir))events.push({x,y,delay:0,effect:null,impact:null,type:'dragon'});
    for(const [x,y]of root.BBTKContent.areaOffsets(twisterArt,true,dir)){
     flash(x,y,200,171);flash(x,y,300,172);
    }
   }else if(t.pattern==='powergem'){
    // Source offsets the wave anchor one cell sideways for all four facings.
    const mask=root.BBTKContent.areaOffsets(powerGemArea,true,dir),[lx,ly]=dx===0?[1,0]:[0,1];
    for(let i=1;i<=6;i++)for(const [mx,my]of mask)cell(dx*i+lx+mx,dy*i+ly+my,(i-1)*250);
   }else if(t.pattern==='focus'){
    // Source maps N/E/S/W to rotations 0/2/1/3, not the usual order.
    const mask=root.BBTKContent.areaOffsets([[1,3,1]],true,[0,2,1,3][dir]);
    for(let i=1;i<=7;i++){
     const x=dx*i,y=dy*i,delay=(i-1)*150;
     if(i%2===0)flash(x,y,delay,200);
     for(const [mx,my]of mask)cell(x+mx,y+my,delay);
    }
   }else if(t.pattern==='pump'){
    for(const [x,y]of root.BBTKContent.areaOffsets(pumpArea,false,0))events.push({x,y,delay:0,effect:174,impact:174});
    for(let i=1;i<=5;i++)for(const [d,[vx,vy]]of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
     const x=vx*i,y=vy*i,delay=(i-1)*200;
     flash(x,y,delay,33+d);
     for(const [mx,my]of root.BBTKContent.areaOffsets([[0,3,1]],true,d))events.push({x:x+mx,y:y+my,delay,effect:173,impact:174});
    }
   }else if(t.pattern==='line'){
    const art=Array.isArray(t.flash)?t.flash[dir]:t.flash;
    const lateral=dx===0?[1,0]:[0,1],offset=t.flashOffset?lateral:[0,0];
    for(let i=1;i<=t.count;i++){
     const x=dx*i,y=dy*i,delay=(i-1)*t.interval,show=(i-1)%(t.flashEvery||1)===0;
     const twin=t.hydro&&variant==='twin',span=twin?[-2,-1,0,1,2]:t.width===3?[-1,0,1]:[0];
     if(show&&twin){flash(x+lateral[0],y+lateral[1],delay,art);flash(x-lateral[0],y-lateral[1],delay,art);}
     else if(show&&!t.flashEach)flash(x+offset[0],y+offset[1],delay,art);
     for(const side of span){
      const px=x+lateral[0]*side,py=y+lateral[1]*side;
      if(show&&t.flashEach)flash(px,py,delay,art);
      cell(px,py,delay);
     }
    }
   }else if(t.pattern==='ring'){
    [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].forEach(([x,y],i)=>cell(x,y,i*t.interval));
   }else if(t.pattern==='rays'){
    for(let i=1;i<=t.count;i++)for(const [x,y]of [[0,-i],[0,i],[-i,0],[i,0]])cell(x,y,(i-1)*t.interval);
    for(let i=1;i<=t.diagonals;i++)for(const [x,y]of [[-i,-i],[-i,i],[i,-i],[i,i]])cell(x,y,i*t.interval);
   }
  }
  events.sort((a,b)=>a.delay-b.delay);cache.set(key,events);return events;
 }
 function sourceTimedPlan(move,caster,target=null,name=caster.sourceName||caster.name||caster.key||''){
  const r=sourceSpec(move);if(!r?.timed)return null;
  const dir=target?facingFor(caster,target):caster.dir??2;
  return timedOffsets(r,dir,timedVariant(r,name)).map(p=>({...p,x:caster.x+p.x,y:caster.y+p.y,z:caster.z}));
 }
 W.prototype.sourceCastPosition=function(move,caster,target){
  const spec=sourceSpec(move);
  if(spec?.area?.anchor==='target')return caster.z===target.z;
  if(spec?.timed)return caster.z===target.z&&timedOffsets(spec,facingFor(caster,target),timedVariant(spec,this.sourceCasterName(caster))).some(p=>p.kind!=='flash'&&p.x===target.x-caster.x&&p.y===target.y-caster.y);
  const cells=sourceAreaCells(move,caster,target);return !cells||cells.some(p=>p.x===target.x&&p.y===target.y&&p.z===target.z);
 };
 // Keep explicit getThingPos(...) flashes at their launch snapshot. Delayed
 // doDamageElementTarget references the same living target, not a fixed cell.
 function sourceTargetPlan(move,caster,target,count=undefined){
  const spec=sourceSpec(move);if(!spec?.sequence||!target)return null;
  const events=spec.randomHits?randomTargetEvents(spec.randomHits,Math.max(spec.minHits||2,Math.min(spec.maxHits,count??spec.maxHits))):spec.sequence;
  return events.map(event=>{if(event.kind==='hit')return {...event};
   const p=event.anchor==='caster'?caster:target;
   return {...event,x:p.x+event.dx,y:p.y+event.dy,z:p.z};
  });
 }
 function splitDamageBudget(total,weights){
  total=Math.max(0,Math.round(total));const sum=weights.reduce((a,b)=>a+b,0);let used=0,weight=0;
  return weights.map(w=>{weight+=w;const next=Math.round(total*weight/sum),part=next-used;used=next;return part;});
 }
 function sourceVisualPlan(move,caster,target,name=caster.sourceName||caster.name||caster.key||''){
  const r=sourceSpec(move);if(!r)return null;
  const at=(id,p,delay=0)=>({id,x:p.x,y:p.y,z:p.z,delay});
  if(r.sequence)return (sourceTargetPlan(move,caster,target)||[]).filter(e=>e.effect!==null).map(e=>at(e.effect,e.kind==='hit'?target:e,e.delay));
  if(r.events)return r.events.flatMap(e=>{const p=e.anchor==='caster'?caster:target;return p?[at(e.id,{x:p.x+(e.dx||0),y:p.y+(e.dy||0),z:p.z})]:[];});
  if(r.target!==undefined)return target?[at(r.variantNames?.includes(norm(String(name||'')))?r.variantTarget:r.target,target)]:[];
  if(r.caster!==undefined){const events=[at(r.caster,caster)];if(r.area?.effect!==null&&r.area?.effect!==undefined)events.push(...sourceAreaCells(move,caster,target).map(p=>at(r.area.effect,p)));return events;}
  // Original directional effects read the actor's launch facing. Actual
  // PvE beginActorAction has already faced the target; the arena supplies it.
  const dir=Number.isInteger(caster.dir)&&caster.dir>=0&&caster.dir<=3?caster.dir:2;
  if(r.directions){const [id,dx,dy]=r.directions[dir],events=[at(id,{x:caster.x+dx,y:caster.y+dy,z:caster.z})];if(r.area?.effect!==null&&r.area?.effect!==undefined)events.push(...sourceAreaCells(move,caster,target).map(p=>at(r.area.effect,p)));return events;}
  if(r.area){const id=r.area.directionEffects?.[dir]??r.area.effect;return id===null?[]:sourceAreaCells(move,caster,r.area.anchor==='target'?target:null).map(p=>({...at(id,p),...(r.area.chance?{chance:r.area.chance}:{})}));}
  if(r.timed)return sourceTimedPlan(move,caster,null,name).filter(p=>p.effect!==null).map(p=>at(p.effect,p,p.delay));
  return []; // String Shot only has a distance shoot; projectile art not yet imported.
 }
 W.prototype.moveEffectIds=function(move){
  const r=sourceSpec(move),ids=r?[r.target,r.variantTarget,r.caster,r.sweep,r.area?.effect,r.area?.impact,...(r.area?.directionEffects||[]),...(r.timed?.extraEffects||[]),r.timed?.areaEffect,r.timed?.impact,...(r.timed?.phases||[]).flatMap(p=>[p.effect,p.impact]),...(r.timed?.flashAll!==undefined||r.timed?.flashBase!==undefined?Array.from({length:4},(_,i)=>(r.timed.flashAll??r.timed.flashBase)+i):[]),...(Array.isArray(r.timed?.flash)?r.timed.flash:[r.timed?.flash]),...(r.sequence||[]).map(e=>e.effect),...(r.sequenceEffects||[]),...(r.events||[]).map(e=>e.id),...(r.directions||[]).map(d=>d[0])].filter(id=>id!==undefined&&id!==null):[move.originalRule?.effects?.find(id=>this.data.content?.effects?.[id]&&!this.isCaptureEffect(id))];
  return [...new Set(ids)].filter(id=>id!==undefined&&this.data.content?.effects?.[id]&&!this.isCaptureEffect(id));
 };
 W.prototype.moveEffectId=function(move){return this.moveEffectIds(move)[0]??null;};
 W.prototype.playMoveEffect=function(move,position,caster=this.pet){
  const reviewed=sourceVisualPlan(move,caster,position,this.sourceCasterName(caster));
  const fx=reviewed===null?this.moveEffectId(move):null,plan=reviewed??(fx===null?[]:[{id:fx,x:position.x,y:position.y,z:position.z,delay:0}]);
  let first=null;
  for(const e of plan){if(e.chance&&this.random()>=1/e.chance)continue;const meta=this.data.content?.effects?.[e.id];if(meta&&this.nativeEffect(e.id,e,clamp(meta.frames*75,150,4000),e.delay,e.delay?caster:null)&&first===null)first=Number(e.id);}
  return first;
 };
 // All immediate and timed impacts share the existing offline balance formula.
 W.prototype.balancedMoveAmount=function(move,opponent,primary=true){
  const member=this.team[this.active],rule=move.balance||recipe(move),s=this.form(),special=(move.distance||1)>1||/beam|flame|pulse|psychic|blast|thunder|surf|wave/.test(norm(move.move)),rawAtk=special?s.spatk||s.atk:s.atk,atk=(this.dittoCombatStat?.(special?'spatk':'atk',rawAtk)??rawAtk)*(root.BBTKNature?.multiplier(member,special?'spatk':'atk')??1)*(1+(this.sourceTraitValue?.('bonus_atk')||0)/100);
   const defender=this.catalog[opponent.name],mult=this.sourceDamageMultiplier(move.type,defender),stab=[s.type1,s.type2].includes(move.type)?1.15:1,buff=this.supportBuff?.index===this.active&&this.supportBuff.remaining>0&&this.supportBuff.kind==='attack'?1.2:1;
   const base=(atk*.13+member.level*.18+rule.power-(special?defender.spdef||defender.def:defender.def)*(root.BBTKNature?.multiplier(opponent,special?'spdef':'def')??1)*.055)*(move.kind==='control'?.38:1),amount=mult===0?0:clamp(Math.round(base*stab*Math.min(3,mult)*buff*(1+this.sourceBuffValue('attack'))*(1+(move.sourceFocus||0))*(1+(member.boost||0)*.004)*(primary?1:.65)),3,72);
   const status=this.actorStatuses(this.pet),enemyStatus=this.actorStatuses(opponent),weather=this.supportBuff?.remaining>0&&this.supportBuff.index===this.active&&((this.supportBuff.kind==='sun'&&move.type==='fire')||(this.supportBuff.kind==='rain'&&move.type==='water'))?1.2:1,adjusted=Math.round(amount*weather*(['weaken','blind','confusion'].some(k=>status[k]?.remaining>0)?.75:1)*(enemyStatus.exposed?.remaining>0?1.2:1));const environment=this.data.content?(root.BBTKWeather?.battleFactor(this,move.type,move._sourceRelayOwner||this.pet,opponent)??1):1;return Math.round(adjusted*environment);
 };
 W.prototype.sourceDamageMultiplier=function(type,defender){const raw=effectiveness(type,defender);return raw===0&&this.sourceBuffValue('immuneBreak')>0?1:raw;};
 W.prototype.consumeSourceImmunityBreak=function(type,defender,landed){if(landed>0&&effectiveness(type,defender)===0&&this.sourceBuffValue('immuneBreak')>0)delete this.sourceBuffBank().values.immuneBreak;};
 W.prototype.hitBalancedMove=function(move,opponent,primary=true,budget=null,rollStatus=true){
  if(!opponent.alive)return 0;
  const rule=move.balance||recipe(move),mult=this.sourceDamageMultiplier(move.type,this.catalog[opponent.name]),amount=budget??this.balancedMoveAmount(move,opponent,primary),before=opponent.hp;
  if(amount>0&&mult!==0)this.damage(opponent,amount,move.type);
  else if(mult===0&&rollStatus)this.popups.push({...opponent,text:'Miễn nhiễm',born:this.clock,until:this.clock+800,color:'#bbc8d3'});
  if(opponent.alive&&rollStatus){if((sourceSpec(move)?.hitStatus||sourceSpec(move)?.hitStatuses))this.applyReviewedHitStatus(move,opponent);else if(mult!==0&&rule.status&&this.random()<rule.chance)this.applyStatus(opponent,rule.status,['poison','burn','seed','weaken','exposed','blind'].includes(rule.status)?6000:3000);}
  const landed=before-opponent.hp;this.consumeSourceImmunityBreak(move.type,this.catalog[opponent.name],landed);return landed;
 };
 // A timeline is transient and owns a snapshot of its launch position, not a
 // target coordinate that can follow an enemy. No browser timers or save fields.
 W.prototype.timedMoveValid=function(e){
  if((e.relayOwner||e.move?._sourceRelayOwner)&&this.sourceFollowOwner?.(e.caster)!==(e.relayOwner||e.move._sourceRelayOwner))return false;
  if((e.relayAlly||e.move?._sourceRelayAlly)&&!this.sourceFollowOwner?.(e.caster))return false;
  if(!this.summoned||this.pet!==e.pet||this.team[this.active]!==e.member||e.member.hp<=0||this.form().key!==e.form||this.player.hp<=0||this.player.z!==e.origin.z||e.caster.z!==e.origin.z||this.pet.z!==e.origin.z||this.safe(this.player)||this.safe(this.pet)||this.safe(e.caster)||this.travelState()||this.distance(this.player,e.caster)>14)return false;
  if(this.gymBattle!==e.gym||!!this.storyState().arena?.active!==e.arena)return false;
  if(e.moving?.timed.interrupt&&['sleep','freeze','fear','root'].some(k=>this.actorStatuses(e.caster)[k]?.remaining>0))return false;
  if(e.companion)return (e.caster===this.pet||e.caster.alive&&this.wild.includes(e.caster))&&(!e.auto||this.autoAttack&&!this.detectShiny());
  return e.caster===this.pet||e.caster.alive&&this.wild.includes(e.caster);
 };
 W.prototype.targetSequenceValid=function(e){
  const t=e.primary;
  if(!t||t.z!==e.origin.z||this.safe(t)||this.distance(this.player,t)>12||this.distance(e.caster,t)>e.range||!this.lineOfSight(e.caster,t))return false;
  if(!e.companion)return t===this.pet&&e.member.hp>0;
  return t.alive&&this.wild.includes(t)&&!!t.gym===e.targetGym&&!!t.arena===e.targetArena&&!!t.campaign===e.targetCampaign&&(!e.auto||!this.isShiny(t))&&(!e.farm||!this.inFarmView||this.inFarmView(t));
 };
 W.prototype.sequenceEffect=function(id,p){
  if(id===null)return null;
  const meta=this.data.content.effects[id];
  return meta&&this.nativeEffect(id,p,clamp(meta.frames*75,150,4000))?id:null;
 };
 W.prototype.sourceDash=function(caster,snapshot,target){
  if(caster.z!==snapshot.z||this.distance(this.player,snapshot)>12||this.safe(snapshot)||!this.lineOfSight(caster,snapshot))return false;
  const cells=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;const pos={x:snapshot.x+dx,y:snapshot.y+dy,z:snapshot.z};
   if(this.distance(this.player,pos)>12||this.safe(pos)||!this.canWalk(pos.x,pos.y,pos.z,caster)||this.occupiedNpc(pos.x,pos.y,pos.z)||this.data.world?.pack?.transitions?.[pos.x+','+pos.y+','+pos.z]||!this.lineOfSight(caster,pos)||!this.lineOfSight(pos,target))continue;
   if(this.distance(pos,this.player)===0||caster!==this.pet&&this.distance(pos,this.pet)===0||this.wild.some(w=>w!==caster&&(w.alive||this.isCatchable(w))&&this.distance(w,pos)===0))continue;
   if(this.distance(pos,target)>1)continue;
   cells.push(pos);
  }
  cells.sort((a,b)=>this.distance(caster,a)-this.distance(caster,b)||Math.hypot(caster.x-a.x,caster.y-a.y)-Math.hypot(caster.x-b.x,caster.y-b.y));
  if(!cells.length)return false;
  Object.assign(caster,cells[0]);return true;
 };
 W.prototype.runTargetPulse=function(e,p){
  if(p.kind==='flash'){
   // Explicit source magic uses a position snapshot, not the target's later tile.
   // Focus Punch captures the target position when its 300ms callback lands,
   // not at launch. If the callback was invalid there is no later flash.
   const pos=p.anchor==='hit'?e.hitSnapshot:p;
   if(pos&&pos.z===this.player.z&&this.distance(this.player,pos)<=12&&!this.safe(pos))this.sequenceEffect(p.effect,pos);
   return;
  }
  if(p.kind==='dash'){
   if(this.targetSequenceValid(e)&&!this.statusBlocked(e.caster,'move'))this.sourceDash(e.caster,p,e.primary);
   return;
  }
  if(!this.targetSequenceValid(e))return;
  const t=e.primary,fx=this.sequenceEffect(p.effect,t);
  const move=e.typedSequence?{...e.move,type:p.type,balance:{...(e.move.balance||recipe(e.move)),status:p.status,chance:p.chance}}:e.move;
  const defender=e.companion?this.catalog[t.name]:this.form();
  const rootEach=sourceSpec(e.move)?.rootEach;
  const rollStatus=!rootEach&&!e.statusRolled&&(!e.typedSequence||!!p.status&&effectiveness(move.type,defender)!==0);
  e.hitSnapshot={x:t.x,y:t.y,z:t.z};if(rollStatus)e.statusRolled=true;
  if(e.companion){
   const previous=this.effects.length,inflicted=this.hitBalancedMove(move,t,true,p.amount,rollStatus);
   if(fx!==null)for(const effect of this.effects.slice(previous))effect.nativeId=fx;
   if(rootEach&&inflicted>0&&t.alive)this.applyStatus(t,'root',1000);
   // The reviewed recoil move (Volt Tackle) has one damage event. Never charge recoil on a flash.
   if(rollStatus&&recipe(e.move).recoil)e.member.hp=Math.max(1,e.member.hp-Math.max(2,inflicted*.15));
  }else{
   const amount=p.amount;
   const landed=this.receiveSourceHit(amount,e.caster,e.move);if(rootEach&&landed>0)this.applyStatus(this.pet,'root',1000);
   const rule=move.balance||recipe(move);if(rollStatus&&(sourceSpec(move)?.hitStatus||sourceSpec(move)?.hitStatuses)&&this.sourceStatuses)this.sourceStatuses(move,this.pet,e.caster);else if(rollStatus&&rule.status&&this.random()<.15)this.applyStatus(this.pet,rule.status,2500);
  }
 };
 // Live-centered grouped phases: scan wild actors once per phase, not once
 // per affected cell. A direction captured by Lua remains frozen; only
 // explicitly reviewed live-facing blades read the caster's current dir.
 W.prototype.movingDamagePart=function(e,p,actor,move){
  if(!e.moving.timed.repeat)return null;
  let budgets=e.budgets.get(actor);if(!budgets){budgets=new Map();e.budgets.set(actor,budgets);}
  if(!budgets.has(move.type)){
   const statuses=this.actorStatuses(e.caster),weak=['weaken','blind','confusion'].some(k=>statuses[k]?.remaining>0)?.75:1;
   const amount=e.companion?this.balancedMoveAmount(move,actor,actor===e.primary):this.incomingDamage((4+(e.caster.level||1)*.065)*weak,(move.distance||1)>1,move.type,e.caster);
   budgets.set(move.type,splitDamageBudget(amount,e.weights));
  }
  return budgets.get(move.type)[p.index];
 };
 W.prototype.runMovingPulse=function(e,p){
  const t=e.moving.timed,origin={x:e.caster.x,y:e.caster.y,z:e.caster.z},dir=t.liveDir?(e.caster.dir??e.direction):e.direction;
  const cells=new Set(),allowed=pos=>this.distance(this.player,pos)<=12&&!this.safe(pos)&&this.lineOfSight(origin,pos);
  for(const offset of movingOffsets(e.moving,p,dir)){
   const pos={x:origin.x+offset.x,y:origin.y+offset.y,z:origin.z};
   if(!allowed(pos))continue;
   if(t.rain){const time=randInt(()=>this.random(),0,250);if(randInt(()=>this.random(),1,5)>1){this.nativeProjectile?.(1,{x:pos.x-10,y:pos.y-10,z:pos.z},pos,e,e.born+p.delay+time);const event={...pos,origin:{...origin},kind:'rainFlash',effect:166,delay:p.delay+200+time};const rest=e.pulses.slice(e.next).concat(event).sort((a,b)=>a.delay-b.delay);e.pulses.splice(e.next,e.pulses.length-e.next,...rest);}}
   this.sequenceEffect(offset.effect,pos);
   if(offset.kind!=='flash')cells.add(pos.x+','+pos.y);
  }
  const move=p.type?{...e.move,type:p.type}:e.move;
  if(e.companion){
   for(const actor of this.wild){
    if(!actor.alive||actor.z!==origin.z||!cells.has(actor.x+','+actor.y)||(!e.hit.has(actor)&&e.hit.size>=8)||(!t.repeat&&e.hit.has(actor))||(!e.auto&&actor===e.primary?false:this.isShiny(actor))||!!actor.gym!==e.targetGym||!!actor.arena!==e.targetArena||!!actor.campaign!==e.targetCampaign||e.farm&&this.inFarmView&&!this.inFarmView(actor))continue;
    e.hit.add(actor);
    if(t.statusOnly){if(this.sourceStatuses&&sourceSpec(move)?.hitStatuses)this.sourceStatuses(move,actor,e.caster);else this.applyStatus(actor,t.statusOnly,2500);continue;}
    const amount=this.movingDamagePart(e,p,actor,move),rollStatus=!e.statusActors.has(actor),previous=this.effects.length;
    if(effectiveness(move.type,this.catalog[actor.name])!==0)e.statusActors.add(actor);
    this.hitBalancedMove(move,actor,actor===e.primary,amount,rollStatus);
    const impact=p.impact===p.effect?null:this.sequenceEffect(p.impact,actor),shown=impact??p.effect;
    if(shown!==null)for(const effect of this.effects.slice(previous))effect.nativeId=shown;
   }
  }else if(this.pet.z===origin.z&&cells.has(this.pet.x+','+this.pet.y)&&(t.repeat||!e.hit.has(this.pet))){
   e.hit.add(this.pet);
   if(t.statusOnly){if(this.sourceStatuses&&sourceSpec(move)?.hitStatuses)this.sourceStatuses(move,this.pet,e.caster);else this.applyStatus(this.pet,t.statusOnly,2500);return;}
   const part=this.movingDamagePart(e,p,this.pet,move),statuses=this.actorStatuses(e.caster),weak=['weaken','blind','confusion'].some(k=>statuses[k]?.remaining>0)?.75:1;
   const amount=part??this.incomingDamage((4+(e.caster.level||1)*.065)*weak,(move.distance||1)>1,move.type,e.caster);
   if(p.impact!==p.effect)this.sequenceEffect(p.impact,this.pet);
   this.receiveSourceHit(amount,e.caster,e.move);
   const rule=recipe(move);if(!e.statusActors.has(this.pet)){e.statusActors.add(this.pet);if((sourceSpec(move)?.hitStatus||sourceSpec(move)?.hitStatuses)&&this.sourceStatuses)this.sourceStatuses(move,this.pet,e.caster);else if(effectiveness(move.type,this.form())!==0&&rule.status&&this.random()<.15)this.applyStatus(this.pet,rule.status,2500);}
  }
 };

 // Storms have fixed launch-coordinate art, a live-caster acquisition at
 // 400ms, and subsequent identity-bound target hits. Random art never damages.
 W.prototype.stormTargetValid=function(e,t,origin){
  const range=e.range??(e.storm?.timed.directional?7:4);
  if(!t||t.z!==origin.z||this.safe(t)||this.distance(this.player,t)>12||this.distance(origin,t)>range||this.distance(e.caster,t)>range||!this.lineOfSight(origin,t)||!this.lineOfSight(e.caster,t))return false;
  if(!e.companion)return t===this.pet&&e.member.hp>0;
  return t.alive&&this.wild.includes(t)&&!!t.gym===e.targetGym&&!!t.arena===e.targetArena&&!!t.campaign===e.targetCampaign&&(!this.isShiny(t)||!e.auto&&t===e.primary)&&(!e.farm||!this.inFarmView||this.inFarmView(t));
 };

 // Immediate source shoot-area helper: snapshot at cast and calculate the
 // random callback time from the actual rotated matrix indices. Art rolls
 // are per cell; each occupied cell contributes at most one opponent.
 W.prototype.runShootAcquire=function(e,p,move){
  const spec=e.storm.timed,random=()=>this.random(),origin={...e.origin},dir=e.direction;
  const offsets=shootOffsets(e.storm,dir),[cx,cy]=spec.matrix?matrixCenter(spec.matrix,dir,!!spec.directional):spec.directional?shootCenter(dir):[5,5];
  const actors=e.companion?[e.primary,...this.wild.filter(t=>t!==e.primary)]:[this.pet],byCell=new Map();
  for(const t of actors){
   if(!this.stormTargetValid(e,t,origin))continue;
   const k=(t.x-origin.x)+','+(t.y-origin.y);
   if(!byCell.has(k))byCell.set(k,t);
  }
  const events=[],statuses=this.actorStatuses(e.caster),weak=['weaken','blind','confusion'].some(k=>statuses[k]?.remaining>0)?.75:1;
  // Prioritize the selected target if it is inside the reviewed area, while
  // keeping the eight-opponent safety cap independent of visual events.
  const allowed=new Set(offsets.map(([x,y])=>byCell.get(x+','+y)).filter(Boolean));
  const chosen=new Set(actors.filter(t=>allowed.has(t)).slice(0,8));
  for(const [dx,dy]of offsets){
   const pos={x:origin.x+dx,y:origin.y+dy,z:origin.z},x=cx+dx,y=cy+dy;
   const time=spec.speed*(randInt(random,0,x)+randInt(random,0,y)+1)/2*randInt(random,1,5);
   const first=Math.round(time),art1=spec.art!==null&&randInt(random,1,2)===1,repeat=randInt(random,1,4)===1;
   const second=repeat?Math.round(2*time+randInt(random,100,250)):null;
   if(typeof e.storm.projectile==='number'&&this.distance(this.player,pos)<=12&&!this.safe(pos)&&this.lineOfSight(origin,pos)){
    if(randInt(random,1,2)===1)this.nativeProjectile?.(e.storm.projectile,origin,pos,e,e.born+first);
    if(repeat&&randInt(random,1,2)===1)this.nativeProjectile?.(e.storm.projectile,origin,pos,e,e.born+second);
   }
   if(art1)events.push({...pos,kind:'stormFlash',delay:first,effect:spec.art});
   if(repeat&&spec.art!==null&&randInt(random,1,2)===1)events.push({...pos,kind:'stormFlash',delay:second,effect:spec.art});
   const t=byCell.get(dx+','+dy);if(!chosen.has(t))continue;
   const delays=repeat?[first,second]:[first],budget=e.companion?this.balancedMoveAmount(move,t,t===e.primary):this.incomingDamage((4+(e.caster.level||1)*.065)*weak,(move.distance||1)>1,move.type,e.caster);
   const amounts=splitDamageBudget(budget,delays.map(()=>1));
   delays.forEach((delay,i)=>events.push({kind:'stormHit',target:t,origin,delay,amount:amounts[i],rollStatus:i===0}));
  }
  const rest=e.pulses.slice(e.next).concat(events).sort((a,b)=>a.delay-b.delay);
  e.pulses.splice(e.next,e.pulses.length-e.next,...rest);
 };

 // Composite source helpers use multiple distinct masks/elements. Acquire
 // all target identities once; combine overlaps into a single weighted
 // offline damage budget instead of multiplying the budget per layer.
 W.prototype.runCompositeAcquire=function(e){
  const spec=e.storm.timed,origin={...e.origin},dir=e.direction,random=()=>this.random(),actors=e.companion?[e.primary,...this.wild.filter(t=>t!==e.primary)]:[this.pet];
  const byCell=new Map(),byActor=new Map(),events=[];
  for(const t of actors){if(!this.stormTargetValid(e,t,origin))continue;const k=(t.x-origin.x)+','+(t.y-origin.y);if(!byCell.has(k))byCell.set(k,t);}
  const offsets=spec.layers.map(l=>root.BBTKContent.areaOffsets(l.matrix,!!spec.directional,dir,64));
  const allowed=new Set(offsets.flat().map(([x,y])=>byCell.get(x+','+y)).filter(Boolean)),chosen=new Set(actors.filter(t=>allowed.has(t)).slice(0,8));
  spec.layers.forEach((l,index)=>{
   const [cx,cy]=matrixCenter(l.matrix,dir,spec.directional);
   for(const [dx,dy]of offsets[index]){
    const pos={x:origin.x+dx,y:origin.y+dy,z:origin.z};
    const time=l.speed?l.speed*(randInt(random,0,cx+dx)+randInt(random,0,cy+dy)+1)/2*randInt(random,1,5):0;
    const first=Math.round(time),repeat=!!l.speed&&randInt(random,1,4)===1,second=repeat?Math.round(2*time+randInt(random,100,250)):null;
    const projectile=l.projectile??(Array.isArray(e.storm.projectile)?e.storm.projectile[index]:e.storm.projectile);if(projectile!==undefined&&this.distance(this.player,pos)<=12&&!this.safe(pos)&&this.lineOfSight(origin,pos)){if(randInt(random,1,2)===1)this.nativeProjectile?.(projectile,origin,pos,e,e.born+first);if(repeat&&randInt(random,1,2)===1)this.nativeProjectile?.(projectile,origin,pos,e,e.born+second);}
    if(l.art!==null&&randInt(random,1,2)===1)events.push({...pos,kind:'stormFlash',delay:first,effect:l.art});
    if(repeat&&l.art!==null&&randInt(random,1,2)===1)events.push({...pos,kind:'stormFlash',delay:second,effect:l.art});
    const actor=byCell.get(dx+','+dy);if(!chosen.has(actor))continue;
    const list=byActor.get(actor)||[];byActor.set(actor,list);
    const delays=repeat?[first,second]:[first];
    for(const delay of delays)list.push({kind:'stormHit',target:actor,origin,delay,element:l.element,impact:l.impact,weight:l.weight/delays.length});
   }
  });
  const statuses=this.actorStatuses(e.caster),weak=['weaken','blind','confusion'].some(k=>statuses[k]?.remaining>0)?.75:1;
  for(const [actor,list]of byActor){
   list.sort((a,b)=>a.delay-b.delay);const weights=list.map(p=>p.weight),budgets=new Map();
   list.forEach((p,i)=>{
    const move={...e.move,type:p.element};
    if(!budgets.has(p.element))budgets.set(p.element,splitDamageBudget(e.companion?this.balancedMoveAmount(move,actor,actor===e.primary):this.incomingDamage((4+(e.caster.level||1)*.065)*weak,(move.distance||1)>1,p.element,e.caster),weights));
    p.amount=budgets.get(p.element)[i];p.rollStatus=i===0;events.push(p);
   });
  }
  const rest=e.pulses.slice(e.next).concat(events).sort((a,b)=>a.delay-b.delay);e.pulses.splice(e.next,e.pulses.length-e.next,...rest);
 };
 // Seed Bomb and Water Sport capture actor identities at cast, unlike storm acquisition at400ms.
 W.prototype.runSnapshotAcquire=function(e,move){
  const spec=e.storm.timed,origin={...e.origin},offsets=root.BBTKContent.areaOffsets(movingMatrices.area_3x3,false,0,64),cells=new Set(offsets.map(([x,y])=>(origin.x+x)+','+(origin.y+y))),actors=e.companion?[e.primary,...this.wild.filter(t=>t!==e.primary)]:[this.pet],chosen=[],occupied=new Set(),events=[];
  for(const t of actors){if(chosen.length>=8)break;if(!this.stormTargetValid(e,t,origin)||!cells.has(t.x+','+t.y)||occupied.has(t.x+','+t.y))continue;chosen.push(t);occupied.add(t.x+','+t.y);}
  e.seedTargets=chosen.length;
  for(const [dx,dy]of offsets){
   const pos={x:origin.x+dx,y:origin.y+dy,z:origin.z},sky={x:pos.x-10,y:pos.y-10,z:pos.z};
   if(this.safe(pos)||!this.lineOfSight(origin,pos)||this.distance(this.player,pos)>12)continue;
   if(spec.mode==='seed'){
    const time=randInt(()=>this.random(),0,250);
    if(randInt(()=>this.random(),1,3)<2){this.nativeProjectile?.(0,sky,pos,e,e.born+time);events.push({...pos,kind:'stormFlash',delay:200+time,effect:176});}
    if(randInt(()=>this.random(),1,2)===1){this.nativeProjectile?.(0,sky,pos,e,e.born+300+time);events.push({...pos,kind:'stormFlash',delay:500+time,effect:176});}
   }else{
    this.nativeProjectile?.(1,origin,sky,e,e.born);this.nativeProjectile?.(1,sky,pos,e,e.born+200);events.push({...pos,kind:'stormFlash',delay:250,effect:173});
   }
  }
  const statuses=this.actorStatuses(e.caster),weak=['weaken','blind','confusion'].some(k=>statuses[k]?.remaining>0)?.75:1;
  for(const target of chosen){const budget=e.companion?this.balancedMoveAmount(move,target,target===e.primary):this.incomingDamage((4+(e.caster.level||1)*.065)*weak,true,move.type,e.caster);events.push({kind:'stormHit',target,origin,delay:spec.mode==='seed'?400:250,amount:budget,rollStatus:false});}
  const rest=e.pulses.slice(e.next).concat(events).sort((a,b)=>a.delay-b.delay);e.pulses.splice(e.next,e.pulses.length-e.next,...rest);
 };
 W.prototype.runStormPulse=function(e,p){
  if(p.kind==='stormFlash'){
   if(p.z===this.player.z&&this.distance(this.player,p)<=12&&!this.safe(p)&&this.lineOfSight(e.origin,p))this.sequenceEffect(p.effect,p);
   return;
  }
  const random=()=>this.random(),spec=e.storm.timed,move={...e.move,type:p.element||spec.element};
  if(p.kind==='stormAcquire'){
   if(spec.pattern==='snapshot'){this.runSnapshotAcquire(e,move);return;}
   if(spec.pattern==='shoot'){this.runShootAcquire(e,p,move);return;}
   if(spec.pattern==='composite'){this.runCompositeAcquire(e);return;}
   const origin={x:e.caster.x,y:e.caster.y,z:e.caster.z};
   const cells=new Set(stormOffsets().map(([x,y])=>(origin.x+x)+','+(origin.y+y)));
   const actors=e.companion?[e.primary,...this.wild.filter(t=>t!==e.primary)]:[this.pet],hits=[],occupied=new Set();
   for(const t of actors){
    if(occupied.size>=8)break;
    if(!this.stormTargetValid(e,t,origin))continue;
    const cell=t.x+','+t.y;if(!cells.has(cell)||occupied.has(cell))continue;
    occupied.add(cell);
    // Source helper uses 1-based matrix indices. The optional second callback
    // is scheduled at time+random(100,250), then delays its hit by time again.
    const x=t.x-origin.x+5,y=t.y-origin.y+5,time=5*(randInt(random,0,x)+randInt(random,0,y)+1)/2*randInt(random,1,5);
    const repeat=randInt(random,1,4)===1,delays=[Math.round(400+time)];
    if(repeat)delays.push(Math.round(400+2*time+randInt(random,100,250)));
    const statuses=this.actorStatuses(e.caster),weak=['weaken','blind','confusion'].some(k=>statuses[k]?.remaining>0)?.75:1;
    const budget=e.companion?this.balancedMoveAmount(move,t,t===e.primary):this.incomingDamage((4+(e.caster.level||1)*.065)*weak,(move.distance||1)>1,move.type,e.caster);
    const amounts=splitDamageBudget(budget,delays.map(()=>1));
    delays.forEach((delay,i)=>hits.push({kind:'stormHit',target:t,origin,delay,amount:amounts[i],rollStatus:i===0}));
   }
   const rest=e.pulses.slice(e.next).concat(hits).sort((a,b)=>a.delay-b.delay);
   e.pulses.splice(e.next,e.pulses.length-e.next,...rest);
   return;
  }
  if(p.kind!=='stormHit'||!this.stormTargetValid(e,p.target,p.origin))return;
  if(spec.mode==='seed'){const roll=randInt(()=>this.random(),1,2),amount=Math.round(p.amount*roll/2),landed=e.companion?this.hitBalancedMove(move,p.target,p.target===e.primary,amount,false):this.receiveSourceHit(amount,e.caster,e.move);if(landed>0&&e.seedTargets){const max=e.companion?100:e.caster.maxHp||100,remaining=Math.max(0,max*.20-(e.seedHealed||0)),wanted=max*.10*roll/e.seedTargets,allowed=Math.floor((Math.min(remaining,wanted)+1e-8)*1000)/1000;e.seedHealed=Math.round(((e.seedHealed||0)+this.healSourceActor(e.caster,allowed/max))*1000)/1000;}return;}
  const t=p.target,fx=this.sequenceEffect(p.impact===undefined?spec.impact:p.impact,t);
  if(e.companion){
   const previous=this.effects.length;
   this.hitBalancedMove(move,t,t===e.primary,p.amount,p.rollStatus);
   if(fx!==null)for(const effect of this.effects.slice(previous))effect.nativeId=fx;
  }else{
   this.receiveSourceHit(p.amount,e.caster,e.move);
   const rule=move.balance||recipe(move);if(p.rollStatus){if((sourceSpec(move)?.hitStatus||sourceSpec(move)?.hitStatuses)&&this.sourceStatuses)this.sourceStatuses(move,this.pet,e.caster);else if(rule.status&&this.random()<.15)this.applyStatus(this.pet,rule.status,2500);}
  }
 };
 W.prototype.runTimedPulse=function(e,p){
  if(p.kind==='rainFlash'){if(p.z===this.player.z&&!this.safe(p)&&this.distance(this.player,p)<=12&&this.lineOfSight(p.origin,p))this.sequenceEffect(p.effect,p);return;}
  if(e.storm){this.runStormPulse(e,p);return;}
  if(e.sequence){this.runTargetPulse(e,p);return;}
  if(e.moving){this.runMovingPulse(e,p);return;}
  // A source sweep stays anchored at launch and may be dodged. Preserve local
  // line-of-sight/safe-zone guards even though the original Lua area helper did
  // not enforce them. Each actor receives at most one impact per cast.
  if(this.distance(this.player,p)>12||this.safe(p)||!this.lineOfSight(e.origin,p))return;
  let fx=this.sequenceEffect(p.effect,p);
  if(p.kind==='flash')return; // Visual-only source anchors must never hit creatures.
  const move=p.type?{...e.move,type:p.type}:e.move;
  if(e.companion){
   for(const w of this.wild){
    if(e.hit.size>=8)break;
    if(!w.alive||e.hit.has(w)||w.x!==p.x||w.y!==p.y||w.z!==p.z||this.safe(w)||(!e.auto&&w===e.primary?false:this.isShiny(w))||!!w.gym!==e.targetGym||!!w.arena!==e.targetArena||!!w.campaign!==e.targetCampaign||e.farm&&this.inFarmView&&!this.inFarmView(w))continue;
    e.hit.add(w);if(sourceSpec(move)?.statusOnly){this.applyReviewedHitStatus(move,w);continue;}const previousEffects=this.effects.length;this.hitBalancedMove(move,w,w===e.primary);
    const impact=p.impact===undefined||p.impact===fx?null:this.sequenceEffect(p.impact,w),shown=impact??fx;
    if(shown!==null)for(const effect of this.effects.slice(previousEffects))effect.nativeId=shown;
   }
  }else if(!e.hit.has(this.pet)&&this.pet.x===p.x&&this.pet.y===p.y&&this.pet.z===p.z){
   e.hit.add(this.pet);if(sourceSpec(move)?.statusOnly){this.applyReviewedHitStatus(move,this.pet);return;}if(p.impact!==undefined&&p.impact!==fx)this.sequenceEffect(p.impact,this.pet);const statuses=this.actorStatuses(e.caster),weak=['weaken','blind','confusion'].some(k=>statuses[k]?.remaining>0)?.75:1;
   const hit=this.incomingDamage((4+(e.caster.level||1)*.065)*weak,(move.distance||1)>1,move.type,e.caster);
   this.receiveSourceHit(hit,e.caster,e.move);
   const rule=recipe(move);if((sourceSpec(move)?.hitStatus||sourceSpec(move)?.hitStatuses)&&this.sourceStatuses)this.sourceStatuses(move,this.pet,e.caster);else if(rule.status&&this.random()<.15)this.applyStatus(this.pet,rule.status,2500);
  }
 };
 W.prototype.advanceTimedMove=function(e){
  while(e.next<e.pulses.length&&e.born+e.pulses[e.next].delay<=this.clock){
   if(!this.timedMoveValid(e))return false;
   const p=e.pulses[e.next++];this.runTimedPulse(e,p);
  }
  return e.next<e.pulses.length&&this.timedMoveValid(e);
 };
 W.prototype.startTimedMove=function(move,caster,primary){
  const spec=sourceSpec(move),moving=spec?.timed?.pattern==='moving'?spec:null,storm=['storm','shoot','composite','snapshot'].includes(spec?.timed?.pattern)?spec:null,name=this.sourceCasterName(caster);
  if(spec?.sourceElement)move={...move,type:spec.sourceElement};
  if(spec?.distancePower)move={...move,balance:{...(move.balance||recipe(move)),power:clamp(7+this.distance(caster,primary)*2,4,18)}};
  const hits=spec?.randomHits?randInt(()=>this.random(),spec.minHits||2,spec.maxHits):undefined;
  const targetPulses=sourceTargetPlan(move,caster,primary,hits);
  // Source recursive i=0..16 (Earthquake/Gas) or i=0..9 (Hurricane/Rollout)
  // always runs; the next two indices independently test the source RNG.
  // Choose the equivalent bounded count distribution once at launch.
  const min=moving?.timed.recurMin||17;
  const count=moving?.timed.rain?randInt(()=>this.random(),6,9):moving?.timed.statusOnly?randInt(()=>this.random(),min,min+2):moving?.timed.recur?(min+(this.random()<1/3?0:this.random()<2/3?1:2)):min+2;
  const pulses=targetPulses||(storm?(storm.timed.pattern!=='storm'?[{kind:'stormAcquire',delay:0}]:[...stormArtPlan(caster,storm,()=>this.random()),{kind:'stormAcquire',delay:400}].sort((a,b)=>a.delay-b.delay)):moving?movingPhases(moving,timedVariant(moving,name),count).map((p,index)=>({...p,index})):sourceTimedPlan(move,caster,null,name));if(!pulses?.length)return false;
  const companion=move._sourceRelaySide??(caster===this.pet||!!move._sourceRelayAlly);
  // Validate replacement before committing it. A rejected launch must not
  // erase a still-running sequence, even from the same caster.
  const retained=(this._timedMoves||[]).filter(e=>e.caster!==caster&&this.timedMoveValid(e));
  // Reserve one of the 64 slots for the player. One active sequence per actor.
  if(!companion&&retained.length>=63)return false;
  const e={move,caster,primary,companion,pet:this.pet,member:this.team[this.active],form:this.form().key,origin:{x:caster.x,y:caster.y,z:caster.z},gym:this.gymBattle,arena:!!this.storyState().arena?.active,targetGym:!!primary?.gym,targetArena:!!primary?.arena,targetCampaign:!!primary?.campaign,auto:companion&&!!this.autoAttack,farm:companion&&(this._farmSelectedId===primary?.id||!!this.autoAttack),pulses,born:this.clock,next:0,hit:new Set(),direction:primary?facingFor(caster,primary):(caster.dir??2)};
  if(storm){e.storm=storm;e.direction=primary?facingFor(caster,primary):(caster.dir??2);}
  if(moving){e.moving=moving;e.direction=caster.dir??(primary?facingFor(caster,primary):2);e.weights=pulses.map(p=>p.weight);e.budgets=new Map();e.statusActors=new Set();}
  if(!this.timedMoveValid(e))return false;
  if(targetPulses){
   e.sequence=true;e.range=companion?(move.kind==='control'?Math.max(4,move.distance||1):move.target===false?4:move.distance||1):move.distance||1;
   if(!this.targetSequenceValid(e))return false;
   const statuses=this.actorStatuses(caster),weak=['weaken','blind','confusion'].some(k=>statuses[k]?.remaining>0)?.75:1;
   const budget=companion?this.balancedMoveAmount(move,primary):this.incomingDamage((4+(caster.level||1)*.065)*weak,(move.distance||1)>1,move.type,caster);
   const impacts=pulses.filter(p=>p.kind==='hit');
   if(spec.typedSequence){
    // Independent source branch/weight draws are made once at cast, not on
    // UI frames. Shares use a common denominator and per-element offline budget.
    e.typedSequence=true;for(const p of impacts)Object.assign(p,triAttackRoll(()=>this.random()));
    const weights=impacts.map(p=>p.weight),byType=new Map();
    impacts.forEach((p,i)=>{
     if(!byType.has(p.type)){
      const typed={...move,type:p.type};
      const total=companion?this.balancedMoveAmount(typed,primary):this.incomingDamage((4+(caster.level||1)*.065)*weak,(move.distance||1)>1,p.type,caster);
      byType.set(p.type,splitDamageBudget(total,weights));
     }
     p.amount=byType.get(p.type)[i];
    });
   }else{const amounts=splitDamageBudget(budget,impacts.map(p=>p.weight));impacts.forEach((p,i)=>p.amount=amounts[i]);}
   e.budget=budget;e.statusRolled=false;
  }
  // Commit only after all geometry/context checks, before effects/pulses.
  this._timedMoves=retained;
  for(const p of pulses)if(typeof p.projectile==='number'&&p.z===this.player.z&&this.distance(this.player,p)<=12&&!this.safe(p)&&this.lineOfSight(e.origin,p))this.nativeProjectile?.(p.projectile,{x:p.x-10,y:p.y-10,z:p.z},p,e,e.born+p.launchDelay);
  if(this.advanceTimedMove(e))this._timedMoves.push(e);return true;
 };
 W.prototype.advanceTimedMoves=function(){if(this._timedMoves?.length)this._timedMoves=this._timedMoves.filter(e=>this.advanceTimedMove(e));};

 // Transient buffs belong to the summoned actor + current member/form/floor.
 // Recasting a category replaces it (no stacking beyond offline cap).
 W.prototype.sourceBuffBank=function(){
  const b=this._sourceBuffs;
  if(b&&(!this.summoned||this.pet!==b.pet||this.team[this.active]!==b.member||b.member.hp<=0||this.form().key!==b.form||this.pet.z!==b.z||this.travelState()))this._sourceBuffs=null;
  return this._sourceBuffs;
 };
 W.prototype.sourceBuffValue=function(kind){
  const b=this.sourceBuffBank()?.values[kind];return b&&b.until>this.clock?b.value:0;
 };
 W.prototype.setSourceBuffs=function(spec){
  let b=this.sourceBuffBank();
  if(!b)b=this._sourceBuffs={pet:this.pet,member:this.team[this.active],form:this.form().key,z:this.pet.z,values:{},visuals:{}};
  const until=this.clock+spec.supportSeconds*1000;
  for(const [kind,value]of Object.entries(spec.supportBuffs))b.values[kind]={value,until};
  if(spec.supportRepeat&&spec.caster!==undefined)b.visuals[spec.caster]={until,next:this.clock+1000,kinds:Object.keys(spec.supportBuffs)};
 };
 W.prototype.tickSourceBuffs=function(){
  const b=this.sourceBuffBank();if(!b)return;
  for(const [k,v]of Object.entries(b.values))if(v.until<=this.clock)delete b.values[k];
  for(const [id,v]of Object.entries(b.visuals)){
   if(v.until<=this.clock||v.kinds&&!v.kinds.some(k=>this.sourceBuffValue(k)>0))delete b.visuals[id];
   else if(v.next<=this.clock){this.sequenceEffect(Number(id),this.pet);v.next=this.clock+1000;}
  }
  if(!Object.keys(b.values).length)this._sourceBuffs=null;
 };
 W.prototype.takeSourceFocus=function(move){
  const bonus=this.sourceBuffValue('focus');
  if(!bonus||move.kind!=='damage'||sourceSpec(move)?.statusOnly)return move;
  delete this.sourceBuffBank().values.focus;
  return {...move,sourceFocus:bonus};
 };
 // Route actual incoming combat impacts through a single recipient. Reflect
 // never uses the selected target as a proxy for the attacking creature.
 W.prototype.receiveSourceHit=function(amount,attacker){
  const member=this.team[this.active];if(!this.summoned||member.hp<=0||amount<=0||this.sourceBuffValue('invisible'))return 0;
  const protect=this.sourceBuffValue('protect'),hit=Math.max(1,Math.round(amount*(1-protect)))/(this.data.pokemonSizes?(this.pokemonSize?.(member)??1):1),before=member.hp;
  member.hp=Math.max(0,member.hp-hit);this.markHurt(this.pet,350);
  const reflected=this.sourceBuffValue('reflect')||(this.supportBuff?.kind==='reflect'&&this.supportBuff.index===this.active&&this.supportBuff.remaining>0?.20:0);
  if(reflected&&attacker?.alive&&this.wild.includes(attacker)&&this.distance(this.pet,attacker)<=7&&this.distance(this.player,attacker)<=12&&!this.safe(this.pet)&&!this.safe(attacker)&&!this.safe(this.player)&&this.lineOfSight(this.pet,attacker)&&(!this.isShiny(attacker)||!this.autoAttack&&attacker===this.target)){
   const retaliation=Math.min(8,Math.round((before-member.hp)*reflected));if(retaliation>0)this.damage(attacker,retaliation,'normal');
  }
  return before-member.hp;
 };
 W.prototype.applySourceStatusArea=function(move,primary=null){
  const spec=sourceSpec(move),cells=spec?.single&&primary?[primary]:sourceAreaCells(move,this.pet,primary);if(!spec?.sourceStatusSeconds||!cells)return false;
  if(this.safe(this.player)||this.safe(this.pet))return false;
  const keys=new Set(cells.map(p=>p.x+','+p.y)),actors=spec.single?[primary]:primary?[primary,...this.wild.filter(w=>w!==primary)]:this.wild;
  const focused=spec.focusStatusSeconds&&this.sourceBuffValue('focus');
  const duration=(focused?spec.focusStatusSeconds:spec.sourceStatusSeconds)*1000;
  if(focused)delete this.sourceBuffBank().values.focus;
  let count=0;
  for(const w of actors){
   if(count>=8)break;
   if(!w.alive||w.z!==this.pet.z||!keys.has(w.x+','+w.y)||this.distance(this.player,w)>12||this.safe(w)||!this.lineOfSight(this.pet,w)||this.isShiny(w)&&(this.autoAttack||w!==primary)||!!w.gym!==!!primary?.gym||!!w.arena!==!!primary?.arena||!!w.campaign!==!!primary?.campaign||this._farmSelectedId&&this.inFarmView&&!this.inFarmView(w))continue;
   count++;if(spec.hitStatuses&&this.sourceStatuses)this.sourceStatuses(focused?{...move,_sourceSpec:{...spec,hitStatuses:spec.hitStatuses.map(effect=>effect.kind===spec.statusOnly?{...effect,seconds:duration/1000}:effect)}}:move,w);else this.applyStatus(w,spec.statusOnly,duration);
  }
  this.playMoveEffect(move,spec.single?primary:this.pet,this.pet);return true;
 };

 // Source healing is separate from generic support/guard. HP is normalized
 // for the companion and uses actual maxHp for wild; no transient visual state is saved.
 W.prototype.healSourceActor=function(actor,fraction,showPopup=true){
  const own=actor===this.pet,member=this.team[this.active];if(own?(!this.summoned||member.hp<=0):(!actor?.alive||!this.wild.includes(actor)))return 0;
  const max=own?100:actor.maxHp||100,before=own?member.hp:actor.hp,next=Math.min(max,Math.round((before+max*fraction)*1000)/1000);
  if(own)member.hp=next;else actor.hp=next;
  const amount=next-before;if(amount>0&&showPopup)this.popups.push({x:actor.x,y:actor.y,z:actor.z,text:'+'+Math.round(amount),born:this.clock,until:this.clock+900,color:'#56b786'});return amount;
 };
 W.prototype.sourceHeal=function(move,caster=this.pet){
  const rule=sourceSpec(move)?.heal;if(!rule)return false;
  const own=caster===this.pet,name=norm(this.sourceCasterName(caster)),species=own?this.form():this.catalog[caster.name];
  if(own?(!this.summoned||this.team[this.active].hp<=0):(!caster.alive||!this.wild.includes(caster)))return false;
  const primary=rule.primaryTypes?.includes(species.type1),focused=own&&rule.focus&&this.sourceBuffValue('focus')>0||!own&&rule.focus&&this.wildBuffValue?.(caster,'focus')>0;
  const fraction=(primary?rule.balancedPrimary:rule.balanced)*(focused?rule.focus:1);
  if(focused){if(own)delete this.sourceBuffBank().values.focus;else delete this.wildBuffBank(caster).values.focus;}
  this.healSourceActor(caster,fraction);this.playMoveEffect(move,caster,caster);
  if(rule.selfSleep){
   const variant=rule.variants[name],seconds=variant?.seconds||rule.selfSleep;
   // A voluntary Rest must work through the enemy status-immunity window and Invisible.
   this.actorStatuses(caster).sleep={remaining:seconds*1000,tick:1000};caster.statusImmuneUntil=Math.max(caster.statusImmuneUntil||0,this.clock+seconds*1000+5000);
   this._sourceRests=this._sourceRests||new Map();this._sourceRests.set(caster,{member:this.team[this.active],pet:this.pet,form:this.form().key,z:caster.z,next:this.clock+1000,until:this.clock+seconds*1000,look:variant?.look,outfitUntil:this.clock+(variant?.outfitSeconds||0)*1000});
  }
  return true;
 };
 W.prototype.sourceRestState=function(actor){
  const state=this._sourceRests?.get(actor);if(!state)return null;
  if(!this.summoned||this.pet!==state.pet||this.team[this.active]!==state.member||state.member.hp<=0||this.form().key!==state.form||actor.z!==state.z||this.player.z!==state.z||this.travelState()||!this.actorStatuses(actor).sleep?.remaining||actor!==this.pet&&(!actor.alive||!this.wild.includes(actor))){this._sourceRests.delete(actor);return null;}return state;
 };
 W.prototype.sourceVisualOutfit=function(actor){const state=this.sourceRestState(actor);return state?.look&&this.clock<state.outfitUntil&&this.data.content.outfits[state.look]?state.look:null;};
 W.prototype.tickSourceRests=function(){if(!this._sourceRests)return;for(const actor of this._sourceRests.keys()){const state=this.sourceRestState(actor);if(state&&state.next<=this.clock&&this.clock<state.until){this.sequenceEffect(146,actor);state.next=this.clock+1000;}}};
 W.prototype.sourceSleepStrike=function(move,caster,target){
  const spec=sourceSpec(move),own=caster===this.pet,rule=spec?.sleepStrike;if(!rule)return null;
  if(!this.summoned||this.team[this.active].hp<=0||caster.z!==target.z||this.safe(this.player)||this.safe(caster)||this.safe(target)||!this.lineOfSight(caster,target)||this.distance(caster,target)>(move.distance||1)||(own?(!target.alive||!this.wild.includes(target)):(!caster.alive||!this.wild.includes(caster)||target!==this.pet)))return 0;
  this.playMoveEffect(move,target,caster);
  if(!(this.actorStatuses(target).sleep?.remaining>0))return 0;
  let focused=false;if(own){const next=this.takeSourceFocus(move);focused=!!next.sourceFocus;move=next;}
  move={...move,type:spec.sourceElement,balance:{...(move.balance||recipe(move)),power:rule.power,status:null,drain:false}};
  let landed=0;
  if(own)landed=this.hitBalancedMove(move,target,true,null,false);
  else if(effectiveness(move.type,this.form())!==0)landed=this.receiveSourceHit(this.incomingDamage(4+(caster.level||1)*.065,true,move.type,caster),caster,move);
  // Nightmare only displays '+' in Lua; it never calls doCreatureAddHealth.
  if(landed>0&&rule.heal)this.healSourceActor(caster,focused?rule.focusHeal:rule.heal);
  return landed;
 };
 W.prototype.sourceSupportArea=function(effect){
  for(const [dx,dy]of root.BBTKContent.areaOffsets(movingMatrices.area_3x3,false,0,64)){const p={x:this.pet.x+dx,y:this.pet.y+dy,z:this.pet.z};if(this.distance(this.player,p)<=12&&this.lineOfSight(this.pet,p))this.sequenceEffect(effect,p);}
 };
 W.prototype.sourceEmergency=function(spec){
  const statuses=this.actorStatuses(this.pet);for(const name of spec.sourceCleanse)delete statuses[name];const bank=this.sourceBuffBank();if(bank)delete bank.values.attack;
  this.sourceSupportArea(spec.supportAreaEffect);return true;
 };
 W.prototype.sourceFollowMe=function(spec){
  if(this.safe(this.player)||this.safe(this.pet))return false;
  const primary=this.target,actors=[primary,...this.wild.filter(a=>a!==primary)],chosen=[];
  for(const actor of actors){if(chosen.length>=8)break;if(!actor?.alive||!this.wild.includes(actor)||actor.z!==this.pet.z||this.distance(this.pet,actor)>4||this.safe(actor)||!this.lineOfSight(this.pet,actor)||this.isShiny(actor)&&actor!==primary||primary&&(!!actor.gym!==!!primary.gym||!!actor.arena!==!!primary.arena||!!actor.campaign!==!!primary.campaign)||!primary&&(actor.gym||actor.arena||actor.campaign)||(this._farmSelectedId||this.autoAttack)&&this.inFarmView&&!this.inFarmView(actor))continue;
   if((this.actorStatuses(actor).silence?.remaining||0)>=spec.supportSeconds*1000)continue;this.applyStatus(actor,'silence',spec.supportSeconds*1000);chosen.push({actor,status:this.actorStatuses(actor).silence});
  }
  this._sourceFollow={pet:this.pet,member:this.team[this.active],form:this.form().key,z:this.pet.z,until:this.clock+spec.supportSeconds*1000,visualUntil:this.clock+spec.supportVisualSeconds*1000,next:this.clock+1000,chosen};this.sequenceEffect(spec.caster,this.pet);return true;
 };
 W.prototype.tickSourceFollow=function(){
  const e=this._sourceFollow;if(!e)return;
  const valid=this.summoned&&this.pet===e.pet&&this.team[this.active]===e.member&&e.member.hp>0&&this.form().key===e.form&&this.pet.z===e.z&&this.player.z===e.z&&!this.travelState()&&e.until>this.clock;
  if(!valid){for(const r of e.chosen){const statuses=this.actorStatuses(r.actor);if(statuses.silence===r.status)delete statuses.silence;}this._sourceFollow=null;return;}
  if(this.clock<e.visualUntil&&this.clock>=e.next){this.sequenceEffect(192,this.pet);e.next=this.clock+1000;}
 };
 W.prototype.applyReviewedOwnedBuff=function(move,reviewed=sourceSpec(move)){if(!reviewed?.supportBuffs||reviewed.requiresUnprotected&&this.sourceBuffValue('protect')>0)return false;let adjusted=reviewed;if(reviewed.supportFocusSeconds&&this.sourceBuffValue('focus')>0){delete this.sourceBuffBank().values.focus;adjusted={...reviewed,supportSeconds:reviewed.supportFocusSeconds};}this.setSourceBuffs(adjusted);if(reviewed.supportAreaEffect!==undefined)this.sourceSupportArea(reviewed.supportAreaEffect);this.playMoveEffect(move,this.pet);this.message(move.move+' · hiệu lực '+adjusted.supportSeconds+' giây.');return true;};
 const cast=W.prototype.cast,perform=W.prototype.performCast;
 W.prototype.cast=function(slot){
  if(!this.data.content)return cast.call(this,slot);const member=this.team[this.active],move=this.activeMoves()[slot];
  if(!move||!this.summoned||member.hp<=0||(this.castReadyAt||0)>this.clock||this.statusBlocked(this.pet)||this.travelState()||(this.swapUntil||0)>this.clock)return false;
  if(move.kind==='support'||sourceSpec(move)?.supportBuffs){
   if(member.level<move.lvl||this.cooldownLeft(slot)>0)return false;
   const reviewed=sourceSpec(move);
   if((reviewed?.selfStatusArea||reviewed?.sourceFollow)&&(this.safe(this.player)||this.safe(this.pet)))return false;
   if(reviewed?.requiresUnprotected&&this.sourceBuffValue('protect')>0)return false;
   this.cooldowns=this.combatBank();this.cooldowns[move.index]=this.clock+(this.sourceCooldownMs?.(move.cd)??move.cd*1000);this.castReadyAt=this.clock+450;this.beginActorAction(this.pet,move,650);
   if(reviewed?.sourceCleanse){this.sourceEmergency(reviewed);this.message(move.move+' · giải trạng thái.');return true;}
   if(reviewed?.sourceFollow){this.sourceFollowMe(reviewed);this.message(move.move+' · thu hút và câm lặng trong 5 giây.');return true;}
   if(reviewed?.special&&this.performSourceSpecial){this.performSourceSpecial(move,this.pet,this.target);return true;}
   if(reviewed?.heal){this.sourceHeal(move);this.message(move.move+' · hồi phục.');return true;}
   if(reviewed?.supportBuffs)return this.applyReviewedOwnedBuff(move,reviewed);
   if(reviewed?.selfStatusArea){this.applySourceStatusArea(move,this.target?.alive?this.target:null);this.message(move.move+' · câm lặng theo vùng.');return true;}
   const name=norm(move.move),heal=/recover|rest|softboiled|synthesis|roost|healarea/.test(name),kind=/swords|focus|growth|meditate|calmmind/.test(name)?'attack':/reflect|mirror/.test(name)?'reflect':/sunnyday/.test(name)?'sun':/raindance/.test(name)?'rain':'guard';
   if(heal)member.hp=Math.min(100,member.hp+20);else if(name!=='splash'){this.supportBuff={index:this.active,remaining:8000,kind};if(kind==='guard'||kind==='reflect'){this.guardUntil=this.clock+8000;this.guardMember=this.active;}}
   this.playMoveEffect(move,this.pet);this.message(move.move+(name==='splash'?' · Không có tác dụng chiến đấu.':heal?' · hồi 20% HP.':' · hiệu lực 8 giây.'));return true;
  }
  const ok=cast.call(this,slot);if(ok)this.castReadyAt=this.clock+450;return ok;
 };
 W.prototype.performCast=function(index,target){
  if(!this.data.content)return perform.call(this,index,target);let move=this.activeMoves().find(m=>m.index===index);const member=this.team[this.active];if(!move||!target?.alive||(this.castReadyAt||0)>this.clock||this.statusBlocked(this.pet)||member.hp<=0)return false;
  this.cooldowns=this.combatBank();const range=this.combatMoveRange(move);
  if(!this.summoned||member.level<move.lvl||(this.cooldowns[index]||0)>this.clock||this.safe(this.pet)||this.safe(this.player)||this.safe(target)||this.distance(this.pet,target)>range||!this.lineOfSight(this.pet,target)||!this.sourceCastPosition(move,this.pet,target))return false;
  if(move.kind==='transform'&&this.dittoCopyKey&&!this.dittoCopyKey(target))return false;
  this.pendingCast=null;this.castReadyAt=this.clock+450;this.cooldowns[index]=this.clock+(this.sourceCooldownMs?.(move.cd||10)??(move.cd||10)*1000);this.beginActorAction(this.pet,move,650,target);
  if(move.kind==='transform'){if(this.beginDittoTransform){const ok=this.beginDittoTransform(target);if(ok)this.nativeEffect(199,this.pet);return ok;}this.transform=target.name;this.cooldowns=this.combatBank();this.nativeEffect(199,this.pet);this.message('Ditto biến hình thành '+this.form().name+'.');return true;}
  const source=sourceSpec(move);
  if(source?.special&&this.performSourceSpecial){this.performSourceSpecial(move,this.pet,target);return true;}
  if(source?.sourceStatusSeconds&&!source.timed){this.applySourceStatusArea(move,target);this.message(move.move+' · khống chế theo vùng.');return true;}
  if(source?.sleepStrike){const amount=this.sourceSleepStrike(move,this.pet,target);this.message(move.move+(amount>0?' · '+Math.round(amount)+' HP.':' · cần mục tiêu đang ngủ và có thể trúng đòn.'));return true;}
  move=this.takeSourceFocus(move);
  if(source?.sourceElement)move={...move,type:source.sourceElement};
  const prepared=this.prepareOwnedWakeHit(move,target);move=prepared.move;const wake=prepared.wake;
  if(source?.timed||source?.sequence){this.startTimedMove(move,this.pet,target);this.message(move.move+(source.timed?' · tấn công theo vùng và nhịp chiêu.':' · thi triển theo nhịp đòn.'));return true;}
  return this.performOwnedDirectDamage(move,target,wake);
 };
 // Shared source Wake-Up Slap preparation for active and reviewed passive hits.
 W.prototype.prepareOwnedWakeHit=function(move,target){
  if(!sourceSpec(move)?.wakeSleep)return {move,wake:false};
  const wake=this.actorStatuses(target).sleep?.remaining>0;
  return {move:{...move,balance:{...(move.balance||recipe(move)),power:wake?16:8,status:null}},wake:!!wake};
 };
 // Shared final immediate-damage stage, after caller validation, focus and facing.
 // Keep the original active hit, geometry, collateral, native FX and damage budget intact.
 W.prototype.performOwnedDirectDamage=function(move,target,wake=false){
  const member=this.team[this.active];
  const rule=move.balance||recipe(move),reviewed=sourceSpec(move),areaCells=sourceAreaCells(move,this.pet,target),targets=[target,...((areaCells||rule.aoe&&!reviewed?.single)?this.wild.filter(w=>w!==target&&w.alive&&w.z===target.z&&this.distance(this.player,w)<=12&&!this.safe(w)&&!this.isShiny(w)&&!!w.gym===!!target.gym&&!!w.arena===!!target.arena&&!!w.campaign===!!target.campaign&&this.lineOfSight(this.pet,w)&&(areaCells?areaCells.some(p=>p.x===w.x&&p.y===w.y):this.distance(w,target)<=1)&&(!reviewed?.area?.anchor||this.lineOfSight(target,w))&&(!this._farmSelectedId&&!this.autoAttack||!this.inFarmView||this.inFarmView(w))):[])].slice(0,8);let inflicted=0;
  const castFX=reviewed?this.playMoveEffect(move,target,this.pet):null;
  for(const [i,opponent]of targets.entries()){
   const previousEffects=this.effects.length;
   if(reviewed?.statusOnly){
    if(effectiveness(move.type,this.catalog[opponent.name])!==0&&this.random()<rule.chance)this.applyStatus(opponent,reviewed.statusOnly,3000);
   }else inflicted+=this.hitBalancedMove(move,opponent,i===0);
   if(wake&&opponent===target)delete this.actorStatuses(target).sleep;
   let fx=reviewed?castFX:this.playMoveEffect(move,opponent);
   if(reviewed?.area){const impact=reviewed.area.impact,meta=this.data.content.effects[impact];if(impact!==null&&meta&&impact!==reviewed.area.effect&&this.nativeEffect(impact,opponent,clamp(meta.frames*75,150,4000)))fx=impact;}
   if(fx!==null)for(let n=previousEffects;n<this.effects.length;n++){const e=this.effects[n];if(e.x===opponent.x&&e.y===opponent.y&&e.z===opponent.z&&e.born===this.clock)e.nativeId=fx;}
  }
  if(reviewed?.statusOnly){this.message(move.move+' · khống chế theo vùng.');return true;}
  if(rule.drain&&!reviewed?.sourceDrain)member.hp=Math.min(100,member.hp+Math.max(1,inflicted*.35));if(rule.recoil)member.hp=Math.max(1,member.hp-Math.max(2,inflicted*.15));if(rule.selfDestruct){member.hp=0;this.summoned=false;this.cancelTarget();}
  this.message(move.move+' · '+Math.round(inflicted)+' HP'+(rule.status?' · '+rule.status:''));return true;
 };
 const balancedDamage=W.prototype.damage;W.prototype.damage=function(target,amount,type){const alive=target?.alive,member=this.team[this.active],beforeHp=target?.hp,sourceBasic=type==='basic';if(type==='basic'){amount*=1+(this.sourceTraitValue?.('bonus_atk')||0)/100;const status=this.actorStatuses(this.pet);amount=Math.round(amount*Math.min(3,this.sourceDamageMultiplier('normal',this.catalog[target.name]))*(['weaken','blind','confusion'].some(k=>status[k]?.remaining>0)?.75:1)*(1+this.sourceBuffValue('attack')));type='normal';if(amount===0)return;}balancedDamage.call(this,target,amount,type);if(sourceBasic)this.consumeSourceImmunityBreak('normal',this.catalog[target.name],beforeHp-target.hp);if(this.data.content&&alive&&!target.alive&&!target.gym){const shared=Math.max(1,Math.round((8+(target.level||1)*2+(this.catalog[target.name]?.hp||40)*.1)*.2));for(const other of this.team)if(other!==member&&other.hp>0&&other.level<100){other.xp=(other.xp||0)+shared;while(other.level<100&&other.xp>=other.level*20){other.xp-=other.level*20;other.level++;}}const extra=Math.max(0,Math.round(8+(target.level||1)*2+(this.catalog[target.name]?.hp||40)*.1)-20);member.xp+=extra;while(member.level<100&&member.xp>=member.level*20){member.xp-=member.level*20;member.level++;this.message(this.form().name+' lên cấp '+member.level+'!');}member.level=Math.min(100,member.level);if(member.level===100)member.xp=0;}};
 W.prototype.applyReviewedHitStatus=function(move,actor){const spec=sourceSpec(move)?.hitStatus;if(!spec||!actor||actor!==this.pet&&!actor.alive||this.isShiny(actor)&&(this.autoAttack||actor!==this.target))return false;const statuses=this.actorStatuses(actor),species=actor===this.pet?this.form():this.catalog[actor.name];if(!species||spec.element==='electric'&&[species.type1,species.type2].includes('ground')||spec.kind==='freeze'&&(statuses.sleep?.remaining>0||statuses.freeze?.remaining>0)||spec.kind==='slow'&&statuses.slow?.remaining>0)return false;if(spec.chance<1&&this.random()>=spec.chance)return false;if(!this.applyStatus(actor,spec.kind,spec.seconds*1000))return false;Object.assign(statuses[spec.kind],{sourceFx:spec.effect,...(spec.speedFactor?{speedFactor:spec.speedFactor}:{})});this.nativeEffect(spec.effect,actor);return true;};
 const step=W.prototype.stepActor;W.prototype.stepActor=function(actor,path){if(this.data.content&&this.statusBlocked(actor,'move'))return false;const ok=step.call(this,actor,path);if(ok&&this.data.content){const slowed=this.actorStatuses(actor).slow,sourceSlow=slowed?.remaining>0&&slowed.speedFactor,slow=slowed?.remaining>0?.30:0;if(actor===this.pet){const speed=this.sourceBuffValue('speed');if(speed||slow){actor.stepDuration*=sourceSlow?1/sourceSlow:1-speed+slow;this.nextPetStep=this.clock+actor.stepDuration;}}else if(slow){actor.stepDuration*=sourceSlow?1/sourceSlow:1.3;actor.stepAt=Math.max(actor.stepAt||0,this.clock+actor.stepDuration);}}return ok;};
 const pet=W.prototype.tickPet;W.prototype.tickPet=function(){if(this.data.content&&(this.team[this.active].hp<=0||this.statusBlocked(this.pet)))return;return pet.call(this);};
 const tick=W.prototype.tick;
 W.prototype.tick=function(ms){
  if(!this.data.content)return tick.call(this,ms);if(this.autoAttack&&this.detectShiny()){this.autoAttack=false;this.cancelTarget();this.message('Phát hiện Shiny! Đã dừng tự đánh để bạn xử lý.');}const dt=clamp(ms,0,250),member=this.team[this.active],before=member.hp;
  this.tickSourceRests();this.tickSourceFollow();
  if(this.supportBuff)this.supportBuff.remaining=Math.max(0,this.supportBuff.remaining-dt);
  for(const actor of [this.pet,...this.wild.filter(w=>w.alive&&this.distance(this.player,w)<22)]){
   const statuses=this.actorStatuses(actor);for(const [kind,status]of Object.entries(statuses)){
    if(!status||!Number.isFinite(status.remaining)){delete statuses[kind];continue;}status.remaining-=dt;status.tick=(status.tick??1000)-dt;
    if(status.tick<=0){status.tick=1000;if(status.sourceFx!==undefined&&status.remaining>0&&!(kind==='slow'&&(statuses.freeze?.remaining>0||statuses.sleep?.remaining>0)))this.nativeEffect(status.sourceFx,actor);
     if(['burn','poison','seed'].includes(kind)){
      let dotAmount=actor===this.pet?3:Math.max(2,Math.round(actor.maxHp*.025));
      if(Number.isFinite(status.dotBudget)){const previous=Math.min(status.dotTicks,status.dotIndex||0),next=Math.min(status.dotTicks,previous+1);dotAmount=Math.floor(status.dotBudget*next/status.dotTicks)-Math.floor(status.dotBudget*previous/status.dotTicks);status.dotIndex=next;}
      if(actor!==this.pet&&status.dotBudget!==undefined&&this.isShiny(actor)&&(this.autoAttack||actor!==this.target))dotAmount=0;
      if(dotAmount>0){if(actor===this.pet)member.hp=Math.max(0,member.hp-dotAmount/(this.data.pokemonSizes?(this.pokemonSize?.(member)??1):1));else{this.damage(actor,dotAmount,kind==='burn'?'fire':kind==='seed'?'grass':'poison');if(kind==='seed'&&!status.dotNoHeal&&member.hp>0)member.hp=Math.min(100,member.hp+2);}}
     }
    }
    if(status.remaining<=0)delete statuses[kind];
   }
   if(actor!==this.pet&&this.statusBlocked(actor)){actor.stepAt=Math.max(actor.stepAt||0,this.clock+300);if(actor.attackAt)actor.attackAt=Math.max(actor.attackAt,this.clock+300);}
  }
  tick.call(this,ms);
  this.tickSourceBuffs();this.advanceTimedMoves();
  if(member.hp<=0&&this.summoned){this.summoned=false;this.cancelTarget();this.message(this.form().name+' đã xỉu. Đổi Pokémon hoặc dùng Revive.');}
 };
 root.BBTKBalance={effectiveness,recipe,profile:balancedProfile,reviewedFX,sourceVisualPlan,sourceSpec,sourceAreaCells,sourceTimedPlan,sourceTargetPlan,splitDamageBudget,facingFor,movingMatrices,movingPhases,stormArea,stormArtPlan,triAttackRoll,shootArea,twisterArt};if(typeof module!=='undefined')module.exports=root.BBTKBalance;
})(typeof globalThis!=='undefined'?globalThis:this);
