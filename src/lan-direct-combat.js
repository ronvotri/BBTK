/* Internal symmetric skill and effect duel, deliberately separate from LAN v4.
 * A reviewed subset only. No live World, wild proxy, save, loot or EXP. */
(function(root){
 'use strict';
 const {World}=root.BBTKCore,{sourceSpec,norm}=root.BBTKBalance?{sourceSpec:root.BBTKBalance.sourceSpec,norm:root.BBTKCombat.norm}:{};
 const W=World.prototype,{createMovement}=root.BBTKLANDuelMovement;
 const ROLES=['host','guest'],DIRECT=new Set(['thundershock','quickattack','tackle','irontail']);
 const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
 const check=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
 const copy=v=>structuredClone(v),other=r=>r==='host'?'guest':'host',clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 // Parsed source rules are cached by originalRule object identity in
 // content.js. structuredClone detaches that key, which previously lost
 // the reviewed damage class for the new parsed attacks. Preserve only
 // the exact trusted, already-admitted parser plan in the local duel.
 // It is reconstructed from the local catalog, never from an intent,
 // peer packet, saved member, or network-provided source override.
 function copyCombatMove(move){
  const cloned=copy(move);
  if(parsedPrioritySpec(move)||sourceControlAreaSpec(move))cloned._sourceSpec=copy(sourceSpec(move));
  return cloned;
 }
 // Pin each additional stateful buff to its reviewed source shape and Lua
 // passive registration. Do not allow generic support values through the gate.
 const STATEFUL_BUFFS=Object.freeze({
  focus:{values:{focus:.35},seconds:7,fx:139,repeat:false,pin:['normal','cc7623392c61228f62008a277281af1263ab3da8575ece476bd84c58a5fa3d6e']},
  miracleeye:{values:{immuneBreak:1},seconds:5,fx:138,force:true,pin:['psychic','df93d83a9bbf3a2e0ae54e43584a3b9639ec204fe50d64da19d982e717c21c21']},
  darkaccurate:{values:{immuneBreak:1},seconds:5,fx:126,force:true,pin:['ghost','b192c9bf211d364ee34d403b3427d96c4585709b9587edd315be01e13371ecbf']},
  invisible:{values:{invisible:1},seconds:2.9,fx:128,repeat:false,helpers:['doInvisible:render'],pin:['ghost','d9730ec0b21d29d5c75dfd8cb4cd1e62087fb913471e30744f3a95f35746c8ad']},
  irondefenses:{values:{defense:.35},seconds:5,fx:180,repeat:true,helpers:['doSetCreatureOutfit'],pin:['normal','8dc130dffeb8d55ad3ae28ec9752392df66c5821a41a2f55bd5e54c178944b27']},
  furiouslegs:{values:{attack:.30,passiveChance:.5},seconds:7,fx:24,repeat:true,helpers:['doAddChancePassive'],pin:['fighting','0ba5aecfac869a318944d026e58602811f61f2dca2cc7117403637e5d8f99fab']},
  ultimatechampion:{values:{defense:.30,passiveChance:.5},seconds:7,fx:23,repeat:true,helpers:['doAddChancePassive'],pin:['fighting','f2450008869f28e64302538707e893754cb3c1a2d2ce83a8dc4848f56eba6a80']},
  magiccoat:{values:{reflect:.20},seconds:6,fx:126,repeat:false,pin:['psychic','84343dd006d8d68850a8edd7a180e21f57a2afb3c36709cb48adff5de3deac22']}
 });
 function statefulBuffSpec(move,s){
  const e=STATEFUL_BUFFS[norm(move.move)];if(!e||move.kind!=='support')return null;
  const keys=['supportBuffs','supportSeconds','caster',...(e.force?['forceKind']:['supportRepeat','helpers']),...(e.helpers?['reviewedHelpers']:[])];
  if(!exact(s,keys)||s.supportSeconds!==e.seconds||s.caster!==e.fx||JSON.stringify(s.supportBuffs)!==JSON.stringify(e.values))return null;
  if(e.force?s.forceKind!=='support':s.supportRepeat!==e.repeat||JSON.stringify(s.helpers)!=='[]')return null;
  if(e.helpers&&JSON.stringify(s.reviewedHelpers)!==JSON.stringify(e.helpers))return null;
  return {values:copy(e.values),ms:Math.round(e.seconds*1000),requiresUnprotected:false};
 }
 const BUFFS=new Set(['rage','harden','defensecurl','calmmind','wardog','protect','agility','strafe','reflect']);
 function buffSpec(move){
  if(!move||typeof move.move!=='string')return null;
  const name=norm(move.move),s=sourceSpec(move),b=s?.supportBuffs;
  // The native Substitute has positive archived XML/Lua registration but
  // no learned actions/moves.lua rule. reviewedPassivePlan pins that
  // registration, and only the exact local native variant is admissible.
  if(!move.originalRule&&!(name==='substitute'&&move._sourceOwnedPassive===true))return null;
  if(name==='protection')return move.kind==='support'&&exact(s,['supportBuffs','supportSeconds','supportFocusSeconds','supportAreaEffect','caster','supportRepeat','forceKind'])&&JSON.stringify(b)==='{"defense":0.25}'&&s.supportSeconds===7&&s.supportFocusSeconds===15&&s.supportAreaEffect===25&&s.caster===180&&s.supportRepeat===true&&s.forceKind==='support'?{values:{defense:.25},ms:7000,requiresUnprotected:false}:null;
  if(name==='acidarmor')return move.kind==='support'&&exact(s,['supportBuffs','supportSeconds','supportRepeat','helpers','outfit','outfitSeconds'])&&JSON.stringify(b)==='{"protect":0.5}'&&s.supportSeconds===5&&s.supportRepeat===false&&JSON.stringify(s.helpers)==='[]'&&s.outfit===997&&s.outfitSeconds===4.9?{values:{protect:.5},ms:5000,requiresUnprotected:false,look:{id:997,ms:4900}}:null;
  if(name==='substitute')return move._sourceOwnedPassive&&move.kind==='support'&&exact(s,['supportBuffs','supportSeconds','outfit','outfitSeconds','forceKind'])&&JSON.stringify(b)==='{"protect":0.5,"substituteLock":1}'&&s.supportSeconds===5&&s.outfit===1019&&s.outfitSeconds===4.9&&s.forceKind==='support'?{values:{protect:.5,substituteLock:1},ms:5000,requiresUnprotected:true,look:{id:1019,ms:4900}}:null;
  if(Object.hasOwn(STATEFUL_BUFFS,name))return statefulBuffSpec(move,s);
  if(!BUFFS.has(name))return null;
  if(norm(move.move)==='reflect')return exact(s,['supportBuffs','supportSeconds','supportRepeat','caster','helpers'])&&JSON.stringify(b)==='{"reflect":0.2}'&&s.supportSeconds===6&&s.supportRepeat===false&&s.caster===137&&JSON.stringify(s.helpers)==='[]'?{values:{reflect:.2},ms:6000,requiresUnprotected:false}:null;
  if(norm(move.move)==='strafe'&&(!exact(s,['supportBuffs','supportSeconds','supportRepeat','caster','helpers'])||JSON.stringify(b)!=='{"defense":0.2}'||s.supportSeconds!==10||s.supportRepeat!==true||s.caster!==23||JSON.stringify(s.helpers)!=='[]'))return null;
  if(!b||!Object.keys(b).length||!Object.entries(b).every(([k,v])=>['attack','defense','protect'].includes(k)&&Number.isFinite(v)&&v>0&&v<=.55)||!Number.isFinite(s.supportSeconds)||s.supportSeconds<=0||s.supportSeconds>60||s.special||s.timed||s.sequence||s.heal||s.sourceFollow||s.sourceCleanse||s.supportAreaEffect!==undefined||s.selfStatusArea||s.hitStatus||s.hitStatuses||s.supportFocusSeconds||s.helpers?.length)return null;
  return {values:copy(b),ms:Math.round(s.supportSeconds*1000),requiresUnprotected:!!s.requiresUnprotected};
 }
 function statusSpec(move){
  if(!move?.originalRule||move.kind!=='control')return null;
  const name=norm(move.move),s=sourceSpec(move);
  if(name==='leechseed')return leechSeedSpec(move)?{kind:'seed',ms:15000}:null;
  if(name==='stringshot')return stringShotSpec(move);
  if(name==='lick')return lickSpec(move);
  if(name==='lovelykiss'){
   const r=move.balance;
   return r&&(!r.status||['sleep','confusion'].includes(r.status))&&!r.drain&&!r.recoil&&!r.selfDestruct&&exact(s,['single','statusOnly','sourceStatusSeconds','focusStatusSeconds','projectile','projectileReviewed'])&&s.single===true&&s.statusOnly==='confusion'&&s.sourceStatusSeconds===3&&s.focusStatusSeconds===4.5&&s.projectile===13&&s.projectileReviewed===true?{kind:'confusion',ms:3000}:null;
  }
  if(name==='supersonic'){
   const r=move.balance;
   return move.type==='normal'&&r?.status==='confusion'&&!r.drain&&!r.recoil&&!r.selfDestruct&&exact(s,['single','statusOnly','sourceStatusSeconds','focusStatusSeconds','projectile','projectileReviewed'])&&s.single===true&&s.statusOnly==='confusion'&&s.sourceStatusSeconds===3&&s.focusStatusSeconds===4.5&&s.projectile===25&&s.projectileReviewed===true?{kind:'confusion',ms:3000}:null;
  }
  if(name!=='hypnosis')return null;
  return s?.single&&s.statusOnly==='sleep'&&s.sourceStatusSeconds===3&&!s.timed&&!s.sequence&&!s.area&&!s.special&&!s.hitStatus&&!s.hitStatuses?{kind:'sleep',ms:3000}:null;
 }
 // Deliberately limited source handlers: no generic name-derived status.
 const AREA_STATUS=new Set(['poisonpowder','taunt']);
 // Source-backed directional damage, not an arbitrary area fallback.
 const AREA_DAMAGE=new Map([['hyperbeam',{type:'normal',impact:null,helper:null}],['watergun',{type:'water',impact:174,helper:null}],['flamethrower',{type:'fire',impact:null,helper:'burn'}],['chargebeam',{type:'electric',impact:125,helper:'slow'}]]);
 // Fixed, source-reviewed target timelines only. No generated fallback for
 // unknown skills, random hits, movement, typed branches or area effects.
 const PURE_SEQUENCES=new Set(["thunderbolt","magicalleaf","iciclespear","swift","rockslide","razorleaf","bubblebeam","shadowpunch","doubleslap","triplepunch","furyswipes"]);
 const SEQUENCES=new Set(['firefang','firepunch','icepunch','thunderfang','triplekick',...PURE_SEQUENCES]);
 function reviewedHelper(s){
  const list=s.hitStatuses||(s.hitStatus?[s.hitStatus]:[]);
  if(list.length>1)return null;
  if(!list.length)return [];
  const e=list[0];
  if(!['burn','poison','freeze','slow','silence'].includes(e.kind)||!int(e.seconds,1,60)||e.chance!==1||e.kind==='slow'&&e.speedFactor!==.5||e.element&&!['electric','ground'].includes(e.element))return null;
  return [{kind:e.kind,ms:e.seconds*1000,...(e.speedFactor?{speedFactor:e.speedFactor}:{}),...(e.element?{element:e.element}:{})}];
 }
 // Lua Hi Jump Kick is a variable target sequence, not a teleport.
 // 0..random(1,3) gives two through four equally weighted callbacks.
 function hiJumpSpec(move){
  if(!move?.originalRule||!move.balance||norm(move.move)!=='hijumpkick'||move.kind!=='damage'||move.type!=='fighting')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!s||Object.keys(s).some(k=>!['single','sequence','randomHits','maxHits','projectile','projectileReviewed','helpers','reviewedHelpers'].includes(k))||s.single!==true||s.randomHits!=='jump'||s.maxHits!==4||s.projectile!==21||s.projectileReviewed!==true||s.helpers?.length||JSON.stringify(s.reviewedHelpers)!=='["doInvisible"]'||r.status||r.drain||r.recoil||r.selfDestruct||r.aoe)return null;
  if(JSON.stringify(s.sequence)!==JSON.stringify(Array.from({length:4},(_,i)=>({delay:300*i,effect:186,weight:6,kind:'hit'}))))return null;
  return {kind:'sequence',hiJump:true,hits:s.sequence.map(p=>({delay:p.delay,weight:p.weight})),helper:null};
 }
 function hiJumpCount(digest,id,index,born){return 2+Math.floor(counterRandom(digest,id,index,born,4000)*3);}
 // Only real, free local tiles. No capture-ball art, no client-selected
 // endpoint, no projectile through walls. Omit the shot if none is legal.
 function hiJumpShot(tiles,los,a,b,digest,id,index,born,ordinal){
  const spots=[];
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
   const from={x:b.x+x,y:b.y+y,z:0};
   if(!(x||y)||from.x===a.x&&from.y===a.y||tiles[from.y]?.[from.x]!=='.'||!W.lineOfSight.call(los,from,b))continue;
   spots.push(from);
  }
  if(!spots.length)return null;
  return {id:21,from:spots[Math.floor(counterRandom(digest,id,index,born,4100+ordinal)*spots.length)],to:{...b},delay:0};
 }
 // Jump Kick: hit at launch, then a single source-owned landing request.
 // Preserve the distance power and source art without granting a new
 // client movement command or an arbitrary destination.
 // Body Slam teleports before the single source hit. In the arena,
 // choose a walkable adjacent tile instead of overlapping the opponent.
 function bodySlamSpec(move){
  if(!move?.originalRule||norm(move.move)!=='bodyslam'||move.kind!=='damage'||move.type!=='normal')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!r||r.status||r.drain||r.recoil||r.selfDestruct||r.aoe||!exact(s,['single','sequence','sourceElement','dash'])||s.single!==true||s.sourceElement!=='normal'||s.dash!==true||JSON.stringify(s.sequence)!=='[{"delay":0,"kind":"dash","anchor":"target","dx":0,"dy":0,"effect":null},{"delay":0,"effect":154,"weight":11,"kind":"hit"}]')return null;
  return {kind:'damage',bodySlam:true};
 }
 function bodySlamLanding(move,tiles,a,b){
  if(!bodySlamSpec(move)||W.distance(a,b)>W.combatMoveRange(move))return null;
  const los={tileAt:(x,y)=>tiles[y]?.[x]===undefined?null:{solid:tiles[y][x]!=='.'}};
  return jumpLanding(tiles,los,a,b,b);
 }
 function jumpKickSpec(move){
  if(!move?.originalRule||!move.balance||norm(move.move)!=='jumpkick'||move.kind!=='damage'||move.type!=='fighting')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!s||Object.keys(s).some(k=>!['single','sequence','sourceElement','dash','distancePower','helpers','reviewedHelpers'].includes(k))||s.single!==true||s.sourceElement!=='fighting'||s.dash!==true||s.distancePower!==true||s.helpers?.length||JSON.stringify(s.reviewedHelpers)!=='["doSetCreatureOutfit"]'||r.status||r.drain||r.recoil||r.selfDestruct||r.aoe)return null;
  const expected=[{delay:0,effect:128,anchor:'caster',dx:0,dy:0,kind:'flash'},{delay:0,effect:null,weight:7,kind:'hit'},{delay:200,kind:'dash',anchor:'target',dx:0,dy:0,effect:null}];
  if(JSON.stringify(s.sequence)!==JSON.stringify(expected))return null;
  return {kind:'sequence',jumpKick:true,hits:[{delay:0,weight:7}],helper:null};
 }
 // Exact source-only Extreme Speed and Bonemerang adapters. Extreme Speed
 // uses the same collision-safe delayed landing as Jump Kick, but has its
 // own source projectile, impact and 50ms presentation-only invisibility.
 function extremeSpeedSpec(move){
  if(!move?.originalRule||!move.balance||norm(move.move)!=='extremespeed'||move.kind!=='damage'||move.type!=='normal')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!s||Object.keys(s).some(k=>!['single','sequence','sourceElement','distancePower','projectile','projectileReviewed','sourceInvisible'].includes(k))||s.single!==true||s.sourceElement!=='normal'||s.distancePower!==true||s.projectile!==20||s.projectileReviewed!==true||s.sourceInvisible!==50||r.status||r.drain||r.recoil||r.selfDestruct||r.aoe)return null;
  const expected=[{delay:0,effect:153,weight:7,kind:'hit'},{delay:300,kind:'dash',anchor:'target',dx:0,dy:0,effect:null}];
  if(JSON.stringify(s.sequence)!==JSON.stringify(expected))return null;
  return {kind:'sequence',jumpKick:true,landDelay:300,hits:[{delay:0,weight:7}],helper:null};
 }
 function bonemerangSpec(move){
  if(!move?.originalRule||!move.balance||norm(move.move)!=='bonemerang'||move.kind!=='damage'||move.type!=='ground')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!s||Object.keys(s).some(k=>!['single','sequence','projectile','projectileReviewed'].includes(k))||s.single!==true||s.projectile!==5||s.projectileReviewed!==true||r.status||r.drain||r.recoil||r.selfDestruct||r.aoe)return null;
  if(JSON.stringify(s.sequence)!==JSON.stringify([100,600].map(delay=>({delay,effect:155,weight:7,kind:'hit'}))))return null;
  return {kind:'sequence',hits:s.sequence.map(p=>({delay:p.delay,weight:p.weight})),helper:null};
 }
 // Bone Rush is an existing external-source PvE special, not a generic
 // target spell. Admit only its exact installed adapter and Fury Attack's
 // original variable callbacks; count is authoritative, never client input.
 function multiHitSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  const name=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(!s||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  // Installed Bone Slash carries the legacy target=false flag. The exact
  // single-target source sequence, not that generic AoE hint, owns its
  // geometry. Never relax the gate for any other variable-hit adapter.
  if(name==='boneslash'&&move.type==='ground'&&exact(s,['single','sequence','randomHits','maxHits','projectile','projectileReviewed'])&&s.single===true&&s.randomHits==='bone'&&s.maxHits===5&&s.projectile===5&&s.projectileReviewed===true&&JSON.stringify(s.sequence)===JSON.stringify(Array.from({length:5},(_,i)=>({delay:i*300,effect:155,weight:4,kind:'hit'}))))return {kind:'sequence',multi:'bone',helper:null};
  if(r.aoe)return null;
  if(name==='bonerush'&&move.type==='ground'&&Object.keys(s).length===4&&s.special==='boneRush'&&s.single===true&&s.sourceElement==='ground'&&s.forceKind==='damage')return {kind:'sequence',multi:'bone',helper:null};
  if(name!=='furyattack'||move.type!=='normal'||Object.keys(s).some(k=>!['single','sequence','randomHits','maxHits','projectile','projectileReviewed','sequenceEffects','sourceElement'].includes(k))||s.single!==true||s.sourceElement!=='normal'||s.randomHits!=='fury'||s.maxHits!==5||s.projectile!==12||s.projectileReviewed!==true||JSON.stringify(s.sequenceEffects)!=='[120,121]')return null;
  const expected=Array.from({length:5},(_,i)=>({delay:i*150,effect:i?null:121,weight:i?2:3,kind:'hit'}));
  if(JSON.stringify(s.sequence)!==JSON.stringify(expected))return null;
  return {kind:'sequence',multi:'fury',helper:null};
 }
 function multiHitCount(digest,id,index,born){return 2+Math.floor(counterRandom(digest,id,index,born,4200)*4);}
 function multiHitEvents(move,caster,target,count=5){
  const spec=multiHitSpec(move);
  if(!spec||!int(count,2,5))return null;
  return spec.multi==='bone'?Array.from({length:count},(_,i)=>({delay:i*300,effect:155,weight:4,kind:'hit'})):root.BBTKBalance.sourceTargetPlan(move,caster,target,count);
 }
 // The archived Wrap/Bind PvE sequence is delayed, single-target, and
 // refreshes root on each damaging pulse, not merely on launch.
 function grappleSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage'||move.type!=='normal')return null;
  const name=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(!['wrap','bind'].includes(name)||!s||Object.keys(s).some(k=>!['single','sequence','randomHits','maxHits','minHits','rootEach','sourceElement','forceKind'].includes(k))||s.single!==true||s.randomHits!==name||s.rootEach!==true||s.sourceElement!=='normal'||s.forceKind!=='damage'||r.status!=='root'||r.drain||r.recoil||r.selfDestruct)return null;
  const min=name==='wrap'?4:3,max=name==='wrap'?8:6,weight=name==='wrap'?3:4;
  if(s.minHits!==min||s.maxHits!==max||JSON.stringify(s.sequence)!==JSON.stringify(Array.from({length:max},(_,i)=>({delay:(i+1)*800,effect:168,weight,kind:'hit'}))))return null;
  return {kind:'sequence',grapple:name,min,max,helper:null};
 }
 function grappleCount(move,digest,id,index,born){
  const s=grappleSpec(move);return s?s.min+Math.floor(counterRandom(digest,id,index,born,4300)*(s.max-s.min+1)):null;
 }
 function jumpKickPower(distance){return clamp(7+distance*2,4,18);}
 function jumpKickLook(move,key){if(!jumpKickSpec(move))return null;return ({hitmonlee:301,elitehitmonlee:527})[norm(key||'')]??null;}
 // Mirror PvE's sourceDash: search around the LAUNCH snapshot, then
 // revalidate against the still-living target's CURRENT position.
 function jumpLanding(tiles,los,a,b,origin){
  if(!origin||a.z!==origin.z||!W.lineOfSight.call(los,a,origin))return null;
  const cells=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;
   const to={x:origin.x+dx,y:origin.y+dy,z:0};
   if(tiles[to.y]?.[to.x]!=='.'||to.x===b.x&&to.y===b.y||W.distance(to,b)>1||!W.lineOfSight.call(los,a,to)||!W.lineOfSight.call(los,to,b))continue;
   cells.push(to);
  }
  cells.sort((x,y)=>W.distance(a,x)-W.distance(a,y)||Math.hypot(a.x-x.x,a.y-x.y)-Math.hypot(a.x-y.x,a.y-y.y));
  return cells[0]?{x:cells[0].x,y:cells[0].y}:null;
 }
 // Magnet Bomb includes the selected target in a target-centered mask.
 function magnetBombSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage'||move.type!=='steel'||norm(move.move)!=='magnetbomb')return null;
  const s=sourceSpec(move),r=move.balance,a=s?.area;
  if(!s||Object.keys(s).some(k=>!['area','sourceElement','projectile','helpers','projectileReviewed'].includes(k))||s.sourceElement!=='steel'||s.projectile!==24||s.projectileReviewed!==true||!Array.isArray(s.helpers)||s.helpers.length||r.status||r.drain||r.recoil||r.selfDestruct||!a||Object.keys(a).length!==6||a.anchor!=='target'||a.element!=='steel'||a.directional!==false||a.effect!==32||a.impact!==null||JSON.stringify(a.matrix)!=='[[1,1,1],[1,3,1],[1,1,1]]')return null;
  return {kind:'area-damage',magnetBomb:true,helper:null};
 }
 // Exact directional beams with source helper, including their original
 // different masks and chance. Do not loosen the generic direct allowlist.
 function sourceBeamSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  const n=norm(move.move),s=sourceSpec(move),r=move.balance,a=s?.area;
  if(n==='icebeam'){
   if(move.type!=='ice'||r.status!=='freeze'||r.drain||r.recoil||r.selfDestruct||!exact(s,['directions','area','helpers','hitStatuses','reviewedHelpers'])||!exact(a,['matrix','directional','effect','impact','element'])||a.directional!==true||a.effect!==null||a.impact!==169||a.element!=='ice'||JSON.stringify(a.matrix)!=='[[1],[1],[1],[1],[1],[1],[2]]'||JSON.stringify(s.directions)!=='[[67,0,-1],[68,6,0],[67,0,6],[68,-1,0]]'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"freeze","seconds":5,"chance":0.2,"effect":142}]'||JSON.stringify(s.reviewedHelpers)!=='["doFreezeArea"]')return null;
   return {kind:'area-damage',sourceBeam:true,helper:{kind:'freeze',ms:5000,chance:.2,fx:142}};
  }
  if(n==='psybeam'){
   if(move.type!=='psychic'||r.status&&r.status!=='confusion'||r.drain||r.recoil||r.selfDestruct||!exact(s,['area','helpers','hitStatuses','reviewedHelpers'])||!exact(a,['matrix','directional','effect','directionEffects','impact','element'])||a.directional!==true||a.effect!==null||a.impact!==null||a.element!=='psychic'||JSON.stringify(a.matrix)!=='[[1],[1],[1],[1],[1],[2]]'||JSON.stringify(a.directionEffects)!=='[73,74,73,74]'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"confusion","seconds":5,"chance":1,"effect":149}]'||JSON.stringify(s.reviewedHelpers)!=='["doConfusionArea"]')return null;
   return {kind:'area-damage',sourceBeam:true,helper:{kind:'confusion',ms:5000,chance:1,fx:149}};
  }
  if(!['aurorabeam','zapcannon'].includes(n)||!s||Object.keys(s).some(k=>!['directions','area','sourceElement','hitStatus','reviewedHelpers'].includes(k))||!a||Object.keys(a).length!==5||a.directional!==true||r.drain||r.recoil||r.selfDestruct)return null;
  const ice=n==='aurorabeam',type=ice?'ice':'electric',status=ice?'freeze':'slow';
  if(move.type!==type||s.sourceElement!==type||a.element!==type||r.status&&r.status!==status||a.effect!==(ice?null:114)||a.impact!==(ice?169:125))return null;
  const matrix=ice?[[1],[1],[1],[1],[1],[1],[2]]:[[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[0,2,0]];
  const art=ice?[[63,1,-1],[64,6,1],[63,1,6],[64,-1,1]]:[[69,0,-1],[70,6,0],[69,0,6],[70,-1,0]];
  const h=ice?{kind:'freeze',chance:.2,seconds:7,effect:142}:{kind:'slow',chance:1,seconds:5,effect:125,element:'electric',speedFactor:.5};
  if(JSON.stringify(a.matrix)!==JSON.stringify(matrix)||JSON.stringify(s.directions)!==JSON.stringify(art)||JSON.stringify(s.hitStatus)!==JSON.stringify(h)||JSON.stringify(s.reviewedHelpers)!==JSON.stringify([ice?'doFreezeArea':'doSlowArea']))return null;
  // Zap Cannon already emits impact 125. Never double-render it when slow
  // succeeds. Aurora's distinct freeze art is confirmed by the engine.
  return {kind:'area-damage',sourceBeam:true,helper:{kind:status,ms:h.seconds*1000,chance:h.chance,...(ice?{fx:142}:{element:'electric',speedFactor:.5})}};
 }
 // Source-reviewed simple projectiles with the existing bounded PvE
 // recipe fallback. No new status is invented from the visual effect ID.
 const BASIC_TARGETS=new Map([['poisonsting',{type:'poison',target:167,projectile:12,status:'poison'}],['acid',{type:'poison',target:167,projectile:11,status:null}],['ember',{type:'fire',target:145,projectile:2,status:'burn'}],['skyuppercut',{type:'fighting',target:153,projectile:27,status:null}],['crabhammer',{type:'water',target:156,contact:true}],['metalclaw',{type:'steel',target:123,contact:true,variantTarget:156,variantNames:['scizor','krabby','shinykrabby','kingler','shinykingler']}]]);
 // Exact source impact + status bindings. Status effects do not add damage.
 function gigaDrainSpec(move){
  if(!move?.originalRule||norm(move.move)!=='gigadrain'||move.kind!=='damage'||move.type!=='grass')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!r||r.drain!==true||r.status||r.recoil||r.selfDestruct||!exact(s,['single','caster','projectile','projectileReviewed','sourceElement','sourceDrain','forceKind'])||s.single!==true||s.caster!==139||s.projectile!==15||s.projectileReviewed!==true||s.sourceElement!=='grass'||s.sourceDrain!==true||s.forceKind!=='damage')return null;
  // Bounded arena adaptation: use ordinary stat-scaled damage, heal half
  // of actual committed HP loss (never the projected or overkill damage).
  return {kind:'damage',drain:.5,exactDrain:true};
 }
 function sourceImpactHelperSpec(move){
  if(!move?.originalRule||move.kind!=='damage'||move.type!=='normal')return null;
  const name=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(!r||r.drain||r.recoil||r.selfDestruct)return null;
  if(name==='dizzypunch'){
   if(r.status&&r.status!=='confusion'||!exact(s,['target','single','helpers','hitStatuses','reviewedHelpers'])||s.target!==152||s.single!==true||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"confusion","seconds":7,"chance":0.4,"effect":149}]'||JSON.stringify(s.reviewedHelpers)!=='["doConfusion"]')return null;
   return {kind:'damage',sourceImpact:true,helper:{kind:'confusion',ms:7000,chance:.4,fx:149}};
  }
  if(name!=='hypervoice')return null;
  const a=s?.area,mask=[[1,1,1,1,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]];
  if(r.status&&r.status!=='slow'||!exact(s,['area','sourceElement','helpers','hitStatuses','reviewedHelpers'])||s.sourceElement!=='normal'||!exact(a,['matrix','directional','effect','impact','element'])||a.directional!==true||a.effect!==147||a.impact!==null||a.element!=='normal'||JSON.stringify(a.matrix)!==JSON.stringify(mask)||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"slow","seconds":10,"chance":1,"effect":141,"element":"hyper voice","speedFactor":0.5}]'||JSON.stringify(s.reviewedHelpers)!=='["doSlowArea"]')return null;
  return {kind:'area-damage',sourceImpact:true,helper:{kind:'slow',ms:10000,chance:1,fx:141,element:'hyper voice',speedFactor:.5}};
 }
 function basicTargetSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  const e=BASIC_TARGETS.get(norm(move.move)),s=sourceSpec(move),r=move.balance;
  // Absorb has a source caster effect and the installed PvE direct-drain
  // recipe. Healing in a duel uses actual committed damage, never the
  // projected damage budget; zero damage and a fainted user cannot heal.
  if(norm(move.move)==='absorb'){
   if(move.type!=='grass'||!exact(s,['caster','single'])||s.caster!==139||s.single!==true||r.status||r.drain!==true||r.recoil||r.selfDestruct)return null;
   return {kind:'damage',basicTarget:true,drain:.35,helper:null};
  }
  if(!e||move.type!==e.type||!s||s.single!==true||s.target!==e.target||r.drain||r.recoil||r.selfDestruct)return null;
  if(e.contact){
   // Exact native direct target, including Metal Claw's authored species-specific impact.
   if(r.status||s.sourceElement!==e.type||Object.keys(s).length!==(e.variantNames?5:3)||s.variantTarget!==e.variantTarget||JSON.stringify(s.variantNames)!==JSON.stringify(e.variantNames))return null;
   return {kind:'damage',basicTarget:true,helper:null};
  }
  if(Object.keys(s).length!==4||s.projectile!==e.projectile||s.projectileReviewed!==true)return null;
  // Installed Acid metadata includes doPoison; PvE uses its existing
  // 25%/6s fallback because this reviewed visual has no explicit helper.
  const status=norm(move.move)==='acid'&&r.status==='poison'?'poison':e.status;
  if(r.status!==status||status&&r.chance!==.25)return null;
  return {kind:'damage',basicTarget:true,helper:status?{kind:status,ms:6000,chance:.25}:null};
 }
 // Exact authored source area and anchor, not an area inferred from name.
 function priorityAreaSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  const n=norm(move.move),s=sourceSpec(move),a=s?.area,r=move.balance;
  if(!['signalbeam','earthpower'].includes(n)||!s||Object.keys(s).length!==3||!a||Object.keys(a).length!==5||a.effect!==null||a.impact!==null||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  const beam=n==='signalbeam',type=beam?'bug':'ground',matrix=beam?[[0,1,1,1,0],[0,1,1,1,0],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]]:[[1,1,1],[1,2,1],[1,1,1]],directions=beam?[[75,1,-1],[76,3,1],[77,1,3],[78,-1,1]]:Array.from({length:4},()=>[185,1,1]);
  if(move.type!==type||s.sourceElement!==type||a.element!==type||a.directional!==beam||JSON.stringify(a.matrix)!==JSON.stringify(matrix)||JSON.stringify(s.directions)!==JSON.stringify(directions))return null;
  return {kind:'area-damage',priorityArea:true,helper:null};
 }
 // Original Leech Seed only shoots projectile zero and calls doLeech.
 // No instantaneous damage or extra healing. The existing source binding
 // caps seed DOT at 10 HP over 15 seconds for an owned Pokemon.
 function leechSeedSpec(move){
  if(!move?.originalRule||norm(move.move)!=='leechseed'||move.kind!=='control'||move.type!=='grass')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!r||r.status!=='seed'||r.drain||r.recoil||r.selfDestruct||!exact(s,['events','projectiles','helpers','single','explicitOnly','projectileReviewed','hitStatuses','reviewedHelpers','statusOnly','sourceStatusSeconds'])||s.single!==true||s.explicitOnly!==true||s.projectileReviewed!==true||s.statusOnly!=='seed'||s.sourceStatusSeconds!==15||JSON.stringify(s.events)!=='[]'||JSON.stringify(s.projectiles)!=='[{"id":0,"from":"caster","to":"target"}]'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doLeech"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"seed","seconds":15,"chance":1,"effect":176}]'||move.originalRule.sourcePower?.some(n=>Number.isFinite(n)&&n>0))return null;
  return {kind:'status',status:'seed',ms:15000,parsedTarget:true};
 }
 function stompSpec(move){
  if(!move?.originalRule||norm(move.move)!=='stomp'||move.kind!=='damage'||move.type!=='ground')return null;
  const s=sourceSpec(move),r=move.balance,a=s?.area,mask=[[1,0,1,0,1],[0,1,1,1,0],[1,1,3,1,1],[0,1,1,1,0],[1,0,1,0,1]];
  if(!r||r.status&&r.status!=='slow'||r.drain||r.recoil||r.selfDestruct||!exact(s,['area','helpers','hitStatuses','reviewedHelpers'])||!exact(a,['matrix','directional','effect','impact','element'])||a.directional!==false||a.effect!==154||a.impact!==null||a.element!=='ground'||JSON.stringify(a.matrix)!==JSON.stringify(mask)||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doSlowArea"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"slow","seconds":10,"chance":1,"effect":141,"element":"stun","speedFactor":0.5}]')return null;
  return {kind:'area-damage',helper:{kind:'slow',ms:10000,fx:141,speedFactor:.5}};
 }
 function parsedPrioritySpec(move){
  const seed=leechSeedSpec(move);if(seed)return seed;
  // Confuse Ray has a real damage call as well as a control helper.
  // Preserve the source's existing reduced control-damage calculation.
  if(move?.originalRule&&norm(move.move)==='confuseray'){
   const s=sourceSpec(move),r=move.balance;
   if(move.kind!=='control'||move.type!=='ghost'||r?.status!=='confusion'||r.drain||r.recoil||r.selfDestruct||!exact(s,['events','projectiles','helpers','single','explicitOnly','projectileReviewed','hitStatuses','reviewedHelpers'])||s.single!==true||s.explicitOnly!==true||s.projectileReviewed!==true||JSON.stringify(s.events)!=='[{"id":178,"anchor":"target"}]'||JSON.stringify(s.projectiles)!=='[{"id":14,"from":"caster","to":"target"}]'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"confusion","seconds":5,"chance":1,"effect":149}]'||JSON.stringify(s.reviewedHelpers)!=='["doConfusion"]')return null;
   return {kind:'damage',parsedTarget:true,helper:{kind:'confusion',ms:5000,fx:149}};
  }
  const r=move?.balance,s=root.BBTKBalance.priorityParsedSpec(move);
  return s&&r&&(!r.status||r.status===s.helper?.kind)&&!r.drain&&!r.recoil&&!r.selfDestruct?s:null;
 }
 // Same reviewed target-anchored 3x3 source geometry as Magnet Bomb.
 // The original slow/poison helper fires only on a landed valid target.
 function sourceBombSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  const n=norm(move.move),s=sourceSpec(move),r=move.balance,a=s?.area;
  // The original Waterball and Fireball use the same target-centered
  // 21-cell mask, with different projectile and source helper metadata.
  if(n==='sacredfire'){
   const matrix=[[0,1,1,0,0],[0,0,1,0,1],[1,1,3,1,1],[1,0,1,0,0],[0,0,1,1,0]],expected={area:{matrix,directional:false,anchor:'target',effect:182,impact:null,element:'fire'},sourceElement:'fire',projectile:2,helpers:[],projectileReviewed:true,hitStatuses:[{kind:'burn',seconds:15,chance:1,effect:145}],reviewedHelpers:['doFireArea']};
   if(move.type!=='fire'||r.status&&r.status!=='burn'||r.drain||r.recoil||r.selfDestruct||!exact(s,Object.keys(expected))||Object.entries(expected).some(([k,v])=>JSON.stringify(s[k])!==JSON.stringify(v)))return null;
   return {kind:'area-damage',sourceBomb:true,helper:{kind:'burn',ms:15000,chance:1,fx:145}};
  }
  if(['waterball','fireball'].includes(n)){
   const fire=n==='fireball',type=fire?'fire':'water',id=fire?164:174,shot=fire?2:1;
   const matrix=[[0,1,1,1,0],[1,1,1,1,1],[1,1,3,1,1],[1,1,1,1,1],[0,1,1,1,0]];
   if(!s||!exact(s,fire?['area','sourceElement','projectile','helpers','projectileReviewed','hitStatuses','reviewedHelpers']:['area','sourceElement','projectile','helpers','projectileReviewed'])||!a||!exact(a,['matrix','directional','anchor','effect','impact','element'])||move.type!==type||s.sourceElement!==type||a.element!==type||a.anchor!=='target'||a.directional!==false||a.impact!==null||a.effect!==id||s.projectile!==shot||s.projectileReviewed!==true||JSON.stringify(a.matrix)!==JSON.stringify(matrix)||JSON.stringify(s.helpers)!=='[]'||r.drain||r.recoil||r.selfDestruct)return null;
   if(fire){
    if(r.status&&r.status!=='burn'||JSON.stringify(s.hitStatuses)!=='[{"kind":"burn","seconds":10,"chance":1,"effect":145}]'||JSON.stringify(s.reviewedHelpers)!=='["doFireArea"]')return null;
   }else if(r.status)return null;
   return {kind:'area-damage',sourceBomb:true,helper:fire?{kind:'burn',ms:10000,fx:145}:null};
  }
  if(!['mudbomb','sludgebomb'].includes(n)||!s||Object.keys(s).length!==7||!a||Object.keys(a).length!==6||a.anchor!=='target'||a.directional!==false||a.impact!==null||JSON.stringify(a.matrix)!=='[[1,1,1],[1,3,1],[1,1,1]]'||s.projectile!==4||s.projectileReviewed!==true||!Array.isArray(s.helpers)||s.helpers.length||r.drain||r.recoil||r.selfDestruct)return null;
  const mud=n==='mudbomb',type=mud?'ground':'poison',status=mud?'slow':'poison',h=mud?{kind:'slow',seconds:10,chance:1,effect:141,element:'ground',speedFactor:.5}:{kind:'poison',seconds:10,chance:1,effect:143};
  if(move.type!==type||s.sourceElement!==type||a.element!==type||a.effect!==(mud?144:143)||r.status&&r.status!==status||JSON.stringify(s.hitStatuses)!==JSON.stringify([h])||JSON.stringify(s.reviewedHelpers)!==JSON.stringify([mud?'doSlowArea':'doPoisonArea']))return null;
  return {kind:'area-damage',sourceBomb:true,helper:{kind:status,ms:10000,...(mud?{fx:141,element:'ground',speedFactor:.5}:{})}};
 }
 // Preserve two literal source melee timelines. Their trailing flash is
 // presentation only; the fractional Shadow Claw weight is safe because
 // this adapter admits exactly one hit with the entire cast damage budget.
 function iceFangSpec(move){
  if(!move?.originalRule||norm(move.move)!=='icefang'||move.kind!=='damage'||move.type!=='ice')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!r||r.status&&r.status!=='freeze'||r.drain||r.recoil||r.selfDestruct||!exact(s,['single','sequence','helpers','hitStatuses','reviewedHelpers'])||s.single!==true||JSON.stringify(s.sequence)!=='[{"delay":0,"effect":169,"weight":7,"kind":"hit"},{"delay":200,"effect":131,"anchor":"target","dx":0,"dy":0,"kind":"flash"}]'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"freeze","seconds":7,"chance":0.2,"effect":142}]'||JSON.stringify(s.reviewedHelpers)!=='["doFreeze"]')return null;
  return {kind:'sequence',hits:[{delay:0,weight:7}],helper:{kind:'freeze',ms:7000,chance:.2,fx:142}};
 }
 function contactSequenceSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  const name=norm(move.move),shadow=name==='shadowclaw',electric=name==='thunderpunch';
  if(!shadow&&!electric)return null;
  const s=sourceSpec(move),r=move.balance;
  if(!s||move.type!==(shadow?'ghost':'electric')||s.single!==true||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  const expected=[{delay:0,effect:shadow?127:125,weight:shadow?7.5:8,kind:'hit'},{delay:200,effect:shadow?122:152,anchor:'target',dx:0,dy:0,kind:'flash'}];
  if(JSON.stringify(s.sequence)!==JSON.stringify(expected))return null;
  if(shadow){if(!exact(s,['single','sequence']))return null;}
  else if(!exact(s,['single','sequence','helpers','hitStatuses','reviewedHelpers'])||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doSlow"]'||JSON.stringify(s.hitStatuses)!==JSON.stringify([{kind:'slow',seconds:10,chance:1,effect:125,element:'electric',speedFactor:.5}]))return null;
  return {kind:'sequence',hits:[{delay:0,weight:1}],helper:electric?{kind:'slow',ms:10000,speedFactor:.5,element:'electric'}:null};
 }
 // The original three delayed target attacks use a single total damage
 // budget. Projectile timing is separately reproduced by arena-source-fx.
 function superFangSpec(move){
  if(!move?.originalRule||norm(move.move)!=='superfang'||move.kind!=='damage'||move.type!=='normal')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!r||r.status&&r.status!=='fear'||r.drain||r.recoil||r.selfDestruct||!exact(s,['single','sequence','helpers','hitStatuses','reviewedHelpers'])||s.single!==true||JSON.stringify(s.sequence)!=='[{"delay":0,"effect":129,"anchor":"caster","dx":0,"dy":1,"kind":"flash"},{"delay":300,"effect":131,"weight":15,"kind":"hit"}]'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"fear","seconds":5,"chance":1,"effect":129}]'||JSON.stringify(s.reviewedHelpers)!=='["doScare"]')return null;
  return {kind:'sequence',hits:[{delay:300,weight:15}],helper:null,launchFear:true};
 }
 function focusPunchSpec(move){
  if(!move?.originalRule||norm(move.move)!=='focuspunch'||move.kind!=='damage'||move.type!=='fighting')return null;
  const s=sourceSpec(move),r=move.balance;
  const expected=[{delay:0,effect:132,anchor:'caster',dx:0,dy:0,kind:'flash'},{delay:300,effect:186,weight:17,kind:'hit'},{delay:500,effect:152,anchor:'hit',dx:0,dy:0,kind:'flash'}];
  if(!r||r.status||r.drain||r.recoil||r.selfDestruct||!exact(s,['single','sequence'])||s.single!==true||JSON.stringify(s.sequence)!==JSON.stringify(expected))return null;
  return {kind:'sequence',hits:[{delay:300,weight:17}],helper:null};
 }
 function delayedSequenceSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  const n=norm(move.move),s=sourceSpec(move),r=move.balance;
  const e=({psypulse:['psychic',[100,300],136,4,2],psychiccut:['psychic',[100,250,400],124,3,2],meteormash:['normal',[100],152,12,25]})[n];
  if(!Array.isArray(e)||move.type!==e[0]||r.status||r.drain||r.recoil||r.selfDestruct||!exact(s,['single','sequence','projectile','projectileReviewed'])||s.single!==true||s.projectile!==e[4]||s.projectileReviewed!==true)return null;
  const hits=e[1].map(delay=>({delay,effect:e[2],weight:e[3],kind:'hit'}));
  const expected=n==='meteormash'?[{delay:0,effect:27,anchor:'target',dx:0,dy:0,kind:'flash'},...hits]:hits;
  if(JSON.stringify(s.sequence)!==JSON.stringify(expected))return null;
  return {kind:'sequence',hits:hits.map(({delay,weight})=>({delay,weight})),helper:null};
 }
 // Exact installed source control masks, with the shared status immunity
 // and non-refreshing helper gate. Thunder Wave's original area deals
 // Electric damage AND slow; never turn it into an invented hard stun.
 function sourceControlAreaSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='control')return null;
  const name=norm(move.move),s=sourceSpec(move),r=move.balance,a=s?.area;
  if(!['sleeppowder','stunspore','sing','thunderwave'].includes(name)||!a||r.drain||r.recoil||r.selfDestruct||!r.aoe)return null;
  const thunder=name==='thunderwave',sing=name==='sing',stun=name==='stunspore',type=thunder?'electric':sing?'normal':'grass',status=thunder||stun?'slow':'sleep',seconds=thunder||stun?10:7,fx=thunder?125:stun?27:sing?147:28;
  const matrix=thunder?[[1,1,1,1,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]]:sing?[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,2,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]]:[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]];
  if(move.type!==type||r.status!==(thunder?'paralyze':status)||!exact(a,thunder?['matrix','directional','effect','impact','element']:['matrix','directional','effect','impact'])||a.directional!==thunder||a.effect!==fx||a.impact!==(thunder?125:null)||thunder&&a.element!=='electric'||JSON.stringify(a.matrix)!==JSON.stringify(matrix)||JSON.stringify(s.helpers)!=='[]')return null;
  const h={kind:status,seconds,chance:1,effect:thunder?125:stun?141:146,...(thunder||stun?{element:thunder?'electric':'stun',speedFactor:.5}:{})};
  if(JSON.stringify(s.hitStatuses)!==JSON.stringify([h])||JSON.stringify(s.reviewedHelpers)!==JSON.stringify(sing?['doSleepArea','doFocus']:thunder||stun?['doSlowArea']:['doSleepArea']))return null;
  if(sing){if(!exact(s,['area','statusOnly','sourceStatusSeconds','helpers','focusStatusSeconds','hitStatuses','reviewedHelpers'])||s.focusStatusSeconds!==4.5)return null;}
  else if(!exact(s,thunder?['area','helpers','projectiles','single','explicitOnly','hitStatuses','reviewedHelpers']:['area','statusOnly','helpers','projectiles','single','explicitOnly','hitStatuses','sourceStatusSeconds','reviewedHelpers'])||s.single!==false||s.explicitOnly!==true||JSON.stringify(s.projectiles)!=='[]')return null;
  if(!thunder&&(s.statusOnly!==status||s.sourceStatusSeconds!==seconds))return null;
  const helper={kind:status,ms:seconds*1000,...(thunder||stun?{element:thunder?'electric':'stun',speedFactor:.5}:{})};
  return thunder?{kind:'area-damage',helper}:{kind:'area-status',status:helper};
 }
 function sourceConfusionAreaSpec(move){
  if(!move?.originalRule||!['confusion','nightshade'].includes(norm(move.move))||move.kind!=='damage'||move.type!==(norm(move.move)==='nightshade'?'ghost':'psychic'))return null;
  const s=sourceSpec(move),r=move.balance,a=s?.area;
  const matrix=[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,2,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]];
  if(!r||r.status&&r.status!=='confusion'||r.drain||r.recoil||r.selfDestruct||!exact(s,['area','sourceElement','forceKind','helpers','hitStatuses','reviewedHelpers'])||s.sourceElement!==move.type||s.forceKind!=='damage'||!exact(a,['matrix','directional','effect','impact'])||a.directional!==false||a.effect!==135||a.impact!==null||JSON.stringify(a.matrix)!==JSON.stringify(matrix)||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"confusion","seconds":10,"chance":1,"effect":149}]'||JSON.stringify(s.reviewedHelpers)!=='["doConfusionArea"]')return null;
  return {kind:'area-damage',helper:{kind:'confusion',ms:10000,fx:149}};
 }
 // Original Mean Look calls doScareArea only: no damage, no invented root.
 // Reuse the installed fear state and its confirmed helper artwork.
 function meanLookSpec(move){
  if(!move?.originalRule||norm(move.move)!=='meanlook'||move.kind!=='control'||move.type!=='normal')return null;
  const s=sourceSpec(move),r=move.balance,a=s?.area,mask=[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,2,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]];
  if(!r||r.status!=='fear'||r.drain||r.recoil||r.selfDestruct||!exact(s,['area','statusOnly','sourceStatusSeconds','helpers','hitStatuses','reviewedHelpers'])||!exact(a,['matrix','directional','effect','impact'])||a.directional!==false||a.effect!==null||a.impact!==null||JSON.stringify(a.matrix)!==JSON.stringify(mask)||s.statusOnly!=='fear'||s.sourceStatusSeconds!==7||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doScareArea"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"fear","seconds":7,"chance":1,"effect":129}]')return null;
  return {kind:'area-status',status:{kind:'fear',ms:7000,fx:129}};
 }
 // Source Selfdestruction is a deliberately selected active command.
 // Its HP cost is an independent same-tick hit, not recoil proportional to damage.
 function selfDestructionSpec(move){
  if(!move?.originalRule||norm(move.move)!=='selfdestruction'||move.kind!=='damage'||move.type!=='normal'||move.manualOnly!==true)return null;
  const s=sourceSpec(move),r=move.balance,a=s?.area,mask=[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,2,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]];
  if(!r||r.selfDestruct!==true||r.status||r.drain||r.recoil||!exact(s,['special','area','forceKind'])||s.special!=='selfdestruction'||s.forceKind!=='damage'||!exact(a,['matrix','effect','impact'])||a.effect!==165||a.impact!==null||JSON.stringify(a.matrix)!==JSON.stringify(mask))return null;
  return {kind:'area-damage',selfDestruct:true};
 }
 function lickSpec(move){
  if(!move?.originalRule||norm(move.move)!=='lick'||move.kind!=='control'||!['normal','ghost'].includes(move.type))return null;
  const s=sourceSpec(move),r=move.balance;
  if(!r||r.status!=='slow'||r.drain||r.recoil||r.selfDestruct||!exact(s,['target','single','statusOnly','sourceStatusSeconds','forceKind','helpers','hitStatuses','reviewedHelpers'])||s.target!==181||s.single!==true||s.statusOnly!=='slow'||s.sourceStatusSeconds!==10||s.forceKind!=='control'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doSlow"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"slow","seconds":10,"chance":1,"effect":141,"element":"stun","speedFactor":0.5}]')return null;
  return {kind:'slow',ms:10000,helper:{statusKind:'slow',ms:10000,fx:141,element:'stun',speedFactor:.5}};
 }
 // Literal source waves and Dynamic Punch. Unlike the mainline games,
 // Psywave is ordinary stat-scaled area damage and Dragon Breath has no slow.
 // Exact original Slam strike and Thunder star-shaped damage mask.
 // Native Hyper Beam is a distinct source-registered passive variant.
 const BATCH_DIRECT=Object.freeze({"guillotine":{"type":"normal","source":{"single":true,"target":132,"sourceElement":"normal","forceKind":"damage"},"helper":null},"dragonclaw":{"type":"dragon","source":{"single":true,"target":123,"sourceElement":"dragon","forceKind":"damage"},"helper":null},"boneclub":{"type":"ground","source":{"single":true,"target":155,"sourceElement":"ground","forceKind":"damage"},"helper":null},"hyperfang":{"type":"normal","source":{"single":true,"target":191,"sourceElement":"normal","forceKind":"damage"},"helper":null},"sonicboom":{"type":"normal","source":{"single":true,"target":126,"projectile":29,"sourceElement":"normal","forceKind":"damage","projectileReviewed":true},"helper":null},"stickthrow":{"type":"flying","source":{"single":true,"target":157,"projectile":22,"sourceElement":"flying","forceKind":"damage","projectileReviewed":true},"helper":null},"leafblade":{"type":"grass","source":{"single":true,"events":[{"id":162,"anchor":"target","dx":1,"dy":1}],"projectile":11,"sourceElement":"grass","forceKind":"damage","projectileReviewed":true},"helper":null},"gunkshot":{"type":"poison","source":{"single":true,"target":143,"projectile":11,"sourceElement":"poison","forceKind":"damage","helpers":[],"projectileReviewed":true,"hitStatuses":[{"kind":"poison","seconds":10,"chance":1,"effect":143}],"reviewedHelpers":["doPoison"]},"helper":{"kind":"poison","ms":10000,"chance":1,"fx":143}},"iceshards":{"type":"ice","source":{"single":true,"target":169,"projectile":8,"sourceElement":"ice","forceKind":"damage","helpers":[],"projectileReviewed":true,"hitStatuses":[{"kind":"freeze","seconds":5,"chance":0.2,"effect":142}],"reviewedHelpers":["doFreeze"]},"helper":{"kind":"freeze","ms":5000,"chance":0.2,"fx":142}}});
 function batchDirectSpec(move){
  if(!move?.originalRule||move.kind!=='damage')return null;
  const e=BATCH_DIRECT[norm(move.move)],s=sourceSpec(move),r=move.balance;
  if(!e||move.type!==e.type||!s||!r||r.drain||r.recoil||r.selfDestruct||r.status&&r.status!==e.helper?.kind||!exact(s,Object.keys(e.source))||Object.entries(e.source).some(([k,v])=>JSON.stringify(s[k])!==JSON.stringify(v)))return null;
  return {kind:'damage',helper:e.helper};
 }
 function remainingAreaSpec(move){
  if(!move?.originalRule||move.kind!=='damage'||!move.balance)return null;
  const n=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(r.drain||r.recoil||r.selfDestruct)return null;
  let expected,helper=null,castHelper=null;
  if(n==='icywind'){
   const matrix=[[1,0,1,0,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]];
   if(move.type!=='ice'||r.status&&r.status!=='freeze')return null;
   expected={area:{matrix,directional:true,effect:169,impact:169,element:'ice'},sourceElement:'ice',helpers:[],helperGeometry:{matrix,directional:false,when:'cast'},hitStatuses:[{kind:'freeze',seconds:5,chance:.2,effect:142}],reviewedHelpers:['doFreezeArea']};
   castHelper={kind:'freeze',ms:5000,chance:.2,fx:142};
  }else if(n==='frostbreath'&&move._sourceOwnedPassive){
   if(!['ice','flying'].includes(move.type)||r.power!==7||r.status!=='freeze')return null;
   const element=s.sourceElement==='ice'&&move.type==='ice'?'ice':'flying';
   expected={area:{matrix:[[1,1,1,1,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]],directional:true,effect:29,impact:null,element},sourceElement:element,forceKind:'damage',sourcePower:7,hitStatus:{kind:'freeze',chance:.2,seconds:7,effect:142},reviewedHelpers:['doFreezeArea']};
   helper={kind:'freeze',ms:7000,chance:.2,fx:142};
  }else if(n==='triflames'){
   if(move.type!=='fire'||r.status&&r.status!=='burn')return null;
   expected={area:{matrix:[[0,0,0,1,0,0,0],[0,0,0,1,0,0,0],[1,0,0,1,0,0,1],[0,1,0,1,0,1,0],[0,0,1,1,1,0,0],[0,0,0,1,0,0,0],[0,0,0,2,0,0,0]],directional:true,effect:164,impact:null,element:'fire'},sourceElement:'fire',helpers:[],hitStatus:{kind:'burn',chance:1,seconds:20,effect:145},reviewedHelpers:['doFireArea']};
   helper={kind:'burn',ms:20000,chance:1,fx:145};
  }else if(n==='round'){
   if(move.type!=='normal'||r.status&&r.status!=='confusion')return null;
   expected={caster:148,area:{matrix:[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]],effect:147,impact:null},sourceElement:'normal',hitStatus:{kind:'confusion',chance:1,seconds:10,effect:148},reviewedHelpers:['doConfusionArea']};
   helper={kind:'confusion',ms:10000,chance:1,fx:148};
  }else if(n==='supervines'){
   if(move.type!=='grass'||r.status)return null;
   expected={events:[[79,1,-1],[80,2,1],[81,1,2],[82,-1,1]].map(([id,dx,dy])=>({id,dx,dy,anchor:'caster'})),area:{matrix:[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]],directional:false,effect:null,impact:175,element:'grass'},sourceElement:'grass'};
  }else return null;
  if(!exact(s,Object.keys(expected))||Object.entries(expected).some(([k,v])=>JSON.stringify(s[k])!==JSON.stringify(v)))return null;
  return {kind:'area-damage',helper,castHelper};
 }
 function batchAreaSpec(move){
  if(!move?.originalRule||move.kind!=='damage')return null;
  const n=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(!s||!r||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  const expected=n==='eggbomb'?{area:{matrix:[[1,1,1],[1,3,1],[1,1,1]],directional:false,anchor:'target',effect:165,impact:null,element:'normal'},sourceElement:'normal',projectile:9,helpers:[],projectileReviewed:true}:n==='bulletpunch'?{directions:[[87,0,-1],[88,2,0],[89,1,3],[90,-1,0]],area:{matrix:[[1,1,1],[1,1,1],[1,1,1],[0,2,0]],directional:true,effect:null,impact:null,element:'steel'},sourceElement:'steel'}:n==='electroball'?{caster:198,area:{matrix:[[1,1,1],[1,2,1],[1,1,1]],directional:false,effect:null,impact:null,element:'electric'},sourceElement:'electric',forceKind:'damage'}:null;
  return expected&&move.type===expected.sourceElement&&exact(s,Object.keys(expected))&&Object.entries(expected).every(([k,v])=>JSON.stringify(s[k])===JSON.stringify(v))?{kind:'area-damage'}:null;
 }
 function voltTackleSpec(move){
  if(!move?.originalRule||norm(move.move)!=='volttackle'||move.kind!=='damage'||move.type!=='electric')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!s||!r||r.status&&r.status!=='slow'||r.drain||r.recoil||r.selfDestruct||!exact(s,['single','sequence','helpers','forceKind','reviewedHelpers','hitStatuses'])||s.single!==true||s.forceKind!=='damage'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doSlow"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"slow","seconds":10,"chance":1,"effect":125,"element":"electric","speedFactor":0.5}]'||JSON.stringify(s.sequence)!=='[{"delay":0,"effect":114,"anchor":"caster","dx":0,"dy":0,"kind":"flash"},{"delay":0,"effect":125,"weight":12,"kind":"hit"},{"delay":200,"effect":153,"anchor":"target","dx":0,"dy":0,"kind":"flash"}]')return null;
  return {kind:'sequence',hits:[{delay:0,weight:12}],helper:{kind:'slow',ms:10000,fx:125,element:'electric',speedFactor:.5}};
 }
 function slamThunderSpec(move){
  if(!move?.originalRule||move.kind!=='damage')return null;
  const n=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(!s||!r||s.sourceElement!==move.type||s.forceKind!=='damage'||r.drain||r.recoil||r.selfDestruct)return null;
  if(n==='slam'&&move.type==='normal'&&!r.status&&exact(s,['single','target','sourceElement','forceKind'])&&s.single===true&&s.target===154)return {kind:'damage'};
  if(n==='thunder'&&move.type==='electric'&&(!r.status||r.status==='slow')&&exact(s,['area','sourceElement','forceKind','helpers','hitStatuses','reviewedHelpers'])&&JSON.stringify(s.area)===JSON.stringify({matrix:[[1,0,0,1,0,0,1],[0,1,0,1,0,1,0],[0,0,1,1,1,0,0],[1,1,1,2,1,1,1],[0,0,1,1,1,0,0],[0,1,0,1,0,1,0],[1,0,0,1,0,0,1]],directional:false,effect:125,impact:null,element:'electric'})&&JSON.stringify(s.helpers)==='[]'&&JSON.stringify(s.reviewedHelpers)==='["doSlowArea"]'&&JSON.stringify(s.hitStatuses)==='[{"kind":"slow","seconds":5,"chance":1,"effect":125,"element":"electric","speedFactor":0.5}]')return {kind:'area-damage',helper:{kind:'slow',ms:5000,fx:125,element:'electric',speedFactor:.5}};
  return null;
 }
 function nativeBeamSpec(move){
  if(!move?._sourceOwnedPassive||norm(move.move)!=='hyperbeam'||move.kind!=='damage'||move.type!=='normal')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!r||r.status||r.drain||r.recoil||r.selfDestruct||r.power!==18||!exact(s,['directions','area','sourceElement','forceKind','sourcePower'])||s.sourcePower!==20||s.sourceElement!=='normal'||s.forceKind!=='damage'||JSON.stringify(s.directions)!=='[[201,1,-1],[202,6,1],[201,1,6],[202,-1,1]]'||JSON.stringify(s.area)!=='{"matrix":[[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[0,2,0]],"directional":true,"effect":null,"impact":null,"element":"normal"}')return null;
  return {kind:'area-damage'};
 }
 function pluckSludgeSparkSpec(move){
  if(!move?.originalRule||move.kind!=='damage')return null;
  const n=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(!s||!r||s.sourceElement!==move.type||s.forceKind!=='damage'||s.single!==true||r.drain||r.recoil||r.selfDestruct)return null;
  if(n==='pluck'&&move.type==='flying'&&!r.status&&exact(s,['single','target','sourceElement','forceKind'])&&s.target===121)return {kind:'damage'};
  if(n==='spark'&&move.type==='electric'&&!r.status&&exact(s,['single','target','projectile','projectileReviewed','sourceElement','forceKind'])&&s.target===125&&s.projectile===32&&s.projectileReviewed===true)return {kind:'damage'};
  if(n==='sludge'&&move.type==='poison'&&(!r.status||r.status==='poison')&&exact(s,['target','single','projectile','projectileReviewed','sourceElement','forceKind','helpers','hitStatuses','reviewedHelpers'])&&s.target===144&&s.projectile===4&&s.projectileReviewed===true&&JSON.stringify(s.helpers)==='[]'&&JSON.stringify(s.reviewedHelpers)==='["doSlow","doPoison"]'&&JSON.stringify(s.hitStatuses)==='[{"kind":"slow","seconds":7,"chance":1,"effect":141,"element":"ground","speedFactor":0.5},{"kind":"poison","seconds":10,"chance":1,"effect":143}]')return {kind:'damage',skySludge:true,helpers:[{kind:'slow',ms:7000,fx:141,element:'ground',speedFactor:.5},{kind:'poison',ms:10000,fx:143}]};
  return null;
 }
 function roarSpec(move){
  if(!move?.originalRule||norm(move.move)!=='roar'||move.kind!=='control'||move.type!=='normal')return null;
  const s=sourceSpec(move),r=move.balance,a=s?.area,mask=[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,2,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]];
  if(!r||r.status!=='fear'||r.drain||r.recoil||r.selfDestruct||!exact(s,['area','statusOnly','sourceStatusSeconds','helpers','forceKind','hitStatuses','reviewedHelpers'])||s.forceKind!=='control'||!exact(a,['matrix','directional','effect','impact'])||a.directional!==false||a.effect!==null||a.impact!==null||JSON.stringify(a.matrix)!==JSON.stringify(mask)||s.statusOnly!=='fear'||s.sourceStatusSeconds!==7||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doScareArea"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"fear","chance":1,"seconds":7,"effect":191}]')return null;
  return {kind:'area-status',status:{kind:'fear',ms:7000,fx:191}};
 }
 function wavePunchSpec(move){
  if(!move?.originalRule||move.kind!=='damage')return null;
  const name=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(!s||!r||s.forceKind!=='damage'||s.sourceElement!==move.type||r.drain||r.recoil||r.selfDestruct)return null;
  if(name==='psywave'||name==='dragonbreath'){
   const type=name==='psywave'?'psychic':'dragon',art=name==='psywave'?136:182,mask=[[1,1,1,1,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]];
   if(move.type!==type||r.status||!exact(s,['area','sourceElement','helpers','forceKind'])||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.area)!==JSON.stringify({matrix:mask,directional:true,effect:art,impact:null,element:type}))return null;
   return {kind:'area-damage'};
  }
  if(name==='dynamicpunch'&&move.type==='fighting'&&(!r.status||r.status==='confusion')&&exact(s,['target','single','projectile','projectileReviewed','sourceElement','forceKind','helpers','hitStatuses','reviewedHelpers'])&&s.target===200&&s.single===true&&s.projectile===27&&s.projectileReviewed===true&&JSON.stringify(s.helpers)==='[]'&&JSON.stringify(s.reviewedHelpers)==='["doConfusion"]'&&JSON.stringify(s.hitStatuses)==='[{"kind":"confusion","seconds":7,"chance":1,"effect":149}]')return {kind:'damage',helper:{kind:'confusion',ms:7000,fx:149}};
  return null;
 }
 function chopSpikeSpec(move){
  if(!move?.originalRule||move.kind!=='damage')return null;
  const name=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(!s||!r||s.forceKind!=='damage'||s.sourceElement!==move.type||r.drain||r.recoil||r.selfDestruct)return null;
  if(name==='karatechop'&&move.type==='fighting'&&!r.status&&exact(s,['single','target','sourceElement','forceKind'])&&s.single===true&&s.target===153)return {kind:'damage'};
  if(name==='crosschop'&&move.type==='fighting'&&!r.status&&exact(s,['area','sourceElement','helpers','forceKind'])&&JSON.stringify(s.helpers)==='[]'&&JSON.stringify(s.area)==='{"matrix":[[1,1,1],[0,2,0]],"directional":true,"effect":154,"impact":null,"element":"fighting"}')return {kind:'area-damage'};
  if(name==='toxicspikes'&&move.type==='poison'&&(!r.status||r.status==='poison')&&exact(s,['target','single','projectile','projectileReviewed','sourceElement','forceKind','helpers','hitStatuses','reviewedHelpers'])&&s.target===191&&s.single===true&&s.projectile===10&&s.projectileReviewed===true&&JSON.stringify(s.helpers)==='[]'&&JSON.stringify(s.reviewedHelpers)==='["doPoison"]'&&JSON.stringify(s.hitStatuses)==='[{"kind":"poison","seconds":20,"chance":1,"effect":143}]')return {kind:'damage',helper:{kind:'poison',ms:20000,fx:143}};
  return null;
 }
 function stringShotSpec(move){
  if(!move?.originalRule||norm(move.move)!=='stringshot'||move.kind!=='control'||move.type!=='bug')return null;
  const s=sourceSpec(move),r=move.balance;
  if(!r||r.status!=='slow'||r.drain||r.recoil||r.selfDestruct||!exact(s,['projectile','single','statusOnly','sourceStatusSeconds','helpers','reviewedHelpers','hitStatuses','projectileReviewed'])||s.projectile!==24||s.projectileReviewed!==true||s.single!==true||s.statusOnly!=='slow'||s.sourceStatusSeconds!==10||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doSlow"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"slow","seconds":10,"chance":1,"effect":141,"element":"string","speedFactor":0.5}]')return null;
  return {kind:'slow',ms:10000,helper:{statusKind:'slow',ms:10000,fx:141,element:'string',speedFactor:.5}};
 }
 // Exact source sleep interactions, independent of canonical move rules.
 function sleepCombatSpec(move){
  if(!move?.originalRule||move.kind!=='damage'||!move.balance)return null;
  const n=norm(move.move),s=sourceSpec(move),r=move.balance;
  if(r.recoil||r.selfDestruct||r.status||r.drain)return null;
  if(n==='wakeupslap')return move.type==='fighting'&&exact(s,['target','single','wakeSleep','sourceElement'])&&s.target===121&&s.single===true&&s.wakeSleep===true&&s.sourceElement==='fighting'?{kind:'damage',wakeSleep:true}:null;
  if(!['dreameater','nightmare'].includes(n))return null;
  const dream=n==='dreameater',element=dream?'psychic':'ghost',expected=dream?{power:12,focusPower:18,heal:.30,focusHeal:.45}:{power:14,focusPower:21,heal:0};
  return move.type===element&&exact(s,['single','target','sourceElement','sleepStrike','forceKind'])&&s.single===true&&s.target===131&&s.sourceElement===element&&s.forceKind==='damage'&&JSON.stringify(s.sleepStrike)===JSON.stringify(expected)?{kind:'damage',sleepOnly:true,sleepPower:expected.power,sleepHeal:expected.heal}:null;
 }
 // Independent source elements and weights, not a generic Normal burst.
 function triAttackSpec(move){
  if(!move?.originalRule||move.kind!=='damage'||norm(move.move)!=='triattack')return null;
  const s=sourceSpec(move),r=move.balance,hits=[400,800,1200].map(delay=>({delay,effect:184,weight:5,kind:'hit'}));
  if(!r||r.drain||r.recoil||r.selfDestruct||!exact(s,['single','sequence','typedSequence','projectile','helpers','projectileReviewed','reviewedHelpers'])||s.single!==true||s.typedSequence!==true||s.projectile!==14||s.projectileReviewed!==true||JSON.stringify(s.sequence)!==JSON.stringify(hits)||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doFire","doSlow","doFreeze"]')return null;
  return {kind:'sequence',typed:true,hits,helper:null};
 }
 // Registered Mimic Wall uses native item overlays, not magic sprites.
 function mimicWallSpec(move){
  if(!move||(!move.originalRule&&!move._sourceOwnedPassive)||norm(move.move)!=='mimicwall'||move.kind!=='support'||!move.balance)return null;
  const s=sourceSpec(move),r=move.balance;
  if(r.drain||r.recoil||r.selfDestruct||!exact(s,['special','wallIds','forceKind'])||s.special!=='wall'||s.forceKind!=='support'||JSON.stringify(s.wallIds)!=='[1497,1498,1497,1498]')return null;
  return {kind:'buff',special:'mimicwall',values:{},ms:5000,art:[],itemIds:[2128,2129]};
 }
 // Source-owned Shredder and learned Team Slice share temporary duel clones.
 function shredderSpec(move){
  if(!move?._sourceOwnedPassive||norm(move.move)!=='shredderteam'||move.kind!=='support'||!move.balance)return null;
  const s=sourceSpec(move),r=move.balance;
  if(r.drain||r.recoil||r.selfDestruct||!exact(s,['special','caster','forceKind'])||s.special!=='clones'||s.caster!==128||s.forceKind!=='support')return null;
  return {kind:'buff',special:'shredder',values:{},ms:12000,art:[128]};
 }
 function teamSliceSpec(move){
  if(!move?.originalRule||norm(move.move)!=='teamslice'||move.kind!=='damage'||!move.balance)return null;
  const s=sourceSpec(move),r=move.balance;
  if(r.status||r.drain||r.recoil||r.selfDestruct||!exact(s,['special','single','sourceElement','forceKind'])||s.special!=='teamSlice'||s.single!==true||s.sourceElement!=='bug'||s.forceKind!=='damage')return null;
  return {kind:'damage',special:'teamslice',art:[128,22],projectile:18};
 }
 function wallCells(move,a,b,rows){
  if(!mimicWallSpec(move))return [];
  const dir=root.BBTKBalance.facingFor(a,b),[dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][dir],normal=dx===0?[1,0]:[0,1],cid=dir%2===0?2128:2129,out=[];
  for(let i=-1;i<=1;i++){
   const p={x:a.x+dx+i*normal[0],y:a.y+dy+i*normal[1],z:0};
   if(rows[p.y]?.[p.x]!=='.'||p.x===a.x&&p.y===a.y||p.x===b.x&&p.y===b.y)continue;
   out.push({...p,cid});
  }
  return out;
 }
 function arenaRowsWithWalls(rows,walls=[]){
  const out=rows.slice();for(const wall of walls){const row=out[wall.y];if(row?.[wall.x]==='.')out[wall.y]=row.slice(0,wall.x)+'X'+row.slice(wall.x+1);}
  return out;
 }
 // The installed Ditto profile is explicit; it has no learned Lua damage
 // rule. Never infer Transform for an arbitrary source move or form.
 function transformSpec(move){
  if(!exact(move,['move','lvl','cd','type','distance','index','kind'])||move.move!=='Transform'||move.lvl!==1||move.cd!==12||move.type!=='normal'||move.distance!==6||move.index!==0||move.kind!=='transform')return null;
  return {kind:'transform',special:'transform',art:[199]};
 }
 function isDittoSpecies(species){return !!species&&(species.dexBase||species.key)==='ditto';}
 function transformTarget(catalog,key){
  const s=catalog[key];if(!s||isDittoSpecies(s))return null;
  const base=s.shiny?catalog[s.dexBase]:s;
  return base&&!base.shiny&&!isDittoSpecies(base)?base.key:null;
 }
 function transformPercent(member){return 70+clamp(Number.isFinite(member.shinyPower)?member.shinyPower:0,0,30);}
 const formKey=m=>m.form?.key??m.member.key;
 function copiedSpecies(species,form){
  if(!form)return species;
  const out={...species};for(const key of ['hp','atk','def','spatk','spdef'])if(Number.isFinite(out[key]))out[key]*=form.percent/100;
  return out;
 }
 const combatSpecies=(m,catalog)=>copiedSpecies(catalog[formKey(m)],m.form);
 const geometryMember=m=>m.form?{...m.member,key:m.form.key,shinyPower:0,sourceTraits:null}:m.member;
 function specialCombatSpec(move){
  const wall=mimicWallSpec(move)||shredderSpec(move)||teamSliceSpec(move)||metronomeSpec(move)||transformSpec(move);if(wall)return wall;
  if(!move?.originalRule||!move.balance)return null;
  const s=sourceSpec(move),r=move.balance,n=norm(move.move);
  if(r.drain||r.recoil||r.selfDestruct)return null;
  if(n==='charm'&&move.kind==='support'&&exact(s,['special','caster','forceKind','sourceAdapter'])&&s.special==='charm'&&s.caster===149&&s.forceKind==='support'&&s.sourceAdapter==='original spells/scripts/Normal/charm.lua; missing doAddCharmTime helper')
   return {kind:'buff',special:'charm',values:{},ms:10000,art:[149]};
  if(n==='elementalhands'&&move.kind==='support'&&exact(s,['special','caster','forceKind'])&&s.special==='hands'&&s.caster===152&&s.forceKind==='support')
   return {kind:'buff',special:'hands',values:{},art:[152,163,169,125,113]};
  if(n==='elementalpunch'&&move.kind==='damage'&&exact(s,['special','target','single','forceKind'])&&s.special==='punch'&&s.target===152&&s.single===true&&s.forceKind==='damage')
   return {kind:'damage',special:'punch',art:[145,127,125,169,153,152,142]};
  if(n==='sleeptalk'&&move._sourceOwnedPassive&&move.kind==='damage'&&exact(s,['special','single','target','forceKind'])&&s.special==='sleepTalk'&&s.single===true&&s.target===152&&s.forceKind==='damage')
   return {kind:'damage',special:'sleepTalk',art:[132,152,154,122,149]};
  if(n==='followme'&&move.kind==='support'&&exact(s,['sourceFollow','supportSeconds','supportVisualSeconds','caster','forceKind'])&&s.sourceFollow===true&&s.supportSeconds===5&&s.supportVisualSeconds===4&&s.caster===192&&s.forceKind==='support')
   return {kind:'buff',special:'followme',values:{followVisual:1},ms:4000,art:[192]};
  if(n==='sunnyday'&&['support','control'].includes(move.kind)&&exact(s,['area','statusOnly','sourceStatusSeconds','caster','helpers','selfStatusArea','hitStatuses','reviewedHelpers'])&&s.selfStatusArea===true&&s.statusOnly==='silence'&&s.sourceStatusSeconds===10&&s.caster===190&&JSON.stringify(s.area)===JSON.stringify({matrix:root.BBTKBalance.movingMatrices.area_3x3,directional:false,effect:null,impact:null})&&JSON.stringify(s.helpers)==='[]'&&JSON.stringify(s.hitStatuses)==='[{"kind":"silence","seconds":10,"chance":1,"effect":31}]'&&JSON.stringify(s.reviewedHelpers)==='["doSilenceArea"]')
   return {kind:'area-status',selfCentered:true,special:'sunnyday',status:{kind:'silence',ms:10000,fx:31},art:[190,31]};
  return null;
 }
 function extraEffect(move){
  const jump=specialCombatSpec(move)||triAttackSpec(move)||sleepCombatSpec(move)||remainingAreaSpec(move)||supportUtilitySpec(move)||batchDirectSpec(move)||batchAreaSpec(move)||voltTackleSpec(move)||nativeBeamSpec(move)||slamThunderSpec(move)||pluckSludgeSparkSpec(move)||roarSpec(move)||wavePunchSpec(move)||chopSpikeSpec(move)||focusPunchSpec(move)||iceFangSpec(move)||gigaDrainSpec(move)||sourceImpactHelperSpec(move)||superFangSpec(move)||selfDestructionSpec(move)||meanLookSpec(move)||bodySlamSpec(move)||stompSpec(move)||sourceConfusionAreaSpec(move)||sourceControlAreaSpec(move)||delayedSequenceSpec(move)||contactSequenceSpec(move)||hiJumpSpec(move)||jumpKickSpec(move)||extremeSpeedSpec(move)||bonemerangSpec(move)||multiHitSpec(move)||grappleSpec(move)||magnetBombSpec(move)||sourceBeamSpec(move)||basicTargetSpec(move)||priorityAreaSpec(move)||parsedPrioritySpec(move)||sourceBombSpec(move);if(jump)return jump;
  if(!move?.originalRule||!move.balance)return null;
  const name=norm(move.move);
  if(name!=='vinewhip'&&!AREA_STATUS.has(name)&&!AREA_DAMAGE.has(name)&&!SEQUENCES.has(name))return null;
  const s=sourceSpec(move),r=move.balance;
  if(!s||s.timed||s.special||s.supportBuffs||s.heal||s.sourceElement||s.helperGeometry||s.sourceDrain||s.wakeSleep||s.sleepStrike||s.rootEach||s.randomHits||s.typedSequence||s.distancePower||s.helpers?.length||r.drain||r.recoil||r.selfDestruct)return null;
  const helpers=reviewedHelper(s);if(!helpers)return null;
  if(name==='vinewhip')return move.kind==='damage'&&move.type==='grass'&&!r.status&&!helpers.length&&!s.reviewedHelpers?.length&&!s.statusOnly&&!s.sequence&&!s.single&&s.area?.directional===true&&s.area.element==='grass'&&s.area.impact===null&&JSON.stringify(s.area.matrix)==='[[1,1,1],[1,1,1],[1,1,1],[0,2,0]]'?{kind:'area-damage'}:null;

  const beam=AREA_DAMAGE.get(name);
  if(beam){
   const a=s.area,expected=beam.helper;
   if(move.kind!=='damage'||move.type!==beam.type||s.single||s.sequence||s.statusOnly||s.sourceStatusSeconds||s.dash||s.sourceInvisible||s.projectile!==undefined||s.projectiles?.length||s.outfit||s.specialOutfits||s.extraAreaEffects||!a||a.directional!==true||a.element!==beam.type||a.anchor||a.chance||a.effect!==null||a.impact!==beam.impact||!Array.isArray(s.directions)||s.directions.length!==4||!s.directions.every(d=>d.length===3&&d.every(Number.isInteger)))return null;
   const matrix=name==='flamethrower'?[[1,1,1],[1,1,1],[1,1,1],[0,2,0]]:[[1],[1],[1],[1],[1],[1],[2]];
   if(JSON.stringify(a.matrix)!==JSON.stringify(matrix)||r.status&&r.status!==expected||helpers.length!==Number(!!expected)||expected&&helpers[0].kind!==expected||!expected&&s.reviewedHelpers?.length)return null;
   return {kind:'area-damage',helper:helpers[0]??null};
  }
  if(PURE_SEQUENCES.has(name)&&(move.kind!=='damage'||r.status||r.aoe||helpers.length||s.reviewedHelpers?.length||s.dash||s.sourceInvisible||s.projectiles?.length))return null;
  if(AREA_STATUS.has(name)&&s.area&&!s.sequence&&s.statusOnly&&helpers.length===1&&helpers[0].kind===s.statusOnly&&s.sourceStatusSeconds*1000===helpers[0].ms)
   return {kind:'area-status',status:helpers[0]};
  if(!SEQUENCES.has(name)||!s.single||s.area||s.statusOnly||!Array.isArray(s.sequence)||s.sequence.length>8||!s.sequence.every(p=>int(p.delay,0,3000)&&['hit','flash'].includes(p.kind)&&(p.kind==='flash'||int(p.weight,1,100))))return null;
  const impacts=s.sequence.filter(p=>p.kind==='hit');
  if(!impacts.length||impacts[0].delay!==0||impacts.some((p,i)=>i>0&&p.delay<=impacts[i-1].delay))return null;
  return {kind:'sequence',hits:impacts.map(p=>({delay:p.delay,weight:p.weight})),helper:helpers[0]||null};
 }

 // Fixed launch-origin sweeps, one damage budget per target identity.
 // Only literal line rules with no additional mechanics are admitted here.
 const FIXED_LINES=new Map([
  ['bulldoze',{type:'ground',timed:{pattern:'line',count:6,interval:250,areaEffect:null,flash:[45,46,47,48],width:3,flashOffset:true}}],
  ['focusblast',{type:'fighting',timed:{pattern:'focus',extraEffects:[200]}}],
  ['hydropump',{type:'water',timed:{pattern:'pump',extraEffects:[33,34,35,36,173,174]}}],
  ['aircutter',{type:'flying',timed:{pattern:'line',count:6,interval:250,areaEffect:null,flash:[91,92,93,94],width:3,flashOffset:true}}],
  ['crunch',{type:'dark',timed:{pattern:'rays',count:3,diagonals:2,interval:250,areaEffect:132}}],
  ['energyball',{type:'grass',timed:{pattern:'line',count:7,interval:150,areaEffect:null,flash:189,flashEvery:2,impact:175}}],
  ['psyshock',{type:'psychic',timed:{pattern:'line',count:7,interval:150,areaEffect:198,flash:null}}],
  ['stickmerang',{type:'flying',timed:{pattern:'line',count:7,interval:200,areaEffect:null,flash:157,flashEvery:2}}],
  ['ancientpower',{type:'rock',timed:{pattern:'line',count:6,interval:200,areaEffect:134,flash:32,width:3,impact:172}}],
  ['hydrocannon',{type:'water',timed:{pattern:'line',count:6,interval:200,areaEffect:174,flash:[41,42,43,44],width:3,hydro:true,impact:174}}]
 ]);

 // Twister uses two source masks: area_shoot damages immediately, while
 // the distant twister mask only produces paired projectiles and art.
 // Admit the exact reviewed source; do not replace it with a solid cone.
 function twisterSpec(move){
  if(!move?.originalRule||!move.balance||norm(move.move)!=='twister'||move.kind!=='damage'||move.type!=='dragon')return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance;
  if(!s||Object.keys(s).some(k=>!['timed','projectile','projectileReviewed'].includes(k))||!t||Object.keys(t).length!==2||t.pattern!=='twister'||JSON.stringify(t.extraEffects)!=='[171,172]'||JSON.stringify(s.projectile)!=='[8,3]'||s.projectileReviewed!==true||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  return {kind:'timed-area',twister:true};
 }
 function twisterShots(move,caster,target){
  if(!twisterSpec(move))return null;
  const B=root.BBTKBalance,dir=target?B.facingFor(caster,target):caster.dir??2,from={x:caster.x,y:caster.y,z:caster.z};
  return root.BBTKContent.areaOffsets(B.twisterArt,true,dir,64).flatMap(([dx,dy])=>[[8,0],[3,100]].map(([id,delay])=>({id,from:{...from},to:{x:from.x+dx,y:from.y+dy,z:from.z},delay}))).sort((a,b)=>a.delay-b.delay);
 }
 // Exact archived fire attacks; the burn belongs to the visited ring cell,
 // never the entire ring at cast time. Blaze Kick has no source burn helper.
 function fireAreaSpec(move){
  const n=norm(move?.move||'');
  if(!['flamewheel','blazekick'].includes(n)||!move?.originalRule||!move.balance||move.kind!=='damage'||move.type!=='fire')return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance;
  if(!s||!t||r.drain||r.recoil||r.selfDestruct)return null;
  if(n==='flamewheel'){
   if(Object.keys(s).some(k=>!['timed','helpers','reviewedHelpers','hitStatuses'].includes(k))||s.helpers?.length||JSON.stringify(s.reviewedHelpers)!=='["doFireArea"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"burn","seconds":15,"chance":1,"effect":145}]'||r.status&&r.status!=='burn'||Object.keys(t).length!==3||t.pattern!=='ring'||t.interval!==100||t.areaEffect!==164)return null;
   return {kind:'timed-area',cellHelper:{statusKind:'burn',ms:15000,fx:145}};
  }
  if(Object.keys(s).length!==1||r.status||Object.keys(t).length!==8||t.pattern!=='fixedArea'||t.element!=='fire'||t.areaEffect!==164||t.directional!==true||t.delay!==200||JSON.stringify(t.matrix)!=='[[1,0,1],[0,1,0],[1,2,1]]'||JSON.stringify(t.directionArt)!=='[[151,-1,0],[151,1,0],[151,0,1],[151,-1,0]]'||JSON.stringify(t.extraEffects)!=='[151]')return null;
  return {kind:'timed-area'};
 }
 // Exact reviewed immediate shoot-area source masks; unlike a fixed sweep
 // each occupied cell is acquired once at launch, with its own random
 // callback delays and optional second hit. Art never schedules damage.
 const SHOOT_RULES=new Map([
  ['thrash',{type:'normal',art:186,impact:null,projectile:36,speed:5,directional:true}],
  ['multikick',{type:'fighting',art:151,impact:153,projectile:21,speed:8,directional:true}],
  ['vitalthrow',{type:'fighting',art:153,impact:null,projectile:27,speed:10,directional:true}],
  ['epicenter',{type:'ground',art:185,impact:null,projectile:null,speed:10,directional:false}],
  ['inferno',{type:'fire',art:159,impact:null,projectile:null,speed:25,directional:false,hit:{kind:'burn',seconds:15,chance:1,effect:145},call:'doFireArea'}],
  ['greatlove',{type:'normal',art:150,impact:null,projectile:13,speed:5,directional:false,force:true,hit:{kind:'confusion',seconds:7,chance:1,effect:150},call:'doConfusionArea'}],
  ['leafstorm',{type:'grass',art:175,impact:175,projectile:6,speed:8,directional:false}],
  ['mortalgas',{type:'poison',art:161,impact:143,projectile:11,speed:7,directional:false}],
  ['rockblast',{type:'rock',art:null,impact:186,projectile:36,speed:15,directional:true,matrix:[[0,0,0,1,0,0,0],[0,0,0,1,0,0,0],[1,0,0,1,0,0,1],[0,1,0,1,0,1,0],[0,0,1,1,1,0,0],[0,0,0,1,0,0,0],[0,0,0,2,0,0,0]]}],
  ['bulletseed',{"type":"grass","art":176,"impact":null,"projectile":0,"speed":8,"directional":true}],
  ['aeroblast',{"type":"flying","art":171,"impact":null,"projectile":30,"speed":10,"directional":false}],
  ['multipunch',{"type":"fighting","art":152,"impact":153,"projectile":31,"speed":8,"directional":true}],
  ['megahorn',{"type":"bug","art":null,"impact":null,"projectile":26,"speed":8,"directional":true}],
  ['pinmissile',{type:'bug',art:null,impact:22,projectile:10,speed:7,directional:true}],
  ['brine',{type:'water',art:174,impact:null,projectile:1,speed:8,directional:true}],
  ['flameburst',{type:'fire',art:164,impact:null,projectile:2,speed:8,directional:true}],
  ['spikecannon',{type:'normal',art:null,impact:22,projectile:10,speed:8,directional:true}],
  ['rollingkick',{type:'fighting',art:151,impact:153,projectile:21,speed:8,directional:false}],
  ['petaldance',{type:'grass',art:null,impact:175,projectile:23,speed:8,directional:true}],
  ['nightdaze',{type:'dark',art:178,impact:null,projectile:31,speed:8,directional:false}],
  ['discharge',{type:'electric',art:112,impact:null,projectile:33,speed:5,directional:false,caster:198,matrix:[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,2,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]]}]
 ]);
 function shootSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  const name=norm(move.move),e=SHOOT_RULES.get(name),s=sourceSpec(move),t=s?.timed,r=move.balance,flame=name==='flameburst',gas=name==='mortalgas';
  if(gas){
   if(!s||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doSlowArea","doPoisonArea"]'||JSON.stringify(s.hitStatuses)!==JSON.stringify([{kind:'slow',seconds:10,chance:1,effect:141,element:'ground',speedFactor:.5},{kind:'poison',seconds:15,chance:1,effect:143}])||r.status&&r.status!=='poison')return null;
  }
  if(flame){
   const matrix=[[0,1,0,1,0,1,0],[1,0,1,0,1,0,1],[0,1,0,1,0,1,0],[0,0,1,0,1,0,0],[0,0,0,1,0,0,0],[0,0,1,0,1,0,0],[0,0,0,1,0,0,0],[0,0,0,2,0,0,0]];
   if(!s||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doFireArea"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"burn","seconds":10,"chance":1,"effect":145}]'||JSON.stringify(s.helperGeometry)!==JSON.stringify({matrix,directional:true,when:'cast'})||r.status!=='burn')return null;
  }
  if(e?.hit&&(!s||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!==JSON.stringify([e.call])||JSON.stringify(s.hitStatuses)!==JSON.stringify([e.hit])||r.status&&r.status!==e.hit.kind))return null;
  if(e?.force&&s.forceKind!=='damage')return null;
  if(!e||move.type!==e.type||!t||Object.keys(s).some(k=>!['timed','projectile','projectileReviewed',...(e.hit?['helpers','reviewedHelpers','hitStatuses']:[]),...(e.force?['forceKind']:[]),...(e.caster===undefined?[]:['caster']),...(flame?['helpers','reviewedHelpers','hitStatuses','helperGeometry']:gas?['helpers','reviewedHelpers','hitStatuses']:[])].includes(k))||s.caster!==e.caster||Object.keys(t).length!==(e.matrix?8:7)||JSON.stringify(t.matrix)!==JSON.stringify(e.matrix)||t.pattern!=='shoot'||t.element!==e.type||t.art!==e.art||t.impact!==e.impact||t.speed!==e.speed||t.directional!==e.directional||JSON.stringify(t.extraEffects)!==JSON.stringify([e.art,e.impact])||(e.projectile===null?s.projectile!==undefined||s.projectileReviewed!==undefined:s.projectile!==e.projectile||s.projectileReviewed!==true)||(!flame&&!gas&&!e.hit&&r.status)||r.drain||r.recoil||r.selfDestruct)return null;
  return {kind:'timed-area',shoot:true,...e,...(e.hit?{impactHelper:{statusKind:e.hit.kind,ms:e.hit.seconds*1000,chance:e.hit.chance,fx:e.hit.effect}}:{}),...(flame?{launchHelper:{statusKind:'burn',ms:10000,fx:145}}:gas?{launchHelpers:[{statusKind:'slow',ms:10000,fx:141,element:'ground',speedFactor:.5},{statusKind:'poison',ms:15000,fx:143}]}:{})};
 }
 function shootSchedule(move,origin,dir,digest,id,index,born){
  const s=shootSpec(move);return s?shootScheduleForRule(move,s,origin,dir,digest,id,index,born):null;
 }
 function shootScheduleForRule(move,s,origin,dir,digest,id,index,born){
  if(!int(dir,0,3))return null;
  const B=root.BBTKBalance,cells=B.sourceTimedPlan(move,{...origin,dir});
  // Respect the source matrix's origin marker and getAreaForDir padding.
  // Rock Blast has a different anchor from the default 8x7 shoot mask.
  let cx,cy;
  if(s.matrix){
   s.matrix.forEach((row,y)=>row.forEach((n,x)=>{if(n===2||n===3){cx=x+1;cy=y+1;}}));
   if(s.directional){const n=Math.max(s.matrix.length,...s.matrix.map(row=>row.length)),size=n%2===0?n+1:n;[cx,cy]=[[cx,cy],[size+1-cy,cx],[cx,size+1-cy],[cy,cx]][dir];}
  }else [cx,cy]=s.directional?[[4,8],[2,4],[4,2],[8,4]][dir]:[5,5];
  if(!cells?.length||cells.length>72)return null;
  let draw=5000;const random=(a,b)=>a+Math.floor(counterRandom(digest,id,index,born,draw++)*(b-a+1));
  return cells.map(p=>{
   const x=cx+p.x-origin.x,y=cy+p.y-origin.y;
   const time=s.speed*(random(0,x)+random(0,y)+1)/2*random(1,5);
   const first=Math.round(time),art1=s.art!==null&&random(1,2)===1,repeat=random(1,4)===1,second=repeat?Math.round(2*time+random(100,250)):null;
   // Always consume these independent art rolls, even if a wall later
   // suppresses a projectile. Match-wide determinism cannot depend on UI.
   const shot1=Number.isInteger(s.projectile)&&random(1,2)===1,shot2=Number.isInteger(s.projectile)&&repeat&&random(1,2)===1,art2=repeat&&s.art!==null&&random(1,2)===1;
   return {x:p.x,y:p.y,z:p.z,first,second,shot1,shot2,art1,art2};
  });
 }
 // Sand Attack is a pure source control sweep. Do not turn the Ground
 // label or the legacy blind recipe into HP damage or a different status.
 function sandAttackSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='control'||move.type!=='ground'||norm(move.move)!=='sandattack')return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance;
  if(!s||Object.keys(s).length!==6||!t||Object.keys(t).length!==6||t.pattern!=='line'||t.count!==6||t.interval!==175||t.areaEffect!==null||t.flashEvery!==2||JSON.stringify(t.flash)!=='[49,50,51,52]'||s.statusOnly!=='slow'||s.sourceStatusSeconds!==10||s.forceKind!=='control'||JSON.stringify(s.reviewedHelpers)!=='["doSlowArea"]'||JSON.stringify(s.hitStatus)!=='{"kind":"slow","chance":1,"seconds":10,"effect":141,"element":"ground","speedFactor":0.5}'||r.status!=='blind'||r.drain||r.recoil||r.selfDestruct)return null;
  return {kind:'timed-area',statusOnly:true,statusHelper:{statusKind:'slow',ms:10000,fx:141,element:'ground',speedFactor:.5}};
 }
 // Exact source line sweeps: visual-only directional flashes do not add
 // damage, and one landed cell owns the single reviewed status roll.
 const STATUS_LINE_RULES=new Map([
  ['toxic',{type:'poison',timed:{pattern:'line',count:5,interval:175,areaEffect:161,flash:null},helper:{kind:'poison',seconds:10,chance:1,effect:143},call:'doPoisonArea',passiveHash:'f716948a27c1b7bcf5eb793b61c4826607ef8f4f4d94c322d6ec2a252cfd7f48'}],
  ['darkpulse',{type:'dark',timed:{pattern:'line',count:7,interval:200,areaEffect:null,flash:178,flashEvery:2},helper:{kind:'confusion',seconds:3,chance:.5,effect:149},call:'doConfusionArea',passiveHash:'22bed4c9b6752c45beb66a0f8e611cf8d4d37473076a2d7f608426ea7ba54eae'}],
  ['overheat',{type:'fire',timed:{pattern:'line',count:7,interval:200,areaEffect:163,flash:165,flashEvery:2},helper:{kind:'burn',seconds:10,chance:1,effect:145},call:'doFireArea',passiveHash:'b9974d57ad97504ddc11555f9787490e3e56421242e75609a99f6afa3eebb1d8'}],
  ['fireblast',{type:'fire',timed:{pattern:'line',count:6,interval:200,areaEffect:163,flash:[37,38,39,40],width:3},helper:{kind:'burn',seconds:15,chance:1,effect:145},call:'doFireArea',passiveHash:'498f7d8eab6eddf41e80719aa8191e5b56ca06a9fb58cf32ac214766a85a8eb9'}],
  ['waterpulse',{type:'water',timed:{pattern:'line',count:7,interval:200,areaEffect:166,flash:174,flashEvery:2,impact:174},helper:{kind:'confusion',seconds:3,chance:.5,effect:149},call:'doConfusionArea',passiveHash:'7dd8679cd47a2785844a5e42ca8ef7709c34b77d8537a2209041072e88cc7a6c'}],
  ['skullbash',{type:'normal',timed:{pattern:'line',count:7,interval:200,areaEffect:null,flash:154,flashEvery:2},helper:{kind:'confusion',seconds:5,chance:.9,effect:149},call:'doConfusionArea',passiveHash:'6706a24a3e307ae60371676e9079e14fbee3c439d23b1f4d9417b18d43cd7473'}]
 ]);
 function statusLineSpec(move){
  const e=STATUS_LINE_RULES.get(norm(move?.move||'')),s=sourceSpec(move),r=move?.balance;
  if(!e||!move.originalRule||move.kind!=='damage'||move.type!==e.type||!r||r.status&&r.status!==e.helper.kind||r.drain||r.recoil||r.selfDestruct||!exact(s,['timed','helpers','hitStatuses','reviewedHelpers',...(norm(move.move)==='toxic'?['forceKind']:[])])||norm(move.move)==='toxic'&&s.forceKind!=='damage'||JSON.stringify(s.timed)!==JSON.stringify(e.timed)||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!==JSON.stringify([e.helper])||JSON.stringify(s.reviewedHelpers)!==JSON.stringify([e.call]))return null;
  return {kind:'timed-area',landedHelper:{statusKind:e.helper.kind,ms:e.helper.seconds*1000,chance:e.helper.chance,fx:e.helper.effect}};
 }
 // Exact source-authored Wing Attack and Gust masks and timings.
 const FLYING_SWEEPS=new Map([
  ['wingattack',{hash:'21ef606ba9beba60eeabd5a6dd114480cfb52a1d53d4f2f9c89d5048324dc6f6',source:{timed:{pattern:'fixedArea',matrix:[[1,1,1],[0,2,0]],element:'flying',areaEffect:null,directional:true,delay:0,directionArt:[[91,1,-1],[92,2,1],[93,1,2],[94,-1,1]],extraEffects:[91,92,93,94]}}}],
  ['gust',{hash:'adfbfce53fb06d0cce5982ba59871f74245f46c47c61a8d00ecee3a39a7c1608',source:{sweep:171,timed:{count:7,interval:200,visualEvery:2}}}]
 ]);
 function airSlashSpec(move){
  if(!move?.originalRule||norm(move.move)!=='airslash'||move.kind!=='damage'||move.type!=='flying')return null;
  const s=sourceSpec(move),r=move.balance,expected={timed:{pattern:'fixedArea',matrix:[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]],element:'flying',areaEffect:null,directional:false,delay:0,offsetArt:[[103,1,0],[104,2,1],[105,1,2],[106,0,1]],extraEffects:[103,104,105,106]}};
  return r&&!r.status&&!r.drain&&!r.recoil&&!r.selfDestruct&&JSON.stringify(s)===JSON.stringify(expected)?{kind:'timed-area'}:null;
 }
 function xScissorSpec(move){
  if(!move?.originalRule||norm(move.move)!=='xscissor'||move.kind!=='damage'||move.type!=='bug')return null;
  const s=sourceSpec(move),r=move.balance,expected={timed:{pattern:'fixedArea',matrix:[[1,0,1],[0,1,0],[1,2,1]],element:'bug',areaEffect:null,directional:true,delay:0,directionArt:[[103,1,0],[104,2,1],[105,1,2],[106,0,1]],extraEffects:[103,104,105,106]}};
  if(!r||r.status||r.drain||r.recoil||r.selfDestruct||JSON.stringify(s)!==JSON.stringify(expected))return null;
  return {kind:'timed-area'};
 }
 function flyingSweepSpec(move){
  const e=FLYING_SWEEPS.get(norm(move?.move||'')),r=move?.balance,s=sourceSpec(move);
  if(!e||!move.originalRule||move.kind!=='damage'||move.type!=='flying'||!r||r.status||r.drain||r.recoil||r.selfDestruct||JSON.stringify(s)!==JSON.stringify(e.source))return null;
  return {kind:'timed-area'};
 }
 // Fury Cutter's two callbacks use the live caster position and facing.
 // The ordinary fixed-area preview is only used for initial cast geometry.
 function furyCutterSpec(move){
  if(!move?.originalRule||norm(move.move)!=='furycutter'||move.kind!=='damage'||move.type!=='bug')return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance;
  const phases=[100,400].map(delay=>({delay,matrix:[[1,1,1],[0,2,0]],effect:null,type:null,weight:1,impact:null}));
  if(!r||r.status||r.drain||r.recoil||r.selfDestruct||!exact(s,['timed'])||!exact(t,['pattern','phases','directional','liveDir','repeat','flashBase'])||t.pattern!=='moving'||t.directional!==true||t.liveDir!==true||t.repeat!==true||t.flashBase!==91||JSON.stringify(t.phases)!==JSON.stringify(phases))return null;
  return {kind:'timed-area',liveBlade:true};
 }
 function whirlwindSpec(move){
  if(!move?.originalRule||norm(move.move)!=='whirlwind'||move.kind!=='damage'||move.type!=='flying')return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance;
  const masks=[[[1],[2]],[[1,1,1],[0,0,0],[0,2,0]],[[1,0,1,0,1],[0,0,0,0,0],[0,0,0,0,0],[0,0,2,0,0]],[[1,0,1,0,1],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,2,0,0]]];
  const phases=masks.map((matrix,i)=>({delay:100+i*200,matrix,effect:171,type:'flying',weight:8,impact:null}));
  if(!r||r.status||r.drain||r.recoil||r.selfDestruct||!exact(s,['timed','forceKind'])||s.forceKind!=='damage'||!exact(t,['pattern','phases','directional'])||t.pattern!=='moving'||t.directional!==true||JSON.stringify(t.phases)!==JSON.stringify(phases))return null;
  return {kind:'timed-area',liveBlade:true};
 }
 function takeDownSpec(move){
  if(!move?.originalRule||norm(move.move)!=='takedown'||move.kind!=='damage'||move.type!=='normal')return null;
  const s=sourceSpec(move),r=move.balance;
  return r&&!r.status&&!r.recoil&&!r.drain&&!r.selfDestruct&&exact(s,['timed','sourceElement','forceKind'])&&s.sourceElement==='normal'&&s.forceKind==='damage'&&JSON.stringify(s.timed)===JSON.stringify({pattern:'line',count:7,interval:150,areaEffect:null,flash:153,flashEvery:2})?{kind:'timed-area'}:null;
 }
 function darkWheelSpec(move){
  if(!move?.originalRule||norm(move.move)!=='darkwheel'||move.kind!=='damage'||move.type!=='dark')return null;
  const s=sourceSpec(move),r=move.balance;
  return r&&!r.status&&!r.drain&&!r.recoil&&!r.selfDestruct&&JSON.stringify(s)===JSON.stringify({timed:{pattern:'ring',interval:80,areaEffect:113},helpers:[]})?{kind:'timed-area'}:null;
 }
 // Acquire the opponent identity at launch; delayed impact checks both
 // live caster and original launch range/LOS. Cosmetic art is independent.
 function snapshotAreaSpec(move){
  if(!move?.originalRule||move.kind!=='damage'||!move.balance)return null;
  const name=norm(move.move),mode=name==='seedbomb'?'seed':name==='watersport'?'sport':null,s=sourceSpec(move),r=move.balance;
  if(!mode||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  const element=mode==='seed'?'grass':'water',art=mode==='seed'?176:173,impact=mode==='seed'?null:174,projectile=mode==='seed'?0:1;
  const expected={timed:{pattern:'snapshot',mode,element,art,impact,extraEffects:mode==='seed'?[176]:[173,174]},sourceElement:element,forceKind:'damage',projectile,projectileReviewed:true};
  if(!exact(s,Object.keys(expected))||Object.entries(expected).some(([k,v])=>JSON.stringify(s[k])!==JSON.stringify(v)))return null;
  return {kind:'timed-area',snapshotArea:true,mode,element,art,impact,projectile,delay:mode==='seed'?400:250};
 }
 function snapshotArtSchedule(move,origin,digest,member,index,born){
  const e=snapshotAreaSpec(move);if(!e)return null;
  const B=root.BBTKBalance,offsets=root.BBTKContent.areaOffsets(B.movingMatrices.area_3x3,false,0,64),events=[];let draw=7400;
  const rnd=(min,max)=>min+Math.floor(counterRandom(digest,member,index,born,draw++)*(max-min+1));
  for(const [dx,dy]of offsets){
   const cell={x:origin.x+dx,y:origin.y+dy,z:origin.z},sky={x:cell.x-10,y:cell.y-10,z:cell.z};
   const shot=(delay,from,to)=>events.push({delay,cell,shot:{id:e.projectile,from,to,delay:0}}),magic=delay=>events.push({delay,cell,magic:{id:e.art,...cell,delay:0}});
   if(e.mode==='seed'){const time=rnd(0,250);if(rnd(1,3)<2){shot(time,sky,cell);magic(200+time);}if(rnd(1,2)===1){shot(300+time,sky,cell);magic(500+time);}}
   else{shot(0,{...origin},sky);shot(200,sky,cell);magic(250);}
  }
  return events.sort((a,b)=>a.delay-b.delay);
 }
 // Exact authored live-centred phases, with cast-locked facing for
 // Squishy Licking and a single bounded source budget for repeated hits.
 function livePhaseSpec(move){
  if(!move||move.kind!=='damage'||!move.balance)return null;
  if(norm(move.move)==='rocknroll'&&move._sourceOwnedPassive){
   const M=root.BBTKBalance.movingMatrices,s=sourceSpec(move),r=move.balance,phases=['area_1x1','area_N','area_NN','area_NNN','area_NNNN','area_NNN','area_NN','area_N','area_1x1'].map((name,i)=>({delay:i*350,matrix:M[name],effect:166,type:'normal',weight:1,impact:null}));
   const expected={timed:{pattern:'moving',phases,repeat:true},hitStatus:{kind:'confusion',chance:1,seconds:10,effect:148},reviewedHelpers:['doConfusionArea'],sourceElement:'normal',forceKind:'damage',sourcePower:9};
   if(r.power!==9||r.status!=='confusion'||r.drain||r.recoil||r.selfDestruct||!exact(s,Object.keys(expected))||Object.entries(expected).some(([k,v])=>JSON.stringify(s[k])!==JSON.stringify(v)))return null;
   return {kind:'timed-area',livePhases:true,rockRoll:true,repeat:true,phases:phases.map(({delay,weight})=>({delay,weight})),helper:{statusKind:'confusion',ms:10000,chance:1,fx:148}};
  }
  if(!move.originalRule)return null;
  const n=norm(move.move),s=sourceSpec(move),r=move.balance,M=root.BBTKBalance.movingMatrices;
  if(r.drain||r.recoil||r.selfDestruct)return null;
  const phase=(delay,matrix,effect,weight=1)=>({delay,matrix,effect,type:null,weight,impact:null});
  let timed,h=null,call=null;
  if(n==='nightslash'){
   timed={pattern:'moving',phases:[phase(0,M.area_1x1,115),phase(900,M.area_1x1,115)],repeat:true,flashAll:95};
  }else if(n==='magmastorm'){
   timed={pattern:'moving',phases:[[0,M.area_1x1,165],[350,M.area_M,163],[700,M.area_MM,164],[1200,M.area_1x1,165],[1550,M.area_M,163],[1900,M.area_MM,164]].map(v=>phase(...v)),repeat:true};
   h={kind:'burn',seconds:20,chance:1,effect:145};call='doFireArea';
  }else if(n==='psyusion'){
   timed={pattern:'moving',phases:[phase(100,M.area1,135,14),phase(600,M.area2,134,18),phase(1100,M.area3,136,16),phase(1600,M.area1,135,14)],repeat:true};
   h={kind:'confusion',seconds:10,chance:1,effect:149};call='doConfusionArea';
  }else if(n==='squishylicking'){
   const masks=[[[1],[2]],[[1,1,1],[0,0,0],[0,2,0]],[[1,1,1],[0,0,0],[0,0,0],[0,2,0]],[[1,0,1,0,1],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,2,0,0]]];
   timed={pattern:'moving',phases:masks.map((m,i)=>phase(100+i*300,m,181)),directional:true};
   h={kind:'slow',seconds:10,chance:1,effect:141,element:'stun',speedFactor:.5};call='doSlowArea';
  }else return null;
  if(r.status&&r.status!==h?.kind||!exact(s,h?['timed','helpers','hitStatuses','reviewedHelpers']:['timed'])||JSON.stringify(s.timed)!==JSON.stringify(timed))return null;
  if(h&&(JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.hitStatuses)!==JSON.stringify([h])||JSON.stringify(s.reviewedHelpers)!==JSON.stringify([call])))return null;
  return {kind:'timed-area',livePhases:true,repeat:!!timed.repeat,phases:timed.phases.map(({delay,weight})=>({delay,weight})),helper:h?{statusKind:h.kind,ms:h.seconds*1000,chance:h.chance,fx:h.effect,...(h.element?{element:h.element,speedFactor:h.speedFactor}:{})}:null};
 }
 function crusherStompSpec(move){
  if(!move?.originalRule||norm(move.move)!=='crusherstomp'||move.kind!=='damage'||move.type!=='ground')return null;
  const r=move.balance,s=sourceSpec(move),matrix=[[0,0,0,0,0,1,0,0,0,0,0],[0,1,0,0,1,1,1,0,0,1,0],[0,0,1,0,0,1,0,0,1,0,0],[0,0,0,1,0,1,0,1,0,0,0],[0,1,0,0,1,1,1,0,0,1,0],[1,1,1,1,1,2,1,1,1,1,1],[0,1,0,0,1,1,1,0,0,1,0],[0,0,0,1,0,1,0,1,0,0,0],[0,0,1,0,0,1,0,0,1,0,0],[0,1,0,0,1,1,1,0,0,1,0],[0,0,0,0,0,1,0,0,0,0,0]];
  const artMatrix=Array.from({length:11},(_,y)=>Array.from({length:11},(_,x)=>x===5&&y===5?2:x===5&&[1,9].includes(y)||y===5&&[1,9].includes(x)?1:0));
  const h={kind:'slow',seconds:5,chance:1,effect:141,element:'stun',speedFactor:.5};
  const expected={timed:{pattern:'fixedArea',matrix,element:'ground',areaEffect:154,directional:false,delay:0,artMatrix,artEffect:185,extraEffects:[185]},helpers:[],hitStatuses:[h],reviewedHelpers:['doSlowArea']};
  if(!r||r.status&&r.status!=='slow'||r.drain||r.recoil||r.selfDestruct||!exact(s,Object.keys(expected))||Object.entries(expected).some(([k,v])=>JSON.stringify(s[k])!==JSON.stringify(v)))return null;
  return {kind:'timed-area',crusher:true,landedHelper:{statusKind:'slow',ms:5000,chance:1,fx:141,element:'stun',speedFactor:.5}};
 }
 // Only the three audited composite definitions in the local PvE registry.
 // Preserve layer elements, weighted budgets and authored native art.
 function compositeSpec(move){
  const n=norm(move?.move||''),B=root.BBTKBalance,s=sourceSpec(move),r=move?.balance;
  if(!move?.originalRule||move.kind!=='damage'||!r||!['drillrun','firetornado','skystorm'].includes(n)||r.drain||r.recoil||r.selfDestruct)return null;
  const raw=B.reviewedFX[n],fire=n==='firetornado';
  const expected={...raw,helpers:[],projectileReviewed:true,...(fire?{hitStatuses:[{kind:'burn',seconds:15,chance:.5,effect:145}],reviewedHelpers:['doFireArea']}: {})};
  if(r.status&&(!fire||r.status!=='burn')||!exact(s,Object.keys(expected))||Object.entries(expected).some(([k,v])=>JSON.stringify(s[k])!==JSON.stringify(v)))return null;
  return {kind:'timed-area',composite:true,layers:s.timed.layers,directional:s.timed.directional,projectile:s.projectile,range:s.timed.directional?7:4,helper:fire?{statusKind:'burn',ms:15000,chance:.5,fx:145}:null};
 }
 function compositeSchedule(move,origin,dir,digest,member,index,born){
  const e=compositeSpec(move);return e?compositeScheduleForRule(e,origin,dir,digest,member,index,born):null;
 }
 function compositeScheduleForRule(e,origin,dir,digest,member,index,born){
  const out=[];let draw=7900;const rnd=(min,max)=>min+Math.floor(counterRandom(digest,member,index,born,draw++)*(max-min+1));
  for(const [i,l]of e.layers.entries()){
   let cx=0,cy=0;l.matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v===2||v===3){cx=x+1;cy=y+1;}}));
   if(e.directional){const n=Math.max(l.matrix.length,...l.matrix.map(row=>row.length)),size=n%2===0?n+1:n;[cx,cy]=[[cx,cy],[size+1-cy,cx],[cx,size+1-cy],[cy,cx]][dir];}
   for(const [dx,dy]of root.BBTKContent.areaOffsets(l.matrix,e.directional,dir,64)){
    const cell={x:origin.x+dx,y:origin.y+dy,z:origin.z},time=l.speed?l.speed*(rnd(0,Math.max(0,cx+dx))+rnd(0,Math.max(0,cy+dy))+1)/2*rnd(1,5):0;
    const repeat=!!l.speed&&rnd(1,4)===1,delays=repeat?[Math.round(time),Math.round(2*time+rnd(100,250))]:[Math.round(time)];
    const projectile=l.projectile??(Array.isArray(e.projectile)?e.projectile[i]:e.projectile);
    for(const delay of delays)out.push({cell,delay,element:l.element,impact:l.impact,weight:l.weight/delays.length,shot:rnd(1,2)===1?projectile:null,art:l.art!==null&&rnd(1,2)===1?l.art:null});
   }
  }
  return out.sort((a,b)=>a.delay-b.delay);
 }
 function rainDanceSpec(move){
  if(!move?.originalRule||move.kind!=='damage'||norm(move.move)!=='raindance'||!move.balance)return null;
  const s=sourceSpec(move),r=move.balance,expected=root.BBTKBalance.reviewedFX.raindance;
  if(r.status||r.drain||r.recoil||r.selfDestruct||!exact(s,Object.keys(expected))||Object.entries(expected).some(([k,v])=>JSON.stringify(s[k])!==JSON.stringify(v)))return null;
  return {kind:'timed-area',rain:true,element:'water',art:166,projectile:1};
 }
 function rainArtSchedule(move,origin,digest,member,index,born,ordinal){
  if(!rainDanceSpec(move)||!int(ordinal,0,8))return null;
  let draw=8100+ordinal*200;const rnd=(min,max)=>min+Math.floor(counterRandom(digest,member,index,born,draw++)*(max-min+1)),out=[];
  for(const [dx,dy]of root.BBTKContent.areaOffsets(root.BBTKBalance.movingMatrices.area_3x3,false,0,64)){
   const cell={x:origin.x+dx,y:origin.y+dy,z:origin.z},time=rnd(0,250);
   if(rnd(1,5)>1)out.push({cell,shotAt:time,artAt:time+200});
  }
  return out;
 }
 function fixedAreaSpec(move){
  const blade=furyCutterSpec(move)||whirlwindSpec(move);if(blade)return blade;
  const snapshot=snapshotAreaSpec(move)||compositeSpec(move)||rainDanceSpec(move);if(snapshot)return snapshot;
  const live=livePhaseSpec(move)||crusherStompSpec(move);if(live)return live;
  const sand=sandAttackSpec(move);if(sand)return sand;
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  if(root.BBTKBalance.muddyWaterGeometry(move))return {kind:'timed-area',liveHelper:{statusKind:'slow',ms:7000,fx:141,element:'ground',speedFactor:.5}};
  if(root.BBTKBalance.sludgeWaveGeometry(move))return {kind:'timed-area',waveHelper:{statusKind:'burn',ms:5000,fx:145}};
  const flying=flyingSweepSpec(move)||airSlashSpec(move)||xScissorSpec(move)||darkWheelSpec(move)||takeDownSpec(move);if(flying)return flying;
  const line=statusLineSpec(move);if(line)return line;
  const twister=twisterSpec(move);if(twister)return twister;const fire=fireAreaSpec(move);if(fire)return fire;const shoot=shootSpec(move);if(shoot)return shoot;
  const expected=FIXED_LINES.get(norm(move.move)),s=sourceSpec(move),r=move.balance;
  if(norm(move.move)==='powergem')return ['rock','flying'].includes(move.type)&&!r.status&&!r.drain&&!r.recoil&&!r.selfDestruct&&exact(s,['timed'])&&JSON.stringify(s.timed)==='{"pattern":"powergem","areaEffect":115,"impact":172}'?{kind:'timed-area',powergem:true}:null;
  if(norm(move.move)==='silverwind'){
   const t={pattern:'line',count:7,interval:150,areaEffect:null,flash:[105,106,103,104],width:3,flashEvery:2,flashOffset:true};
   return move.type==='bug'&&!r.status&&!r.drain&&!r.recoil&&!r.selfDestruct&&exact(s,['timed','sourceElement'])&&s.sourceElement==='bug'&&JSON.stringify(s.timed)===JSON.stringify(t)?{kind:'timed-area'}:null;
  }
  if(!expected||move.type!==expected.type||!s||!s.timed||Object.keys(s).some(k=>k!=='timed')||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  const t=s.timed,e=expected.timed;
  if(Object.keys(t).length!==Object.keys(e).length||Object.entries(e).some(([k,v])=>JSON.stringify(t[k])!==JSON.stringify(v)))return null;
  return {kind:'timed-area',...(t.pattern==='pump'?{pump:true}:{})};
 }
 function fixedAreaPlan(move,caster,target,individual=null,tier=null){
  if(!fixedAreaSpec(move))return null;
  const B=root.BBTKBalance,q=B.reviewedLineGeometry(move,individual?.species,individual?.member,individual?.sizes,individual?.species?.name||caster.sourceName||caster.name||caster.key||'');
  if(tier&&!q)return null;
  const pulses=q?B.reviewedLinePlan(move,caster,target,tier??q.tier):B.sourceTimedPlan(move,caster,target);
  if(!pulses?.length||pulses.length>(fixedAreaSpec(move).pump?84:fixedAreaSpec(move).powergem?48:livePhaseSpec(move)?.rockRoll?360:livePhaseSpec(move)?300:crusherStompSpec(move)?64:compositeSpec(move)?128:rainDanceSpec(move)?216:snapshotAreaSpec(move)?40:shootSpec(move)?72:root.BBTKBalance.muddyWaterGeometry(move)?60:q?42:32)||pulses.some(p=>!int(p.delay,0,rainDanceSpec(move)?4000:livePhaseSpec(move)?.rockRoll?2800:2000)||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.z!==caster.z||p.effect!==null&&!Number.isInteger(p.effect)||p.impact!==undefined&&p.impact!==null&&!Number.isInteger(p.impact)))return null;
  return pulses;
 }

 // Solar Beam is deliberately not a fixed-origin sweep. The source emits
 // charge art at 0ms and resolves the beam once at the live caster origin
 // and facing at 1000ms. Admit only this exact two-phase source contract.
 function chargedAreaSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage'||move.type!=='grass'||norm(move.move)!=='solarbeam')return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance;
  if(!t||Object.keys(s).some(k=>k!=='timed')||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  if(Object.keys(t).length!==6||t.pattern!=='moving'||t.solar!==true||t.liveDir!==true||t.directional!==true||JSON.stringify(t.extraEffects)!=='[189,53,54,55,56,57,58,59,60,61,62]'||!Array.isArray(t.phases)||t.phases.length!==2)return null;
  const [charge,beam]=t.phases;
  if(charge.delay!==0||charge.effect!==null||charge.type!==null||charge.weight!==1||charge.impact!==null||JSON.stringify(charge.matrix)!=='[[2]]'||beam.delay!==1000||beam.effect!==null||beam.type!=='grass'||beam.weight!==1||beam.impact!==175||JSON.stringify(beam.matrix)!=='[[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[0,2,0]]')return null;
  return {kind:'charged-area',delay:1000};
 }
 function chargedAreaPlan(move,caster,target=null){
  if(!chargedAreaSpec(move))return null;
  const p=root.BBTKBalance.sourceTimedPlan(move,caster,target);
  if(!p||p.length!==25||p.filter(e=>e.delay===0&&e.kind==='flash'&&e.effect===189&&e.x===caster.x&&e.y===caster.y).length!==1||p.some(e=>![0,1000].includes(e.delay)||!Number.isInteger(e.x)||!Number.isInteger(e.y)||e.z!==caster.z||e.effect!==null&&!Number.isInteger(e.effect)))return null;
  return p;
 }

 // Earthquake uses the caster's live position and one total damage budget.
 // Smoke Screen is entirely status-only. Each source pulse uses the
 // live caster origin and does not refresh an already active slow.
 function smokeScreenSpec(move){
  if(!move?.originalRule||norm(move.move)!=='smokescreen'||move.kind!=='control'||!['ground','normal'].includes(move.type))return null;
  const s=sourceSpec(move),r=move.balance,t=s?.timed;
  const matrix=[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]];
  if(!r||r.status!=='slow'||r.drain||r.recoil||r.selfDestruct||!exact(s,['timed','statusOnly','sourceStatusSeconds','forceKind','helpers','hitStatuses','reviewedHelpers'])||s.statusOnly!=='slow'||s.sourceStatusSeconds!==5||s.forceKind!=='control'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doSlowArea"]'||JSON.stringify(s.hitStatuses)!=='[{"kind":"slow","seconds":5,"chance":1,"effect":141,"element":"ground","speedFactor":0.5}]'||JSON.stringify(t)!==JSON.stringify({pattern:'moving',phases:[{delay:0,matrix,effect:141,type:null,weight:1,impact:null}],repeat:true,recur:true,recurMin:4,recurInterval:800,statusOnly:'slow'}))return null;
  return {kind:'recurrent-area',statusOnly:true,smoke:true};
 }
 function smokeCount(digest,id,index,tick){return 4+Math.floor(counterRandom(digest,id,index,tick,20)*3);}
 function poisonGasSpec(move){
  if(!move?.originalRule||norm(move.move)!=='poisongas'||move.kind!=='damage'||move.type!=='poison')return null;
  const s=sourceSpec(move),r=move.balance,t=s?.timed;
  const matrix=[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]];
  if(!r||r.status&&r.status!=='poison'||r.drain||r.recoil||r.selfDestruct||!exact(s,['timed','helpers','reviewedHelpers','hitStatuses','forceKind'])||s.forceKind!=='damage'||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doSlowArea","doPoisonArea"]'||JSON.stringify(s.hitStatuses)!==JSON.stringify([{kind:'slow',seconds:3,chance:1,effect:141,element:'ground',speedFactor:.5},{kind:'poison',seconds:5,chance:1,effect:143}])||JSON.stringify(t)!==JSON.stringify({pattern:'moving',phases:[{delay:0,matrix,effect:161,type:'poison',weight:2,impact:143}],repeat:true,recur:true,interrupt:true}))return null;
  return {kind:'recurrent-area',poisonGas:true,helpers:[{statusKind:'slow',ms:3000,element:'ground',speedFactor:.5,fx:141},{statusKind:'poison',ms:5000,fx:143}]};
 }
 function quakeSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage'||move.type!=='ground'||norm(move.move)!=='earthquake')return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance,h=s?.hitStatuses;
  if(!t||Object.keys(s).some(k=>!['timed','helpers','reviewedHelpers','hitStatuses'].includes(k))||s.helpers?.length||JSON.stringify(s.reviewedHelpers)!=='["doSlowArea"]'||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  if(Object.keys(t).length!==6||t.pattern!=='moving'||t.repeat!==true||t.recur!==true||t.bigOnix!==true||t.interrupt!==true||!Array.isArray(t.phases)||t.phases.length!==1)return null;
  const p=t.phases[0];
  if(p.delay!==0||p.type!=='ground'||p.weight!==2||p.effect!==154||p.impact!==null||JSON.stringify(p.matrix)!=='[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]]')return null;
  if(h?.length!==1||h[0].kind!=='slow'||h[0].seconds!==3||h[0].chance!==1||h[0].effect!==141||h[0].element!=='stun'||h[0].speedFactor!==.5)return null;
  return {kind:'recurrent-area'};
 }
 function quakeCells(move,caster,speciesName='',individual=null,tier=null){
  if(!quakeSpec(move))return null;
  const B=root.BBTKBalance;
  const geometry=B.quakeGeometry(move,individual?.species,individual?.member,individual?.sizes,speciesName);
  return B.quakeAreaCells(move,caster,tier??geometry?.tier);
 }
 // Exact source caster-centred Hurricane/Rollout pulses. Their outfit
 // events are not additional damage, and have no inferred status helper.
 const SPIN_LOOKS=Object.freeze({golem:288,shinygolem:746,electrode:286,voltorb:287,shinyelectrode:513,shinyvoltorb:514,sandslash:285,sandshrew:284,shinysandslash:783,shinysandshrew:887,omastar:935});
 function spinSpec(move){
  const n=norm(move?.move||''),type=n==='hurricane'?'flying':n==='rollout'?'rock':null;
  if(!type||!move?.originalRule||!move.balance||move.kind!=='damage'||move.type!==type)return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance,impact=n==='rollout'?172:null;
  if(!s||!t||Object.keys(s).some(k=>!['timed','helpers','reviewedHelpers'].includes(k))||s.helpers?.length||JSON.stringify(s.reviewedHelpers)!=='["doSetCreatureOutfit"]'||r.status||r.drain||r.recoil||r.selfDestruct)return null;
  if(Object.keys(t).length!==7||t.pattern!=='moving'||t.repeat!==true||t.recur!==true||t.recurMin!==10||t.recurInterval!==800||t.interrupt!==true||!Array.isArray(t.phases)||t.phases.length!==1)return null;
  const p=t.phases[0];if(p.delay!==0||p.type!==type||p.weight!==2||p.effect!==null||p.impact!==impact||JSON.stringify(p.matrix)!=='[[1,1,1],[1,2,1],[1,1,1]]')return null;
  return {kind:'recurrent-area',spin:true,impact};
 }
 function spinLook(move,speciesName){
  if(!spinSpec(move))return null;
  const n=norm(move.move),key=norm(String(speciesName||''));
  return n==='hurricane'?889:Object.hasOwn(SPIN_LOOKS,key)?SPIN_LOOKS[key]:null;
 }
 function recurrentCells(move,caster,speciesName='',individual=null,tier=null){
  if(!spinSpec(move)&&!poisonGasSpec(move)&&!smokeScreenSpec(move))return quakeCells(move,caster,speciesName,individual,tier);
  return root.BBTKContent.areaOffsets(sourceSpec(move).timed.phases[0].matrix,false,0,64).map(([dx,dy])=>({x:caster.x+dx,y:caster.y+dy,z:caster.z}));
 }
 function spinCount(digest,id,index,tick){
  return 10+(counterRandom(digest,id,index,tick,20)<1/3?0:counterRandom(digest,id,index,tick,21)<2/3?1:2);
 }
 function quakeCount(digest,id,index,tick){
  return 17+(counterRandom(digest,id,index,tick,20)<1/3?0:counterRandom(digest,id,index,tick,21)<2/3?1:2);
 }
 // Storm art is reconstructed locally from a compact, confirmed launch.
 // Only authoritative impact results travel over the channel. Never put
 // the potentially 160 art events in a frame or serialized timeline.
 // Venoshock has two independent, exact source status helpers.
 function venoshockSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage'||move.type!=='poison'||norm(move.move)!=='venoshock')return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance;
  if(!t||Object.keys(s).some(k=>!['timed','projectile','helpers','projectileReviewed','reviewedHelpers','hitStatuses'].includes(k))||!Array.isArray(s.helpers)||s.helpers.length||s.projectile!==4||s.projectileReviewed!==true||JSON.stringify(s.reviewedHelpers)!=='["doSlowArea","doPoisonArea"]'||r.status&&r.status!=='poison'||r.drain||r.recoil||r.selfDestruct)return null;
  if(Object.keys(t).length!==5||t.pattern!=='storm'||t.element!=='poison'||t.art!==144||t.impact!==144||JSON.stringify(t.extraEffects)!=='[144,144]'||JSON.stringify(s.hitStatuses)!==JSON.stringify([{kind:'slow',chance:1,seconds:10,effect:141,element:'ground',speedFactor:.5},{kind:'poison',chance:1,seconds:15,effect:143}]))return null;
  return {kind:'storm-area',venoshock:true,art:144,impact:144,projectile:4,helpers:[{statusKind:'slow',ms:10000,fx:141,element:'ground',speedFactor:.5},{statusKind:'poison',ms:15000,fx:143}]};
 }
 function electricStormSpec(move){
  if(!move?.originalRule||norm(move.move)!=='electricstorm'||move.kind!=='damage'||move.type!=='electric')return null;
  const s=sourceSpec(move),t=s?.timed,r=move.balance;
  if(!r||r.status&&r.status!=='slow'||r.drain||r.recoil||r.selfDestruct||!exact(s,['timed','projectile','projectileReviewed','helpers','reviewedHelpers','hitStatuses'])||s.projectile!==33||s.projectileReviewed!==true||JSON.stringify(t)!==JSON.stringify({pattern:'storm',element:'electric',art:125,impact:125,extraEffects:[125,125]})||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.reviewedHelpers)!=='["doSlowArea"]'||JSON.stringify(s.hitStatuses)!==JSON.stringify([{kind:'slow',seconds:10,chance:1,effect:125,element:'electric',speedFactor:.5}]))return null;
  return {kind:'storm-area',art:125,impact:125,projectile:33,acquireHelper:{statusKind:'slow',ms:10000,fx:125,element:'electric',speedFactor:.5}};
 }
 function standardGhostStorm(move){
  if(!move?.originalRule||move.kind!=='damage'||!move.balance)return null;
  // Egg Rain's learned label need not equal the archived storm element.
  // PvE runStormPulse uses spec.element, not the display label.
  const n=norm(move.move),s=sourceSpec(move),r=move.balance,art=n==='eggrain'?165:n==='shadowstorm'?127:null,projectile=n==='eggrain'?9:14;
  if(art===null||n!=='eggrain'&&move.type!=='ghost'||r.status||r.drain||r.recoil||r.selfDestruct||!exact(s,['timed','projectile','helpers','projectileReviewed'])||s.projectile!==projectile||s.projectileReviewed!==true||JSON.stringify(s.helpers)!=='[]'||JSON.stringify(s.timed)!==JSON.stringify({pattern:'storm',element:'ghost',art,impact:art,extraEffects:[art,art]}))return null;
  return {kind:'storm-area',art,impact:art,projectile,helper:null,standardGhost:true,element:'ghost'};
 }
 function stormSpec(move){
  if(!move?.originalRule||!move.balance||move.kind!=='damage')return null;
  const r=move.balance,B=root.BBTKBalance;
  if(r.drain||r.recoil||r.selfDestruct)return null;
  if(B.blizzardGeometry(move)&&(!r.status||r.status==='freeze'))return {kind:'storm-area',art:170,impact:169,projectile:8,helper:{statusKind:'freeze',ms:7000,chance:.2,fx:142}};
  if(!r.status&&B.rockTombGeometry(move))return {kind:'storm-area',art:172,impact:172,projectile:7,helper:null};
  return electricStormSpec(move)||venoshockSpec(move)||standardGhostStorm(move);
 }
 function stormCells(move,caster,individual=null,tier=null){
  if(!stormSpec(move))return null;
  const B=root.BBTKBalance;if(venoshockSpec(move)||electricStormSpec(move)||standardGhostStorm(move))return !tier||tier==='standard'?B.sourceTimedPlan(move,caster):null;
  const q=B.reviewedStormGeometry(move,individual?.species,individual?.member,individual?.sizes);
  return B.reviewedStormCells(move,caster,tier??q.tier);
 }
 function stormArtSchedule(move,origin,tier,digest,id,index,born){
  if(!stormSpec(move))return null;
  let draw=1000;const B=root.BBTKBalance,random=()=>counterRandom(digest,id,index,born,draw++);
  return (venoshockSpec(move)||electricStormSpec(move)||standardGhostStorm(move))?tier==='standard'?B.stormArtPlan(origin,sourceSpec(move),random):null:B.reviewedStormArtPlan(move,origin,tier,random);
 }
 // Heal only the exact existing PvE source recipes, not arbitrary
 // support names. Rest keeps its voluntary self-sleep and native poses.
 function supportUtilitySpec(move){
  const s=sourceSpec(move),cleanse=['sleep','slow','confusion','fear','burn','poison','seed','root'];
  return move?.originalRule&&move.kind==='support'&&norm(move.move)==='emergencycall'&&exact(s,['sourceCleanse','supportAreaEffect','forceKind'])&&s.forceKind==='support'&&s.supportAreaEffect===24&&JSON.stringify(s.sourceCleanse)===JSON.stringify(cleanse)?{kind:'cleanse',statuses:cleanse}:null;
 }
 function healSpec(move){
  if(!move?.originalRule||move.kind!=='support')return null;
  const n=norm(move.move),s=sourceSpec(move),h=s?.heal;
  if(n==='healarea')return exact(s,['heal','area','forceKind'])&&s.forceKind==='support'&&JSON.stringify(h)==='{"source":0.4,"balanced":0.4,"focus":1.5}'&&JSON.stringify(s.area)===JSON.stringify({matrix:root.BBTKBalance.movingMatrices.area_3x3,effect:23,impact:null})?{kind:'heal',fraction:.4,focus:1.5}:null;
  if(!exact(s,['heal','caster','forceKind'])||s.forceKind!=='support')return null;
  if(n==='roost'&&s.caster===28&&JSON.stringify(h)==='{"source":0.5,"balanced":0.35,"focus":1.5}')return {kind:'heal',fraction:.35,focus:1.5};
  if(n==='softboiled'&&s.caster===(move._sourceOwnedPassive?139:132)&&JSON.stringify(h)==='{"source":0.5,"balanced":0.35,"focus":1.5}')return {kind:'heal',fraction:.35,focus:1.5};
  if(n==='recover'&&s.caster===139&&JSON.stringify(h)==='{"source":0.5,"sourcePrimary":0.8,"balanced":0.35,"balancedPrimary":0.5,"focus":1.5,"primaryTypes":["psychic","ghost"]}')
   return {kind:'heal',fraction:.35,primaryFraction:.5,primaryTypes:['psychic','ghost'],focus:1.5};
  if(n==='rest'&&s.caster===146&&JSON.stringify(h)==='{"source":1,"balanced":1,"selfSleep":7,"variants":{"snorlax":{"seconds":10,"look":258,"outfitSeconds":10},"bigsnorlax":{"seconds":10,"look":748,"outfitSeconds":7},"tauros":{"seconds":7,"look":987,"outfitSeconds":7},"dewgong":{"seconds":7,"look":986,"outfitSeconds":7}}}')
   return {kind:'heal',fraction:1,selfSleep:7,variants:copy(h.variants)};
  return null;
 }
 const selfEffect=e=>e.selfCentered===true||['buff','heal','cleanse'].includes(e.kind);
 function classify(move){
  if(reviewed(move))return {kind:'damage'};
  const heal=healSpec(move);if(heal)return heal;
  const buff=buffSpec(move);if(buff)return {kind:'buff',...buff};
  const status=statusSpec(move);return status?{kind:'status',status:status.kind,ms:status.ms,...(status.helper?{helper:status.helper}:{})}:extraEffect(move)||fixedAreaSpec(move)||chargedAreaSpec(move)||quakeSpec(move)||poisonGasSpec(move)||smokeScreenSpec(move)||spinSpec(move)||stormSpec(move);
 }
 const buffValue=(m,k,now)=>m.buffs[k]?.until>now?m.buffs[k].value:0;
 const statusView=(m,now)=>Object.fromEntries(Object.entries(m.statuses).filter(([,v])=>v.until>now).map(([k,v])=>[k,{remaining:v.until-now}]));
 function effectContext(m,catalog,now){
  const species=catalog[formKey(m)],actor={statusImmuneUntil:m.immuneUntil};
  // Both LAN combatants are owned Pokemon, not natural wild actors.
  // Use the same restricted source facade for status, traits and damage.
  const statuses=statusView(m,now),ctx=facade(m.member,species,catalog);
  Object.assign(ctx,{pet:actor,clock:now,actorStatuses:()=>statuses,sourceBuffValue:k=>buffValue(m,k,now)});
  return {ctx,actor,statuses};
 }
 function blocked(m,catalog,now,action){
  const {ctx,actor}=effectContext(m,catalog,now);return W.statusBlocked.call(ctx,actor,action);
 }
 function applyStatus(m,catalog,now,kind,ms,helper=null,origin=null){
  if(m.hp<=0)return false;
  const {ctx,actor,statuses}=effectContext(m,catalog,now);
  const species=catalog[formKey(m)];
  if(['confusion','seed'].includes(kind)&&statuses[kind])return false;
  if(helper&&(statuses[kind]||kind==='freeze'&&statuses.sleep||helper.element==='electric'&&[species.type1,species.type2].includes('ground')||helper.element==='ground'&&[species.type1,species.type2].includes('flying')))return false;
  if(!W.applyStatus.call(ctx,actor,kind,ms))return false;
  m.statuses[kind]={until:now+statuses[kind].remaining,...(kind==='confusion'?{motionAt:now+1000,sourceMember:origin}:{}),...(helper?.speedFactor?{speedFactor:helper.speedFactor}:{}),...(['burn','poison','seed'].includes(kind)?{dotBudget:10,dotTicks:ms/1000,dotIndex:0,nextAt:now+1000,...(kind==='seed'?{dotNoHeal:true}:{})}:{})};
  m.immuneUntil=actor.statusImmuneUntil;return true;
 }
 function tickEffects(m,now){
  let dot=0;
  for(const [kind,v] of Object.entries(m.statuses)){
   if(v.dotBudget!==undefined&&v.nextAt<=now&&v.nextAt<=v.until){
    const prior=v.dotIndex;v.dotIndex++;
    dot+=Math.floor(v.dotBudget*v.dotIndex/v.dotTicks)-Math.floor(v.dotBudget*prior/v.dotTicks);v.nextAt+=1000;
   }
   if(v.until<=now)delete m.statuses[kind];
  }
  for(const [k,v]of Object.entries(m.buffs))if(v.until<=now)delete m.buffs[k];
  if(m.hp>0&&dot>0){const before=m.hp;m.hp=Math.round(Math.max(0,m.hp-dot/m.member.sizeScale)*1000)/1000;return Math.round((before-m.hp)*1000)/1000;}
  return 0;
 }
 // Stable counter-derived 1..100 draws. No global Math.random, no client
 // selected outcome, no secret/anti-cheat claim. Each role/slot/poll is independent.
 function counterRandom(digest,id,index,tick,draw){
  let h=2166136261;for(const c of [digest,id,index,tick,draw].join(':'))h=Math.imul(h^c.charCodeAt(0),16777619);
  h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);h^=h>>>16;
  return (h>>>0)/4294967296;
 }
 function passiveRoll(digest,id,index,tick,draw){return 1+Math.floor(counterRandom(digest,id,index,tick,draw)*100);}
 // The original learned rule owns the fourteen branches, never a peer
 // supplied random roll or a synthetic one-hit damage fallback.
 function metronomeSpec(move){
  const r=move?.balance,s=sourceSpec(move);
  if(!root.BBTKSourceSpecial||!move?.originalRule||norm(move.move)!=='metronome'||move.kind!=='damage'||move.type!=='normal'||!r||r.drain||r.recoil||r.selfDestruct||!exact(s,['special','caster','forceKind'])||s.special!=='metronome'||s.caster!==192||s.forceKind!=='damage')return null;
  return {kind:'damage',special:'metronome',metronome:true,art:[192]};
 }
 function metronomeSelection(move,digest,id,born,matrices){
  const shared=root.BBTKSourceSpecial;
  if(!metronomeSpec(move)||!int(born,0,Number.MAX_SAFE_INTEGER))return null;
  const branch=shared.metronomeBranch(counterRandom(digest,id,move.index,born,8100)),plan=shared.metronomePlan(matrices,branch);
  return plan?{branch,delay:200,launchMagic:192,plan}:null;
 }
 // One pure source-backed schedule for gameplay and renderer. Moving
 // phases and water rays are resolved by the engine at their actual ticks;
 // the randomized decorative art does not acquire victims or deal damage.
 function metronomeSchedule(plan,origin,dir,digest,id,index,born){
  const t=plan?.timed,B=root.BBTKBalance;
  if(!t||!int(dir,0,3)||!int(born,0,Number.MAX_SAFE_INTEGER))return null;
  const dynamic={_sourceSpec:plan},art=[],hits=[];
  const cell=p=>({x:p.x,y:p.y,z:p.z});
  const magic=(delay,id,p)=>{if(Number.isInteger(id))art.push({delay,cell:cell(p),magic:{id,...cell(p),delay:0}});};
  const shot=(delay,id,from,to)=>{if(Number.isInteger(id))art.push({delay,cell:cell(to),shot:{id,from:cell(from),to:cell(to),delay:0}});};
  if(t.pattern==='storm'){
   let draw=8300;const random=()=>counterRandom(digest,id,index,born,draw++);
   for(const p of B.stormArtPlan(origin,plan,random)){magic(p.delay,p.effect,p);shot(p.launchDelay,p.projectile,{x:p.x-10,y:p.y-10,z:0},p);}
  }else if(t.pattern==='shoot'){
   const rows=shootScheduleForRule(dynamic,{...t,projectile:plan.projectile},origin,dir,digest,id,index,born);
   if(!rows)return null;
   for(const p of rows){const delays=p.second===null?[p.first]:[p.first,p.second];
    for(const [i,delay]of delays.entries()){
     hits.push({cell:cell(p),delay,type:t.element,weight:1/delays.length,impact:t.impact});
     if(i?p.shot2:p.shot1)shot(delay,plan.projectile,origin,p);
     if(i?p.art2:p.art1)magic(delay,t.art,p);
    }
   }
  }else if(t.pattern==='composite'){
   for(const p of compositeScheduleForRule({...t,projectile:plan.projectile},origin,dir,digest,id,index,born)){
    hits.push({cell:cell(p.cell),delay:p.delay,type:p.element,weight:p.weight,impact:p.impact});
    shot(p.delay,p.shot,origin,p.cell);magic(p.delay,p.art,p.cell);
   }
  }else if(t.pattern==='moving'||t.pattern==='pump'){
   const pulses=B.sourceTimedPlan(dynamic,{...origin,dir});
   if(!pulses?.length)return null;
   const delays=[...new Set(pulses.map(p=>p.delay))];
   return {pattern:t.pattern,delays,duration:Math.max(...delays),art:[],hits:[]};
  }else return null;
  if(art.length>320||hits.length>256)return null;
  art.sort((a,b)=>a.delay-b.delay);hits.sort((a,b)=>a.delay-b.delay);
  return {pattern:t.pattern,art,hits,duration:Math.max(t.pattern==='storm'?400:0,...art.map(p=>p.delay),...hits.map(p=>p.delay))};
 }
 function reviewed(move){
  if(!move||move.kind!=='damage'||!DIRECT.has(norm(move.move))||!move.originalRule||!move.balance)return false;
  const s=sourceSpec(move),r=move.balance;
  return !!(s?.single&&!s.timed&&!s.sequence&&!s.area&&!s.special&&!s.supportBuffs&&!s.sourceElement&&!s.hitStatus&&!s.hitStatuses&&!s.statusOnly&&!s.sourceStatusSeconds&&!s.sourceDrain&&!s.wakeSleep&&!s.sleepStrike&&!s.helpers?.length&&!r.status&&!r.drain&&!r.recoil&&!r.selfDestruct&&!r.aoe);
 }
 // Reuse the exact current owned source trait and cooldown helpers on a
 // read-only facade, never construct or tick a World or call its mutators.
 function facade(member,species,catalog){
  // A LAN member currently uses only its original, untransformed form.
  // The installed Ditto adapter wraps sourceTraitValue even for ordinary
  // species; supply the real read-only copy query with an explicitly null
  // transform. Never import story/calendar state or simulate a World.
  const ctx={team:[member],active:0,form:()=>species,catalog,data:{},pet:{},transform:null,summoned:false,shinyPower:m=>m.shinyPower||0,sourceBuffValue:()=>0,actorStatuses:()=>({})};
  ctx.dittoCopyInfo=typeof W.dittoCopyInfo==='function'?W.dittoCopyInfo:()=>null;
  if(typeof W.dittoCombatStat==='function')ctx.dittoCombatStat=W.dittoCombatStat;
  // Installed encounters.js wraps applyStatus with a wild-invisibility
  // guard. There is no wild actor or wild buff bank in this isolated duel;
  // owned buffs still come from sourceBuffValue above. Reuse the installed
  // reader against that explicitly empty bank, without creating a World.
  ctx.wildBuffBank=()=>null;
  ctx.wildBuffValue=typeof W.wildBuffValue==='function'?W.wildBuffValue:()=>0;
  ctx.sourceTraitValue=W.sourceTraitValue;ctx.sourceDamageMultiplier=W.sourceDamageMultiplier;
  return ctx;
 }
 function cooldown(member,species,catalog,move){
  return Math.ceil(W.sourceCooldownMs.call(facade(member,species,catalog),move.cd,member));
 }
 function directAmount(attacker,defender,catalog,move,effects={}){
  // Explicit battle-local copy descriptors, derived solely by this engine.
  // Use the same owned damage formula with scaled canonical normal-form
  // stats. A copied Ditto does not get a second shiny/trait multiplier.
  const af=effects.attackerForm,df=effects.defenderForm,ak=af?.key??attacker.key,dk=df?.key??defender.key;
  const a=copiedSpecies(catalog[ak],af),d=copiedSpecies(catalog[dk],df),battleCatalog=df?{...catalog,[dk]:d}:catalog;
  const ctx=facade(attacker,a,battleCatalog);
  if(af){ctx.dittoCopyInfo=()=>null;ctx.dittoCombatStat=(_k,value)=>value;ctx.sourceTraitValue=()=>0;}
  ctx.sourceBuffValue=k=>k==='attack'?(effects.attack||0):k==='immuneBreak'?(effects.immuneBreak?1:0):0;
  ctx.actorStatuses=actor=>actor===ctx.pet&&effects.confused?{confusion:{remaining:1}}:{};
  let resolved=(jumpKickSpec(move)||extremeSpeedSpec(move))&&Number.isFinite(effects.distance)?{...move,balance:{...move.balance,power:jumpKickPower(effects.distance)}}:move;
  const sleep=sleepCombatSpec(move);
  if(sleep?.sleepOnly&&!effects.sleeping)return 0;
  if(sleep)resolved={...resolved,balance:{...resolved.balance,power:sleep.wakeSleep?(effects.sleeping?16:8):sleep.sleepPower,status:null,drain:false}};
  if(standardGhostStorm(move))resolved={...resolved,type:'ghost'};
  const snapshot=snapshotAreaSpec(move)||rainDanceSpec(move);if(snapshot)resolved={...resolved,type:snapshot.element};
  if(effects.focus>0)resolved={...resolved,sourceFocus:Math.min(.35,effects.focus)};
  const base=W.balancedMoveAmount.call(ctx,resolved,{name:dk,nature:defender.nature},true);
  if(base===0)return 0;
  // Provisional PvP defense layer. Base DEF and type multiplier already
  // appear in balancedMoveAmount; never apply them a second time.
  const target=facade(defender,d,battleCatalog);
  if(df)target.sourceTraitValue=()=>0;
  const reduction=(1+target.sourceTraitValue('bonus_def',defender)/100)*(1+target.sourceTraitValue('bonus_hp',defender)/100)*(1+defender.boost*.002)*defender.sizeScale*(df?df.percent/100:1);
  const guard=clamp(effects.defense||0,0,.55),protect=clamp(effects.protect||0,0,.55);
  return Math.round(base/reduction*(1-guard)*(1-protect)*1000)/1000;
 }
 // Shared with the future roster/skill UI. These are the exact same
 // reviewed handlers used by the simulation, not a second allowlist.
 // These exact archive hashes were reviewed in the PvE passive registry.
 // A name match alone never grants a new automatic cast.
 const SHOOT_PASSIVE_RULES=new Map([
  ['mortalgas',['poison','cb62c731b943b918ded6cc4d28e29c3cd8096a9b021d649f25c367bc5d482575']],
  ['rockblast',['rock','37d5dd0559a6ef9ee98cc0fa1ac6073a9195b9a9efa1620a56fb08fef2adacfc']],
  ['bulletseed',['grass','94db54ba19805f9a0d658cd240d74703cae6b7132618e569e03fcf0251843f22']],
  ['aeroblast',['flying','c4dcdc373b6ed2ed8c947d44f5227174372eac31d4efede3c9025ad8eb58c6ae']],
  ['multipunch',['fighting','3f245b535b7dabacb6e8c456459ecf64ba366b8fd4e80e69dd583e34ad6a5a2e']],
  ['megahorn',['bug','5d9b9552f8ed93c5acb051742e6eafeac11adc235d0eb8b4176e0032adb0263b']],
  ['pinmissile',['bug','9d1b7fce0216be8c2e64e6f03188b95ac95e9578233ada092842c988b32f271f']],
  ['brine',['water','78dbfab263d49c8a2ebe9cd05815615e072f63972461e9a2c2c0fad48f878871']],
  ['flameburst',['fire','2d52f8bff31a3f9bc51b853fda52de33ff478c4e5481a79d67939ce272be18d8']],
  ['petaldance',['grass','098bf6d2182f5875f91280c051efe74513ef5676877adbb5bb862c97768cba71']],
  ['spikecannon',['normal','a382dd99dac545594b40428e72f7a620c98203e169305a285c1d9100d0f43c07']],
  ['discharge',['electric','0560a1e735fe215f7b31c088e65f2dcec52a52fc9c5490be17d942cdd3019b46']],
  ['vitalthrow',['fighting','5e2543f7cb545d1780d383de2e8c7d1f7f3b767d5c4d2a2b87902ffba64edcc5']],
  ['greatlove',['normal','c97b7ed090d8c183acc5250aab511fb93726444682aa35634786cede0fc72b71']]
 ]);
 function reviewedShootPassive(move,rule){
  const expected=SHOOT_PASSIVE_RULES.get(norm(move.move));
  return expected&&rule.dispatch==='timed'&&rule.helper===expected[0]&&rule.sha256===expected[1]?shootSpec(move):null;
 }
 // Pure status passives are separately pinned to reviewed archive scripts.
 // Their two existing XML/Lua rolls and cooldown remain unchanged.
 const STATUS_PASSIVE_RULES=new Map([
  ['roar',['normal','9067d2f139f4a494d5152682678f5420791cd251ec3ee0d7af738ece09de5e01']],
  ['poisonpowder',['poison','b3ccde2ff0ead3038659405cca7f6da697786a2850bab422f5e68a264805b008']],
  ['stunspore',['grass','ad3aabfbd4791874cb65216184c1fae84cd79f1a2f2c98ef13b7ad943cce16b1']],
  ['supersonic',['normal','271eb904b60bf6f3d3c7b50a21e1441349f601c3849f39e67a4df6ddafe50de0']],
  ['meanlook',['normal','29b2956e778655d14d5b4c99b84e8048c727304f39fb73ab711862f5aa23ad5d']]
 ]);
 function reviewedStatusPassive(move,rule){
  const expected=STATUS_PASSIVE_RULES.get(norm(move.move));
  if(!expected||rule.dispatch!=='status'||rule.helper!==expected[0]||rule.sha256!==expected[1])return null;
  const effect=classify(move);
  return effect&&['status','area-status'].includes(effect.kind)?effect:null;
 }
 // Existing source-owned timed spells, pinned to the archived Lua hash.
 const SEQUENCE_PASSIVE_RULES=new Map(Object.entries({"volttackle":["electric","ce67c60b99ba8a290a579a4ed1e6dc216b92a1ae0c09004ea938315a1a77d684"],"superfang":["normal","3925b33832c243c2a5fd2e3abaf97af4f50f9ee7903e5f86dfac268109fc267c"],"doubleslap":["normal","60378f9d852968bdc2db6b19a669f24210c565e1262e07064dde5df23bfa6a75"],"furyswipes":["normal","c44d2859db5220d2963b64dc3bdfbc306b8eb9e5b87d11b395a0cb0c960ec3ab"],"triplepunch":["fighting","0790741cc9185aaccba694c04d6c5f8a9dd0dc2af516c9b08bc21b081826a5ef"],"triplekick":["fighting","4007196f5bb07eea5af8f30dd98eff6af749f858ac31a34e33a600b549d85509"],"firefang":["fire","7e27cf4b227ee93f0fabbbd91ca61ea7047d0e5fe766e44f7c6ee592e56d44fd"],"thunderfang":["electric","02da1308596365b34c6371adeb8458d442326b1016e03b48c147c336abb87a40"],"thunderpunch":["electric","a955325a61797355b6247e008fdf1aa22c4a2b6df1ff8b6bfce52de76971f705"],"icepunch":["ice","fe38d8bcf59d79f9c70844d68cc627905f69219844aa8a975c1d9a67a87e87c5"],"shadowpunch":["ghost","ea7c7d680d1ed27cbf1a8971bd1b49698ca1584fbab119dd4b9c649840346949"],"thunderbolt":["electric","9cd12834dbe7effb591c6fa10ba0255bb779b7a67c8127e551b7b341f1254c52"],"rockslide":["rock","dc0545b46b4c925ceca0d581e4dbd178e97c0a5d4107dd68e1aef15adecb5417"],"swift":["normal","183d198f29c038f98b8b63b229d9eed3a56fa0407b0c999d81fbb2396417bb63"],"bubblebeam":["water","ae8f715aa4a43b629e49846799ed294a0d2b87145c746495fe45f4b30fd0b504"],"focuspunch":["fighting","307537d80d7da7ed7e5b3126dc1e7163ad937eed1deeae6d97a15795e9309608"],"firepunch":["fire","67fbbcb74c4e064e189814ceeb9dcbcde4a112b24bf9ec6c0ace1ccb3859e64f"]}));
 // The four literal source projectile sequences have exactly two callbacks
 // (0/300 ms). Their FX routes are already reviewed in arena-source-fx.
 const PROJECTILE_SEQUENCE_PASSIVES=new Map(Object.entries({"thunderbolt":[33,125,5],"rockslide":[7,172,5],"swift":[28,null,4],"bubblebeam":[1,null,5]}));
 function reviewedSequencePassive(move,rule){
  const name=norm(move?.move||'');
  if(name==='triattack')return rule?.dispatch==='timed'&&rule.helper==='normal'&&rule.sha256==='892f91bf1cb5a8e67a3a0c0af1b42cc61bb435aa762611f3b91e4098385b39a5'?triAttackSpec(move):null;
  const pin=SEQUENCE_PASSIVE_RULES.get(name),shot=PROJECTILE_SEQUENCE_PASSIVES.get(name);
  if(!pin||!rule||rule.dispatch!=='timed'||rule.helper!==pin[0]||rule.sha256!==pin[1]||move.type!==pin[0])return null;
  const e=extraEffect(move),s=sourceSpec(move);
  if(e?.kind!=='sequence'||e.grapple||e.multi||e.hiJump||e.jumpKick||e.extremeSpeed||!Array.isArray(e.hits)||!e.hits.length||e.hits.length>4||!s?.sequence||s.projectiles?.length)return null;
  if(shot){
   if(!exact(s,['single','sequence','projectile','projectileReviewed'])||s.single!==true||s.projectile!==shot[0]||s.projectileReviewed!==true||JSON.stringify(s.sequence)!==JSON.stringify([0,300].map(delay=>({delay,effect:shot[1],weight:shot[2],kind:'hit'})))||e.helper)return null;
  }else if(s.projectile!==undefined)return null;
  return e;
 }
 function reviewedPassivePlan(species,passives,sourceOwnedPassives){
  const result=[];
  if(!sourceOwnedPassives)return result;
  check(sourceOwnedPassives.schema===1&&sourceOwnedPassives.rules&&typeof W.ownedSourcePassiveRule==='function'&&typeof W.reviewedOwnedPassiveMove==='function','missing-passive-runtime');
  const ctx={data:{sourceOwnedPassives},reviewedOwnedMove:W.reviewedOwnedMove};
  for(const original of passives){
   const rule=W.ownedSourcePassiveRule.call(ctx,species,original);
   if(!rule||!['buff','direct','timed','status','heal','special'].includes(rule.dispatch)||rule.variant&&!(rule.variant==='nativeBeam'&&rule.sha256==='9ddcb56e500464cd0e39b03625d6e07e47e02d5c1c0f57fd48f2e3cfdf1fd2d5'&&rule.helper==='ice'&&rule.dispatch==='direct'||rule.variant==='nativeFrost'&&norm(original.move)==='frostbreath'&&rule.sha256==='0b05f1f66824a6ab72c570c50f6108c0dbe9f17b8a6f82a15b367f1fabed9ab9'&&rule.helper==='ice'&&rule.dispatch==='direct'||rule.variant==='jynxFrost'&&rule.ownerBalance===true&&norm(original.move)==='frostbreath'&&rule.dispatch==='direct'||rule.variant==='nativeRockRoll'&&norm(original.move)==='rocknroll'&&rule.sha256==='e22d0d6ede159f9a26aa962b5e1a78ed779bab6811e730f6e84913c6fe924ae9'&&rule.helper==='normal'&&rule.dispatch==='timed'||rule.variant==='nativeMimicWall'&&norm(original.move)==='mimicwall'&&rule.sha256==='bb9313606d5a29be098ba361ba1f3982c3961f459f0457f285f3f37f26586ba9'&&rule.helper==='psychic'&&rule.dispatch==='special'&&rule.special==='wall'||rule.variant==='nativeShredder'&&norm(original.move)==='shredderteam'&&rule.sha256==='a26bc1a980446193f2496dc8535d309fca70b1eaf346eae62e47b643697a68a7'&&rule.helper==='normal'&&rule.dispatch==='special'&&rule.special==='clones'||rule.variant==='nativeSubstitute'&&norm(original.move)==='substitute'&&rule.sha256==='f180a6013bd2cd8b0fa06bf5a63a51511d007011e6cf1672a45d14d747d90341'&&rule.helper==='normal'&&rule.dispatch==='buff')||rule.condition!==(rule.dispatch==='heal'?'injured':rule.dispatch==='special'&&norm(original.move)==='sleeptalk'?'sleep':'awake')||rule.wakeSleep&&!(norm(original.move)==='wakeupslap'&&rule.helper==='fighting'&&rule.sha256==='f41261e75810a3a570a1286526b9f8e075d0e73898d0c0a6a3ec2e40981a77d7'))continue;
   const reviewed=W.reviewedOwnedPassiveMove.call(ctx,original,rule),move=rule.variant==='nativeFrost'?{...reviewed,type:'flying'}:rule.variant==='nativeRockRoll'?{...reviewed,type:'normal'}:reviewed;
   const directPin=({superpower:['fighting','6b8eea8b60acdf7b8588c864af9ac9b9d5ac19f9dbcbf3af52bcdecd5c209195'],triflames:['fire','5fe381eff9dcd6c61f5e1a528e2cf68c6205d6f9015807c6310f78b13aba801c'],icywind:['ice','23a7921befc0f7d00ca6f80a9ce80482f2aad7603cc853b674f8cd8d79da6050'],round:['normal','e10148545a076355b7ff16b5aaa9a5ab7615eeef6122fcd3ddc636cac2e6b54c'],supervines:['grass','2c7b08538f0f28cb1477be00ba6ee5f91bb64f5246d1afe17cae1119d89a51d3'],wakeupslap:['fighting','f41261e75810a3a570a1286526b9f8e075d0e73898d0c0a6a3ec2e40981a77d7'],"guillotine":["normal","ef2ae3d4e4a277ea732a9417f8d90cf115eb4f00512444403374aeba0c768947"],"dragonclaw":["dragon","ddff9ba484c8c2d4053f409de96f4b225fd38d432cf73d7190f40fdf1a5bd278"],"boneclub":["ground","1aafe9aca19bd92ffa52cf7efbbdd749753025719bca68ee2f333e792dbab3f2"],"hyperfang":["normal","b961fecde817235ad9748f4be20e2679a440d1c3405dd02624ccde518e389e0e"],"sonicboom":["normal","762987f6b82b1b7b5afecf3d87223136a4adb10c82877bb4e20139ade162525a"],"stickthrow":["flying","7ffa81452d7593a384efce2c30816aa2314614f83f9d257b8c83745712faa9ca"],"leafblade":["grass","2170fe67e756a7f9675d36586131e57207c6b3fa24c9810c71d563d561ee3e42"],"gunkshot":["poison","f3a5c3cb8d023cd82915683b1bf28c721052f2167c1cc16ea911de0f38a5a5a9"],"iceshards":["ice","7b613bd002b579040948fdf2ffa13ba00d7b67d3ef3db56c0dddb4633338095b"],"eggbomb":["normal","1a5fd55c0b30c77d0bbe135092a383f042ed3b145a2d5e0739ba197d26abf74e"],"bulletpunch":["steel","ae60355103d0288a8e4fa2f2819b5b2c0594bd49ce53633d2f206585033054d5"],"electroball":["electric","75b029a22da8ef2cd44048ed510f25aaf340480494039c91651737808efc589f"],slam:['normal','147d9f615f93529968875bc38dd2930deebc77c18e45f87a7e3b9999ea29e8bb'],thunder:['electric','2ebe10c02c66277f1e1c91dc5921dd5fbe7ac865270d0a7546ba733f3b69a286'],psywave:['psychic','b6cf7445da8e41437971fc081cdcc7aee320edf6df2d8e7a83c1bf8146a19b93'],dynamicpunch:['fighting','89e6be9c5596179da91e9e06a6efae25ec2ff6d459c3d5ab64c1c38f77302d79'],dragonbreath:['dragon','dec6a31f78584ad88098c368d5403b870783ee3f05044fbc09858240798860ba'],crosschop:['fighting','2479f7e3b7892e3e3038b8cbaa99d6615e88752e32a577c8faf412712d70a162'],toxicspikes:['poison','48a18fd62325e0296e7fccfdc78c46507c9b2e8e3b3aa02e9baef1b3c841542b'],karatechop:['fighting','c04ae65b76c2a1127aeaa197b6280eee828e52f2a331f2c1043d4ff8b6ebcf69'],horndrill:['normal','4ac606bfd1a286a7393f1dbf3cddbd3ee22d92ad5893846f88a40f255804afae'],stoneedge:['rock','d79c00184dbec2db5cd70839bb9a0dce3d7adabae08cefb9599b3c6dd749744b'],icebeam:['ice','cd25b86638c30fe90364ec175683219b44c38931dbadb2f333d029a540090d41'],dizzypunch:['normal','4cde5dbf120f2b2bf197167888eb3a073f59fff6cefd94a02c992cac29ca225a'],hypervoice:['normal','626ad5dde6295a701f020f6b0199a84dce3a3d78a2a522490bb8ae528f3982ef'],nightshade:['ghost','c9c15cb7a2590c30236a19e690c9d2ac0253b0287a552a4ea802a643df8b1c09'],gigadrain:['grass','d944ecddc94c6d0a0796b5dc81308495aa7ad13a0013b20728407e6be5887948']})[norm(move.move)];
   const direct=rule.dispatch==='direct'&&(!directPin||rule.helper===directPin[0]&&rule.sha256===directPin[1])&&classify(move),buff=rule.dispatch==='buff'&&(norm(move.move)!=='reflect'||rule.helper==='psychic'&&rule.sha256==='a05bb9061b47ee586d45f3a41a311713d86a2b78fc4034f06a5d02597934cf4d')&&(!Object.hasOwn(STATEFUL_BUFFS,norm(move.move))||STATEFUL_BUFFS[norm(move.move)].pin[0]===rule.helper&&STATEFUL_BUFFS[norm(move.move)].pin[1]===rule.sha256)&&(norm(move.move)!=='acidarmor'||rule.helper==='poison'&&rule.sha256==='5857898999dcd054a2cca72cf3041eb788bd44604451ca2da250f96b6ee56148')&&buffSpec(move);
   const timed=rule.dispatch==='timed'&&(rule.helper==='water'&&['hydrocannon','muddywater'].includes(norm(move.move))||rule.helper==='poison'&&norm(move.move)==='sludgewave'||rule.helper==='fire'&&norm(move.move)==='flamewheel'&&rule.sha256==='d7d6eb98197655886d43739c758b38666c710aef25236127fa1afd041c39ac21'||rule.helper==='ground'&&norm(move.move)==='bulldoze'&&rule.sha256==='de7dd12ff5876ca43dafcfa9543537c43991af8de80de302c609387b48aba455'||rule.helper==='fighting'&&norm(move.move)==='focusblast'&&rule.sha256==='40a6672ad857299a77bc42ecb4f50557fd3277b30676435427882f759e16fd2b')?fixedAreaSpec(move):null;
   const electricStorm=rule.dispatch==='timed'&&rule.helper==='electric'&&rule.sha256==='5df8a9c6abbf399482b6c56e0a3479fb6d2cff1c510f060517ad456c2538ff87'?electricStormSpec(move):null;
   const poisonGas=rule.dispatch==='timed'&&rule.helper==='poison'&&rule.sha256==='3f5e33cd1645b23164aca2131184dd84a9aa78aae036edbbf6939c9549e974d9'?poisonGasSpec(move):null;
   const venom=rule.dispatch==='timed'&&rule.helper==='poison'&&rule.sha256==='83d37e665d3030a37354e8ca2aa0013d3e3077438c76a607f98244b26279e9e8'?venoshockSpec(move):null;
   const lineRule=STATUS_LINE_RULES.get(norm(move.move)),statusLine=rule.dispatch==='timed'&&lineRule&&rule.helper===lineRule.type&&rule.sha256===lineRule.passiveHash?statusLineSpec(move):null;
   const heal=rule.dispatch==='heal'&&rule.helper==='normal'&&(norm(move.move)==='recover'&&rule.sha256==='f0e999098f86b742d5a887f70e310a6312e5f5eef1f417d05aeba5fa115e9798'||norm(move.move)==='softboiled'&&rule.sha256==='a79871a2e4406c3c020537d16d494bceb9a82b9033d6ee67eb36f228f32bf4f6'||norm(move.move)==='healarea'&&rule.sha256==='89e775ada6ed0fbf0d920c28e9461765a6bdf713036448d8a8b76e76837374ec')?healSpec(move):null;
   const flyingRule=FLYING_SWEEPS.get(norm(move.move)),flying=rule.dispatch==='timed'&&rule.helper==='flying'&&flyingRule?.hash===rule.sha256?flyingSweepSpec(move):null;
   const slam=rule.dispatch==='timed'&&rule.helper==='normal'&&rule.sha256==='0a9397d681977c297319c5372cc4fe1640685ebe35b981a87cb76f7aeb424c94'?bodySlamSpec(move):null;
   const blade=rule.dispatch==='timed'&&rule.helper==='bug'&&rule.sha256==='8f098a15be6e6d435913411fe4639eb573c862e43256bc6fdcd58956181165a6'?furyCutterSpec(move):null;
   const pump=rule.dispatch==='timed'&&rule.helper==='water'&&norm(move.move)==='hydropump'&&rule.sha256==='0df0eb66dd084bb13a914ff0c11a7ea33b0ec510ad1c714e235c29500d3ca4ca'?fixedAreaSpec(move):null;
   const wind=rule.dispatch==='timed'&&rule.helper==='flying'&&rule.sha256==='3aa1ccb9b8cc0c96d846bf304ccabeb971b00afa0445f5f086556f275eed3e50'?whirlwindSpec(move):null;
   const sweepPin=({aircutter:['flying','db55a05cc72f05adc56f985f904aae596570417e6cb2c8d6a7fbb28469dc2f72'],crunch:['dark','f59be6cb6cc0edbdc21a8bf3ab6a0a02cc42fe9dd4383dea9d9f844b1e7d3702']})[norm(move.move)];
   const sweep=rule.dispatch==='timed'&&sweepPin&&rule.helper===sweepPin[0]&&rule.sha256===sweepPin[1]?fixedAreaSpec(move):null;
   const sourceLinePin=({"stickmerang":["flying","8684829ff7e1a14fb641eae9c03ca457836bc6a34284728ff2cf399a64726960"],"psyshock":["psychic","55d9d09afb010298f86dc30adb0fe6808bf7fd3178c46bb6291addbe7b4af7e5"],"ancientpower":["rock","1f6206b715cae7d1f92c6482c77a2e609854ea7d55e042173a8477bf7ca468af"],"xscissor":["bug","c0efe3a27edec82c56714bedba86347585477044b9425ec21d2f1962239131c2"],"takedown":["normal","533519bd2b8aa9c3e37543c9f43f0590e6d016777f9d9e6e1673bd4ad569c63f"]})[norm(move.move)];
   const sourceLine=rule.dispatch==='timed'&&sourceLinePin&&rule.helper===sourceLinePin[0]&&rule.sha256===sourceLinePin[1]?fixedAreaSpec(move):null;
   const nativeAreaPin=({"rocktomb":["rock","bd366182efc12315192f817c03348a3ae9632250f6991b876283ac0861afd8b7","storm"],"blizzard":["ice","5e5defd633152152cc439d3b9e2998293a185a7676c6730549ff1b458ce54278","storm"],"earthquake":["ground","1630a58221ab681c7fd24e148ed6c9117447cd89558decb55cbb86dc678e15ef","recurrent"],"twister":["dragon","1b3691e5a242baabc09f8a70cf38597959323b02891ec65b6bb21c2596b299e8","timed"]})[norm(move.move)];
   const nativeArea=rule.dispatch==='timed'&&nativeAreaPin&&rule.helper===nativeAreaPin[0]&&rule.sha256===nativeAreaPin[1]?(nativeAreaPin[2]==='storm'?stormSpec(move):nativeAreaPin[2]==='recurrent'?quakeSpec(move):twisterSpec(move)):null;
   const smoke=rule.dispatch==='timed'&&rule.helper==='ground'&&rule.sha256==='e84fb94cbf2baad13ee55676385fe6efebf705d4d7597f6e4d5e12de928be3fa'?smokeScreenSpec(move):null;
   const fury=rule.dispatch==='timed'&&rule.helper==='normal'&&rule.sha256==='ab1ef2c40f855f5e713dd5cea7a6ebd1ecc39d5578b1964ea6ffc544ec0698c5'&&norm(move.move)==='furyattack'?multiHitSpec(move):null;
   const solar=rule.dispatch==='timed'&&norm(move.move)==='solarbeam'&&rule.helper==='grass'&&rule.sha256==='397cd5cae104567d322dc308e01bc10f9346a2b9b5eacb2f2c3c61eb29d4d323'?chargedAreaSpec(move):null;
   const powergem=rule.dispatch==='timed'&&norm(move.move)==='powergem'&&rule.helper==='flying'&&rule.sha256==='874998a065216398d942e5a7de9ae42b0bd391946e276aee6140c1ef9b328e2c'?fixedAreaSpec(move):null;
   const sky=rule.dispatch==='timed'&&norm(move.move)==='skystorm'&&rule.helper==='dragon'&&rule.sha256==='7befbf70c870e40b05299d353cf5029a287882dfee147917ef12737dba599a9d'?compositeSpec(move):null;
   const nativeRock=rule.variant==='nativeRockRoll'?livePhaseSpec(move):null,special=rule.dispatch==='special'&&(norm(move.move)==='charm'&&rule.helper==='normal'&&rule.sha256==='8523b682d681294f36f09a18fc61657d5893723713726a145c8783c7cc1d2bbe'||norm(move.move)==='sleeptalk'&&rule.sha256==='af39b6986c7fd8d52bf0d601b989b7fd911de6e71e7c7f6e2c022aa8da6cd2bb')?specialCombatSpec(move):null;
   const wall=rule.variant==='nativeMimicWall'?mimicWallSpec(move):rule.variant==='nativeShredder'?shredderSpec(move):null;
   const effect=wall||sky||special||nativeRock||heal||slam||blade||pump||wind||sweep||sourceLine||nativeArea||smoke||fury||solar||powergem||reviewedSequencePassive(move,rule)|| (buff?{kind:'buff',...buff}:direct&&['damage','area-damage'].includes(direct.kind)?direct:timed||venom||electricStorm||poisonGas||statusLine||flying||reviewedShootPassive(move,rule)||reviewedStatusPassive(move,rule));
   if(!effect||!int(rule.interval,1,120000)||!int(rule.chance,1,100)||!int(rule.innerChance,1,100))continue;
   result.push({move:copyCombatMove(move),rule:copy(rule),effect});
  }
  return result;
 }
 function describeCombatKit(species,{profile=root.BBTKCombat.profile,sourceOwnedPassives,level=255}={}){
  check(species&&typeof species.key==='string'&&int(level,1,255),'invalid-combat-kit');
  const p=profile(species);
  check(Array.isArray(p.active)&&p.active.length<=6&&Array.isArray(p.passive),'invalid-active-plan');
  const reviewed=new Map(reviewedPassivePlan(species,p.passive,sourceOwnedPassives).map(x=>[x.move.index,x.effect.kind]));
  const row=(m,slot,kind)=>({slot,index:m.index,name:m.move,level:m.lvl,kind,supported:kind!==null,learned:level>=m.lvl,usable:kind!==null&&level>=m.lvl});
  return {key:species.key,active:p.active.map((m,i)=>row(m,i,m.kind==='transform'&&!isDittoSpecies(species)?null:classify(m)?.kind??null)),passive:p.passive.map((m,i)=>row(m,i,reviewed.get(m.index)??null))};
 }
 function createSkillDuel({match,arena,catalog,pokemonSizes,sourceOwnedPassives,metronomeMatrices,profile=root.BBTKCombat.profile}){
  const specialMatrices=metronomeMatrices?copy(metronomeMatrices):null;
  if(sourceOwnedPassives)check(sourceOwnedPassives.schema===1&&sourceOwnedPassives.rules&&typeof W.ownedSourcePassiveRule==='function'&&typeof W.reviewedOwnedPassiveMove==='function','missing-passive-runtime');
  const sourceData=sourceOwnedPassives?{sourceOwnedPassives:copy(sourceOwnedPassives)}:{},digest=match.digest;
  check(typeof W.balancedMoveAmount==='function'&&typeof W.sourceCooldownMs==='function'&&typeof sourceSpec==='function','missing-combat-runtime');
  const sides={};let walls=[],clones=[];
  const compileKit=species=>{
   // The installed canonical profile already retains former reserve
   // entries as source-registered passives. Do not truncate or reject
   // that existing roster; reviewedPassivePlan decides eligibility.
   // Keep the exact pre-Transform six-active validation.
   const p=profile(species);check(Array.isArray(p.active)&&p.active.length<=6&&Array.isArray(p.passive),'invalid-copy-kit');
   return {moves:p.active.map(x=>({move:copyCombatMove(x),effect:x.kind==='transform'&&!isDittoSpecies(species)?null:classify(x)})),passive:reviewedPassivePlan(species,p.passive,sourceData.sourceOwnedPassives)};
  };
  function revertForm(m){
   if(!m.form)return;
   m.form=null;m.moves=m.baseMoves;m.passive=m.basePassive;m.recharge=m.baseRecharge;m.poll={};m.buffs={};
  }
  const movement=createMovement({match,arena,catalog,pokemonSizes,tileBlocked:(p,now)=>walls.some(w=>w.until>now&&w.x===p.x&&w.y===p.y)||clones.some(c=>c.hp>0&&c.until>now&&c.x===p.x&&c.y===p.y),stepMsFor:(role,id,base)=>{const m=sides[role].team.find(x=>x.member.id===id);return m?.form?root.BBTKLANDuelMovement.baseStepMs(m.member,catalog[m.form.key],pokemonSizes):base;},stepFactor:(role,id,now)=>{const m=sides[role].team.find(x=>x.member.id===id),slow=m?.statuses.slow;return slow?.until>now?1/(slow.speedFactor||.5):1;}});
  let tiles=arena.rows.slice();const los={tileAt:(x,y)=>tiles[y]?.[x]===undefined?null:{solid:tiles[y][x]!=='.'}};
  for(const role of ROLES){
   const s=match[role];
   sides[role]={seq:0,pending:null,castAt:0,swapAt:0,timeline:null,team:s.team.map(m=>{
    const member=copy(m),species=catalog[m.key],p=profile(species),moves=p.active;
    check(Array.isArray(moves)&&moves.length<=6&&JSON.stringify(moves.map(x=>x.index))===JSON.stringify(m.activeMoves)&&Array.isArray(p.passive)&&JSON.stringify(p.passive.map(x=>x.index))===JSON.stringify(m.passiveMoves),'invalid-active-plan');
    const kit=compileKit(species),baseRecharge={};
    return {member,hp:100,...kit,baseMoves:kit.moves,basePassive:kit.passive,baseRecharge,form:null,formBanks:new Map(),recharge:baseRecharge,buffs:{},statuses:{},immuneUntil:0,poll:{}};
   })};
  }
  let closed=false,outcome=null;
  const active=(role,frame)=>sides[role].team[frame[role].slot];
  function snapshot(){
   const frame=movement.snapshot(),view=role=>{
    const m=active(role,frame);
    return {...frame[role],key:formKey(m),...(m.form?{baseKey:m.member.key,form:copy(m.form),transformRecharge:copy(m.baseRecharge)}:{}),lastSeq:sides[role].seq,hp:m.hp,castAt:sides[role].castAt,swapAt:sides[role].swapAt,timeline:copy(sides[role].timeline),team:sides[role].team.map(m=>({id:m.member.id,nature:root.BBTKNature?.clean(m.member.nature)??'hardy',hp:m.hp,recharge:copy(m.recharge),buffs:copy(m.buffs),statuses:copy(m.statuses),immuneUntil:m.immuneUntil,poll:copy(m.poll)}))};
   };
   return {...frame,closed,outcome,host:view('host'),guest:view('guest'),...(walls.length?{walls:copy(walls)}:{}),...(clones.length?{clones:copy(clones)}:{})};
  }
  function submit(role,v){
   if(closed)return 'closed';if(outcome)return 'finished';if(!ROLES.includes(role))return 'invalid-role';
   const frame=movement.snapshot(),s=sides[role],type=v?.type;
   if(!['move','switch','cast'].includes(type))return 'unsupported-intent';
   const keys=['digest','seq','member','type',...(type==='move'?['dx','dy']:['slot'])];
   if(!exact(v,keys)||v.digest!==digest||!int(v.seq,1,Number.MAX_SAFE_INTEGER)||v.seq!==s.seq+1||v.member!==frame[role].member)return 'invalid-intent';
   if(type==='move'&&(!int(v.dx,-1,1)||!int(v.dy,-1,1)||Math.max(Math.abs(v.dx),Math.abs(v.dy))!==1))return 'invalid-direction';
   if(type==='switch'&&(!int(v.slot,0,s.team.length-1)||v.slot===frame[role].slot))return 'invalid-switch';
   if(type==='cast'&&!int(v.slot,0,5))return 'invalid-slot';
   s.seq=v.seq;if(s.pending)return 'busy';s.pending=copy(v);return 'queued';
  }
  function advance(){
   if(closed||outcome)return [];
   const before=movement.snapshot(),tickMs=before.clockMs+root.BBTKLANDuelMovement.TICK_MS,results=[],queued={},casts={};
   walls=walls.filter(w=>w.until>tickMs&&active(w.role,before).member.id===w.owner&&active(w.role,before).hp>0);clones=clones.filter(c=>c.hp>0&&c.until>tickMs&&active(c.role,before).member.id===c.owner&&active(c.role,before).hp>0);tiles=arenaRowsWithWalls(arena.rows,walls);
   for(const role of ROLES)for(const m of sides[role].team){
    const damage=tickEffects(m,tickMs);
    if(damage>0)results.push({role,seq:null,type:'dot',accepted:true,reason:'ok',target:m.member.id,damage});
    if(m.hp<=0){revertForm(m);m.buffs={};m.statuses={};}
   }
   for(const role of ROLES){
    const s=sides[role],v=s.pending;s.pending=null;if(!v)continue;
    const result={role,seq:v.seq,type:v.type,accepted:false,reason:'blocked'};results.push(result);
    if(v.member!==before[role].member){result.reason='stale-member';continue;}
    const m=active(role,before);
    if(v.type==='switch'&&s.team[v.slot].hp<=0){result.reason='fainted-member';continue;}
    if(v.type!=='switch'&&m.hp<=0){result.reason='fainted';continue;}
    if(v.type==='cast'){casts[role]={v,result};continue;}
    if(v.type==='move'&&blocked(m,catalog,tickMs,'move')){result.reason='status-blocked';continue;}
    const status=movement.submit(role,{...v,seq:before[role].lastSeq+1});
    check(status==='queued','movement-invariant');queued[role]={v,result};
   }
   for(const r of movement.advance()){
    const q=queued[r.role];check(!!q,'movement-result-invariant');
    q.result.accepted=r.accepted;q.result.reason=r.reason;
    if(r.accepted&&q.v.type==='switch'){
     const outgoing=active(r.role,before);revertForm(outgoing);outgoing.buffs={};walls=walls.filter(w=>w.owner!==outgoing.member.id);clones=clones.filter(c=>c.owner!==outgoing.member.id);
     for(const foe of sides[other(r.role)].team)if(foe.statuses.silence?.followOwner===outgoing.member.id)delete foe.statuses.silence;if(outgoing.statuses.sleep?.rest)delete outgoing.statuses.sleep.rest;sides[r.role].timeline=null;sides[r.role].swapAt=tickMs+root.BBTKLANDuelMovement.SWAP_MS;
    }else if(r.accepted&&q.v.type==='move'&&['charged-area','live-blade'].includes(sides[r.role].timeline?.mode)){
     const {dx,dy}=q.v;
     sides[r.role].timeline.dir=root.BBTKBalance.facingFor({x:0,y:0},{x:dx,y:dy});
    }
   }
   // Movement and switches resolve first. Both direct casts then read the
   // same position/member/HP snapshot; collect hits before applying either.
   const frame=movement.snapshot(),hits=[],effects=[],drains=[],landings={},slamLandings={};
   walls=walls.filter(w=>active(w.role,frame).hp>0);clones=clones.filter(c=>active(c.role,frame).hp>0);tiles=arenaRowsWithWalls(arena.rows,walls);
   // Clone pursuit uses the same immutable positions for both sides; a
   // contested tile is skipped, not awarded to the host by iteration order.
   const pointKey=p=>p.x+','+p.y,occupied=p=>ROLES.some(r=>frame[r].x===p.x&&frame[r].y===p.y)||clones.some(c=>c.x===p.x&&c.y===p.y&&c.hp>0),legalClone=p=>tiles[p.y]?.[p.x]==='.'&&!occupied(p);
   const cloneMoves=[];
   for(const c of clones){if(tickMs<c.next)continue;c.next=tickMs+500;const owner={...frame[c.role],z:0},foe={...frame[other(c.role)],z:0},target=active(other(c.role),frame).hp>0&&W.distance(c,foe)<=7?foe:owner;if(W.distance(c,target)<=(target===owner?2:1))continue;
    const choices=[[0,-1],[1,0],[0,1],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]].map(([dx,dy])=>({dx,dy,x:c.x+dx,y:c.y+dy,z:0})).sort((a,b)=>W.distance(a,target)-W.distance(b,target));
    const p=choices.find(p=>legalClone(p)&&(!p.dx||!p.dy||legalClone({x:c.x+p.dx,y:c.y})&&legalClone({x:c.x,y:c.y+p.dy}))&&W.distance(p,target)<W.distance(c,target));if(p)cloneMoves.push({c,p});
   }
   for(const {c,p}of cloneMoves)if(cloneMoves.filter(v=>pointKey(v.p)===pointKey(p)).length===1){c.dir=root.BBTKBalance.facingFor(c,p);c.x=p.x;c.y=p.y;c.walkUntil=tickMs+350;}
   const ownedClones=m=>clones.filter(c=>c.owner===m.member.id&&c.hp>0&&c.until>tickMs);
   const summonCells=(a,b,m)=>root.BBTKSourceSpecial?.cloneCells(a,norm(catalog[formKey(m)].name)==='scizor'?3:2,p=>legalClone(p)&&W.lineOfSight.call(los,a,p))||[];
   // Focus is a single launch token; retain only its bounded numerical
   // value for deferred damage, never extend or re-read a spent buff.
   function prepareFocus(m,target,move,effect){
    const focus=buffValue(m,'focus',tickMs),spec=sourceSpec(move);
    if(!focus)return {effect,focus:0};
    if(effect.kind==='buff'&&spec?.supportFocusSeconds){delete m.buffs.focus;return {effect:{...effect,ms:Math.round(spec.supportFocusSeconds*1000)},focus:0};}
     if(effect.kind==='heal'&&effect.focus){
     delete m.buffs.focus;
     return {effect:{...effect,fraction:effect.fraction*effect.focus,...(Number.isFinite(effect.primaryFraction)?{primaryFraction:effect.primaryFraction*effect.focus}:{})},focus:0};
    }
    if(spec?.focusStatusSeconds&&['status','area-status'].includes(effect.kind)){
     const ms=Math.round(spec.focusStatusSeconds*1000);delete m.buffs.focus;
     return {effect:{...effect,...(effect.kind==='area-status'?{status:{...effect.status,ms}}:{ms,...(effect.helper?{helper:{...effect.helper,ms}}:{})})},focus:0};
    }
    if(move.kind!=='damage'||effect.statusOnly||spec?.statusOnly||effect.sleepOnly&&!(target.statuses.sleep?.until>tickMs))return {effect,focus:0};
    delete m.buffs.focus;
    return {effect:effect.sleepHeal?{...effect,sleepHeal:effect.sleepHeal*1.5}:effect,focus};
   }
   const attackAmount=(m,target,move,focus=0,extra={})=>{const amount=directAmount(m.member,target.member,catalog,move,{attack:buffValue(m,'attack',tickMs),defense:buffValue(target,'defense',tickMs),protect:buffValue(target,'protect',tickMs),confused:!!(m.statuses.confusion?.until>tickMs),sleeping:target.statuses.sleep?.until>tickMs,immuneBreak:buffValue(m,'immuneBreak',tickMs)>0,focus,attackerForm:m.form,defenderForm:target.form,...extra});const count=ownedClones(m).length;return count?Math.floor(amount/(count+1)):amount;};
   // Preserve the actual source actor/type/result for every deferred impact.
   // A positive hit against a type-immune target spends immunity break once.
   // Invisible blocks new hits while active, not previously applied DoT.
   const queueHit=(m,target,move,result,damage,extra={})=>hits.push({attacker:m,target,type:move.type,result,damage,...extra});
   const pair=role=>[{x:frame[role].x,y:frame[role].y,z:0},{x:frame[other(role)].x,y:frame[other(role)].y,z:0}];
   const sleepTalkReady=m=>m.statuses.sleep?.until>tickMs&&!['freeze','paralyze','fear','silence'].some(k=>m.statuses[k]?.until>tickMs)&&!buffValue(m,'substituteLock',tickMs);
   function resolveSpecial(role,m,target,move,effect,result){
    const [a,b]=pair(role),rnd=(n,draw)=>Math.floor(counterRandom(digest,m.member.id,move.index,tickMs,draw)*n),add=(id,point)=>(result.magic??=[]).push({id,...point,delay:0});
    const flash=point=>{sides[role].timeline={mode:'special-flash',member:m.member.id,target:target.member.id,index:move.index,at:tickMs+100,point:{...point}};};
    if(effect.special==='mimicwall')return {move,effect:{...effect,wallCells:wallCells(move,a,b,tiles).filter(p=>!clones.some(c=>c.hp>0&&c.x===p.x&&c.y===p.y))}};
    if(effect.special==='shredder')return {move,effect:{...effect,cloneCells:summonCells(a,b,m)}};
    if(effect.special==='teamslice'){
     add(128,a);add(22,b);result.teamSlice={from:a,to:b};
     // The archived 100ms invisibility is render-only, not immunity.
     effects.push({target:m,effect:{kind:'buff',values:{sourceHide:1},ms:100,look:{id:383,ms:200}},result});
     return {move:{...move,type:'bug'},effect};
    }
    if(effect.special==='charm'){
     const k=rnd(2,7700)===0?'attack':'defense';add(149,a);return {move,effect:{...effect,values:{[k]:.30}}};
    }
    if(effect.special==='hands'){
     const elite=norm(catalog[formKey(m)].name)==='elitehitmonchan',looks=elite?[486,780,782,781,779]:[38,775,778,777,776],old=buffValue(m,'sourcePose',tickMs)||looks[0],i=(looks.indexOf(old)+1+looks.length)%looks.length,fx=[null,163,169,125,113][i];
     if(fx!==null)add(fx,a);flash(a);
     return {move,effect:{...effect,ms:0,look:{id:looks[i],persistent:true}}};
    }
    if(effect.special==='punch'||effect.special==='sleepTalk'){
     let type,fx,power,helper=null;
     if(effect.special==='sleepTalk'){
      const i=rnd(6,7701);[type,fx,power]=[['dark',132,6],['fighting',152,9.5],['normal',154,6],['normal',154,15],['normal',122,5],['normal',152,10]][i];
      if(i===5&&rnd(100,7702)<40)helper={kind:'confusion',ms:7000,chance:1,fx:149};
     }else{
      const forced=[775,776,777,778,780,779,781,782].indexOf(buffValue(m,'sourcePose',tickMs)),i=forced<0?rnd(5,7701):forced%4;
      [type,fx,power]=[['fire',145,10],['ghost',127,11],['electric',125,10],['ice',169,10],['fighting',153,11]][i];
      if(i===4)power+=rnd(2,7702);
      helper=i===0?{kind:'burn',ms:10000,chance:1,fx:145}:i===2?{kind:'slow',ms:10000,chance:1,fx:125,element:'electric',speedFactor:.5}:i===3?{kind:'freeze',ms:5000,chance:1,fx:142}:null;
      flash(b);
     }
     add(fx,b);result.sourceBranch={type,power,fx};
     return {move:{...move,type,balance:{...move.balance,power,status:null}},effect:{...effect,helper}};
    }
    if(effect.special==='followme'){
     add(192,a);
     if(W.distance(a,b)<=4&&W.lineOfSight.call(los,a,b)&&(target.statuses.silence?.until||0)<tickMs+5000)effects.push({target,effect:{kind:'helper',statusKind:'silence',ms:5000,followOwner:m.member.id},result});
    }
    if(effect.special==='sunnyday')add(190,a);
    return {move,effect};
   }
   // A target sequence binds the original two member identities and launch
   // budget. Switching or KO cancels remaining impacts; a moving target may
   // evade individual impacts by leaving range/LOS, not by changing IDs.
   function typedHits(m,target,move,phases,focus){
    let draw=7300;const B=root.BBTKBalance,typed=phases.map(p=>({...p,...B.triAttackRoll(()=>counterRandom(digest,m.member.id,move.index,tickMs,draw++))})),weights=typed.map(p=>p.weight),budgets=new Map();
    return typed.map((p,i)=>{
     if(!budgets.has(p.type))budgets.set(p.type,B.splitDamageBudget(Math.round(attackAmount(m,target,{...move,type:p.type},focus)*1000),weights));
     return {at:tickMs+p.delay,amount:budgets.get(p.type)[i]/1000,type:p.type,status:p.status,chance:p.chance};
    });
   }
   function startComposite(role,m,target,move,focus,result,passive){
    const e=compositeSpec(move),[a,b]=pair(role),dir=root.BBTKBalance.facingFor(a,b),plan=compositeSchedule(move,a,dir,digest,m.member.id,move.index,tickMs);
    check(e&&plan&&plan.length<=256,'invalid-composite-schedule');
    const selected=plan.filter(p=>p.cell.x===b.x&&p.cell.y===b.y),weights=selected.map(p=>p.weight),budgets=new Map(),B=root.BBTKBalance;
    check(selected.length>0&&selected.length<=4,'invalid-composite-acquisition');
    const hits=selected.map((p,i)=>{
     if(!budgets.has(p.element))budgets.set(p.element,B.splitDamageBudget(Math.round(attackAmount(m,target,{...move,type:p.element},focus)*1000),weights));
     return {at:tickMs+p.delay,amount:budgets.get(p.element)[i]/1000,type:p.element,impact:p.impact,rollStatus:i===0};
    });
    sides[role].timeline={mode:'composite-area',member:m.member.id,target:target.member.id,index:move.index,origin:a,range:e.range,hits,artUntil:tickMs+Math.max(...plan.map(p=>p.delay)),...(passive?{passive:true}:{})};
    result.composite={origin:a,dir,born:tickMs};result.reason='ok';runTimeline(role);
   }
   function startRain(role,m,target,move,focus,result){
    const count=6+Math.floor(counterRandom(digest,m.member.id,move.index,tickMs,8000)*4),amount=attackAmount(m,target,{...move,type:'water'},focus);
    const shares=root.BBTKBalance.splitDamageBudget(Math.round(amount*1000),Array(count).fill(1));
    sides[role].timeline={mode:'rain-area',member:m.member.id,target:target.member.id,index:move.index,born:tickMs,count,next:0,shares};
    result.rainCount=count;result.reason='ok';runTimeline(role);
   }
   function startSnapshot(role,m,target,move,amount,result,passive){
    const e=snapshotAreaSpec(move),[origin]=pair(role),art=snapshotArtSchedule(move,origin,digest,m.member.id,move.index,tickMs);
    check(e&&Array.isArray(art)&&art.length<=160,'invalid-snapshot-area');
    sides[role].timeline={mode:'snapshot-area',member:m.member.id,target:target.member.id,index:move.index,origin,born:tickMs,at:tickMs+e.delay,amount,hit:false,artUntil:tickMs+Math.max(e.delay,...art.map(p=>p.delay)),...(passive?{passive:true}:{})};
    result.snapshotArea={origin,born:tickMs};result.reason='ok';
   }
   function startShoot(role,m,target,move,amount,result,passive){
    const s=sides[role],[a,b]=pair(role),dir=root.BBTKBalance.facingFor(a,b),plan=shootSchedule(move,a,dir,digest,m.member.id,move.index,tickMs);
    check(Array.isArray(plan)&&plan.length<=72,'invalid-shoot-plan');
    const cell=plan.find(p=>p.x===b.x&&p.y===b.y),range=W.combatMoveRange(move);
    check(cell&&tiles[b.y]?.[b.x]==='.'&&W.lineOfSight.call(los,a,b),'invalid-shoot-acquisition');
    const ruleImpact=shootSpec(move)?.impactHelper,delays=cell.second===null?[cell.first]:[cell.first,cell.second],shares=root.BBTKBalance.splitDamageBudget(Math.round(amount*1000),delays.map(()=>1));
    s.timeline={mode:'shoot-area',member:m.member.id,target:target.member.id,index:move.index,origin:a,range,artUntil:tickMs+Math.max(0,...plan.map(p=>p.second??p.first)),hits:delays.map((delay,i)=>({at:tickMs+delay,amount:shares[i]/1000,...(ruleImpact?{rollStatus:i===0}:{})})),...(passive?{passive:true}:{})};
    result.shoot={origin:a,dir,born:tickMs};
    const rule=shootSpec(move);
    for(const helper of rule.launchHelpers??(rule.launchHelper?[rule.launchHelper]:[]))effects.push({target,effect:{...helper,kind:'helper',point:b},result});
    runTimeline(role);
   }
   function startBlade(role,m,target,move,passive,focus=0){
    const [a,b]=pair(role);
    sides[role].timeline={mode:'live-blade',member:m.member.id,target:target.member.id,index:move.index,dir:root.BBTKBalance.facingFor(a,b),born:tickMs,next:0,budget:null,...(focus?{focus}:{}),...(passive?{passive:true}:{})};
   }
   function queueDirectHelper(m,target,move,effect,amount,result,point,origin){
    const h=effect.castHelper,g=sourceSpec(move)?.helperGeometry;
    if(h&&g?.when==='cast'&&origin&&root.BBTKContent.areaOffsets(g.matrix,g.directional,root.BBTKBalance.facingFor(origin,point),64).some(([dx,dy])=>origin.x+dx===point.x&&origin.y+dy===point.y)&&counterRandom(digest,m.member.id,move.index,tickMs,6100)<h.chance)effects.push({target,effect:{...h,kind:'helper',statusKind:h.kind,point},result});
    if(effect.wakeSleep&&target.statuses.sleep?.until>tickMs)effects.push({target,effect:{kind:'wake',sleep:target.statuses.sleep},result});
    if(amount<=0)return;
    const helpers=effect.helpers??(effect.helper?[effect.helper]:[]);
    for(let i=0;i<helpers.length;i++){
     const h=helpers[i];if(h.chance!==undefined&&counterRandom(digest,m.member.id,move.index,tickMs,6000+i)>=h.chance)continue;
     effects.push({target,effect:{...h,kind:'helper',statusKind:h.kind,...(h.fx?{point}: {})},result});
    }
   }
   function startLivePhases(role,m,target,move,focus,passive=false){
    const [a,b]=pair(role);
    sides[role].timeline={mode:'live-phases',member:m.member.id,target:target.member.id,index:move.index,dir:root.BBTKBalance.facingFor(a,b),born:tickMs,next:0,budget:null,hit:false,statusRolled:false,...(passive?{passive:true}:{}),...(focus?{focus}:{})};
   }
   // Large authored masks are split into render-only chunks. Only the
   // primary impact result can carry damage/status, never the extra art.
   function boundedMagic(result){
    const art=result.magic;
    if(art.length<=39)return;
    result.magic=art.slice(0,39);
    for(let i=39;i<art.length;i+=39)results.push({role:result.role,seq:null,type:'area-phase',accepted:true,reason:'area',moveIndex:result.moveIndex,target:result.target,damage:0,magic:art.slice(i,i+39)});
   }
   function runMetronome(role,s,t,m,target,a,b){
    const B=root.BBTKBalance,move=m.moves.find(v=>v.move.index===t.index)?.move,plan=root.BBTKSourceSpecial?.metronomePlan(specialMatrices,t.branch);
    if(!metronomeSpec(move)||!plan){s.timeline=null;return;}
    const timed=plan.timed,typed=type=>({...move,type,_sourceSpec:plan,balance:{...move.balance,status:null,drain:false,recoil:false,selfDestruct:false}});
    const legal=(origin,p)=>tiles[p.y]?.[p.x]==='.'&&W.lineOfSight.call(los,origin,p);
    const valid=(origin,range)=>W.distance(a,b)<=range&&W.distance(origin,b)<=range&&legal(origin,b)&&W.lineOfSight.call(los,a,b);
    const result=(reason,magic=[])=>({role,seq:null,type:'area-phase',accepted:true,reason,moveIndex:t.index,target:t.target,damage:0,magic});
    function hit(r,type,amount,impact){
     const resolved=typed(type);r.element=type;r.damage=Math.min(target.hp,amount);
     if(Number.isInteger(impact))r.magic.push({id:impact,...b,delay:0});
     queueHit(m,target,resolved,r,r.damage);
     if(!t.statusRolled&&r.damage>0&&!buffValue(target,'invisible',tickMs)&&(B.effectiveness(type,catalog[formKey(target)])!==0||buffValue(m,'immuneBreak',tickMs)>0)){
      t.statusRolled=true;const helpers=(plan.hitStatuses??(plan.hitStatus?[plan.hitStatus]:[])).map(h=>({kind:h.kind,ms:h.seconds*1000,chance:h.chance,fx:h.effect,...(h.element?{element:h.element}:{}),...(h.speedFactor?{speedFactor:h.speedFactor}:{})}));
      queueDirectHelper(m,target,resolved,{helpers},r.damage,r,b,a);
     }
    }
    if(t.born===null){
     if(tickMs<t.at)return;
     t.born=tickMs;t.origin=a;t.dir=B.facingFor(a,b);t.next=0;
     const schedule=metronomeSchedule(plan,a,t.dir,digest,t.member,t.index,t.born);
     if(!schedule){s.timeline=null;return;}
     t.artUntil=t.born+schedule.duration;t.hits=[];t.acquired=false;
     const launch=result('area');launch.metronomeLaunch={branch:t.branch,origin:a,dir:t.dir,born:t.born,castAt:t.at-200};results.push(launch);
     if(timed.pattern==='shoot'||timed.pattern==='composite'){
      const chosen=valid(a,4)?schedule.hits.filter(p=>p.cell.x===b.x&&p.cell.y===b.y):[],weights=chosen.map(p=>p.weight),budgets=new Map();
      for(const [i,p]of chosen.entries()){
       if(!budgets.has(p.type))budgets.set(p.type,B.splitDamageBudget(Math.round(attackAmount(m,target,typed(p.type),t.focus||0)*1000),weights));
       t.hits.push({at:t.born+p.delay,type:p.type,amount:budgets.get(p.type)[i]/1000,impact:p.impact});
      }
      t.acquired=true;t.acquireOrigin=a;
     }
    }
    if(timed.pattern==='moving'){
     const phase=timed.phases[t.next];if(!phase||tickMs<t.born+phase.delay)return;
     const type=phase.type||plan.sourceElement||move.type,origin={...a,dir:t.dir},pulses=B.sourceTimedPlan(typed(type),origin).filter(p=>p.delay===phase.delay&&legal(a,p));
     const landed=pulses.some(p=>p.kind!=='flash'&&p.x===b.x&&p.y===b.y);
     const r=result(landed?'ok':'area',pulses.filter(p=>Number.isInteger(p.effect)).map(p=>({id:p.effect,...p,delay:0})).map(({id,x,y,z,delay})=>({id,x,y,z,delay})));results.push(r);
     if(landed){
      t.budgets??={};if(!t.budgets[type])t.budgets[type]=B.splitDamageBudget(Math.round(attackAmount(m,target,typed(type),t.focus||0)*1000),timed.phases.map(p=>p.weight));
      hit(r,type,t.budgets[type][t.next]/1000,phase.impact===phase.effect?null:phase.impact);
     }
     boundedMagic(r);if(++t.next>=timed.phases.length)s.timeline=null;return;
    }
    if(timed.pattern==='pump'){
     const all=B.sourceTimedPlan(typed('water'),{...t.origin,dir:t.dir}),delays=[...new Set(all.map(p=>p.delay))],delay=delays[t.next];
     if(delay===undefined||tickMs<t.born+delay)return;
     const cells=all.filter(p=>p.delay===delay&&legal(t.origin,p)),landed=cells.filter(p=>p.kind!=='flash'&&p.x===b.x&&p.y===b.y&&valid(t.origin,8));
     const r=result(landed.length?'ok':'area',cells.filter(p=>Number.isInteger(p.effect)).map(p=>({id:p.effect,x:p.x,y:p.y,z:0,delay:0})));results.push(r);
     if(landed.length){
      if(!t.pumpBudget){const total=Math.round(attackAmount(m,target,typed('water'),t.focus||0)*1000),count=Math.max(1,all.filter(p=>p.kind!=='flash'&&p.x===b.x&&p.y===b.y).length);t.pumpBudget={remaining:total,part:Math.max(1,Math.floor(total/count))};}
      const amount=Math.min(t.pumpBudget.remaining,t.pumpBudget.part*landed.length);t.pumpBudget.remaining-=amount;
      if(amount>0)hit(r,'water',amount/1000,timed.impact);
     }
     boundedMagic(r);if(++t.next>=delays.length)s.timeline=null;return;
    }
    if(timed.pattern==='storm'&&!t.acquired&&tickMs>=t.born+400){
     t.acquired=true;t.acquireOrigin=a;
     if(valid(a,4)&&B.sourceTimedPlan(typed(timed.element),a).some(p=>p.x===b.x&&p.y===b.y)){
      let draw=8500;const delays=B.stormHitSchedule(a,b,()=>counterRandom(digest,t.member,t.index,t.born,draw++)),shares=B.splitDamageBudget(Math.round(attackAmount(m,target,typed(timed.element),t.focus||0)*1000),delays.map(()=>1));
      t.hits=delays.map((delay,i)=>({at:t.born+delay,type:timed.element,amount:shares[i]/1000,impact:timed.impact}));
     }
    }
    while(t.hits.length&&t.hits[0].at<=tickMs){
     const p=t.hits.shift(),landed=valid(t.acquireOrigin,4),r=result(landed?'ok':'evaded');r.accepted=landed;results.push(r);if(landed)hit(r,p.type,p.amount,p.impact);
    }
    if(t.acquired&&!t.hits.length&&tickMs>=t.artUntil)s.timeline=null;
   }
   function runTimeline(role){
    const s=sides[role],t=s.timeline;if(!t)return;
    const m=active(role,frame),target=active(other(role),frame);
    if(t.member!==m.member.id||t.target!==target.member.id||m.hp<=0||target.hp<=0){s.timeline=null;return;}
    const [a,b]=pair(role);


    if(t.mode==='metronome'){runMetronome(role,s,t,m,target,a,b);return;}
    if(t.mode==='special-flash'){
     if(tickMs<t.at)return;
     s.timeline=null;
     results.push({role,seq:null,type:'area-phase',accepted:true,reason:'area',moveIndex:t.index,target:t.target,damage:0,magic:[{id:152,...t.point,delay:0}]});
     return;
    }
    if(t.mode==='composite-area'){
     const move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move,e=compositeSpec(move);
     if(!e){s.timeline=null;return;}
     while(t.hits.length&&t.hits[0].at<=tickMs){
      const p=t.hits.shift(),valid=W.distance(a,b)<=t.range&&W.distance(t.origin,b)<=t.range&&tiles[b.y]?.[b.x]==='.'&&W.lineOfSight.call(los,a,b)&&W.lineOfSight.call(los,t.origin,b);
      const result={role,seq:null,type:'area-phase',accepted:valid,reason:valid?'ok':'evaded',moveIndex:t.index,target:t.target,damage:valid?Math.min(target.hp,p.amount):0,element:p.type,magic:valid&&Number.isInteger(p.impact)?[{id:p.impact,...b,delay:0}]:[]};
      results.push(result);
      if(valid){queueHit(m,target,move,result,result.damage,{type:p.type});if(p.rollStatus&&e.helper&&result.damage>0&&counterRandom(digest,t.member,t.index,tickMs,7950)<e.helper.chance)effects.push({target,effect:{...e.helper,kind:'helper',point:b},result});}
     }
     if(!t.hits.length&&tickMs>=t.artUntil)s.timeline=null;
     return;
    }
    if(t.mode==='rain-area'){
     const move=m.moves.find(v=>v.move.index===t.index)?.move,e=rainDanceSpec(move);
     if(!e){s.timeline=null;return;}
     if(t.next<t.count&&tickMs>=t.born+t.next*800){
      const ordinal=t.next++,landed=root.BBTKContent.areaOffsets(root.BBTKBalance.movingMatrices.area_3x3,false,0,64).some(([dx,dy])=>a.x+dx===b.x&&a.y+dy===b.y)&&tiles[b.y]?.[b.x]==='.'&&W.lineOfSight.call(los,a,b);
      const result={role,seq:null,type:'area-phase',accepted:true,reason:landed?'ok':'area',moveIndex:t.index,target:t.target,damage:landed?Math.min(target.hp,t.shares[ordinal]/1000):0,magic:[],rainPulse:{origin:a,born:t.born,ordinal}};
      results.push(result);if(landed)queueHit(m,target,move,result,result.damage,{type:'water'});
     }
     // Let the final visual-only sky callbacks finish before another cast.
     if(t.next>=t.count&&tickMs>=t.born+(t.count-1)*800+450)s.timeline=null;
     return;
    }
    if(t.mode==='snapshot-area'){
     const move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move,e=snapshotAreaSpec(move);
     if(!e){s.timeline=null;return;}
     if(!t.hit&&tickMs>=t.at){
      t.hit=true;
      const valid=W.distance(a,b)<=4&&W.distance(t.origin,b)<=4&&tiles[b.y]?.[b.x]==='.'&&W.lineOfSight.call(los,a,b)&&W.lineOfSight.call(los,t.origin,b);
      const roll=e.mode==='seed'?1+Math.floor(counterRandom(digest,t.member,t.index,t.born,7500)*2):2,amount=Math.round(t.amount*roll*500)/1000;
      const result={role,seq:null,type:'area-phase',accepted:valid,reason:valid?'ok':'evaded',moveIndex:t.index,target:t.target,damage:valid?Math.min(target.hp,amount):0,magic:valid&&Number.isInteger(e.impact)?[{id:e.impact,...b,delay:0}]:[]};
      results.push(result);
      if(valid)queueHit(m,target,move,result,result.damage,{type:e.element,...(e.mode==='seed'?{drain:{member:m,fraction:.10*roll,result,fixed:true}}:{})});
     }
     if(t.hit&&tickMs>=t.artUntil)s.timeline=null;
     return;
    }
    if(t.mode==='shoot-area'){
     const move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move,rule=shootSpec(move);
     if(!rule){s.timeline=null;return;}
     while(t.hits.length&&t.hits[0].at<=tickMs){
      const pulse=t.hits.shift(),landed=W.distance(a,b)<=t.range&&W.distance(t.origin,b)<=t.range&&tiles[b.y]?.[b.x]==='.'&&W.lineOfSight.call(los,a,b)&&W.lineOfSight.call(los,t.origin,b),damage=landed?Math.min(target.hp,pulse.amount):0;
      const result={role,seq:null,type:'area-phase',accepted:landed,reason:landed?'ok':'evaded',moveIndex:t.index,target:t.target,damage,magic:landed&&Number.isInteger(rule.impact)?[{id:rule.impact,...b,delay:0}]:[]};
      results.push(result);if(landed){queueHit(m,target,move,result,damage);const h=rule.impactHelper;if(pulse.rollStatus&&h&&damage>0&&counterRandom(digest,t.member,t.index,tickMs,6900)<h.chance)effects.push({target,effect:{...h,kind:'helper',point:b},result});}
     }
     if(!t.hits.length&&tickMs>=t.artUntil)s.timeline=null;
     return;
    }
    if(t.mode==='storm-area'){
     const move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move,B=root.BBTKBalance;
     const stormRule=stormSpec(move);if(!stormRule){s.timeline=null;return;}
     const valid=(origin)=>W.distance(a,b)<=4&&W.distance(origin,b)<=4&&tiles[b.y]?.[b.x]==='.'&&W.lineOfSight.call(los,a,b)&&W.lineOfSight.call(los,origin,b);
     if(!t.acquired&&tickMs>=t.born+400){
      t.acquired=true;
      if(valid(a)&&stormCells(move,a,null,t.tier)?.some(p=>p.x===b.x&&p.y===b.y)){
       t.acquireOrigin=a;
       if(stormRule.acquireHelper){
        const result={role,seq:null,type:'area-phase',accepted:true,reason:'area',moveIndex:t.index,target:t.target,damage:0,magic:[]};
        results.push(result);effects.push({target,effect:{...stormRule.acquireHelper,kind:'helper',point:b},result});
       }
       let draw=2000;const delays=B.stormHitSchedule(a,b,()=>counterRandom(digest,t.member,t.index,t.born,draw++));
       const amount=attackAmount(m,target,move,t.focus||0);
       check(Number.isFinite(amount)&&amount>=0,'invalid-storm-arithmetic');
       const shares=B.splitDamageBudget(Math.round(amount*1000),delays.map(()=>1));
       t.hits=delays.map((delay,i)=>({at:t.born+delay,amount:shares[i]/1000,rollStatus:i===0}));
      }
     }
     while(t.hits.length&&t.hits[0].at<=tickMs){
      const p=t.hits.shift(),landed=valid(t.acquireOrigin),damage=landed?Math.min(target.hp,p.amount):0;
      const result={role,seq:null,type:'area-phase',accepted:landed,reason:landed?'ok':'evaded',moveIndex:t.index,target:t.target,damage,magic:landed?[{id:stormRule.impact,...b,delay:0}]:[]};
      results.push(result);
      if(!landed)continue;
      queueHit(m,target,move,result,damage,stormRule.element?{type:stormRule.element}:{});
      // Exactly one first-impact roll; a missed first callback cannot
      // retry the freeze on an optional second callback.
      if(p.rollStatus&&stormRule.helper&&counterRandom(digest,t.member,t.index,t.born,3000)<stormRule.helper.chance)effects.push({target,effect:{...stormRule.helper,kind:'helper',point:b},result});
      if(p.rollStatus&&damage>0)for(const helper of stormRule.helpers??[])effects.push({target,effect:{...helper,kind:'helper',point:b},result});
     }
     if(t.acquired&&!t.hits.length&&tickMs>=t.artUntil)s.timeline=null;
     return;
    }
    if(t.mode==='recurrent-area'){
     const move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move,smoke=smokeScreenSpec(move);
     if(!smoke&&['sleep','freeze','fear','root'].some(k=>m.statuses[k]?.until>tickMs)){s.timeline=null;return;}
     if(t.at>tickMs)return;
     const spin=spinSpec(move),gas=poisonGasSpec(move),cells=recurrentCells(move,a,catalog[formKey(m)].name,null,t.quakeTier);
     if(!cells){s.timeline=null;return;}
     const legal=cells.filter(p=>tiles[p.y]?.[p.x]==='.'&&W.lineOfSight.call(los,a,p));
     const landed=legal.some(p=>p.x===b.x&&p.y===b.y),magic=spin?(landed&&spin.impact!==null?[{id:spin.impact,...b,delay:0}]:[]):legal.map(p=>({id:smoke?141:gas?161:154,...p,delay:0}));
     const result={role,seq:null,type:'area-phase',accepted:true,reason:landed?'ok':'area',moveIndex:t.index,target:t.target,damage:0,magic};
     if(landed&&smoke){
      if(!(target.statuses.slow?.until>tickMs))effects.push({target,effect:{kind:'helper',statusKind:'slow',ms:5000,element:'ground',speedFactor:.5,fx:141,point:b},result});
     }else if(landed){
      // Latch the victim budget on the first actual hit, like movingDamagePart.
      if(t.budget===null){
       const amount=attackAmount(m,target,move,t.focus||0);
       check(Number.isFinite(amount)&&amount>=0,'invalid-quake-arithmetic');
       t.budget=root.BBTKBalance.splitDamageBudget(Math.round(amount*1000),Array(t.count).fill(2));
      }
      result.damage=Math.min(target.hp,t.budget[t.pulse]/1000);queueHit(m,target,move,result,result.damage);
      if(gas){
       for(const helper of gas.helpers)if(!(target.statuses[helper.statusKind]?.until>tickMs))effects.push({target,effect:{...helper,kind:'helper',point:b},result});
      }else if(!spin&&!t.statusRolled){
       // Source stun is independent of the ground damage multiplier.
       if(t.budget.some(n=>n>0))t.statusRolled=true;
       effects.push({target,effect:{kind:'helper',statusKind:'slow',ms:3000,element:'stun',speedFactor:.5,fx:141,point:b},result});
      }
     }
     results.push(result);
     t.pulse++;t.at+=spin||smoke?800:500;if(t.pulse>=t.count)s.timeline=null;
     return;
    }
    if(t.mode==='live-phases'){
     const move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move,e=livePhaseSpec(move),B=root.BBTKBalance;
     if(!e){s.timeline=null;return;}
     const phase=e.phases[t.next];if(!phase||tickMs<t.born+phase.delay)return;
     const origin={...a,dir:t.dir},pulses=B.sourceTimedPlan(move,origin).filter(p=>p.delay===phase.delay),legal=pulses.filter(p=>tiles[p.y]?.[p.x]==='.'&&W.lineOfSight.call(los,origin,p));
     const magic=legal.filter(p=>Number.isInteger(p.effect)).map(p=>({id:p.effect,x:p.x,y:p.y,z:0,delay:0}));
     const landed=(e.repeat||!t.hit)&&legal.some(p=>p.kind!=='flash'&&p.x===b.x&&p.y===b.y),result={role,seq:null,type:'area-phase',accepted:true,reason:landed?'ok':'area',moveIndex:t.index,target:t.target,damage:0,magic};
     results.push(result);boundedMagic(result);
     if(landed){
      t.hit=true;
      if(t.budget===null){
       const amount=attackAmount(m,target,move,t.focus||0);
       check(Number.isFinite(amount)&&amount>=0,'invalid-live-phase-arithmetic');
       t.budget=e.repeat?B.splitDamageBudget(Math.round(amount*1000),e.phases.map(p=>p.weight)):[Math.round(amount*1000)];
      }
      result.damage=Math.min(target.hp,t.budget[e.repeat?t.next:0]/1000);
      queueHit(m,target,move,result,result.damage);
      if(e.helper&&!t.statusRolled&&root.BBTKBalance.effectiveness(move.type,catalog[formKey(target)])!==0&&!buffValue(target,'invisible',tickMs)){
       t.statusRolled=true;
       if(counterRandom(digest,t.member,t.index,tickMs,7600)<e.helper.chance)effects.push({target,effect:{...e.helper,kind:'helper',point:b},result});
      }
     }
     if(++t.next===e.phases.length)s.timeline=null;
     return;
    }
    if(t.mode==='live-blade'){
     const move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move,B=root.BBTKBalance;
     const wind=whirlwindSpec(move),delays=wind?[100,300,500,700]:[100,400];
     if(!wind&&!furyCutterSpec(move)){s.timeline=null;return;}
     const delay=delays[t.next];
     if(tickMs<t.born+delay)return;
     const origin={...a,dir:t.dir},pulses=B.sourceTimedPlan(move,origin).filter(p=>p.delay===delay);
     const legal=pulses.filter(p=>tiles[p.y]?.[p.x]==='.'&&W.lineOfSight.call(los,origin,p));
     const magic=legal.filter(p=>Number.isInteger(p.effect)).map(p=>({id:p.effect,x:p.x,y:p.y,z:0,delay:0}));
     const landed=legal.some(p=>p.kind!=='flash'&&p.x===b.x&&p.y===b.y);
     let damage=0;
     if(landed){
      // Match the PvE moving budget: latch on the first actual hit,
      // and never transfer the missed phase's share to a later strike.
      if(t.budget===null){
       const amount=attackAmount(m,target,move,t.focus||0);
       check(Number.isFinite(amount)&&amount>=0,'invalid-blade-arithmetic');
       t.budget=B.splitDamageBudget(Math.round(amount*1000),delays.map(()=>1));
      }
      damage=Math.min(target.hp,t.budget[t.next]/1000);
     }
     const result={role,seq:null,type:'area-phase',accepted:true,reason:landed?'ok':'area',moveIndex:t.index,target:t.target,damage,magic};results.push(result);if(landed)queueHit(m,target,move,result,damage);
     if(++t.next===delays.length)s.timeline=null;
     return;
    }
    if(t.mode==='charged-area'){
     if(t.at>tickMs)return;
     const origin={...a,dir:t.dir},move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move;
     const pulses=chargedAreaPlan(move,origin);
     s.timeline=null;
     if(!pulses)return;
     const magic=[];let landed=false;
     for(const p of pulses){
      if(p.delay!==1000||tiles[p.y]?.[p.x]!=='.'||!W.lineOfSight.call(los,origin,p))continue;
      if(Number.isInteger(p.effect))magic.push({id:p.effect,x:p.x,y:p.y,z:0,delay:0});
      if(p.kind==='flash'||p.x!==b.x||p.y!==b.y)continue;
      landed=true;
     }
     // The visual beam geometry and damage geometry use distinct source
     // events; only a confirmed living opponent in a legal damage cell hits.
     let damage=0;
     if(landed){
      const amount=attackAmount(m,target,move,t.focus||0);
      check(Number.isFinite(amount)&&amount>=0,'invalid-charged-arithmetic');
      damage=Math.min(target.hp,amount);
      magic.push({id:175,x:b.x,y:b.y,z:0,delay:0});
     }
     const result={role,seq:null,type:'area-phase',accepted:true,reason:landed?'ok':'area',moveIndex:t.index,target:t.target,damage,magic};results.push(result);if(landed)queueHit(m,target,move,result,damage);
     return;
    }
    if(t.mode==='fixed-area'){
     // Match source World.runTimedPulse: coordinates stay at launch; each
     // target is damaged at most once. No art or damage through blocked cells.
     // Reviewed width sweeps store only the origin/facing/tier/cursor.
     // Reconstruct their bounded plan rather than serializing 42 events per side.
     const compact=!!t.widthTier||t.pump===true||t.powergem===true,move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move,pulses=compact?fixedAreaPlan(move,{...t.origin,dir:t.dir},null,null,t.widthTier):t.pulses;
     const source=fixedAreaSpec(move),helper=source?.liveHelper,waveHelper=source?.waveHelper,cellHelper=source?.cellHelper;
     if(!pulses){s.timeline=null;return;}
     const head=()=>compact?pulses[t.next]:pulses[0],when=p=>compact?t.born+p.delay:p.at,take=()=>compact?pulses[t.next++]:pulses.shift();
     while(head()&&when(head())<=tickMs){
      const at=when(head()),magic=[];let damage=0,landed=false;
      while(head()&&when(head())===at){
       const p=take();
       if(tiles[p.y]?.[p.x]!=='.'||!W.lineOfSight.call(los,t.origin,p))continue;
       if(Number.isInteger(p.effect))magic.push({id:p.effect,x:p.x,y:p.y,z:0,delay:0});
       if(p.kind==='flash'||t.hit||p.x!==b.x||p.y!==b.y)continue;
       t.hit=true;landed=true;damage=source?.statusOnly?0:Math.min(target.hp,t.amount);
       if(Number.isInteger(p.impact)&&p.impact!==p.effect)magic.push({id:p.impact,x:b.x,y:b.y,z:0,delay:0});
      }
      const result={role,seq:null,type:'area-phase',accepted:true,reason:landed?'ok':'area',moveIndex:t.index,target:t.target,damage,magic};
      results.push(result);if(source?.crusher)boundedMagic(result);if(landed&&!source?.statusOnly)queueHit(m,target,move,result,damage);
      if(source?.statusOnly&&landed)effects.push({target,effect:{...source.statusHelper,kind:'helper',point:b},result});
      if(cellHelper&&landed&&!(target.statuses.burn?.until>tickMs)&&catalog[formKey(target)].type1!=='fire')effects.push({target,effect:{...cellHelper,kind:'helper',point:b},result});
      const landedHelper=source?.landedHelper;
      if(landedHelper&&landed&&damage>0&&!(target.statuses[landedHelper.statusKind]?.until>tickMs)&&counterRandom(digest,t.member,t.index,tickMs,6800)<landedHelper.chance)
       effects.push({target,effect:{...landedHelper,kind:'helper',point:b},result});
      if(helper&&!(target.statuses.slow?.until>tickMs)&&![catalog[formKey(target)].type1,catalog[formKey(target)].type2].includes('flying')&&tiles[b.y]?.[b.x]==='.'&&W.lineOfSight.call(los,a,b)&&root.BBTKBalance.muddyWaterHelperCells(move,a,t.dir)?.some(p=>p.x===b.x&&p.y===b.y&&p.z===b.z))
       effects.push({target,effect:{...helper,kind:'helper',point:b},result});
      if(waveHelper&&!t.waveStatusTried&&tiles[b.y]?.[b.x]==='.'&&W.lineOfSight.call(los,t.origin,b)&&root.BBTKBalance.sludgeWaveHelperCells(move,t.origin,t.dir,at-t.born)?.some(p=>p.x===b.x&&p.y===b.y&&p.z===b.z)){
       t.waveStatusTried=true;
       if(!(target.statuses.burn?.until>tickMs)&&catalog[formKey(target)].type1!=='fire')effects.push({target,effect:{...waveHelper,kind:'helper',point:b},result});
      }
     }
     if(!head())s.timeline=null;
     return;
    }
    const move=(t.passive?m.passive:m.moves).find(v=>v.move.index===t.index)?.move;
    if(!move){s.timeline=null;return;}
    while(t.hits.length&&t.hits[0].at<=tickMs){
     const p=t.hits.shift();
     const valid=W.distance(a,b)<=t.range&&W.lineOfSight.call(los,a,b);
     const result={role,seq:null,type:'impact',accepted:valid,reason:valid?'ok':'evaded',moveIndex:t.index,target:t.target,damage:valid?Math.min(target.hp,p.amount):0};
     results.push(result);if(!valid)continue;
     if(t.hiJump){const shot=hiJumpShot(tiles,los,a,b,digest,t.member,t.index,t.born,p.ordinal);if(shot)result.jumpShot=shot;}
     queueHit(m,target,move,result,result.damage,p.type?{type:p.type}:{});
     if(p.type&&p.status&&!t.statusRolled&&root.BBTKBalance.effectiveness(p.type,catalog[formKey(target)])!==0){
      t.statusRolled=true;
      if(result.damage>0&&counterRandom(digest,t.member,t.index,tickMs,7350)<p.chance)effects.push({target,effect:{kind:'status',status:p.status,ms:p.status==='burn'?6000:3000},result});
     }
     if(t.grapple&&result.damage>0)effects.push({target,effect:{kind:'status',status:'root',ms:1000},result});
     if(t.helper&&!t.statusRolled){t.statusRolled=true;if(t.helper.chance===undefined||result.damage>0&&counterRandom(digest,t.member,t.index,tickMs,6000)<t.helper.chance)effects.push({target,effect:{...t.helper,kind:'helper',statusKind:t.helper.kind,...(t.helper.fx?{point:b}:{})},result});}
    }
     if(t.jumpKick&&tickMs>=t.landAt){
     const result={role,seq:null,type:'dash',accepted:false,reason:'blocked',moveIndex:t.index,target:t.target,damage:0};
     results.push(result);
     const valid=!blocked(m,catalog,tickMs,'move')&&W.distance(a,b)<=t.range&&W.lineOfSight.call(los,a,b);
     const to=valid?jumpLanding(tiles,los,a,b,t.landOrigin):null;
     if(to)landings[role]={member:t.member,target:t.target,from:{x:a.x,y:a.y},to,result};
     else result.reason=valid?'blocked':'evaded';
     s.timeline=null;
    }else if(!t.hits.length&&!t.jumpKick)s.timeline=null;
   }
   for(const role of ROLES)runTimeline(role);
   for(const role of ROLES){
    const c=casts[role];if(!c)continue;
    const {v,result}=c,s=sides[role],m=active(role,frame),target=active(other(role),frame),slot=m.moves[v.slot];
    if(m.hp<=0||target.hp<=0){result.reason='fainted';continue;}
    if(blocked(m,catalog,tickMs,'act')){result.reason='status-blocked';continue;}
    if(!slot){result.reason='empty-slot';continue;}
    let move=slot.move;
    if(m.member.level<move.lvl){result.reason='level-locked';continue;}
    let effect=slot.effect;if(!effect){result.reason='unsupported-skill';continue;}
    if(s.timeline||tickMs<s.castAt||tickMs<s.swapAt||tickMs<(m.recharge[move.index]||0)){result.reason='cooldown';continue;}
    const a={x:frame[role].x,y:frame[role].y,z:0},b={x:frame[other(role)].x,y:frame[other(role)].y,z:0};
    if(!selfEffect(effect)){
     if(W.distance(a,b)>W.combatMoveRange(move)){result.reason='out-of-range';continue;}
     if(!W.lineOfSight.call(los,a,b)){result.reason='line-of-sight';continue;}
     if((effect.kind==='area-status'||effect.kind==='area-damage')&&!root.BBTKBalance.sourceAreaCells(move,a,b)?.some(p=>p.x===b.x&&p.y===b.y&&p.z===b.z)){result.reason='outside-area';continue;}
    }
    const slamTo=effect.bodySlam&&!blocked(m,catalog,tickMs,'move')?bodySlamLanding(move,arenaRowsWithWalls(tiles,clones),a,b):null;
    if(effect.bodySlam&&!slamTo){result.reason='outside-area';continue;}
    const quake=effect.kind==='recurrent-area'?root.BBTKBalance.quakeGeometry(move,combatSpecies(m,catalog),geometryMember(m),pokemonSizes):null,storm=effect.kind==='storm-area'?root.BBTKBalance.reviewedStormGeometry(move,combatSpecies(m,catalog),geometryMember(m),pokemonSizes):null;
    const line=effect.kind==='timed-area'?root.BBTKBalance.reviewedLineGeometry(move,combatSpecies(m,catalog),geometryMember(m),pokemonSizes):null;
    const areaPlan=effect.kind==='timed-area'?fixedAreaPlan(move,a,b,null,line?.tier):effect.kind==='charged-area'?chargedAreaPlan(move,a,b):effect.kind==='recurrent-area'?recurrentCells(move,a,catalog[formKey(m)].name,null,quake?.tier):effect.kind==='storm-area'?stormCells(move,a,null,storm?.tier):null;
    if(['timed-area','charged-area','recurrent-area','storm-area'].includes(effect.kind)&&!areaPlan?.some(p=>p.kind!=='flash'&&p.x===b.x&&p.y===b.y)){result.reason='outside-area';continue;}
    if(effect.requiresUnprotected&&buffValue(m,'protect',tickMs)>0){result.reason='protected';continue;}
    if(effect.special==='mimicwall'&&(walls.some(w=>w.owner===m.member.id)||!wallCells(move,a,b,tiles).some(p=>!clones.some(c=>c.hp>0&&c.x===p.x&&c.y===p.y)))){result.reason='outside-area';continue;}
    if(effect.special==='teamslice'&&ownedClones(m).length<2){result.reason='needs-clones';continue;}
    const metronome=effect.metronome&&specialMatrices&&metronomeSelection(move,digest,m.member.id,tickMs,specialMatrices);
    if(effect.metronome&&!metronome){result.reason='unsupported-skill';continue;}
    const copyKey=effect.special==='transform'&&isDittoSpecies(catalog[m.member.key])&&!m.form?transformTarget(catalog,target.member.key):null;
    if(effect.special==='transform'&&!copyKey){result.reason='invalid-transform-target';continue;}
    const cd=cooldown(m.member,catalog[m.member.key],catalog,move);
    check(int(cd,1,120000),'invalid-skill-arithmetic');
    m.recharge[move.index]=tickMs+cd;s.castAt=tickMs+450;
    result.accepted=true;result.reason='ok';result.moveIndex=move.index;result.target=selfEffect(effect)?m.member.id:target.member.id;
    const prepared=prepareFocus(m,target,move,effect),focus=prepared.focus;effect=prepared.effect;
    const resolved=resolveSpecial(role,m,target,move,effect,result);move=resolved.move;effect=resolved.effect;
    if(copyKey){
     effects.push({target:m,effect:{kind:'transform',key:copyKey,enemy:target,point:a},result});continue;
    }
    if(metronome){
     s.timeline={mode:'metronome',member:m.member.id,target:target.member.id,index:move.index,branch:metronome.branch,at:tickMs+metronome.delay,born:null,statusRolled:false,...(focus?{focus}:{})};
     result.magic=[{id:metronome.launchMagic,...a,delay:0}];result.metronomeBranch=metronome.branch;continue;
    }
    // Source clone relays share, rather than multiply, the owner's damage
    // budget. They acquire the original live opponent at launch, no extra
    // status rolls, cooldown, focus consumption, drain, or self cost.
    if(move.kind==='damage'&&!sourceSpec(move)?.special&&!effect.statusOnly&&!effect.sleepOnly){
     const relay=ownedClones(m).filter(c=>W.distance(c,b)<=(move.distance||1)&&W.lineOfSight.call(los,c,b)),share=relay.length?attackAmount(m,target,move,focus):0;
     for(const clone of relay)if(share>0){
      const r={role,seq:null,type:'area-phase',accepted:true,reason:'ok',moveIndex:move.index,target:target.member.id,damage:Math.min(target.hp,share),cloneRelay:clone.id,magic:[]};
      const plan=root.BBTKArenaSourceFX?.plan(move,clone,b);if(plan?.magic?.length)r.magic=plan.magic.slice(0,39);
      results.push(r);queueHit(m,target,move,r,r.damage);
     }
    }
    if(effect.kind==='storm-area'){
     const tier=storm?.tier??'standard',art=stormArtSchedule(move,a,tier,digest,m.member.id,move.index,tickMs);
     check(Array.isArray(art)&&art.length<=160,'invalid-storm-art');
     // The full art plan stays ephemeral, never part of a snapshot.
     const artUntil=tickMs+Math.max(400,...art.map(p=>p.delay));
     s.timeline={mode:'storm-area',member:m.member.id,target:target.member.id,index:move.index,tier,born:tickMs,artUntil,acquired:false,acquireOrigin:null,hits:[],...(focus?{focus}:{})};
     result.storm={tier,origin:a,born:tickMs};
    }else if(effect.kind==='recurrent-area'){
     const count=(smokeScreenSpec(move)?smokeCount:spinSpec(move)?spinCount:quakeCount)(digest,m.member.id,move.index,tickMs);
     s.timeline={mode:'recurrent-area',member:m.member.id,target:target.member.id,index:move.index,quakeTier:quake?.tier??'standard',count,pulse:0,at:tickMs,budget:null,statusRolled:false,...(focus?{focus}:{})};
     runTimeline(role);
    }else if(effect.kind==='charged-area'){
     s.timeline={mode:'charged-area',member:m.member.id,target:target.member.id,index:move.index,dir:root.BBTKBalance.facingFor(a,b),at:tickMs+effect.delay,...(focus?{focus}:{})};
     results.push({role,seq:null,type:'area-phase',accepted:true,reason:'area',moveIndex:move.index,target:target.member.id,damage:0,magic:[{id:189,x:a.x,y:a.y,z:0,delay:0}]});
    }else if(effect.kind==='damage'||effect.kind==='area-damage'||effect.kind==='sequence'||effect.kind==='timed-area'){
     const amount=effect.statusOnly?0:attackAmount(m,target,move,focus,effect.jumpKick?{distance:W.distance(a,b)}:{});
     check(Number.isFinite(amount)&&amount>=0,'invalid-skill-arithmetic');
     result.reason=effect.statusOnly||effect.typed||amount?'ok':effect.sleepOnly&&!(target.statuses.sleep?.until>tickMs)?'target-awake':'immune';

     if(effect.selfDestruct){
      result.damage=Math.min(target.hp,amount);queueHit(m,target,move,result,result.damage);
      // Match the original exact caster-name exceptions, even when the
      // opponent is immune. Self cost bypasses type and guard reduction.
      const exceptional=['mew','mewtwo','celebi'].includes(norm(catalog[formKey(m)].name));
      hits.push({target:m,damage:exceptional?100/3:100,selfCost:true});
      result.magic=root.BBTKBalance.sourceAreaCells(move,a,b).filter(p=>tiles[p.y]?.[p.x]==='.'&&W.lineOfSight.call(los,a,p)).map(p=>({id:165,...p,delay:0}));
     }else if(effect.bodySlam){
      slamLandings[role]={member:m.member.id,target:target.member.id,from:{x:a.x,y:a.y},to:slamTo,result,victim:target,amount,point:b,move};
     }else if(effect.liveBlade){
      startBlade(role,m,target,move,false,focus);
     }else if(effect.composite){
       startComposite(role,m,target,move,focus,result,false);
      }else if(effect.rain){
       startRain(role,m,target,move,focus,result);
      }else if(effect.livePhases){
       startLivePhases(role,m,target,move,focus);runTimeline(role);
      }else if(effect.snapshotArea){
       startSnapshot(role,m,target,move,amount,result,false);
      }else if(effect.kind==='timed-area'&&effect.shoot){
      startShoot(role,m,target,move,amount,result,false);
     }else if(effect.kind==='timed-area'){
      const timing=line?{widthTier:line.tier,dir:root.BBTKBalance.facingFor(a,b),born:tickMs,next:0}:effect.pump||effect.powergem?{...(effect.pump?{pump:true}:{powergem:true}),dir:root.BBTKBalance.facingFor(a,b),born:tickMs,next:0}:{pulses:areaPlan.map(p=>({...p,at:tickMs+p.delay}))};
      s.timeline={mode:'fixed-area',member:m.member.id,target:target.member.id,index:move.index,origin:a,amount,hit:false,...timing};
      runTimeline(role);
     }else if(effect.kind==='sequence'){
      // Split the full launch damage in integer milli-HP using the existing
      // source weights, keeping the total identical with no per-hit inflation.
      const count=effect.grapple?grappleCount(move,digest,m.member.id,move.index,tickMs):effect.multi?multiHitCount(digest,m.member.id,move.index,tickMs):effect.hiJump?hiJumpCount(digest,m.member.id,move.index,tickMs):effect.hits.length,phases=effect.grapple?root.BBTKBalance.sourceTargetPlan(move,a,b,count):effect.multi?multiHitEvents(move,a,b,count).filter(p=>p.kind==='hit'):effect.hits.slice(0,count);
      if(effect.hiJump)result.jumpCount=count;
      if(effect.multi)result.multiCount=count;
      if(effect.grapple)result.grappleCount=count;
      const amounts=root.BBTKBalance.splitDamageBudget(Math.round(amount*1000),phases.map(p=>p.weight));
      s.timeline={member:m.member.id,target:target.member.id,index:move.index,range:W.combatMoveRange(move),helper:effect.helper,statusRolled:false,...(effect.grapple?{grapple:true}:{}),...(effect.hiJump?{hiJump:true,born:tickMs}:{}),...(effect.jumpKick?{jumpKick:true,landAt:tickMs+(effect.landDelay??200),landOrigin:{...b}}:{}),hits:effect.typed?typedHits(m,target,move,phases,focus):phases.map((p,i)=>({at:tickMs+p.delay,amount:amounts[i]/1000,...(effect.hiJump?{ordinal:i}:{})}))};
      if(effect.launchFear)effects.push({target,effect:{kind:'helper',statusKind:'fear',ms:5000},result});
      runTimeline(role);
     }else{
      result.damage=Math.min(target.hp,amount);queueHit(m,target,move,result,result.damage,{...(effect.sleepHeal?{drain:{member:m,fraction:effect.sleepHeal,result,fixed:true}}:effect.drain?{drain:{member:m,fraction:effect.drain,result,exact:effect.exactDrain===true}}:{})});
      queueDirectHelper(m,target,move,effect,amount,result,b,a);
     }
    }else if(effect.kind==='area-status'){
     if(!effect.selfCentered||W.lineOfSight.call(los,a,b)&&root.BBTKBalance.sourceAreaCells(move,a,b)?.some(p=>p.x===b.x&&p.y===b.y&&p.z===b.z))effects.push({target,effect:{...effect.status,kind:'helper',statusKind:effect.status.kind,...(roarSpec(move)||effect.selfCentered?{point:b}:{})},result});
    }
    else if(effect.kind==='status'&&effect.helper)effects.push({target,effect:{...effect.helper,kind:'helper',point:b},result});
    else effects.push({target:selfEffect(effect)?m:target,effect,result});
   }
   // Source-owned buffs and reviewed direct attacks use the exact
   // installed XML/Lua rule and canonical passive slot. No generic fallback.
   for(const role of ROLES){
    const s=sides[role],m=active(role,frame),target=active(other(role),frame);
    if(casts[role]||s.timeline||m.hp<=0||target.hp<=0||tickMs<s.castAt||tickMs<s.swapAt)continue;
    const a={x:frame[role].x,y:frame[role].y,z:0},b={x:frame[other(role)].x,y:frame[other(role)].y,z:0};
    if(!W.lineOfSight.call(los,a,b))continue;
    for(const {move:originalMove,rule,effect:baseEffect} of m.passive){
     let move=originalMove,effect=baseEffect;
     if(rule.condition==='sleep'?!sleepTalkReady(m):blocked(m,catalog,tickMs,'act'))continue;
     if(m.member.level<move.lvl||tickMs<(m.recharge[move.index]||0))continue;
     const offensive=!selfEffect(effect);
     if(effect.kind==='heal'&&m.hp>=100)continue;
     if(offensive&&(W.distance(a,b)>W.combatMoveRange(move)||['area-damage','area-status'].includes(effect.kind)&&!root.BBTKBalance.sourceAreaCells(move,a,b)?.some(p=>p.x===b.x&&p.y===b.y&&p.z===b.z)))continue;
     const slamTo=effect.bodySlam&&!blocked(m,catalog,tickMs,'move')?bodySlamLanding(move,arenaRowsWithWalls(tiles,clones),a,b):null;
     if(effect.bodySlam&&!slamTo)continue;
     const line=effect.kind==='timed-area'?root.BBTKBalance.reviewedLineGeometry(move,combatSpecies(m,catalog),geometryMember(m),pokemonSizes):null;
     const timedPlan=effect.kind==='timed-area'?fixedAreaPlan(move,a,b,null,line?.tier):null;
     if(effect.kind==='timed-area'&&!timedPlan?.some(p=>p.kind!=='flash'&&p.x===b.x&&p.y===b.y&&p.z===b.z))continue;
    if(effect.kind==='charged-area'&&!chargedAreaPlan(move,a,b)?.some(p=>p.kind!=='flash'&&p.x===b.x&&p.y===b.y&&p.z===b.z))continue;
     const quake=effect.kind==='recurrent-area'?root.BBTKBalance.quakeGeometry(move,combatSpecies(m,catalog),geometryMember(m),pokemonSizes):null;
     const storm=effect.kind==='storm-area'?root.BBTKBalance.reviewedStormGeometry(move,combatSpecies(m,catalog),geometryMember(m),pokemonSizes):null;
     if(effect.kind==='recurrent-area'&&!recurrentCells(move,a,catalog[formKey(m)].name,null,quake?.tier)?.some(p=>p.x===b.x&&p.y===b.y&&p.z===b.z))continue;
     if(effect.kind==='storm-area'&&!stormCells(move,a,null,storm?.tier)?.some(p=>p.x===b.x&&p.y===b.y&&p.z===b.z))continue;
     if(rule.condition!=='sleep'&&!Object.hasOwn(m.poll,move.index)){m.poll[move.index]=tickMs+rule.interval;continue;}
     if(tickMs<(m.poll[move.index]||0))continue;
     m.poll[move.index]=tickMs+rule.interval;
     const innerChance=Math.min(100,rule.innerChance*(rule.helper==='none'&&buffValue(m,'passiveChance',tickMs)>0?1.5:1));
     if(passiveRoll(digest,m.member.id,move.index,tickMs,0)>rule.chance||passiveRoll(digest,m.member.id,move.index,tickMs,1)>innerChance)continue;
     if((rule.requiresUnprotected||effect.requiresUnprotected)&&buffValue(m,'protect',tickMs)>0)continue;
     if(effect.special==='mimicwall'&&(walls.some(w=>w.owner===m.member.id)||!wallCells(move,a,b,tiles).some(p=>!clones.some(c=>c.hp>0&&c.x===p.x&&c.y===p.y))))continue;
     if(effect.special==='shredder'&&(ownedClones(m).length||!summonCells(a,b,m).length))continue;
     const cd=cooldown(m.member,catalog[m.member.key],catalog,move);check(int(cd,1,120000),'invalid-passive-cooldown');
     m.recharge[move.index]=tickMs+cd;s.castAt=tickMs+450;
     const result={role,seq:null,type:'passive',accepted:true,reason:'ok',moveIndex:move.index,target:offensive?target.member.id:m.member.id};
     const prepared=prepareFocus(m,target,move,effect),focus=prepared.focus;effect=prepared.effect;
    const resolved=resolveSpecial(role,m,target,move,effect,result);move=resolved.move;effect=resolved.effect;
     results.push(result);
     if(effect.kind==='status')effects.push({target,effect,result});
     else if(effect.kind==='area-status')effects.push({target,effect:{...effect.status,kind:'helper',statusKind:effect.status.kind,...(roarSpec(move)?{point:b}:{})},result});
     else if(offensive){
      const amount=attackAmount(m,target,move,focus);
      check(Number.isFinite(amount)&&amount>=0,'invalid-passive-arithmetic');
      result.reason=effect.typed||amount?'ok':'immune';
      if(effect.bodySlam){
       slamLandings[role]={member:m.member.id,target:target.member.id,from:{x:a.x,y:a.y},to:slamTo,result,victim:target,amount,point:b,move};
      }else if(effect.kind==='recurrent-area'){
       const count=(smokeScreenSpec(move)?smokeCount:quakeCount)(digest,m.member.id,move.index,tickMs);
       s.timeline={mode:'recurrent-area',member:m.member.id,target:target.member.id,index:move.index,quakeTier:quake?.tier??'standard',count,pulse:0,at:tickMs,budget:null,statusRolled:false,passive:true,...(focus?{focus}:{})};
       runTimeline(role);
      }else if(effect.kind==='charged-area'){
       result.reason='ok';s.timeline={mode:'charged-area',member:m.member.id,target:target.member.id,index:move.index,dir:root.BBTKBalance.facingFor(a,b),at:tickMs+effect.delay,passive:true,...(focus?{focus}:{})};
       results.push({role,seq:null,type:'area-phase',accepted:true,reason:'area',moveIndex:move.index,target:target.member.id,damage:0,magic:[{id:189,x:a.x,y:a.y,z:0,delay:0}]});
      }else if(effect.kind==='storm-area'){
       const tier=storm?.tier??'standard',art=stormArtSchedule(move,a,tier,digest,m.member.id,move.index,tickMs);
       check(Array.isArray(art)&&art.length<=160,'invalid-passive-storm-art');
       s.timeline={mode:'storm-area',member:m.member.id,target:target.member.id,index:move.index,tier,born:tickMs,artUntil:tickMs+Math.max(400,...art.map(p=>p.delay)),acquired:false,acquireOrigin:null,hits:[],passive:true,...(focus?{focus}:{})};
       result.storm={tier,origin:a,born:tickMs};
      }else if(effect.composite){
       startComposite(role,m,target,move,focus,result,true);
      }else if(effect.livePhases){
       startLivePhases(role,m,target,move,focus,true);runTimeline(role);
      }else if(effect.liveBlade){
       startBlade(role,m,target,move,true,focus);
      }else if(effect.snapshotArea){
       startSnapshot(role,m,target,move,amount,result,true);
      }else if(effect.shoot){
       startShoot(role,m,target,move,amount,result,true);
      }else if(effect.kind==='sequence'){
       const count=effect.multi?multiHitCount(digest,m.member.id,move.index,tickMs):undefined,phases=effect.multi?multiHitEvents(move,a,b,count).filter(p=>p.kind==='hit'):effect.hits,amounts=root.BBTKBalance.splitDamageBudget(Math.round(amount*1000),phases.map(p=>p.weight));
       if(effect.multi)result.multiCount=count;
       s.timeline={member:m.member.id,target:target.member.id,index:move.index,range:W.combatMoveRange(move),helper:effect.helper,statusRolled:false,passive:true,hits:effect.typed?typedHits(m,target,move,phases,focus):phases.map((p,i)=>({at:tickMs+p.delay,amount:amounts[i]/1000}))};
       if(effect.launchFear)effects.push({target,effect:{kind:'helper',statusKind:'fear',ms:5000},result});
       runTimeline(role);
      }else if(timedPlan){
       const timing=line?{widthTier:line.tier,dir:root.BBTKBalance.facingFor(a,b),born:tickMs,next:0}:effect.pump||effect.powergem?{...(effect.pump?{pump:true}:{powergem:true}),dir:root.BBTKBalance.facingFor(a,b),born:tickMs,next:0}:{pulses:timedPlan.map(p=>({...p,at:tickMs+p.delay}))};
       s.timeline={mode:'fixed-area',member:m.member.id,target:target.member.id,index:move.index,origin:a,amount,hit:false,...timing,passive:true};
       runTimeline(role);
      }else{
       result.damage=Math.min(target.hp,amount);queueHit(m,target,move,result,result.damage,{...(effect.sleepHeal?{drain:{member:m,fraction:effect.sleepHeal,result,fixed:true}}:effect.drain?{drain:{member:m,fraction:effect.drain,result,exact:effect.exactDrain===true}}:{})});
       queueDirectHelper(m,target,move,effect,amount,result,b,a);
      }
     }else effects.push({target:m,effect,result});
     break;
    }
   }
   // Both immediate landings use the same pre-hit frame. Resolve the
   // collision batch before either hit, so role order cannot grant priority.
   const slamResults=movement.resolveLandings(slamLandings);
   for(const role of ROLES){
    const q=slamLandings[role];if(!q)continue;
    if(slamResults[role]!=='ok'){q.result.reason=slamResults[role]||'blocked';q.result.damage=0;continue;}
    q.result.landing={...q.to};q.result.damage=Math.min(q.victim.hp,q.amount);
    queueHit(active(role,frame),q.victim,q.move,q.result,q.result.damage);
    q.result.magic=[{id:154,...q.point,delay:0}];
   }
   const reflected=[];
   for(const hit of hits){
    const invisible=!hit.selfCost&&buffValue(hit.target,'invisible',tickMs)>0,immune=!hit.selfCost&&root.BBTKBalance.effectiveness(hit.type,catalog[formKey(hit.target)])===0;
    if(invisible||immune&&!buffValue(hit.attacker,'immuneBreak',tickMs)){
     if(hit.result){hit.result.damage=0;if(invisible)hit.result.reason='target-invisible';else if(hit.damage>0)hit.result.reason='immune';}
     continue;
    }
    if(!hit.selfCost&&hit.attacker&&hit.damage>0){
     const attackerRole=ROLES.find(r=>active(r,frame)===hit.attacker),attacker=attackerRole?{...frame[attackerRole],z:0}:null;
     const decoy=attacker&&ownedClones(hit.target).find(c=>W.distance(c,attacker)<=3&&W.lineOfSight.call(los,c,attacker));
     if(decoy){const before=decoy.hp;decoy.hp=Math.round(clamp(before-hit.damage,0,100)*1000)/1000;decoy.hurtUntil=tickMs+350;if(hit.result){hit.result.cloneIntercepted=decoy.id;hit.result.cloneDamage=Math.round((before-decoy.hp)*1000)/1000;hit.result.damage=0;}continue;}
    }
    const beforeHp=hit.target.hp;hit.target.hp=Math.round(clamp(beforeHp-hit.damage,0,100)*1000)/1000;
    const landed=beforeHp-hit.target.hp;
    if(immune&&landed>0)delete hit.attacker.buffs.immuneBreak;
    if(hit.drain&&landed>0)drains.push({...hit.drain,landed});
    // Reflection uses actual HP lost to an opposing direct impact, not
    // self-cost, DoT or another reflection. Commit the separate batch once.
    const fraction=buffValue(hit.target,'reflect',tickMs),damage=Math.min(8,Math.round(landed*fraction));
    if(!hit.selfCost&&damage>0){const role=ROLES.find(r=>active(r,frame)===hit.target);if(role)reflected.push({role,target:active(other(role),frame),damage});}
   }
   for(const q of reflected){if(buffValue(q.target,'invisible',tickMs)>0)continue;const beforeHp=q.target.hp;q.target.hp=Math.round(clamp(beforeHp-q.damage,0,100)*1000)/1000;const damage=beforeHp-q.target.hp;if(damage>0)results.push({role:q.role,seq:null,type:'reflect',accepted:true,reason:'ok',target:q.target.member.id,damage:Math.round(damage*1000)/1000});}
   for(const {member,fraction,result,landed,exact,fixed}of drains){
    if(member.hp<=0)continue;
    const beforeHp=member.hp;member.hp=Math.round(clamp(beforeHp+(fixed?100*fraction:exact?landed*fraction:Math.max(1,landed*fraction)),0,100)*1000)/1000;
    result.heal=Math.round((member.hp-beforeHp)*1000)/1000;
   }
   // Commit effects only after all hits; neither player gets first-caster
   // priority on a simultaneous tick. Buffs never survive KO or switching.
   // All damage resolves before self healing. No resurrection; Rest's
   // voluntary sleep is committed before hostile status effects.
   for(const {target,effect,result}of effects.filter(x=>x.effect.kind==='heal')){
    if(target.hp<=0){result.reason='target-fainted';continue;}
    const species=catalog[formKey(target)],fraction=effect.primaryTypes?.includes(species.type1)?effect.primaryFraction:effect.fraction,beforeHp=target.hp;
    target.hp=Math.round(clamp(beforeHp+100*fraction,0,100)*1000)/1000;result.heal=Math.round((target.hp-beforeHp)*1000)/1000;
    if(effect.selfSleep){
     const variant=effect.variants[norm(species.name)],ms=(variant?.seconds||effect.selfSleep)*1000;
     target.statuses.sleep={until:tickMs+ms,rest:{born:tickMs,look:variant?.look??null,outfitUntil:tickMs+(variant?.outfitSeconds||0)*1000}};
     target.immuneUntil=Math.max(target.immuneUntil,tickMs+ms+5000);
    }
   }
   for(const {target,effect,result} of effects){
    if(effect.kind==='heal')continue;
    if(target.hp<=0){result.reason='target-fainted';continue;}
    if(effect.kind==='buff'||effect.kind==='cleanse'||effect.kind==='transform')continue;
    if(result.cloneIntercepted)continue;
    if(effect.kind==='wake'){if(!buffValue(target,'invisible',tickMs)&&target.statuses.sleep===effect.sleep)delete target.statuses.sleep;continue;}
    if(effect.kind==='helper'){
     if(!applyStatus(target,catalog,tickMs,effect.statusKind,effect.ms,effect.followOwner?null:effect,active(result.role,frame).member.id))result.reason='status-immune';
     else{
      if(effect.followOwner)target.statuses.silence.followOwner=effect.followOwner;
      if(effect.fx&&effect.point&&['area-phase','cast','passive','impact'].includes(result.type))(result.magic??=[]).push({id:effect.fx,...effect.point,delay:0});
     }
    }
    else if(!applyStatus(target,catalog,tickMs,effect.status,effect.ms,null,active(result.role,frame).member.id))result.reason='status-immune';
    else if(effect.status==='seed'){const p=frame[other(result.role)];(result.magic??=[]).push({id:176,x:p.x,y:p.y,z:0,delay:0});}
   }
   for(const {target,effect,result} of effects.filter(x=>x.effect.kind==='cleanse')){
    if(target.hp<=0){result.reason='target-fainted';continue;}
    for(const status of effect.statuses)delete target.statuses[status];
    delete target.buffs.attack;
   }
   // Newly activated Invisible starts after simultaneous incoming hits and
   // statuses; neither host nor guest gains an ordering advantage.
   const wallProposals=effects.filter(q=>q.effect.special==='mimicwall'&&q.target.hp>0).flatMap(q=>q.effect.wallCells.map(p=>({p,q}))),cloneProposals=effects.filter(q=>q.effect.special==='shredder'&&q.target.hp>0).flatMap(q=>q.effect.cloneCells.map(p=>({p,q}))),proposals=[...wallProposals,...cloneProposals];
   for(const {target,effect,result} of effects.filter(x=>x.effect.kind==='buff')){
    if(target.hp<=0){result.reason='target-fainted';continue;}
    if(effect.special==='mimicwall'){
     const cells=effect.wallCells.filter(p=>proposals.filter(v=>v.p.x===p.x&&v.p.y===p.y).length===1&&tiles[p.y]?.[p.x]==='.');
     for(const p of cells)walls.push({...p,role:result.role,owner:target.member.id,until:tickMs+5000});
     result.wallCount=cells.length;if(!cells.length)result.reason='outside-area';
    }
    if(effect.special==='shredder'){
     const cells=effect.cloneCells.filter(p=>proposals.filter(v=>pointKey(v.p)===pointKey(p)).length===1&&legalClone(p));
     for(const [i,p]of cells.entries())clones.push({...p,id:target.member.id+':clone:'+tickMs+':'+i,role:result.role,owner:target.member.id,key:formKey(target),hp:target.hp,until:tickMs+12000,next:tickMs+1000,dir:root.BBTKBalance.facingFor(frame[result.role],frame[other(result.role)])});
     result.cloneCount=cells.length;result.magic=[{id:128,x:frame[result.role].x,y:frame[result.role].y,z:0,delay:0},...cells.map(p=>({id:128,...p,delay:0}))];if(!cells.length)result.reason='outside-area';
    }
    for(const [k,value]of Object.entries(effect.values))target.buffs[k]={value,until:tickMs+effect.ms};
    if(effect.look)target.buffs.sourcePose={value:effect.look.id,until:effect.look.persistent?Number.MAX_SAFE_INTEGER:tickMs+effect.look.ms,born:tickMs};
   }
   // Transform commits after simultaneous damage/status/buff resolution.
   // HP, level, member identity, nature and statuses never come from the
   // opponent. Copied-form cooldown banks remain local to this duel.
   for(const {target,effect,result}of effects.filter(x=>x.effect.kind==='transform')){
    if(target.hp<=0||effect.enemy.hp<=0||target.form){result.reason='target-fainted';continue;}
    const kit=compileKit(catalog[effect.key]),form={key:effect.key,percent:transformPercent(target.member)};
    if(!target.formBanks.has(effect.key))target.formBanks.set(effect.key,{});
    target.form=form;target.moves=kit.moves;target.passive=kit.passive;target.recharge=target.formBanks.get(effect.key);target.poll={};target.buffs={};
    result.transform=copy(form);result.magic=[{id:199,...effect.point,delay:0}];
   }
   walls=walls.filter(w=>active(w.role,frame).hp>0);clones=clones.filter(c=>c.hp>0&&active(c.role,frame).hp>0);tiles=arenaRowsWithWalls(arena.rows,walls);
    // Movement resolves after both sides' simultaneous hits/statuses.
   // A new KO or movement-blocking status cancels the delayed landing.
   for(const role of ROLES){
    const q=landings[role];if(!q)continue;
    const m=active(role,frame),target=active(other(role),frame);
    if(m.hp<=0||target.hp<=0||blocked(m,catalog,tickMs,'move')){q.result.reason='cancelled';delete landings[role];}
   }
   const landingResults=movement.resolveLandings(landings);
   for(const role of ROLES){const q=landings[role];if(!q)continue;q.result.reason=landingResults[role]||'blocked';q.result.accepted=q.result.reason==='ok';if(q.result.accepted)q.result.landing={...q.to};}
   // One deterministic source-style 33% cardinal misstep poll per second.
   // It cannot displace a switched/fainted member, walk into a wall or
   // consume an input sequence. Both peers derive the same proposals.
   const post=movement.snapshot(),missteps={};
   for(const role of ROLES){
    const m=active(role,post),enemy=active(other(role),post),c=m.statuses.confusion;
    if(!c||c.motionAt>tickMs||c.until<=tickMs||m.hp<=0||enemy.hp<=0||blocked(m,catalog,tickMs,'move'))continue;
    c.motionAt=tickMs+1000;
    if(c.sourceMember!==enemy.member.id||W.distance(post[role],post[other(role)])>5||post[role].nextAt>tickMs||landings[role]||slamLandings[role]||queued[role]?.result.accepted||counterRandom(digest,m.member.id,-1,tickMs,7000)>=.33)continue;
    const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][Math.floor(counterRandom(digest,m.member.id,-1,tickMs,7001)*4)];
    missteps[role]={member:m.member.id,dx,dy};
   }
   for(const [role,reason]of Object.entries(movement.resolveStatusSteps(missteps)))if(reason==='ok')results.push({role,seq:null,type:'confusion-step',accepted:true,reason:'ok',target:active(role,post).member.id,damage:0});
   for(const [role,s]of Object.entries(sides))for(const m of s.team)if(m.hp<=0){revertForm(m);m.buffs={};m.statuses={};for(const foe of sides[other(role)].team)if(foe.statuses.silence?.followOwner===m.member.id)delete foe.statuses.silence;}
   for(const role of ROLES)if(sides[role].timeline&&(active(role,frame).hp<=0||active(other(role),frame).hp<=0||sides[role].timeline.target!==active(other(role),frame).member.id))sides[role].timeline=null;
   const alive=role=>sides[role].team.some(m=>m.hp>0);
   if(!alive('host')||!alive('guest')){walls=[];clones=[];outcome=alive('host')?'host':alive('guest')?'guest':'draw';for(const s of Object.values(sides)){s.timeline=null;s.pending=null;for(const m of s.team)revertForm(m);}}
   return results;
  }
  function close(){closed=true;walls=[];clones=[];movement.close();for(const s of Object.values(sides)){s.pending=null;s.timeline=null;for(const m of s.team){revertForm(m);m.formBanks.clear();}}}
  return Object.freeze({submit,advance,snapshot,close});
 }
 const api={reviewed,buffSpec,healSpec,statusSpec,extraEffect,bodySlamSpec,bodySlamLanding,hiJumpSpec,hiJumpCount,jumpKickSpec,jumpKickPower,jumpKickLook,extremeSpeedSpec,bonemerangSpec,multiHitSpec,multiHitCount,multiHitEvents,grappleSpec,grappleCount,magnetBombSpec,venoshockSpec,sourceBeamSpec,sourceImpactHelperSpec,sourceConfusionAreaSpec,iceFangSpec,gigaDrainSpec,focusPunchSpec,darkWheelSpec,electricStormSpec,poisonGasSpec,takeDownSpec,basicTargetSpec,priorityAreaSpec,parsedPrioritySpec,leechSeedSpec,stompSpec,meanLookSpec,furyCutterSpec,selfDestructionSpec,stringShotSpec,lickSpec,chopSpikeSpec,wavePunchSpec,airSlashSpec,pluckSludgeSparkSpec,roarSpec,slamThunderSpec,nativeBeamSpec,smokeScreenSpec,smokeCount,batchDirectSpec,batchAreaSpec,specialCombatSpec,mimicWallSpec,shredderSpec,teamSliceSpec,transformSpec,isDittoSpecies,transformTarget,transformPercent,wallCells,arenaRowsWithWalls,triAttackSpec,snapshotAreaSpec,snapshotArtSchedule,compositeSpec,compositeSchedule,rainDanceSpec,rainArtSchedule,livePhaseSpec,crusherStompSpec,remainingAreaSpec,supportUtilitySpec,sleepCombatSpec,voltTackleSpec,sourceBombSpec,reviewedShootPassive,reviewedStatusPassive,reviewedSequencePassive,twisterSpec,twisterShots,fireAreaSpec,statusLineSpec,flyingSweepSpec,xScissorSpec,shootSpec,shootSchedule,sandAttackSpec,fixedAreaSpec,fixedAreaPlan,chargedAreaSpec,chargedAreaPlan,quakeSpec,quakeCells,quakeCount,spinSpec,spinLook,spinCount,recurrentCells,stormSpec,stormCells,stormArtSchedule,passiveRoll,metronomeSpec,metronomeSelection,metronomeSchedule,cooldown,directAmount,reviewedPassivePlan,describeCombatKit,createSkillDuel};root.BBTKLANDirectCombat=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
