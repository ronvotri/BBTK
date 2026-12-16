'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','owned-passives','lan-duel-movement','lan-direct-combat','offline-trainer','arena-source-fx'])require('../src/'+f+'.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile;
const species=(id,key,name,move,type='fire')=>({id,key,name,type1:type,type2:'none',hp:100,atk:70,def:100,spatk:70,spdef:100,speed:60,moves:[{move,type:'fire',lvl:1,distance:4,cd:55,target:false,originalRule:{sourcePower:[10],mechanics:move==='Flame Wheel'?['doFireArea']:[]}}]});
const catalog={growlithe:species(58,'growlithe','Growlithe','Flame Wheel'),kick:species(257,'kick','Kick','Blaze Kick'),normal:species(19,'normal','Normal','Blaze Kick','normal'),fire:species(77,'fire','Fire','Blaze Kick')};
catalog.blast=species(59,'blast','Blast','Fire Blast');catalog.blast.moves[0].mechanics=['doFireArea'];catalog.pulse=species(9,'pulse','Pulse','Water Pulse','water');catalog.pulse.moves[0].type='water';catalog.pulse.moves[0].originalRule.mechanics=['doConfusionArea'];
catalog.wing=species(6,'wing','Wing','Wing Attack','flying');catalog.wing.moves[0].type='flying';catalog.gust=species(12,'gust','Gust','Gust','flying');catalog.gust.moves[0].type='flying';
const wheel=profile(catalog.growlithe).active[0],kick=profile(catalog.kick).active[0],origin={x:5,y:5,z:0};
for(const m of [wheel,kick])a.equal(B.moveDamageClass(m).effective,'physical');
a.deepEqual(C.fireAreaSpec(wheel).cellHelper,{statusKind:'burn',ms:15000,fx:145});a(C.fireAreaSpec(kick));a.equal(C.fireAreaSpec({...kick,type:'fighting'}),null);
const order=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
for(const dir of [0,1,2,3]){
 const o={...origin,dir},ring=C.fixedAreaPlan(wheel,o,null),area=C.fixedAreaPlan(kick,o,null);
 a.deepEqual(ring,B.sourceTimedPlan(wheel,o));a.equal(ring.length,8);a(ring.every((v,i)=>v.x===o.x+order[i][0]&&v.y===o.y+order[i][1]&&v.delay===100*i&&v.effect===164));
 a.deepEqual(area,B.sourceTimedPlan(kick,o));a.equal(area.filter(v=>v.kind!=='flash').length,5);a(area.filter(v=>v.kind!=='flash').every(v=>v.delay===200&&v.effect===164));a.equal(area.filter(v=>v.kind==='flash'&&v.delay===0&&v.effect===151).length,1);
}
const match=(h,g,p=profile)=>{const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:p(catalog[key]).active.map(m=>m.index),passiveMoves:p(catalog[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host',h),guest:side('guest',g)};};
const grid={rows:Array(12).fill('.'.repeat(12)),host:{x:origin.x,y:origin.y},guest:{x:6,y:5}};
function send(e,role,type,args){const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');}
for(const [h,g,dy,hitAt,burn]of [['growlithe','normal',1,150,true],['growlithe','fire',0,50,false],['kick','normal',0,250,false]]){
 const mt=match(h,g),arena={...grid,guest:{x:6,y:5+dy}},make=()=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make();for(const q of [e,peer])send(q,'host','cast',{slot:0});
 let total=0,hitTimes=[],burnFX=0,fireFX=0,kickFX=0;
 for(let i=0;i<22;i++){const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);for(const x of r.filter(v=>v.role==='host'&&v.type==='area-phase')){if(x.damage>0){total+=x.damage;hitTimes.push(f.clockMs);}burnFX+=x.magic.filter(v=>v.id===145).length;fireFX+=x.magic.filter(v=>v.id===164).length;kickFX+=x.magic.filter(v=>v.id===151).length;}}
 a.equal(total,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,profile(catalog[h]).active[0]));a.deepEqual(hitTimes,[hitAt]);a.equal(burnFX,burn?1:0);a.equal(fireFX,h==='kick'?5:8);a.equal(kickFX,h==='kick'?1:0);a.equal(e.snapshot().guest.team[0].statuses.burn?.until,burn?hitAt+15000:undefined);
}
const passiveProfile=s=>({active:[],passive:profile(s).active.map(m=>({...m,passive:true})),reserve:[]}),rule={condition:'awake',dispatch:'timed',helper:'fire',chance:100,interval:2000,innerChance:100,sha256:'d7d6eb98197655886d43739c758b38666c710aef25236127fa1afd041c39ac21'},rules={schema:1,rules:{growlithe:{flamewheel:rule}}};
a.equal(C.reviewedPassivePlan(catalog.growlithe,passiveProfile(catalog.growlithe).passive,rules).length,1);
a.equal(C.reviewedPassivePlan(catalog.growlithe,passiveProfile(catalog.growlithe).passive,{schema:1,rules:{growlithe:{flamewheel:{...rule,sha256:'unreviewed'}}}}).length,0);
const pm=match('growlithe','normal',passiveProfile),pe=C.createSkillDuel({match:pm,arena:grid,catalog,profile:passiveProfile,sourceOwnedPassives:rules});let procs=0,phases=0;
for(let i=0;i<60;i++)for(const r of pe.advance())if(r.role==='host'){if(r.type==='passive'&&r.accepted)procs++;if(r.type==='area-phase')phases++;}
a.equal(procs,1);a.equal(phases,8);a.equal(pe.snapshot().guest.team[0].statuses.burn.until,17050);
for(const [key,kind,ms,fx,cells,frames,hash]of [['blast','burn',15000,145,18,6,'498f7d8eab6eddf41e80719aa8191e5b56ca06a9fb58cf32ac214766a85a8eb9'],['pulse','confusion',3000,149,7,7,'7dd8679cd47a2785844a5e42ca8ef7709c34b77d8537a2209041072e88cc7a6c']]){
 const move=profile(catalog[key]).active[0],effect=C.statusLineSpec(move);a(effect,JSON.stringify(B.sourceSpec(move)));a.equal(B.moveDamageClass(move).effective,'special');a.equal(C.statusLineSpec({...move,_sourceSpec:{...B.sourceSpec(move),invented:true}}),null);
 for(const dir of [0,1,2,3]){
  const o={...origin,dir},plan=C.fixedAreaPlan(move,o,null);a.deepEqual(plan,B.sourceTimedPlan(move,o));a.equal(plan.filter(p=>p.kind!=='flash').length,cells);a.equal(new Set(plan.filter(p=>p.kind!=='flash').map(p=>p.delay)).size,frames);
 }
 const outcomes=new Set(),arena={...grid,guest:{x:7,y:5}};
 for(let n=0;n<(key==='blast'?1:40);n++){
  const mt={...match(key,'normal'),digest:n.toString(16).padStart(64,'0')},make=()=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make();for(const v of [e,peer])send(v,'host','cast',{slot:0});
  let total=0,hits=0,helper=0,first=0;
  for(let t=0;t<28;t++){
   const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);
   for(const x of r.filter(x=>x.role==='host'&&x.type==='area-phase')){if(x.damage>0){hits++;total+=x.damage;first=f.clockMs;}helper+=x.magic.filter(p=>p.id===fx).length;}
  }
  a.equal(hits,1);a.equal(first,250);a.equal(total,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move));a.equal(e.snapshot().host.timeline,null);a.equal(helper,Number(!!e.snapshot().guest.team[0].statuses[kind]));if(helper)a.equal(e.snapshot().guest.team[0].statuses[kind].until,250+ms);outcomes.add(!!helper);e.close();peer.close();
 }
 a.deepEqual([...outcomes].sort(),key==='blast'?[true]:[false,true]);
 const passiveName=BBTKCombat.norm(move.move),rule={condition:'awake',dispatch:'timed',helper:move.type,chance:100,interval:2000,innerChance:100,sha256:hash},source={schema:1,rules:{[key]:{[passiveName]:rule}}};
 a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,source).length,1);a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[passiveName]:{...rule,sha256:'unreviewed'}}}}).length,0);
 const mt=match(key,'normal',passiveProfile),pe=C.createSkillDuel({match:mt,arena,catalog,profile:passiveProfile,sourceOwnedPassives:source});let procs=0,damage=0;
 for(let n=0;n<68;n++)for(const x of pe.advance())if(x.role==='host'){if(x.type==='passive'&&x.accepted)procs++;if(x.type==='area-phase')damage+=x.damage;}
 a.equal(procs,1);a.equal(damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move));pe.close();
}
console.log('PASS STATUS_LINE_SWEEPS exact 18/7 cells, 200ms, single damage budget, burn/confusion rolls, passive hash and replay');
for(const [key,cls,cells,hash]of [['wing','physical',3,'21ef606ba9beba60eeabd5a6dd114480cfb52a1d53d4f2f9c89d5048324dc6f6'],['gust','special',7,'adfbfce53fb06d0cce5982ba59871f74245f46c47c61a8d00ecee3a39a7c1608']]){
 const m=profile(catalog[key]).active[0];a(C.flyingSweepSpec(m));a.equal(B.moveDamageClass(m).effective,cls);
 for(const dir of [0,1,2,3]){const o={...origin,dir},plan=C.fixedAreaPlan(m,o,null);a.deepEqual(plan,B.sourceTimedPlan(m,o));a.equal(plan.filter(p=>p.kind!=='flash').length,cells);if(key==='wing')a.equal(plan.filter(p=>p.kind==='flash'&&p.effect===91+dir).length,1);else a.deepEqual(plan.filter(p=>p.effect===171).map(p=>p.delay),[0,400,800,1200]);}
 const mt=match(key,'normal'),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make();for(const v of [e,peer])send(v,'host','cast',{slot:0});let total=0,hits=0;
 for(let i=0;i<26;i++){const r=e.advance(),rr=peer.advance();a.deepEqual(r,rr);a.deepEqual(e.snapshot(),peer.snapshot());for(const q of r.filter(q=>q.role==='host'&&q.type==='area-phase')){total+=q.damage;hits+=Number(q.damage>0);}}
 a.equal(hits,1);a.equal(total,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));a.equal(e.snapshot().host.timeline,null);e.close();peer.close();
 const n=BBTKCombat.norm(m.move),rule={condition:'awake',dispatch:'timed',helper:'flying',chance:100,interval:2000,innerChance:100,sha256:hash},source={schema:1,rules:{[key]:{[n]:rule}}};
 a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,source).length,1);
 a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[n]:{...rule,sha256:'invalid'}}}}).length,0);
 const pm=match(key,'normal',passiveProfile),pe=C.createSkillDuel({match:pm,arena:grid,catalog,profile:passiveProfile,sourceOwnedPassives:source});let procs=0,damage=0;for(let i=0;i<68;i++)for(const r of pe.advance())if(r.role==='host'){if(r.type==='passive'&&r.accepted)procs++;if(r.type==='area-phase')damage+=r.damage;}a.equal(procs,1);a.equal(damage,C.directAmount(pm.host.team[0],pm.guest.team[0],catalog,m));pe.close();
}
console.log('PASS FLYING_SWEEPS source Wing Attack 3 cells, Gust 7 cells, directional art, single budget, pinned passive replay');
console.log('PASS FIRE_AREA exact ring and directional source masks, 100/200ms, one damage, burn, fire immunity, reviewed passive, bounded replay');

 // Build 33: exact source-backed Bulldoze and Horn Drill, not canonical OHKO/slow.
{
 const fs=require('node:fs'),zlib=require('node:zlib');
 const content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync('assets/content.json.gz.b64','utf8'),'base64')));
 BBTKContent.compileSourceVisuals(content);
 catalog.bulldozer=species(111,'bulldozer','Bulldozer','Bulldoze','ground');
 catalog.bulldozer.moves[0].type='ground';
 catalog.driller=species(112,'driller','Driller','Horn Drill','normal');
 Object.assign(catalog.driller.moves[0],{type:'normal',target:true,originalRule:content.moves['horn drill']});
 a(catalog.driller.moves[0].originalRule,'Installed Horn Drill source');
 const bulldoze=profile(catalog.bulldozer).active[0],horn=profile(catalog.driller).active[0];
 a.equal(B.moveDamageClass(bulldoze).effective,'physical');
 a.equal(B.moveDamageClass(horn).effective,'physical');
 a(B.priorityParsedSpec(horn)?.parsedTarget);
 a.deepEqual(B.sourceSpec(horn).projectiles,[{id:26,from:'caster',to:'target'}]);
 a.equal(B.priorityParsedSpec({...horn,_sourceSpec:{...B.sourceSpec(horn),projectileReviewed:false}}),null);
 for(const dir of [0,1,2,3]){
  const o={...origin,dir},p=C.fixedAreaPlan(bulldoze,o,null);
  a.deepEqual(p,B.sourceTimedPlan(bulldoze,o));
  a.equal(p.filter(v=>v.kind!=='flash').length,18);
  const flashes=p.filter(v=>v.kind==='flash');
  a.equal(flashes.length,6);a(flashes.every((v,i)=>v.effect===45+dir&&v.delay===250*i));
 }
 for(const [key,m,dispatch,helper,hash] of [['bulldozer',bulldoze,'timed','ground','de7dd12ff5876ca43dafcfa9543537c43991af8de80de302c609387b48aba455'],['driller',horn,'direct','normal','4ac606bfd1a286a7393f1dbf3cddbd3ee22d92ad5893846f88a40f255804afae']]){
  const n=BBTKCombat.norm(m.move),rule={condition:'awake',dispatch,helper,chance:100,interval:2000,innerChance:100,sha256:hash},source={schema:1,rules:{[key]:{[n]:rule}}};
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,source).length,1);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[n]:{...rule,sha256:'unreviewed'}}}}).length,0);
  const mt=match(key,'normal'),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make();
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  let total=0,hits=0;
  for(let i=0;i<30;i++){
   const r=e.advance(),rr=peer.advance();a.deepEqual(r,rr);a.deepEqual(e.snapshot(),peer.snapshot());
   for(const q of r.filter(q=>q.role==='host'&&q.type===(dispatch==='timed'?'area-phase':'cast'))){total+=q.damage;hits+=Number(q.damage>0);}
  }
  a.equal(hits,1);a.equal(total,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));
  a.equal(e.snapshot().host.timeline,null);e.close();peer.close();
 }
 console.log('PASS HORN_DRILL_BULLDOZE source projectile, physical class, six directional waves, one damage budget, pinned passives and replay');
}

 // Exact live-facing Fury Cutter and pure Mean Look. Verify archived source
 // hashes independently of the runtime adapters.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto');
 const manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8'));
 const bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
 a.equal(sha(bytes),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const lookHash='29b2956e778655d14d5b4c99b84e8048c727304f39fb73ab711862f5aa23ad5d',bladeHash='8f098a15be6e6d435913411fe4639eb573c862e43256bc6fdcd58956181165a6';
 a.equal(archive.files['spells/scripts/Normal/mean look.lua'].sha256,lookHash);
 a.equal(archive.files['spells/scripts/Bug/fury cutter.lua'].sha256,bladeHash);
 a(archive.files['spells/scripts/Normal/mean look.lua'].source.includes("doScareArea(cid, getThingPos(cid), area_3x3, 'fear', 7)"));
 a(/addEvent\(doDamage, 100, cid\)[\s\S]*addEvent\(doDamage, 400, cid\)/.test(archive.files['spells/scripts/Bug/fury cutter.lua'].source));
 catalog.looker=species(92,'looker','Looker','Mean Look','normal');
 Object.assign(catalog.looker.moves[0],{type:'normal',originalRule:{sourcePower:[],mechanics:['doScareArea']}});
 catalog.blade=species(123,'blade','Blade','Fury Cutter','bug');
 Object.assign(catalog.blade.moves[0],{type:'bug',originalRule:{sourcePower:[5,5],mechanics:[]}});
 const look=profile(catalog.looker).active[0],blade=profile(catalog.blade).active[0];
 a.deepEqual(C.meanLookSpec(look),{kind:'area-status',status:{kind:'fear',ms:7000,fx:129}});
 a.equal(C.meanLookSpec({...look,_sourceSpec:{...B.sourceSpec(look),sourceStatusSeconds:3}}),null);
 a.equal(B.moveDamageClass(blade).effective,'physical');a(C.furyCutterSpec(blade)?.liveBlade);
 a.equal(C.furyCutterSpec({...blade,_sourceSpec:{timed:{...B.sourceSpec(blade).timed,liveDir:false}}}),null);
 for(const dir of [0,1,2,3]){
  const o={...origin,dir},p=C.fixedAreaPlan(blade,o,null);a.deepEqual(p,B.sourceTimedPlan(blade,o));
  for(const delay of [100,400]){a.equal(p.filter(x=>x.delay===delay&&x.kind!=='flash').length,3);a.equal(p.filter(x=>x.delay===delay&&x.kind==='flash'&&x.effect===91+dir).length,1);}
 }
 const lm=match('looker','normal'),makeLook=()=>C.createSkillDuel({match:lm,arena:grid,catalog,profile}),le=makeLook(),lp=makeLook();
 for(const q of [le,lp])send(q,'host','cast',{slot:0});
 const lr=le.advance();a.deepEqual(lr,lp.advance());a.deepEqual(le.snapshot(),lp.snapshot());a.equal(le.snapshot().guest.hp,100);
 a.equal(le.snapshot().guest.team[0].statuses.fear.until,7050);
 const support=BBTKArenaSourceFX.createSupportFX();a.deepEqual(support.update(le.snapshot(),lr,()=>look).magic,[{id:129,x:6,y:5,z:0,delay:0}]);
 send(le,'guest','move',{dx:1,dy:0});a.equal(le.advance().find(r=>r.type==='move').reason,'status-blocked');
 le.close();lp.close();
 const bm=match('blade','normal'),make=()=>C.createSkillDuel({match:bm,arena:grid,catalog,profile}),be=make(),bp=make();
 for(const q of [be,bp])send(q,'host','cast',{slot:0});
 let phases=[];
 for(let i=0;i<10;i++){const r=be.advance(),rr=bp.advance();a.deepEqual(r,rr);a.deepEqual(be.snapshot(),bp.snapshot());for(const x of r.filter(x=>x.type==='area-phase'))phases.push({at:be.snapshot().clockMs,...x});}
 const full=C.directAmount(bm.host.team[0],bm.guest.team[0],catalog,blade),shares=B.splitDamageBudget(Math.round(full*1000),[1,1]).map(x=>x/1000);
 a.deepEqual(phases.map(x=>x.at),[150,450]);a.deepEqual(phases.map(x=>x.damage),shares);
 a(phases.every(x=>x.magic.length===1&&x.magic[0].id===92));a.equal(be.snapshot().host.timeline,null);be.close();bp.close();
 const turn=make();send(turn,'host','cast',{slot:0});turn.advance();turn.advance();turn.advance();
 send(turn,'host','move',{dx:0,dy:1});a(turn.advance().some(x=>x.type==='move'&&x.accepted));let second;
 for(let i=0;i<5;i++)second=turn.advance().find(x=>x.type==='area-phase')||second;
 a.equal(second?.damage,0);a.deepEqual(second?.magic,[{id:93,x:6,y:8,z:0,delay:0}]);a.equal(turn.snapshot().host.timeline,null);turn.close();
 const swap=make();send(swap,'host','cast',{slot:0});swap.advance();send(swap,'guest','switch',{slot:1});a(swap.advance().some(x=>x.type==='switch'&&x.accepted));for(let i=0;i<9;i++)a(!swap.advance().some(x=>x.type==='area-phase'));a.equal(swap.snapshot().guest.hp,100);swap.close();
 for(const [key,m,dispatch,helper,hash]of [['looker',look,'status','normal',lookHash],['blade',blade,'timed','bug',bladeHash]]){
  const n=BBTKCombat.norm(m.move),rule={condition:'awake',dispatch,helper,chance:100,interval:2000,innerChance:100,sha256:hash},source={schema:1,rules:{[key]:{[n]:rule}}};
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,source).length,1);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[n]:{...rule,sha256:'invalid'}}}}).length,0);
  const mt=match(key,'normal',passiveProfile),pe=C.createSkillDuel({match:mt,arena:grid,catalog,profile:passiveProfile,sourceOwnedPassives:source});
  let procs=0,damage=0;for(let i=0;i<55;i++)for(const x of pe.advance())if(x.role==='host'){if(x.type==='passive'&&x.accepted)procs++;if(x.type==='area-phase')damage+=x.damage;}
  a.equal(procs,1);if(key==='looker'){a.equal(pe.snapshot().guest.hp,100);a.equal(pe.snapshot().guest.team[0].statuses.fear.until,9050);}else a.equal(Math.round(damage*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));pe.close();
 }
 console.log('PASS MEAN_LOOK_FURY_CUTTER source hashes, seven second pure fear, live facing, two bounded impacts, evade, swap, passive gates and replay');
}

 // Build 33: source Stone Edge, Flame Burst, Focus Blast. Keep native
 // launch, hit and helper art separate, and pin automatic casts to Lua.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8'));
 const bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const stoneHash='d79c00184dbec2db5cd70839bb9a0dce3d7adabae08cefb9599b3c6dd749744b',flameHash='2d52f8bff31a3f9bc51b853fda52de33ff478c4e5481a79d67939ce272be18d8',focusHash='40a6672ad857299a77bc42ecb4f50557fd3277b30676435427882f759e16fd2b';
 for(const [path,hash] of [['Rock/stone edge.lua',stoneHash],['Fire/flame burst.lua',flameHash],['Fight/focus blast.lua',focusHash]])a.equal(archive.files['spells/scripts/'+path].sha256,hash);
 const content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync('assets/content.json.gz.b64','utf8'),'base64')));BBTKContent.compileSourceVisuals(content);
 catalog.stone=species(75,'stone','Stone','Stone Edge','rock');
 Object.assign(catalog.stone.moves[0],{type:'rock',target:true,originalRule:content.moves['stone edge']});
 catalog.burst=species(126,'burst','Burst','Flame Burst');
 Object.assign(catalog.burst.moves[0],{type:'fire',originalRule:{sourcePower:[8,12],mechanics:['doFireArea']}});
 catalog.focus=species(68,'focus','Focus','Focus Blast','fighting');
 Object.assign(catalog.focus.moves[0],{type:'fighting',originalRule:{sourcePower:[17],mechanics:[]}});
 const stone=profile(catalog.stone).active[0],burst=profile(catalog.burst).active[0],focus=profile(catalog.focus).active[0];
 a.equal(B.moveDamageClass(stone).effective,'physical');a.equal(B.moveDamageClass(burst).effective,'special');a.equal(B.moveDamageClass(focus).effective,'special');
 a.deepEqual(B.sourceSpec(stone).projectiles,[{id:36,from:'caster',to:'target'}]);
 a.deepEqual(BBTKArenaSourceFX.plan(stone,origin,{x:6,y:5,z:0}).magic,[{id:186,x:6,y:5,z:0,delay:0}]);
 a.deepEqual(C.shootSpec(burst).launchHelper,{statusKind:'burn',ms:10000,fx:145});
 a.equal(C.shootSpec({...burst,_sourceSpec:{...B.sourceSpec(burst),helperGeometry:{...B.sourceSpec(burst).helperGeometry,when:'pulse'}}}),null);
 for(const dir of [0,1,2,3]){
  const o={...origin,dir},p=C.fixedAreaPlan(focus,o,null),q=C.fixedAreaPlan(burst,o,null);
  a.deepEqual(p,B.sourceTimedPlan(focus,o));a.equal(p.filter(x=>x.kind!=='flash').length,21);a.deepEqual(p.filter(x=>x.kind==='flash').map(x=>[x.delay,x.effect]),[[150,200],[450,200],[750,200]]);
  a.deepEqual(q,B.sourceTimedPlan(burst,o));a.equal(q.length,16);
  a.deepEqual(C.shootSchedule(burst,o,dir,'a'.repeat(64),'host:0',0,50),C.shootSchedule(burst,o,dir,'a'.repeat(64),'host:0',0,50));
 }
 for(const [key,move,dispatch,helper,hash] of [['stone',stone,'direct','rock',stoneHash],['burst',burst,'timed','fire',flameHash],['focus',focus,'timed','fighting',focusHash]]){
  const n=BBTKCombat.norm(move.move),rule={condition:'awake',dispatch,helper,chance:100,interval:2000,innerChance:100,sha256:hash},source={schema:1,rules:{[key]:{[n]:rule}}};
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,source).length,1);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[n]:{...rule,sha256:'invalid'}}}}).length,0);
  const mt=match(key,'normal'),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make();
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  let total=0,fx=0;
  for(let i=0;i<20;i++){
   const r=e.advance(),rr=peer.advance();a.deepEqual(r,rr);a.deepEqual(e.snapshot(),peer.snapshot());a(JSON.stringify({frame:e.snapshot(),results:r}).length<8192);
   if(key==='burst'&&i===0){a.equal(e.snapshot().guest.team[0].statuses.burn.until,10050);a(r.some(x=>x.type==='cast'&&x.magic?.some(y=>y.id===145)));}
   for(const x of r.filter(x=>x.role==='host'&&['cast','area-phase'].includes(x.type))){total+=x.damage||0;fx+=Number(x.magic?.some(y=>y.id===200)||false);}
  }
  a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move));if(key==='focus')a.equal(fx,3);
  a.equal(e.snapshot().host.timeline,null);e.close();peer.close();
 }
 const imm=C.createSkillDuel({match:match('burst','fire'),arena:grid,catalog,profile});send(imm,'host','cast',{slot:0});const res=imm.advance();a.equal(imm.snapshot().guest.team[0].statuses.burn,undefined);a(!res.some(x=>x.magic?.some(y=>y.id===145)));a(imm.snapshot().host.timeline);imm.close();
 console.log('PASS STONE_EDGE_FLAME_BURST_FOCUS_BLAST source projectile, special and physical classes, launch burn, exact masks, one damage budget, passive hashes and replay');
}

 // Manual-only source Selfdestruction and String Shot: pure HP cost vs
 // movement slow, including simultaneous KO and immunity.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8'));
 const bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const bombHash='fe890786e2f511dca3f131067b3d47dd7b299e2ef7869dbacef4edc7b8266e73',stringHash='de41d2f4080e609a43b42d35ad5b702e930d390e18a2de36d5f52e00e25ab123';
 const bombSource=archive.files['spells/scripts/Normal/selfdestruction.lua'],stringSource=archive.files['spells/scripts/Bug/string shot.lua'];
 a.equal(bombSource.sha256,bombHash);a.equal(stringSource.sha256,stringHash);
 a(bombSource.source.includes("{'Mew', 'Mewtwo', 'Celebi'}")&&bombSource.source.includes('-getCreatureMaxHealth(cid)/3'));
 a(stringSource.source.includes("doSlow(target, 10, 'string')")&&!/doDamageElement/.test(stringSource.source));
 for(const [key,name]of [['bomb','Voltorb'],['mew','Mew'],['mewtwo','Mewtwo'],['celebi','Celebi'],['shinybomb','Shiny Voltorb']]){
  catalog[key]=species(100,key,name,'Selfdestruction','normal');Object.assign(catalog[key].moves[0],{type:'normal',originalRule:{sourcePower:[30],mechanics:[]}});
 }
 catalog.ghost=species(92,'ghost','Ghost','Quick Attack','ghost');catalog.ghost.moves[0].type='normal';
 catalog.string=species(10,'string','String','String Shot','bug');Object.assign(catalog.string.moves[0],{type:'bug',target:true,originalRule:{sourcePower:[],mechanics:['doSlow']}});
 const bomb=profile(catalog.bomb).active[0],string=profile(catalog.string).active[0];
 a(bomb.manualOnly&&C.selfDestructionSpec(bomb));a.equal(B.moveDamageClass(bomb).effective,'physical');a.equal(C.selfDestructionSpec({...bomb,manualOnly:false}),null);
 a.equal(B.sourceAreaCells(bomb,origin,{x:6,y:5,z:0}).length,36);
 a.deepEqual(C.stringShotSpec(string),{kind:'slow',ms:10000,helper:{statusKind:'slow',ms:10000,fx:141,element:'string',speedFactor:.5}});
 a.equal(C.stringShotSpec({...string,_sourceSpec:{...B.sourceSpec(string),sourceStatusSeconds:3}}),null);
 const stringFX=BBTKArenaSourceFX.plan(string,origin,{x:6,y:5,z:0});a.equal(stringFX.projectiles[0].id,24);
 const sm=match('string','normal'),makeString=()=>C.createSkillDuel({match:sm,arena:grid,catalog,profile}),se=makeString(),peer=makeString();
 for(const q of [se,peer])send(q,'host','cast',{slot:0});
 const r=se.advance();a.deepEqual(r,peer.advance());a.deepEqual(se.snapshot(),peer.snapshot());a.equal(se.snapshot().guest.hp,100);
 a.equal(se.snapshot().guest.team[0].statuses.slow.until,10050);a.equal(se.snapshot().guest.team[0].statuses.slow.speedFactor,.5);a(r.some(x=>x.magic?.some(y=>y.id===141)));
 const control=C.createSkillDuel({match:sm,arena:grid,catalog,profile});control.advance();
 for(const q of [se,control])send(q,'guest','move',{dx:1,dy:0});
 a(se.advance().some(x=>x.type==='move'&&x.accepted));a(control.advance().some(x=>x.type==='move'&&x.accepted));
 a.equal(se.snapshot().guest.nextAt-100,2*(control.snapshot().guest.nextAt-100));se.close();peer.close();control.close();
 for(const [key,target,hp]of [['bomb','normal',0],['bomb','ghost',0],['mew','normal',66.667],['mewtwo','normal',66.667],['celebi','normal',66.667],['shinybomb','normal',0]]){
  const mt=match(key,target),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),p=make();
  for(const q of [e,p])send(q,'host','cast',{slot:0});
  const r=e.advance();a.deepEqual(r,p.advance());a.deepEqual(e.snapshot(),p.snapshot());
  const c=r.find(x=>x.type==='cast');a(c.accepted);a.equal(c.magic.length,36);a(c.magic.every(x=>x.id===165));
  a.equal(e.snapshot().host.hp,hp);a.equal(c.damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,profile(catalog[key]).active[0]));
  a.equal(e.snapshot().guest.hp,Math.round((100-c.damage)*1000)/1000);if(target==='ghost'){a.equal(c.damage,0);a.equal(c.reason,'immune');}
  a(e.snapshot().host.team[0].recharge[0]>50);e.close();p.close();
 }
 const both=match('bomb','bomb');both.host.team=both.host.team.slice(0,1);both.guest.team=both.guest.team.slice(0,1);
 const draw=C.createSkillDuel({match:both,arena:grid,catalog,profile});send(draw,'host','cast',{slot:0});send(draw,'guest','cast',{slot:0});
 a.equal(draw.advance().filter(x=>x.type==='cast'&&x.accepted).length,2);a.equal(draw.snapshot().outcome,'draw');draw.close();
 const noAuto=match('normal','bomb'),na=C.createSkillDuel({match:noAuto,arena:grid,catalog,profile}),kit=noAuto.guest.team.map(m=>C.describeCombatKit(catalog[m.key]));
 const trainer=BBTKOfflineTrainer.create({catalog,profile,arena:grid,kit,team:noAuto.guest.team});
 a.notEqual(trainer.choose(na.snapshot())?.type,'cast');na.close();
 const rule={condition:'awake',dispatch:'direct',helper:'normal',chance:100,interval:2000,innerChance:100,sha256:bombHash};
 a.equal(C.reviewedPassivePlan(catalog.bomb,passiveProfile(catalog.bomb).passive,{schema:1,rules:{bomb:{selfdestruction:rule}}}).length,0);
 console.log('PASS SELFDESTRUCTION_STRING_SHOT manual-only, source HP cost and exceptions, immunity, draw, slow movement, no damage, native projectile and replay');
}

 
 // Source pump, live wind, freeze beam and fear-before-bite regressions.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8'));
 const bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const data=[
  ['pump','Hydropump','water','special','spells/scripts/Water/hydropump.lua','0df0eb66dd084bb13a914ff0c11a7ea33b0ec510ad1c714e235c29500d3ca4ca','timed'],
  ['wind','Whirlwind','flying','special','spells/scripts/Fly/whirlwind.lua','3aa1ccb9b8cc0c96d846bf304ccabeb971b00afa0445f5f086556f275eed3e50','timed'],
  ['ice','Ice Beam','ice','special','spells/scripts/Ice/ice beam.lua','cd25b86638c30fe90364ec175683219b44c38931dbadb2f333d029a540090d41','direct'],
  ['fang','Super Fang','normal','physical','spells/scripts/Normal/super fang.lua','3925b33832c243c2a5fd2e3abaf97af4f50f9ee7903e5f86dfac268109fc267c',null]
 ];
 for(const [key,name,type,cls,path,hash,dispatch]of data){
  a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:key==='fang',distance:6,originalRule:{sourcePower:[9],mechanics:key==='ice'?['doFreezeArea']:key==='fang'?['doScare']:[]}});
  const m=profile(catalog[key]).active[0];a.equal(B.moveDamageClass(m).effective,cls);
  if(dispatch){
   const rule={condition:'awake',dispatch,helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1);
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'invalid'}}}}).length,0);
  }
 }
 const pump=profile(catalog.pump).active[0],wind=profile(catalog.wind).active[0],ice=profile(catalog.ice).active[0],fang=profile(catalog.fang).active[0];
 a(C.fixedAreaSpec(pump).pump);a(C.fixedAreaSpec(wind).liveBlade);a.equal(wind.balance.status,null);
 for(const dir of [0,1,2,3]){
  const o={...origin,dir},p=C.fixedAreaPlan(pump,o,null),w=C.fixedAreaPlan(wind,o,null);
  a.deepEqual(p,B.sourceTimedPlan(pump,o));a(p.length<=84);a.equal(p.filter(v=>v.kind==='flash').length,20);
  a.deepEqual(w,B.sourceTimedPlan(wind,o));a.deepEqual([...new Set(w.map(v=>v.delay))],[100,300,500,700]);a.equal(w.length,10);
 }
 a.equal(C.sourceBeamSpec(ice).helper.ms,5000);a.equal(C.sourceBeamSpec(ice).helper.chance,.2);
 a.equal(C.sourceBeamSpec({...ice,_sourceSpec:{...B.sourceSpec(ice),invented:true}}),null);
 a.equal(C.extraEffect(fang).launchFear,true);
 const fp=BBTKArenaSourceFX.sequencePlan(fang,origin,{x:6,y:5,z:0});a.equal(fp.hits[0].delay,300);a.equal(fp.flashes[0].effect,129);a.equal(fp.flashes[0].y,origin.y+1);
 const freezes=new Set();
 for(const [key,count]of [['pump',1],['wind',1],['ice',40],['fang',1]])for(let n=0;n<count;n++){
  const mt={...match(key,'normal'),digest:n.toString(16).padStart(64,'0')},make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make();
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  let damage=0,first=null;
  for(let i=0;i<22;i++){
   const results=e.advance(),after=e.snapshot();a.deepEqual(results,peer.advance());a.deepEqual(after,peer.snapshot());a(JSON.stringify({frame:after,results}).length<8192);
   if(i===0){a(results.find(v=>v.type==='cast'&&v.role==='host').accepted);if(key==='fang'){a.equal(after.guest.hp,100);a.equal(after.guest.team[0].statuses.fear?.until,5050);}}
   for(const q of results.filter(v=>v.role==='host'))if(q.damage>0){damage+=q.damage;first??=after.clockMs;}
  }
  const amount=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,profile(catalog[key]).active[0]);
  if(key==='wind')a(Math.abs(damage-amount/4)<=.001);else a.equal(damage,amount);
  if(key==='fang')a.equal(first,350);if(key==='wind')a.equal(first,150);
  if(key==='ice'){const freeze=e.snapshot().guest.team[0].statuses.freeze;freezes.add(!!freeze);if(freeze)a.equal(freeze.until,5050);}
  a.equal(e.snapshot().host.timeline,null);e.close();peer.close();
 }
 a.deepEqual([...freezes].sort(),[false,true]);
 console.log('PASS HYDROPUMP_WHIRLWIND_ICE_BEAM_SUPER_FANG bounded source geometry, live phases, exact damage class, freeze roll, launch fear and deterministic replay');
}

 
 // Four exact source moves: fixed sweeps and independent deterministic helpers.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8'));
 const bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const data=[
  ['air','Air Cutter','flying','special','spells/scripts/Fly/air cutter.lua','db55a05cc72f05adc56f985f904aae596570417e6cb2c8d6a7fbb28469dc2f72','timed'],
  ['crunch','Crunch','dark','physical','spells/scripts/Dark/crunch.lua','f59be6cb6cc0edbdc21a8bf3ab6a0a02cc42fe9dd4383dea9d9f844b1e7d3702','timed'],
  ['dizzy','Dizzy Punch','normal','physical','spells/scripts/Normal/dizzy punch.lua','4cde5dbf120f2b2bf197167888eb3a073f59fff6cefd94a02c992cac29ca225a','direct'],
  ['voice','Hyper Voice','normal','special','spells/scripts/Normal/hyper voice.lua','626ad5dde6295a701f020f6b0199a84dce3a3d78a2a522490bb8ae528f3982ef','direct']
 ];
 for(const [key,name,type,cls,path,hash,dispatch]of data){
  a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:key==='dizzy',distance:6,originalRule:{sourcePower:[10],mechanics:key==='dizzy'?['doConfusion']:key==='voice'?['doSlowArea']:[]}});
  const m=profile(catalog[key]).active[0];a.equal(B.moveDamageClass(m).effective,cls);
  const rule={condition:'awake',dispatch,helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'invalid'}}}}).length,0);
 }
 const air=profile(catalog.air).active[0],crunch=profile(catalog.crunch).active[0],dizzy=profile(catalog.dizzy).active[0],voice=profile(catalog.voice).active[0];
 for(const dir of [0,1,2,3]){
  const o={...origin,dir},p=C.fixedAreaPlan(air,o,null),q=C.fixedAreaPlan(crunch,o,null);
  a.deepEqual(p,B.sourceTimedPlan(air,o));a.equal(p.filter(v=>v.kind==='flash').length,6);a.equal(p.filter(v=>v.kind!=='flash').length,18);
  a.deepEqual(q,B.sourceTimedPlan(crunch,o));a.equal(q.length,20);a(q.every(v=>v.effect===132));a.deepEqual([...new Set(q.map(v=>v.delay))],[0,250,500]);
 }
 a.equal(C.sourceImpactHelperSpec(dizzy).helper.chance,.4);a.equal(C.sourceImpactHelperSpec(voice).helper.speedFactor,.5);
 a.equal(C.sourceImpactHelperSpec({...voice,_sourceSpec:{...B.sourceSpec(voice),invented:true}}),null);
 a.equal(BBTKArenaSourceFX.plan(dizzy,origin,{x:6,y:5,z:0}).magic[0].id,152);
 a.equal(B.sourceAreaCells(voice,origin,{x:6,y:5,z:0}).length,12);
 const confusion=new Set();
 for(const [key,count]of [['air',1],['crunch',1],['dizzy',40],['voice',1]])for(let n=0;n<count;n++){
  const mt={...match(key,'normal'),digest:n.toString(16).padStart(64,'0')},make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make();
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  let damage=0,hitCount=0;
  for(let i=0;i<28;i++){
   const results=e.advance(),after=e.snapshot();a.deepEqual(results,peer.advance());a.deepEqual(after,peer.snapshot());a(JSON.stringify({frame:after,results}).length<8192);
   if(i===0)a(results.find(v=>v.type==='cast'&&v.role==='host').accepted);
   for(const q of results.filter(v=>v.role==='host'))if(q.damage>0){damage+=q.damage;hitCount++;}
  }
  const amount=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,profile(catalog[key]).active[0]);
  a.equal(damage,amount);a.equal(hitCount,1);a.equal(e.snapshot().host.timeline,null);
  if(key==='dizzy'){const state=e.snapshot().guest.team[0].statuses.confusion;confusion.add(!!state);if(state)a.equal(state.until,7050);}
  if(key==='voice'){const state=e.snapshot().guest.team[0].statuses.slow;a.equal(state?.until,10050);a.equal(state?.speedFactor,.5);}
  e.close();peer.close();
 }
 a.deepEqual([...confusion].sort(),[false,true]);
 console.log('PASS AIR_CUTTER_CRUNCH_DIZZY_HYPER_VOICE source masks, exact classes, single damage budget, helper RNG and passive hash rejection');
}

 
 // Source-reviewed Ice Fang, Night Shade, Giga Drain and Skull Bash.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8'));
 const bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const data=[
  ['icefang','Ice Fang','ice','physical','spells/scripts/Ice/ice fang.lua','a4f0a305248591312819511de02d8d3dfcca6df1fee99c46e8a37b4a07e4c083',null,'doFreeze'],
  ['shade','Night Shade','ghost','special','spells/scripts/Ghost/night shade.lua','c9c15cb7a2590c30236a19e690c9d2ac0253b0287a552a4ea802a643df8b1c09','direct','doConfusionArea'],
  ['drain','Giga Drain','grass','special','spells/scripts/Grass/giga drain.lua','d944ecddc94c6d0a0796b5dc81308495aa7ad13a0013b20728407e6be5887948','direct',null],
  ['bash','Skull Bash','normal','physical','spells/scripts/Normal/skull bash.lua','6706a24a3e307ae60371676e9079e14fbee3c439d23b1f4d9417b18d43cd7473','timed','doConfusionArea']
 ];
 for(const [key,name,type,cls,path,hash,dispatch,helper]of data){
  a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:['icefang','drain'].includes(key),distance:6,originalRule:{sourcePower:[10],mechanics:helper?[helper]:[]}});
  const m=profile(catalog[key]).active[0];a.equal(B.moveDamageClass(m).effective,cls);
  if(dispatch){
   const rule={condition:'awake',dispatch,helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1);
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'invalid'}}}}).length,0);
  }
 }
 const fang=profile(catalog.icefang).active[0],shade=profile(catalog.shade).active[0],drain=profile(catalog.drain).active[0],bash=profile(catalog.bash).active[0];
 a.equal(C.iceFangSpec(fang).helper.chance,.2);a.equal(C.iceFangSpec(fang).helper.ms,7000);
 a.equal(C.sourceConfusionAreaSpec(shade).helper.ms,10000);a.equal(C.gigaDrainSpec(drain).drain,.5);
 a.equal(C.statusLineSpec(bash).landedHelper.chance,.9);
 for(const dir of [0,1,2,3]){
  const o={...origin,dir},p=C.fixedAreaPlan(bash,o,null);
  a.deepEqual(p,B.sourceTimedPlan(bash,o));a.equal(p.filter(v=>v.kind==='flash').length,4);a.equal(p.filter(v=>v.kind!=='flash').length,7);
 }
 const f=BBTKArenaSourceFX.sequencePlan(fang,origin,{x:6,y:5,z:0});a.equal(f.hits[0].effect,169);a.equal(f.flashes[0].effect,131);a.equal(f.flashes[0].delay,200);
 a.equal(BBTKArenaSourceFX.plan(drain,origin,{x:6,y:5,z:0}).projectiles[0].id,15);
 a.equal(C.gigaDrainSpec({...drain,_sourceSpec:{...B.sourceSpec(drain),invented:true}}),null);
 const freeze=new Set(),confusion=new Set();
 for(const [key,count]of [['icefang',40],['shade',1],['drain',1],['bash',80]])for(let n=0;n<count;n++){
  const mt={...match(key,key==='shade'?'fire':'normal'),digest:n.toString(16).padStart(64,'0')};
  const make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make();
  let hpBefore=100;
  if(key==='drain'){
   for(const q of [e,peer])send(q,'guest','cast',{slot:0});
   for(let i=0;i<7;i++){a.deepEqual(e.advance(),peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());}
   hpBefore=e.snapshot().host.hp;a(hpBefore>0&&hpBefore<100);
  }
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  let damage=0,hitCount=0;
  for(let i=0;i<28;i++){
   const results=e.advance(),after=e.snapshot();a.deepEqual(results,peer.advance());a.deepEqual(after,peer.snapshot());a(JSON.stringify({frame:after,results}).length<8192);
   if(i===0)a(results.find(v=>v.type==='cast'&&v.role==='host').accepted);
   for(const q of results.filter(v=>v.role==='host'))if(q.damage>0){damage+=q.damage;hitCount++;}
  }
  const amount=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,profile(catalog[key]).active[0]);
  a.equal(damage,amount);a.equal(hitCount,1);
  if(key==='icefang'){const state=e.snapshot().guest.team[0].statuses.freeze;freeze.add(!!state);if(state)a.equal(state.until,7050);}
  if(key==='shade')a.equal(e.snapshot().guest.team[0].statuses.confusion?.until,10050);
  if(key==='bash'){const state=e.snapshot().guest.team[0].statuses.confusion;confusion.add(!!state);if(state)a.equal(state.until,5050);}
  if(key==='drain')a.equal(e.snapshot().host.team[0].hp,Math.round(Math.min(100,hpBefore+damage*.5)*1000)/1000);
  e.close();peer.close();
 }
 a.deepEqual([...freeze].sort(),[false,true]);a.deepEqual([...confusion].sort(),[false,true]);
 console.log('PASS ICE_FANG_NIGHT_SHADE_GIGA_DRAIN_SKULL_BASH exact archived source, bounded damage, drain from actual combat, helper rolls and replay');
}

 
 // Passive fixed sequences use the same confirmed impact lifecycle as active casts.
{
 const cases=[
  ['fang','Super Fang','normal','3925b33832c243c2a5fd2e3abaf97af4f50f9ee7903e5f86dfac268109fc267c',[300],129,131],
  ['slap','Double Slap','normal','60378f9d852968bdc2db6b19a669f24210c565e1262e07064dde5df23bfa6a75',[0,200],null,120],
  ['swipes','Fury Swipes','normal','c44d2859db5220d2963b64dc3bdfbc306b8eb9e5b87d11b395a0cb0c960ec3ab',[0,500],null,122]
 ];
 for(const [key,name,type,hash,times,launch,impact]of cases){
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:true,distance:6,originalRule:{sourcePower:[10],mechanics:key==='fang'?['doScare']:[]}});
  const norm=BBTKCombat.norm(name),rule={condition:'awake',dispatch:'timed',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[norm]:rule}}};
  const move=profile(catalog[key]).active[0];
  a(C.reviewedSequencePassive(move,rule));a.equal(C.reviewedSequencePassive(move,{...rule,sha256:'changed'}),null);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1);
  const mt=match(key,'normal',passiveProfile),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:passiveProfile,sourceOwnedPassives:rules}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createSequenceFX();
  const lookup=(k,i)=>profile(catalog[k]).active.find(m=>m.index===i);let proc=0,born=0,damage=0,hits=[],art=[];
  for(let i=0;i<60;i++){
   const r=e.advance(),f=e.snapshot();a.deepEqual(r,peer.advance());a.deepEqual(f,peer.snapshot());
   const v=fx.update(f,r,()=>null,lookup);art.push(...v.magic.map(x=>x.id));
   a.equal(fx.update(f,r,()=>null,lookup).magic.length,0);
   for(const x of r.filter(v=>v.role==='host')){
    if(x.type==='passive'&&x.accepted){proc++;born=f.clockMs;if(launch)a.equal(f.guest.team[0].statuses.fear?.until,born+5000);}
    if(x.type==='impact'&&x.accepted){hits.push(f.clockMs-born);damage+=x.damage;}
   }
  }
  a.equal(proc,1);a.deepEqual(hits,times);a.equal(damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move));
  a(art.includes(impact));if(launch)a(art.includes(launch));a.equal(e.snapshot().host.timeline,null);e.close();peer.close();
 }
 console.log('PASS REVIEWED_PASSIVE_SEQUENCES exact pinned routes, delayed and split damage, confirmed passive FX, deterministic replay');
}

 
 // Exact archived passive projectile sequences: no guessed proc, no
 // extra damage for the sky-return art, no hit transferred after switch.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const cases=[{"key":"thunderbolt","name":"Thunderbolt","type":"electric","hash":"9cd12834dbe7effb591c6fa10ba0255bb779b7a67c8127e551b7b341f1254c52","projectile":33,"art":125,"weight":5,"sky":true,"category":"special","path":"spells/scripts/Electric/thunder bolt.lua"},{"key":"rockslide","name":"Rock Slide","type":"rock","hash":"dc0545b46b4c925ceca0d581e4dbd178e97c0a5d4107dd68e1aef15adecb5417","projectile":7,"art":172,"weight":5,"sky":true,"category":"physical","path":"spells/scripts/Rock/rock slide.lua"},{"key":"swift","name":"Swift","type":"normal","hash":"183d198f29c038f98b8b63b229d9eed3a56fa0407b0c999d81fbb2396417bb63","projectile":28,"art":null,"weight":4,"sky":false,"category":"special","path":"spells/scripts/Normal/swift.lua"},{"key":"bubblebeam","name":"Bubble Beam","type":"water","hash":"ae8f715aa4a43b629e49846799ed294a0d2b87145c746495fe45f4b30fd0b504","projectile":1,"art":null,"weight":5,"sky":false,"category":"special","path":"spells/scripts/Water/bubblebeam.lua"}];
 for(const {key,name,type,hash,projectile,art,sky,category,path}of cases){
  a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:true,distance:6,originalRule:{sourcePower:[10],mechanics:[]}});
  const rule={condition:'awake',dispatch:'timed',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}},move=profile(catalog[key]).active[0];
  a.equal(B.moveDamageClass(move).effective,category);
  a(C.reviewedSequencePassive(move,rule));a.equal(C.reviewedSequencePassive(move,{...rule,sha256:'unreviewed'}),null);
  a.equal(C.reviewedSequencePassive({...move,_sourceSpec:{...B.sourceSpec(move),projectile:99}},rule),null);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1);
  const mt=match(key,'normal',passiveProfile),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:passiveProfile,sourceOwnedPassives:rules});
  const e=make(),peer=make(),fx=BBTKArenaSourceFX.createSequenceFX(),lookup=(k,i)=>profile(catalog[k]).active.find(m=>m.index===i);
  let born=0,procs=0,damage=0,hitTimes=[],shots=[],magic=[];
  for(let i=0;i<60;i++){
   const r=e.advance(),f=e.snapshot();a.deepEqual(r,peer.advance());a.deepEqual(f,peer.snapshot());
   const v=fx.update(f,r,()=>null,lookup);shots.push(...v.projectiles);magic.push(...v.magic);
   a.equal(fx.update(f,r,()=>null,lookup).projectiles.length,0);
   for(const x of r.filter(x=>x.role==='host')){
    if(x.type==='passive'&&x.accepted){born=f.clockMs;procs++;}
    if(x.type==='impact'&&x.accepted){hitTimes.push(f.clockMs-born);damage+=x.damage;}
   }
  }
  a.equal(procs,1);a.deepEqual(hitTimes,[0,300]);a.equal(damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move));a.equal(shots.length,sky?4:2);a(shots.every(p=>p.id===projectile));
  if(sky){const returning=shots.filter(x=>x.delay===200);a.equal(returning.length,2);a(returning.every(x=>x.from.x===x.to.x-10&&x.from.y===x.to.y-10&&x.owner?.role==='host'));}
  if(art!==null)a.equal(magic.filter(x=>x.id===art).length,2);
  e.close();peer.close();
  const swap=make(),swapFX=BBTKArenaSourceFX.createSequenceFX();let first=false;
  for(let i=0;i<50&&!first;i++){const r=swap.advance();swapFX.update(swap.snapshot(),r,()=>null,lookup);first=r.some(x=>x.role==='host'&&x.type==='impact'&&x.accepted);}
  a(first);send(swap,'guest','switch',{slot:1});const switched=swap.advance();a(switched.some(x=>x.type==='switch'&&x.accepted));swapFX.update(swap.snapshot(),switched,()=>null,lookup);
  for(let i=0;i<9;i++){const r=swap.advance(),v=swapFX.update(swap.snapshot(),r,()=>null,lookup);a(!r.some(x=>x.type==='impact'&&x.role==='host'));a.equal(v.projectiles.length,0);}
  a.equal(swap.snapshot().guest.hp,100);swap.close();
 }
 console.log('PASS PASSIVE_PROJECTILE_SEQUENCES exact hashes, damage classes, sky return FX, same budget, deterministic replay and switch isolation');
}

 
 // Source-reviewed shoot and fixed-line passives share the same engine
 // as active casts, but only exact source-owned Lua pins grant auto-cast.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const cases=[{"key":"bulletseed","name":"Bullet Seed","type":"grass","class":"physical","hash":"94db54ba19805f9a0d658cd240d74703cae6b7132618e569e03fcf0251843f22","path":"spells/scripts/Grass/bullet seed.lua","art":176,"impact":null,"projectile":0,"speed":8,"directional":true,"cells":16},{"key":"aeroblast","name":"Aeroblast","type":"flying","class":"special","hash":"c4dcdc373b6ed2ed8c947d44f5227174372eac31d4efede3c9025ad8eb58c6ae","path":"spells/scripts/Fly/aeroblast.lua","art":171,"impact":null,"projectile":30,"speed":10,"directional":false,"cells":68},{"key":"multipunch","name":"Multi Punch","type":"fighting","class":null,"hash":"3f245b535b7dabacb6e8c456459ecf64ba366b8fd4e80e69dd583e34ad6a5a2e","path":"spells/scripts/Fight/multi punch.lua","art":152,"impact":153,"projectile":31,"speed":8,"directional":true,"cells":16},{"key":"megahorn","name":"Mega Horn","type":"bug","class":"physical","hash":"5d9b9552f8ed93c5acb051742e6eafeac11adc235d0eb8b4176e0032adb0263b","path":"spells/scripts/Bug/mega horn.lua","art":null,"impact":null,"projectile":26,"speed":8,"directional":true,"cells":16},{"key":"stickmerang","name":"Stickmerang","type":"flying","class":null,"hash":"8684829ff7e1a14fb641eae9c03ca457836bc6a34284728ff2cf399a64726960","path":"spells/scripts/Fly/stickmerang.lua","art":157,"cells":7,"flashes":4},{"key":"psyshock","name":"Psyshock","type":"psychic","class":"special","hash":"55d9d09afb010298f86dc30adb0fe6808bf7fd3178c46bb6291addbe7b4af7e5","path":"spells/scripts/Psychic/psyshock.lua","art":198,"cells":7,"flashes":0},{"key":"ancientpower","name":"Ancient Power","type":"rock","class":"special","hash":"1f6206b715cae7d1f92c6482c77a2e609854ea7d55e042173a8477bf7ca468af","path":"spells/scripts/Rock/ancient power.lua","art":134,"cells":18,"flashes":6}];
 for(const v of cases){
  const {key,name,type,hash,path,art,impact,projectile,directional,cells,flashes}=v;
  a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:false,distance:6,originalRule:{sourcePower:[10],mechanics:[]}});
  const move=profile(catalog[key]).active[0],shoot=projectile!==undefined,rule={condition:'awake',dispatch:'timed',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  if(v.class)a.equal(B.moveDamageClass(move).effective,v.class);else a.equal(B.moveDamageClass(move).effective,null);
  a(C.fixedAreaSpec(move),key);a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1,key);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'wrong'}}}}).length,0,key);
  for(const dir of [0,1,2,3]){
   const o={...origin,dir},p=C.fixedAreaPlan(move,o,null);
   a.deepEqual(p,B.sourceTimedPlan(move,o));a.equal(p.filter(x=>x.kind!=='flash').length,cells,key);
   if(shoot){
    const plan=C.shootSchedule(move,o,dir,'a'.repeat(64),'host:0',0,50);
    a.equal(plan.length,cells,key);a.deepEqual(plan,C.shootSchedule(move,o,dir,'a'.repeat(64),'host:0',0,50));
    a.equal(C.shootSpec(move).projectile,projectile);a.equal(C.shootSpec(move).directional,directional);
    a.equal(C.shootSpec({...move,_sourceSpec:{...B.sourceSpec(move),projectile:99}}),null);
   }else a.equal(p.filter(x=>x.kind==='flash').length,flashes,key);
  }
  for(const passive of [false,true]){
   const p=passive?passiveProfile:profile,mt=match(key,'normal',p),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives:passive?rules:undefined}),e=make(),peer=make();
   if(!passive)for(const q of [e,peer])send(q,'host','cast',{slot:0});
   let total=0,proc=0;
   for(let i=0;i<(passive?80:40);i++){
    const r=e.advance(),f=e.snapshot();a.deepEqual(r,peer.advance());a.deepEqual(f,peer.snapshot());
    a(JSON.stringify({frame:f,results:r}).length<8192,key);
    for(const x of r.filter(x=>x.role==='host')){
     if(x.type===(passive?'passive':'cast')&&x.accepted)proc++;
     total+=x.damage||0;
    }
   }
   a.equal(proc,1,key);a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move),key);
   a.equal(e.snapshot().host.timeline,null,key);e.close();peer.close();
  }
 }
 console.log('PASS SHOOT_LINE_PASSIVES exact source hashes and masks, all facings, active/passive budget, replay and invalid hash rejection');
}

 
 // Exact triangle shoot, status lines and fixed X-Scissor mask.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64'))),tri=[[0,0,0,1,0,0,0],[0,0,0,1,0,0,0],[1,0,0,1,0,0,1],[0,1,0,1,0,1,0],[0,0,1,1,1,0,0],[0,0,0,1,0,0,0],[0,0,0,2,0,0,0]];
 const cases=[{"key":"rockblast","name":"Rock Blast","type":"rock","category":"physical","hash":"37d5dd0559a6ef9ee98cc0fa1ac6073a9195b9a9efa1620a56fb08fef2adacfc","path":"spells/scripts/Rock/rock blast.lua","cells":12,"art":186,"shot":36},{"key":"darkpulse","name":"Dark Pulse","type":"dark","category":"special","hash":"22bed4c9b6752c45beb66a0f8e611cf8d4d37473076a2d7f608426ea7ba54eae","path":"spells/scripts/Dark/dark pulse.lua","cells":7,"art":178,"helper":"doConfusionArea","status":"confusion","ms":3000,"chance":0.5,"helperFx":149},{"key":"overheat","name":"Overheat","type":"fire","category":"special","hash":"b9974d57ad97504ddc11555f9787490e3e56421242e75609a99f6afa3eebb1d8","path":"spells/scripts/Fire/overheat.lua","cells":7,"art":163,"helper":"doFireArea","status":"burn","ms":10000,"chance":1,"helperFx":145},{"key":"xscissor","name":"X-Scissor","type":"bug","category":"physical","hash":"c0efe3a27edec82c56714bedba86347585477044b9425ec21d2f1962239131c2","path":"spells/scripts/Bug/x-scissor.lua","cells":5,"art":103}];
 for(const v of cases){
  const {key,name,type,hash,path,category,cells,shot,helper,status,ms,chance}=v;
  a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:false,distance:6,originalRule:{sourcePower:[10],mechanics:helper?[helper]:[]}});
  const move=profile(catalog[key]).active[0],rule={condition:'awake',dispatch:'timed',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  a.equal(B.moveDamageClass(move).effective,category);a(C.fixedAreaSpec(move),key);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1,key);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'wrong'}}}}).length,0,key);
  for(const dir of [0,1,2,3]){
   const o={...origin,dir},plan=C.fixedAreaPlan(move,o,null);
   a.deepEqual(plan,B.sourceTimedPlan(move,o));a.equal(plan.filter(x=>x.kind!=='flash').length,cells,key);
   if(shot!==undefined){
    a.deepEqual(C.shootSpec(move).matrix,tri);
    a.deepEqual(plan.map(x=>[x.x-o.x,x.y-o.y]),BBTKContent.areaOffsets(tri,true,dir,72));
    const q=C.shootSchedule(move,o,dir,'a'.repeat(64),'host:0',0,50);a.equal(q.length,12);a(q.every(p=>Number.isInteger(p.first)&&p.first>=0));
    a.deepEqual(q,C.shootSchedule(move,o,dir,'a'.repeat(64),'host:0',0,50));
   }else if(key==='xscissor'){a(C.xScissorSpec(move));a.equal(plan.filter(p=>p.kind==='flash').length,1);a.equal(plan.find(p=>p.kind==='flash').effect,103+dir);}
   else{a.equal(C.statusLineSpec(move).landedHelper.chance,chance);a.equal(C.statusLineSpec(move).landedHelper.ms,ms);}
  }
  const outcomes=new Set();
  for(let n=0;n<(key==='darkpulse'?40:1);n++){
   const mt={...match(key,'normal'),digest:n.toString(16).padStart(64,'0')},make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make();
   for(const q of [e,peer])send(q,'host','cast',{slot:0});
   let total=0,proc=0;
   for(let i=0;i<38;i++){
    const r=e.advance(),f=e.snapshot();a.deepEqual(r,peer.advance());a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);
    for(const x of r.filter(x=>x.role==='host')){if(x.type==='cast'&&x.accepted)proc++;total+=x.damage||0;}
   }
   a.equal(proc,1,key);a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move),key);
   if(status){const state=e.snapshot().guest.team[0].statuses[status];outcomes.add(!!state);if(state)a.equal(state.until,50+ms);}
   a.equal(e.snapshot().host.timeline,null,key);e.close();peer.close();
  }
  if(key==='darkpulse')a.deepEqual([...outcomes].sort(),[false,true]);
  if(key==='overheat')a.deepEqual([...outcomes],[true]);
 }
 console.log('PASS ROCK_BLAST_DARK_PULSE_OVERHEAT_X_SCISSOR native masks, exact passive pins, status helper and deterministic budget');
}

 
 // Ring, delayed focus strike, electric acquisition helper and gas launch
 // helpers use exact archived Lua and bounded deterministic damage.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const cases=[{"key":"darkwheel","name":"Dark Wheel","type":"dark","hash":"e3c202135750e9aea382a6305c3735e8a4ee9aee50292a31d4a1bfb73f3cec0c","path":"spells/scripts/Dark/dark wheel.lua","art":[113],"mode":"timed","helper":[]},{"key":"focuspunch","name":"Focus Punch","type":"fighting","hash":"307537d80d7da7ed7e5b3126dc1e7163ad937eed1deeae6d97a15795e9309608","path":"spells/scripts/Fight/focus punch.lua","art":[132,186,152],"mode":"sequence","helper":[]},{"key":"electricstorm","name":"Electric Storm","type":"electric","hash":"5df8a9c6abbf399482b6c56e0a3479fb6d2cff1c510f060517ad456c2538ff87","path":"spells/scripts/Electric/electric storm.lua","art":[125],"projectile":33,"mode":"storm","helper":["doSlowArea"]},{"key":"mortalgas","name":"Mortal Gas","type":"poison","hash":"cb62c731b943b918ded6cc4d28e29c3cd8096a9b021d649f25c367bc5d482575","path":"spells/scripts/Poison/mortal gas.lua","art":[161,143,141],"projectile":11,"mode":"timed","helper":["doSlowArea","doPoisonArea"]}];
 for(const v of cases){
  const {key,name,type,hash,path,helper}=v;a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:key==='focuspunch',distance:6,originalRule:{sourcePower:[10],mechanics:helper}});
  const move=profile(catalog[key]).active[0],rule={condition:'awake',dispatch:'timed',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  if(key==='darkwheel'){
   a(C.darkWheelSpec(move));a.deepEqual(C.fixedAreaPlan(move,origin,null).map(p=>[p.x-origin.x,p.y-origin.y,p.delay,p.effect]),[[1,0,0,113],[1,1,80,113],[0,1,160,113],[-1,1,240,113],[-1,0,320,113],[-1,-1,400,113],[0,-1,480,113],[1,-1,560,113]]);
  }else{
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1,key);
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'wrong'}}}}).length,0,key);
  }
  if(key==='focuspunch'){a(C.focusPunchSpec(move));a.equal(B.moveDamageClass(move).effective,'physical');}
  if(key==='electricstorm'){a(C.electricStormSpec(move));a.equal(C.stormCells(move,origin).length,68);a.equal(C.stormSpec(move).acquireHelper.ms,10000);}
  if(key==='mortalgas'){a.equal(C.fixedAreaPlan(move,origin,null).length,68);a.equal(C.shootSpec(move).launchHelpers.length,2);}
  for(const passive of key==='darkwheel'?[false]:[false,true]){
   const p=passive?passiveProfile:profile,mt=match(key,'normal',p),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives:passive?rules:undefined}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createSequenceFX(),lookup=(k,i)=>profile(catalog[k]).active.find(m=>m.index===i);
   if(!passive)for(const q of [e,peer])send(q,'host','cast',{slot:0});
   let total=0,born=0,proc=0,visuals=[];
   for(let i=0;i<(passive?80:40);i++){
    const r=e.advance(),frame=e.snapshot();a.deepEqual(r,peer.advance());a.deepEqual(frame,peer.snapshot());
    visuals.push(...fx.update(frame,r,lookup,lookup).magic.map(p=>({id:p.id,t:frame.clockMs})));
    for(const x of r.filter(x=>x.role==='host')){
     if(x.type===(passive?'passive':'cast')&&x.accepted){proc++;born=frame.clockMs;}
     if(key==='focuspunch'&&x.type==='impact'&&x.accepted)a.equal(frame.clockMs-born,300);
     total+=x.damage||0;
    }
    if(born&&frame.clockMs===born+400&&key==='electricstorm')a.equal(frame.guest.team[0].statuses.slow?.until,born+10400);
    if(born&&frame.clockMs===born&&key==='mortalgas'){
     a.equal(frame.guest.team[0].statuses.slow?.until,born+10000);a.equal(frame.guest.team[0].statuses.poison?.until,born+15000);
    }
   }
   a.equal(proc,1,key);a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move),key);
   if(key==='focuspunch')a.deepEqual(visuals,[{id:132,t:born},{id:186,t:born+300},{id:152,t:born+500}]);
   a.equal(e.snapshot().host.timeline,null,key);e.close();peer.close();
  }
 }
 console.log('PASS DARK_WHEEL_FOCUS_PUNCH_ELECTRIC_STORM_MORTAL_GAS exact archive, active/passive phases, confirmed hit art, status timing and replay');
}

 
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const cases=[{"key":"firepunch","name":"Fire Punch","type":"fire","hash":"67fbbcb74c4e064e189814ceeb9dcbcde4a112b24bf9ec6c0ace1ccb3859e64f","path":"spells/scripts/Fire/fire punch.lua","mode":"sequence","art":[145,152],"helper":["doFire"],"category":"physical"},{"key":"takedown","name":"Take Down","type":"normal","hash":"533519bd2b8aa9c3e37543c9f43f0590e6d016777f9d9e6e1673bd4ad569c63f","path":"spells/scripts/Normal/take down.lua","mode":"timed","art":[153],"helper":[],"category":"physical"},{"key":"toxic","name":"Toxic","type":"poison","hash":"f716948a27c1b7bcf5eb793b61c4826607ef8f4f4d94c322d6ec2a252cfd7f48","path":"spells/scripts/Poison/toxic.lua","mode":"timed","art":[161,143],"helper":["doPoisonArea"]},{"key":"poisongas","name":"Poison Gas","type":"poison","hash":"3f5e33cd1645b23164aca2131184dd84a9aa78aae036edbbf6939c9549e974d9","path":"spells/scripts/Poison/poison gas.lua","mode":"recurrent","art":[161,141,143],"helper":["doSlowArea","doPoisonArea"]}];
 for(const v of cases){
  const {key,name,type,hash,path,helper}=v;a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:key==='firepunch',distance:6,originalRule:{sourcePower:[10],mechanics:helper}});
  const move=profile(catalog[key]).active[0],rule={condition:'awake',dispatch:'timed',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  if(v.category)a.equal(B.moveDamageClass(move).effective,v.category);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1,key);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'wrong'}}}}).length,0,key);
  if(key==='poisongas'){a(C.poisonGasSpec(move));a.equal(C.recurrentCells(move,origin).length,20);}
  if(key==='toxic'){a.equal(move.kind,'damage');a.equal(C.fixedAreaPlan(move,origin,null).length,5);a.equal(C.statusLineSpec(move).landedHelper.ms,10000);}
  if(key==='takedown'){a(C.takeDownSpec(move));a.equal(move.balance.recoil,false);a.equal(C.fixedAreaPlan(move,origin,null).filter(x=>x.kind!=='flash').length,7);}
  for(const passive of [false,true]){
   const p=passive?passiveProfile:profile,mt=match(key,'normal',p),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives:passive?rules:undefined}),e=make(),peer=make();
   if(!passive)for(const q of [e,peer])send(q,'host','cast',{slot:0});
   let total=0,born=0,proc=0,pulses=0,expectedCount=0;
   for(let i=0;i<(key==='poisongas'?240:passive?80:40);i++){
    const r=e.advance(),f=e.snapshot();a.deepEqual(r,peer.advance());a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192,key);
    for(const x of r.filter(x=>x.role==='host')){
     if(x.type===(passive?'passive':'cast')&&x.accepted){proc++;born=f.clockMs;if(key==='poisongas')expectedCount=C.quakeCount(f.digest,f.host.member,move.index,born);}
     if(['cast','passive','area-phase','impact'].includes(x.type))total+=x.damage||0;
     if(x.type==='area-phase')pulses++;
    }
    if(born&&f.clockMs===born){
     if(key==='firepunch')a.equal(f.guest.team[0].statuses.burn?.until,born+10000);
     if(key==='toxic')a.equal(f.guest.team[0].statuses.poison?.until,born+10000);
     if(key==='poisongas'){a.equal(f.guest.team[0].statuses.slow?.until,born+3000);a.equal(f.guest.team[0].statuses.poison?.until,born+5000);}
    }
    if(proc&&!f.host.timeline)break;
   }
   a.equal(proc,1,key);a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move),key);
   if(key==='poisongas'){a(expectedCount>=17&&expectedCount<=19);a.equal(pulses,expectedCount);}
   a.equal(e.snapshot().host.hp,100);a.equal(e.snapshot().host.timeline,null,key);e.close();peer.close();
  }
 }
 console.log('PASS FIRE_PUNCH_TAKE_DOWN_TOXIC_POISON_GAS exact archive, source-only recoil, nonrefreshing status, bounded live pulse and deterministic replay');
}

 
// Native storm, quake, and Twister passive entries share the reviewed
// active engine and individual scaling, never a new XML trigger.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 for(const v of [{"key":"rocktomb","name":"Rock Tomb","type":"rock","hash":"bd366182efc12315192f817c03348a3ae9632250f6991b876283ac0861afd8b7","path":"spells/scripts/Rock/rock tomb.lua","mode":"storm","art":[172],"shots":[7]},{"key":"blizzard","name":"Blizzard","type":"ice","hash":"5e5defd633152152cc439d3b9e2998293a185a7676c6730549ff1b458ce54278","path":"spells/scripts/Ice/blizzard.lua","mode":"storm","art":[170,169,142],"shots":[8]},{"key":"earthquake","name":"Earthquake","type":"ground","hash":"1630a58221ab681c7fd24e148ed6c9117447cd89558decb55cbb86dc678e15ef","path":"spells/scripts/Ground/earthquake.lua","mode":"recurrent","art":[154,141],"shots":[]},{"key":"twister","name":"Twister","type":"dragon","hash":"1b3691e5a242baabc09f8a70cf38597959323b02891ec65b6bb21c2596b299e8","path":"spells/scripts/Dragon/twister.lua","mode":"timed","art":[171,172],"shots":[8,3]}]){
  const {key,name,type,hash,path,mode}=v;a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:false,distance:4,originalRule:{sourcePower:[10],mechanics:[]}});
  const move=profile(catalog[key]).active[0],rule={condition:'awake',dispatch:'timed',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1,key);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'wrong'}}}}).length,0,key);
  const p=passiveProfile,mt=match(key,'normal',p),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives:rules}),e=make(),peer=make();
  const fx=BBTKArenaSourceFX.createStormFX(grid.rows),fx2=BBTKArenaSourceFX.createStormFX(grid.rows),lookup=(k,i)=>profile(catalog[k]).active.find(m=>m.index===i);
  let total=0,born=0,proc=0,pulses=0,expectedCount=0,shots=new Set(),visuals=new Set();
  for(let i=0;i<240;i++){
   const r=e.advance(),f=e.snapshot(),rr=peer.advance();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192,key);
   const q=fx.update(f,r,lookup,lookup);a.deepEqual(q,fx2.update(peer.snapshot(),rr,lookup,lookup));
   for(const s of q.projectiles)shots.add(s.id);
   for(const x of r.filter(x=>x.role==='host')){
    if(x.type==='passive'&&x.accepted){proc++;born=f.clockMs;if(mode==='recurrent')expectedCount=C.quakeCount(f.digest,f.host.member,move.index,born);if(mode==='storm')a.equal(x.storm.tier,B.reviewedStormGeometry(move).tier);}
    if(['passive','area-phase','impact'].includes(x.type))total+=x.damage||0;
    if(x.type==='area-phase')pulses++;
    for(const art of x.magic??[])visuals.add(art.id);
   }
   for(const art of q.magic)visuals.add(art.id);
   if(proc&&!f.host.timeline&&f.clockMs>born+800)break;
  }
  a.equal(proc,1,key);a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move),key);
  if(mode==='recurrent'){a(expectedCount>=17&&expectedCount<=19);a.equal(pulses,expectedCount);a(visuals.has(154));a(visuals.has(141));}
  if(mode==='storm'){a(shots.has(v.shots[0]));a(visuals.has(v.art[0]));}
  if(key==='twister'){a(shots.has(8)&&shots.has(3));a(visuals.has(171)||visuals.has(172));}
  a.equal(e.snapshot().host.timeline,null,key);e.close();peer.close();
 }
 console.log('PASS ROCK_TOMB_BLIZZARD_EARTHQUAKE_TWISTER_PASSIVES exact source triggers, bounded damage, local FX, geometry and deterministic replay');
}

 
// Literal original target and directional chop recipes, no hazard tiles
// invented for Toxic Spikes and no HP damage added to Lick.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 const cases=[{"key":"lick","name":"Lick","type":"normal","hash":"5ea5caa1f55ac9dc549d30d5696fcbaa1d9131f8b7c534a08766aee2d2a088f6","path":"spells/scripts/Normal/lick.lua","mode":"status","art":[181,141],"helper":["doSlow"],"shots":[]},{"key":"karatechop","name":"Karate Chop","type":"fighting","hash":"c04ae65b76c2a1127aeaa197b6280eee828e52f2a331f2c1043d4ff8b6ebcf69","path":"spells/scripts/Fight/karate chop.lua","mode":"damage","art":[153],"helper":[],"shots":[],"category":"physical"},{"key":"toxicspikes","name":"Toxic Spikes","type":"poison","hash":"48a18fd62325e0296e7fccfdc78c46507c9b2e8e3b3aa02e9baef1b3c841542b","path":"spells/scripts/Poison/toxic spikes.lua","mode":"damage","art":[191,143],"helper":["doPoison"],"shots":[10]},{"key":"crosschop","name":"Cross Chop","type":"fighting","hash":"2479f7e3b7892e3e3038b8cbaa99d6615e88752e32a577c8faf412712d70a162","path":"spells/scripts/Fight/cross chop.lua","mode":"area-damage","art":[154],"helper":[],"shots":[],"category":"physical"}];
 for(const v of cases){
  const {key,name,type,hash,path,helper}=v;a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:key!=='crosschop',distance:key==='crosschop'?1:4,originalRule:{sourcePower:key==='lick'?[]:[10],mechanics:helper}});
  const move=profile(catalog[key]).active[0],rule={condition:'awake',dispatch:'direct',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  const plan=BBTKArenaSourceFX.plan(move,origin,{x:origin.x+1,y:origin.y,z:origin.z});a(plan,key);
  a.deepEqual([...new Set(plan.projectiles.map(p=>p.id))],v.shots);
  if(key==='lick'){a.equal(move.kind,'control');a.equal(C.lickSpec(move).ms,10000);a(plan.magic.some(p=>p.id===181));}
  else {a(C.chopSpikeSpec(move),key);if(v.category)a.equal(B.moveDamageClass(move).effective,v.category);}
  if(key==='crosschop'){
   for(const dir of [0,1,2,3])a.equal(B.sourceAreaCells(move,{...origin,dir},null).length,3);
   a.equal(plan.magic.length,3);a(plan.magic.every(p=>p.id===154));
  }
  const passives=key==='crosschop'||key==='toxicspikes';
  if(passives){
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1,key);
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'wrong'}}}}).length,0,key);
  }
  for(const passive of passives?[false,true]:[false]){
   const p=passive?passiveProfile:profile,mt=match(key,'normal',p),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives:passive?rules:undefined}),e=make(),peer=make();
   if(!passive)for(const q of [e,peer])send(q,'host','cast',{slot:0});
   let found=null,born=0;
   for(let n=0;n<80&&!found;n++){const r=e.advance(),f=e.snapshot();a.deepEqual(r,peer.advance());a.deepEqual(f,peer.snapshot());found=r.find(x=>x.role==='host'&&x.type===(passive?'passive':'cast')&&x.accepted);if(found)born=f.clockMs;}
   a(found,key);const frame=e.snapshot();
   if(key==='lick'){a.equal(found.damage??0,0);a.equal(frame.guest.hp,100);a.equal(frame.guest.team[0].statuses.slow?.until,born+10000);a.equal(frame.guest.team[0].statuses.slow?.speedFactor,.5);}
   else {a.equal(found.damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move),key);a.equal(frame.guest.hp,100-found.damage);if(key==='toxicspikes')a.equal(frame.guest.team[0].statuses.poison?.until,born+20000);}
   a(frame.host.team[0].recharge[move.index]>born);a.equal(frame.host.timeline,null,key);e.close();peer.close();
  }
 }
 console.log('PASS LICK_KARATE_CHOP_TOXIC_SPIKES_CROSS_CHOP original mask, target art, poison/slow, exact passive pins and deterministic replay');
}

 
// Original wave masks, physical Dynamic Punch, and radial Air Slash.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 for(const v of [{"key":"psywave","name":"Psywave","type":"psychic","hash":"b6cf7445da8e41437971fc081cdcc7aee320edf6df2d8e7a83c1bf8146a19b93","path":"spells/scripts/Psychic/psywave.lua","mode":"area","art":[136],"helper":[],"shots":[],"category":"special","power":6,"passive":true},{"key":"dynamicpunch","name":"Dynamic Punch","type":"fighting","hash":"89e6be9c5596179da91e9e06a6efae25ec2ff6d459c3d5ab64c1c38f77302d79","path":"spells/scripts/Fight/dynamic punch.lua","mode":"damage","art":[200,149],"helper":["doConfusion"],"shots":[27],"category":"physical","power":14,"passive":true},{"key":"airslash","name":"Air Slash","type":"flying","hash":"fc9dae936b88dd09b745f83d02efe29c4f443dbfaa53cef3e76506284be4ddf2","path":"spells/scripts/Fly/air slash.lua","mode":"timed","art":[103,104,105,106],"helper":[],"shots":[],"category":"special","power":9,"passive":false},{"key":"dragonbreath","name":"Dragon Breath","type":"dragon","hash":"dec6a31f78584ad88098c368d5403b870783ee3f05044fbc09858240798860ba","path":"spells/scripts/Dragon/dragon breath.lua","mode":"area","art":[182],"helper":[],"shots":[],"category":"special","power":12,"passive":true}]){
  const {key,name,type,hash,path,helper,mode}=v;a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:mode==='damage',distance:4,originalRule:{sourcePower:[v.power],mechanics:helper}});
  const move=profile(catalog[key]).active[0],rule={condition:'awake',dispatch:'direct',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  a.equal(B.moveDamageClass(move).effective,v.category);
  if(mode==='timed'){
   a(C.airSlashSpec(move));
   const plan=C.fixedAreaPlan(move,origin,null);
   a.equal(plan.filter(p=>p.kind!=='flash').length,20);
   a.deepEqual(plan.filter(p=>p.kind==='flash').map(p=>[p.effect,p.x-origin.x,p.y-origin.y]),[[103,1,0],[104,2,1],[105,1,2],[106,0,1]]);
  }else{
   a(C.wavePunchSpec(move));
   const plan=BBTKArenaSourceFX.plan(move,origin,{x:origin.x+1,y:origin.y,z:origin.z});a(plan,key);
   a.deepEqual([...new Set(plan.projectiles.map(p=>p.id))],v.shots);
   if(mode==='area'){
    for(const dir of [0,1,2,3])a.equal(B.sourceAreaCells(move,{...origin,dir},null).length,12);
    a.equal(plan.magic.length,12);a(plan.magic.every(p=>p.id===v.art[0]));
   }else a(plan.magic.some(p=>p.id===200));
  }
  if(v.passive){
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1,key);
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'wrong'}}}}).length,0,key);
  }
  for(const passive of v.passive?[false,true]:[false]){
   const p=passive?passiveProfile:profile,mt=match(key,'normal',p),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives:passive?rules:undefined}),e=make(),peer=make();
   if(!passive)for(const q of [e,peer])send(q,'host','cast',{slot:0});
   let found=null,born=0,total=0,magic=new Set();
   for(let n=0;n<80;n++){
    const r=e.advance(),f=e.snapshot();a.deepEqual(r,peer.advance());a.deepEqual(f,peer.snapshot());
    for(const x of r.filter(x=>x.role==='host')){
     if(x.type===(passive?'passive':'cast')&&x.accepted){found=x;born=f.clockMs;}
     if(['cast','passive','area-phase','impact'].includes(x.type))total+=x.damage||0;
     for(const v of x.magic??[])magic.add(v.id);
    }
    if(found&&!f.host.timeline)break;
   }
   a(found,key);const frame=e.snapshot();
   a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move),key);
   if(key==='dynamicpunch')a.equal(frame.guest.team[0].statuses.confusion?.until,born+7000);
   if(key==='airslash')a(v.art.every(id=>magic.has(id)));
   a(frame.host.team[0].recharge[move.index]>born);a.equal(frame.host.timeline,null,key);e.close();peer.close();
  }
 }
 console.log('PASS PSYWAVE_DYNAMIC_PUNCH_AIR_SLASH_DRAGON_BREATH exact source masks, attack classes, status, active/passive replay');
}

 
// Source target strikes, fear-only Roar, dual-status Sludge and its
// cosmetic sky snapshot. The sky return must never cause a second hit.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 for(const v of [{"key":"pluck","name":"Pluck","type":"flying","hash":"dff23691a92e8239dc3235bb9e1a46a302cec7ec1dc9d0322c8c8a8dd6114529","path":"spells/scripts/Fly/pluck.lua","art":[121],"helper":[],"shots":[],"category":"physical","power":12},{"key":"roar","name":"Roar","type":"normal","hash":"9067d2f139f4a494d5152682678f5420791cd251ec3ee0d7af738ece09de5e01","path":"spells/scripts/Normal/roar.lua","art":[191],"helper":["doScareArea"],"shots":[],"power":0},{"key":"sludge","name":"Sludge","type":"poison","hash":"6e4170ed645f7e91e5a49b569766dfce453232db3e126f6c9f7152639d8f5601","path":"spells/scripts/Poison/sludge.lua","art":[144,141,143],"helper":["doSlow","doPoison"],"shots":[4],"category":"special","power":6},{"key":"spark","name":"Spark","type":"electric","hash":"b562f4cef688f23cabfd299342461e52c5d76b429360695fa81fd801565d490b","path":"spells/scripts/Electric/spark.lua","art":[125],"helper":[],"shots":[32],"category":"physical","power":7}]){
  const {key,name,type,hash,path,helper}=v;a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:key!=='roar',distance:4,originalRule:{sourcePower:v.power?[v.power]:[],mechanics:helper}});
  const move=profile(catalog[key]).active[0];
  if(v.category)a.equal(B.moveDamageClass(move).effective,v.category);
  const plan=BBTKArenaSourceFX.plan(move,origin,{x:origin.x+1,y:origin.y,z:origin.z});a(plan,key);
  if(key==='roar'){a(C.roarSpec(move));a.equal(B.sourceAreaCells(move,origin).length,36);}
  else a(C.pluckSludgeSparkSpec(move),key);
  a.deepEqual([...new Set(plan.projectiles.map(p=>p.id))],key==='sludge'?[]:v.shots);
  const mt=match(key,'normal'),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(grid.rows),fx2=BBTKArenaSourceFX.createStormFX(grid.rows),lookup=(k,i)=>profile(catalog[k]).active.find(m=>m.index===i);
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  let found=null,born=0,total=0,shots=[],magic=new Set();
  for(let n=0;n<6;n++){
   const r=e.advance(),fr=e.snapshot(),rr=peer.advance();a.deepEqual(r,rr);a.deepEqual(fr,peer.snapshot());
   const art=fx.update(fr,r,lookup);a.deepEqual(art,fx2.update(peer.snapshot(),rr,lookup));
   for(const shot of art.projectiles)shots.push({...shot,at:fr.clockMs});
   for(const x of r.filter(x=>x.role==='host')){
    if(x.type==='cast'&&x.accepted){found=x;born=fr.clockMs;}
    total+=x.damage||0;
    for(const v of x.magic??[])magic.add(v.id);
   }
  }
  a(found,key);const fr=e.snapshot();
  if(key==='roar'){a.equal(total,0);a.equal(fr.guest.hp,100);a.equal(fr.guest.team[0].statuses.fear?.until,born+7000);a(magic.has(191));}
  else a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move),key);
  if(key==='sludge'){
   a.equal(fr.guest.team[0].statuses.slow?.until,born+7000);a.equal(fr.guest.team[0].statuses.poison?.until,born+10000);
   a(magic.has(141)&&magic.has(143));
   a.deepEqual(shots.map(p=>[p.id,p.from.x,p.from.y,p.to.x,p.to.y,p.at-born]),[[4,5,5,-4,-5,0],[4,-4,-5,6,5,200]]);
  }
  a(fr.host.team[0].recharge[move.index]>born);a.equal(fr.host.timeline,null,key);e.close();peer.close();
 }
 console.log('PASS PLUCK_ROAR_SLUDGE_SPARK source masks, zero-HP fear, two helper gates, original sky snapshot and deterministic replay');
}

 
// Preserve the native Hyper Beam passive mask without modifying the
// learned active variant; Smoke Screen is a non-damaging live-area pulse.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 for(const v of [{"key":"smokescreen","name":"Smoke Screen","type":"ground","hash":"e84fb94cbf2baad13ee55676385fe6efebf705d4d7597f6e4d5e12de928be3fa","path":"spells/scripts/Ground/smoke screen.lua","art":[141],"helper":["doSlowArea"],"mode":"smoke","power":0},{"key":"slam","name":"Slam","type":"normal","hash":"147d9f615f93529968875bc38dd2930deebc77c18e45f87a7e3b9999ea29e8bb","path":"spells/scripts/Normal/slam.lua","art":[154],"helper":[],"category":"physical","mode":"damage","power":11},{"key":"thunder","name":"Thunder","type":"electric","hash":"2ebe10c02c66277f1e1c91dc5921dd5fbe7ac865270d0a7546ba733f3b69a286","path":"spells/scripts/Electric/thunder.lua","art":[125],"helper":["doSlowArea"],"category":"special","mode":"area","power":14},{"key":"hyperbeam","name":"Hyper Beam","type":"normal","hash":"9ddcb56e500464cd0e39b03625d6e07e47e02d5c1c0f57fd48f2e3cfdf1fd2d5","path":"spells/scripts/Normal/hyper beam.lua","art":[201,202],"helper":[],"mode":"nativeBeam","power":20}]){
  const {key,name,type,hash,path,helper,mode}=v;a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:mode==='damage',distance:6,originalRule:{sourcePower:v.power?[v.power]:[],mechanics:helper}});
  const native=mode==='nativeBeam',smoke=mode==='smoke';
  const rule={condition:'awake',dispatch:smoke?'timed':'direct',helper:native?'ice':type,chance:100,interval:2000,innerChance:100,sha256:hash,...(native?{variant:'nativeBeam'}:{})},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  const raw=profile(catalog[key]).active[0],planned=C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules);
  a.equal(planned.length,1,key);
  a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'wrong'}}}}).length,0,key);
  const move=planned[0].move;
  if(v.category)a.equal(B.moveDamageClass(move).effective,v.category);
  if(native){
   a(C.nativeBeamSpec(move));a.equal(C.nativeBeamSpec(raw),null);
   a.equal(B.sourceAreaCells(move,origin,{x:6,y:5,z:0}).length,18);
   a.equal(B.sourceAreaCells(raw,origin,{x:6,y:5,z:0}).length,6);
   const ids=new Set([[0,-1],[1,0],[0,1],[-1,0]].flatMap(([dx,dy])=>BBTKArenaSourceFX.plan(move,origin,{x:origin.x+dx,y:origin.y+dy,z:0}).magic.map(p=>p.id)));
   a.deepEqual([...ids].sort(),[201,202]);
  }else if(smoke){a(C.smokeScreenSpec(move));a.equal(C.recurrentCells(move,origin).length,20);}
  else{a(C.slamThunderSpec(move));if(key==='thunder')a.equal(B.sourceAreaCells(move,origin).length,24);}
  for(const passive of native?[true]:[false,true]){
   const p=passive?passiveProfile:profile,mt=match(key,'normal',p),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives:passive?rules:undefined}),e=make(),peer=make();
   if(!passive)for(const q of [e,peer])send(q,'host','cast',{slot:0});
   let found=null,born=0,total=0,pulses=[],firstSlow=null;
   for(let n=0;n<140;n++){
    const r=e.advance(),fr=e.snapshot();a.deepEqual(r,peer.advance());a.deepEqual(fr,peer.snapshot());
    for(const x of r.filter(x=>x.role==='host')){
     if(x.type===(passive?'passive':'cast')&&x.accepted){found=x;born=fr.clockMs;}
     total+=x.damage||0;if(x.type==='area-phase')pulses.push(fr.clockMs);
    }
    if(fr.guest.team[0].statuses.slow&&!firstSlow)firstSlow=fr.guest.team[0].statuses.slow.until;
    if(found&&!fr.host.timeline)break;
   }
   a(found,key);const fr=e.snapshot();
   if(smoke){a.equal(total,0);a.equal(fr.guest.hp,100);a.equal(firstSlow,born+5000);a.equal(fr.guest.team[0].statuses.slow?.until,firstSlow);a.equal(pulses.length,C.smokeCount(fr.digest,fr.host.member,move.index,born));a(pulses.length>=4&&pulses.length<=6);a(pulses.every((x,i)=>x===born+i*800));}
   else{a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move),key);if(key==='thunder')a.equal(fr.guest.team[0].statuses.slow?.until,born+5000);}
   a(fr.host.team[0].recharge[move.index]>born);a.equal(fr.host.timeline,null,key);e.close();peer.close();
  }
 }
 console.log('PASS SMOKE_SCREEN_SLAM_THUNDER_NATIVE_BEAM source hashes, distinct passive geometry, zero-damage recurrent slow and deterministic replay');
}


// Integrated source batch: exact pinned target/area/sequence/heal routes.
// No synthesized passive XML registrations; the forced fixtures exercise
// adapters, while the browser audit counts only installed real slots.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),bytes=fs.readFileSync('assets/source-spells/'+manifest.pack.file);
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),manifest.pack.sha256);
 const archive=JSON.parse(zlib.gunzipSync(Buffer.from(bytes.toString(),'base64')));
 for(const v of [{"key":"guillotine","name":"Guillotine","type":"normal","hash":"ef2ae3d4e4a277ea732a9417f8d90cf115eb4f00512444403374aeba0c768947","path":"spells/scripts/Normal/guillotine.lua","art":[132],"power":13,"category":"physical","passive":true,"shots":[],"mode":"direct"},{"key":"dragonclaw","name":"Dragon Claw","type":"dragon","hash":"ddff9ba484c8c2d4053f409de96f4b225fd38d432cf73d7190f40fdf1a5bd278","path":"spells/scripts/Dragon/dragon claw.lua","art":[123],"power":8,"category":"physical","passive":true,"shots":[],"mode":"direct"},{"key":"boneclub","name":"Bone Club","type":"ground","hash":"1aafe9aca19bd92ffa52cf7efbbdd749753025719bca68ee2f333e792dbab3f2","path":"spells/scripts/Ground/bone club.lua","art":[155],"power":7,"category":"physical","passive":false,"shots":[],"mode":"direct"},{"key":"hyperfang","name":"Hyper Fang","type":"normal","hash":"b961fecde817235ad9748f4be20e2679a440d1c3405dd02624ccde518e389e0e","path":"spells/scripts/Normal/hyper fang.lua","art":[191],"power":10,"category":"physical","passive":false,"shots":[],"mode":"direct"},{"key":"sonicboom","name":"Sonicboom","type":"normal","hash":"762987f6b82b1b7b5afecf3d87223136a4adb10c82877bb4e20139ade162525a","path":"spells/scripts/Normal/sonicboom.lua","art":[126],"power":9,"category":"special","shot":29,"passive":false,"shots":[29],"mode":"direct"},{"key":"stickthrow","name":"Stick Throw","type":"flying","hash":"7ffa81452d7593a384efce2c30816aa2314614f83f9d257b8c83745712faa9ca","path":"spells/scripts/Fly/stick throw.lua","art":[157],"power":7,"shot":22,"passive":false,"shots":[22],"mode":"direct"},{"key":"leafblade","name":"Leaf Blade","type":"grass","hash":"2170fe67e756a7f9675d36586131e57207c6b3fa24c9810c71d563d561ee3e42","path":"spells/scripts/Grass/leaf blade.lua","art":[162],"power":7,"shot":11,"offset":true,"category":"physical","passive":true,"shots":[11],"mode":"direct"},{"key":"gunkshot","name":"Gunk Shot","type":"poison","hash":"f3a5c3cb8d023cd82915683b1bf28c721052f2167c1cc16ea911de0f38a5a5a9","path":"spells/scripts/Poison/gunk shot.lua","art":[143,143],"power":13,"shot":11,"category":"physical","helper":{"kind":"poison","seconds":10,"chance":1,"effect":143},"call":"doPoison","passive":true,"shots":[11],"mode":"direct"},{"key":"iceshards","name":"Ice Shards","type":"ice","hash":"7b613bd002b579040948fdf2ffa13ba00d7b67d3ef3db56c0dddb4633338095b","path":"spells/scripts/Ice/ice shards.lua","art":[169,142],"power":7,"shot":8,"category":"physical","helper":{"kind":"freeze","seconds":5,"chance":0.2,"effect":142},"call":"doFreeze","passive":false,"shots":[8],"mode":"direct"},{"key":"eggbomb","name":"Egg Bomb","type":"normal","hash":"1a5fd55c0b30c77d0bbe135092a383f042ed3b145a2d5e0739ba197d26abf74e","path":"spells/scripts/Normal/egg bomb.lua","power":8,"category":"physical","art":[165],"shots":[9],"mask":[[1,1,1],[1,3,1],[1,1,1]],"passive":true,"mode":"area"},{"key":"bulletpunch","name":"Bullet Punch","type":"steel","hash":"ae60355103d0288a8e4fa2f2819b5b2c0594bd49ce53633d2f206585033054d5","path":"spells/scripts/Steel/bullet punch.lua","power":16,"category":"physical","art":[87,88,89,90],"shots":[],"mask":[[1,1,1],[1,1,1],[1,1,1],[0,2,0]],"passive":true,"mode":"area"},{"key":"electroball","name":"Electro Ball","type":"electric","hash":"75b029a22da8ef2cd44048ed510f25aaf340480494039c91651737808efc589f","path":"spells/scripts/Electric/electro ball.lua","power":9,"category":"special","art":[198],"shots":[],"mask":[[1,1,1],[1,2,1],[1,1,1]],"passive":true,"mode":"area"},{"key":"leafstorm","name":"Leaf Storm","type":"grass","hash":"94c9081d37918a09f3a5f62bf6e7e62bded84f7a7a3c33b34b4c468f68fb2736","path":"spells/scripts/Grass/leaf storm.lua","power":17,"category":"special","art":[175],"shots":[6],"passive":false,"mode":"shoot"},{"key":"furyattack","name":"Fury Attack","type":"normal","hash":"ab1ef2c40f855f5e713dd5cea7a6ebd1ecc39d5578b1964ea6ffc544ec0698c5","path":"spells/scripts/Normal/fury attack.lua","power":3,"art":[120,121],"shots":[12],"passive":true,"mode":"multi"},{"key":"volttackle","name":"Volt Tackle","type":"electric","hash":"ce67c60b99ba8a290a579a4ed1e6dc216b92a1ae0c09004ea938315a1a77d684","path":"spells/scripts/Electric/volt tackle.lua","power":12,"category":"physical","art":[114,125,153],"shots":[],"passive":true,"mode":"sequence","call":"doSlow"},{"key":"softboiled","name":"Softboiled","type":"normal","hash":"a79871a2e4406c3c020537d16d494bceb9a82b9033d6ee67eb36f228f32bf4f6","path":"spells/scripts/Normal/softboiled.lua","power":0,"art":[139],"shots":[],"passive":true,"mode":"heal"}]){
  const {key,name,type,hash,path,mode}=v;a.equal(archive.files[path].sha256,hash);
  catalog[key]=species(100,key,name,name,type);
  Object.assign(catalog[key].moves[0],{type,target:!['area','shoot'].includes(mode),distance:4,originalRule:{sourcePower:v.power?[v.power]:[],mechanics:v.call?[v.call]:[]}});
  const heal=mode==='heal',multi=mode==='multi',seq=mode==='sequence',shoot=mode==='shoot';
  const raw=profile(catalog[key]).active[0],rule={condition:heal?'injured':'awake',dispatch:heal?'heal':multi||seq||shoot?'timed':'direct',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},rules={schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:rule}}};
  if(v.category)a.equal(B.moveDamageClass(raw).effective,v.category,key);
  if(mode==='direct')a(C.batchDirectSpec(raw),key);
  if(mode==='area')a(C.batchAreaSpec(raw),key);
  if(heal){a(C.healSpec(raw),key);a.equal(B.sourceSpec(raw).caster,132);const passive=C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules)[0]?.move;a.equal(B.sourceSpec(passive).caster,139);}
  if(multi)a(C.multiHitSpec(raw),key);
  if(seq)a(C.voltTackleSpec(raw),key);
  if(shoot){a(C.shootSpec(raw),key);a.equal(C.fixedAreaPlan(raw,origin,{x:6,y:5,z:0}).filter(p=>p.kind!=='flash').length,68);}
  if(v.passive){
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,rules).length,1,key);
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[BBTKCombat.norm(name)]:{...rule,sha256:'wrong'}}}}).length,0,key);
  }
  if(!shoot&&!seq&&!multi){
   const plan=BBTKArenaSourceFX.plan(raw,origin,{x:6,y:5,z:0});a(plan,key);
   a.deepEqual([...new Set(plan.projectiles.map(p=>p.id))],v.shots,key);
   if(v.offset)a.deepEqual(plan.magic,[{id:162,x:7,y:6,z:0,delay:0}]);
  }
  for(const passive of v.passive?[false,true]:[false]){
   const p=passive?s=>s.key===key?passiveProfile(s):profile(s):profile,mt=match(key,'normal',p);
   // Start a healer below full HP through a real opposing cast. Arena
   // initialization deliberately normalizes HP regardless of save HP.
   const make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives:passive?rules:undefined}),e=make(),peer=make();
   if(heal){for(const q of [e,peer])send(q,'guest','cast',{slot:0});for(let n=0;n<10;n++){a.deepEqual(e.advance(),peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());}}
   const before=e.snapshot().host.hp;
   if(!passive)for(const q of [e,peer])send(q,'host','cast',{slot:0});
   let found=null,born=0,total=0,impacts=0;
   for(let n=0;n<140;n++){
    const r=e.advance(),fr=e.snapshot();a.deepEqual(r,peer.advance(),key);a.deepEqual(fr,peer.snapshot(),key);
    for(const x of r.filter(x=>x.role==='host')){
     if(x.type===(passive?'passive':'cast')&&x.accepted){found=x;born=fr.clockMs;}
     if(['cast','passive','area-phase','impact'].includes(x.type))total+=x.damage||0;
     if(x.type==='impact')impacts++;
    }
    if(found&&!fr.host.timeline)break;
   }
   a(found,key);const fr=e.snapshot();
   if(heal){a.equal(total,0,key);a(before<100,key);a(fr.host.hp>before,key);a.equal(found.heal,Math.round((fr.host.hp-before)*1000)/1000,key);}
   else{
    a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,raw),key);
    if(key==='gunkshot')a.equal(fr.guest.team[0].statuses.poison?.until,born+10000);
    if(key==='volttackle')a.equal(fr.guest.team[0].statuses.slow?.until,born+10000);
    if(multi){a(found.multiCount>=2&&found.multiCount<=5,key);a.equal(impacts,found.multiCount,key);}
   }
   a(fr.host.team[0].recharge[raw.index]>born,key);a.equal(fr.host.timeline,null,key);e.close();peer.close();
  }
 }
 console.log('PASS BUILD33_INTEGRATED_SOURCE_BATCH_16 literal target/area, projectile, passive multi-hit, Volt Tackle no invented recoil, bounded heal and replay');
}

 
// Next aggregate: exact sleep/health/reflect and charged-passive behavior.
{
 const mv=(move,type)=>({move,type,lvl:1,distance:4,cd:55,target:true,originalRule:{sourcePower:[8],mechanics:[]}});
 const add=(key,type,moves)=>{catalog[key]={...species(100,key,key,moves[0].move,type),moves};};
 const slot=(key,name)=>profile(catalog[key]).active.findIndex(m=>BBTKCombat.norm(m.move)===name),get=(key,name)=>profile(catalog[key]).active[slot(key,name)];
 const make=(mt,p=profile,sourceOwnedPassives)=>C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives});
 const step=(e,t)=>{while(e.snapshot().clockMs<t)e.advance();};
 const act=(e,role,slot)=>{send(e,role,'cast',{slot});return e.advance().find(r=>r.role===role&&r.type==='cast');};
 add('restorationroost','flying',[mv('Roost','flying')]);
 add('restorationkiss','normal',[mv('Lovely Kiss','normal')]);
 add('restorationwake','psychic',[mv('Hypnosis','psychic'),mv('Wake-Up Slap','fighting')]);
 add('restorationdream','psychic',[mv('Hypnosis','psychic'),mv('Dream Eater','psychic')]);
 add('restorationnight','ghost',[mv('Hypnosis','psychic'),mv('Nightmare','ghost')]);
 add('restorationreflect','psychic',[mv('Reflect','psychic')]);
 add('restorationsolar','grass',[{...mv('Solar Beam','grass'),target:false}]);
 const heal=get('restorationroost','roost');a.equal(C.healSpec(heal).fraction,.35);a.equal(BBTKArenaSourceFX.plan(heal,origin,{x:6,y:5,z:0}).magic[0].id,28);
 {
  const mt=match('restorationroost','hyperfang'),e=make(mt);
  a(act(e,'guest',0).damage>0);const before=e.snapshot().host.hp;
  const r=act(e,'host',0);a(r.accepted);a.equal(r.heal,Math.min(35,100-before));e.close();
 }
 {
  const mt=match('restorationkiss','hyperfang'),e=make(mt),m=get('restorationkiss','lovelykiss');
  a.equal(C.statusSpec(m).kind,'confusion');a.equal(BBTKArenaSourceFX.plan(m,origin,{x:6,y:5,z:0}).projectiles[0].id,13);
  a(act(e,'host',0).accepted);a.equal(e.snapshot().guest.team[0].statuses.confusion.until,3050);e.close();
 }
 for(const [key,name,foe] of [['restorationwake','wakeupslap','hyperfang'],['restorationdream','dreameater','hyperfang'],['restorationnight','nightmare','dragonclaw']]){
  const m=get(key,name),mt=match(key,foe),e=make(mt),peer=make(mt);
  a(C.sleepCombatSpec(m),name);a.equal(C.sleepCombatSpec({...m,_sourceSpec:{...B.sourceSpec(m),invented:true}}),null);
  for(const q of [e,peer]){
   if(name==='dreameater')a(act(q,'guest',0).damage>0);
   a(act(q,'host',slot(key,'hypnosis')).accepted);step(q,q.snapshot().host.castAt);
  }
  const before=e.snapshot().host.hp,expected=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m,{sleeping:true});
  const r=act(e,'host',slot(key,name)),rr=act(peer,'host',slot(key,name));
  a.deepEqual(r,rr);a.deepEqual(e.snapshot(),peer.snapshot());a.equal(r.damage,expected);a(r.damage>0);
  if(name==='wakeupslap')a.equal(e.snapshot().guest.team[0].statuses.sleep,undefined);
  else a(e.snapshot().guest.team[0].statuses.sleep);
  if(name==='dreameater')a.equal(r.heal,Math.min(30,100-before));else a.equal(r.heal,undefined);
  const awake=make(mt),r0=act(awake,'host',slot(key,name));
  a.equal(r0.damage,name==='wakeupslap'?C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m,{sleeping:false}):0);
  e.close();peer.close();awake.close();
 }
 const reflectRule={condition:'awake',dispatch:'buff',helper:'psychic',chance:100,interval:2000,innerChance:100,sha256:'a05bb9061b47ee586d45f3a41a311713d86a2b78fc4034f06a5d02597934cf4d'};
 const reflectSource={schema:1,rules:{restorationreflect:{reflect:reflectRule}}},rp=s=>s.key==='restorationreflect'?passiveProfile(s):profile(s);
 a.equal(C.reviewedPassivePlan(catalog.restorationreflect,rp(catalog.restorationreflect).passive,reflectSource).length,1);
 a.equal(C.reviewedPassivePlan(catalog.restorationreflect,rp(catalog.restorationreflect).passive,{schema:1,rules:{restorationreflect:{reflect:{...reflectRule,sha256:'invalid'}}}}).length,0);
 {
  const mt=match('restorationreflect','hyperfang',rp),e=make(mt,rp,reflectSource),peer=make(mt,rp,reflectSource);
  for(const q of [e,peer])step(q,2050);
  a.equal(e.snapshot().host.team[0].buffs.reflect.value,.2);
  for(const q of [e,peer])send(q,'guest','cast',{slot:0});
  const events=e.advance();a.deepEqual(events,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());
  const hit=events.find(r=>r.role==='guest'&&r.type==='cast'),ret=events.filter(r=>r.type==='reflect');
  a.equal(ret.length,1);a.equal(ret[0].damage,Math.min(8,Math.round(hit.damage*.2)));a.equal(e.snapshot().guest.hp,100-ret[0].damage);
  for(const q of [e,peer])send(q,'host','switch',{slot:1});
  a.deepEqual(e.advance(),peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());a.deepEqual(e.snapshot().host.team[0].buffs,{});
  e.close();peer.close();
 }
 const wakeRule={condition:'awake',dispatch:'direct',helper:'fighting',wakeSleep:true,chance:100,interval:2000,innerChance:100,sha256:'f41261e75810a3a570a1286526b9f8e075d0e73898d0c0a6a3ec2e40981a77d7'};
 const wp=s=>s.key==='restorationwake'?{...profile(s),active:profile(s).active.filter(m=>BBTKCombat.norm(m.move)!=='wakeupslap'),passive:[{...get(s.key,'wakeupslap'),passive:true}]}:profile(s);
 const wakeSource={schema:1,rules:{restorationwake:{wakeupslap:wakeRule}}};
 a.equal(C.reviewedPassivePlan(catalog.restorationwake,wp(catalog.restorationwake).passive,wakeSource).length,1);
 {
  const mt=match('restorationwake','hyperfang',wp),e=make(mt,wp,wakeSource);
  a(act(e,'host',0).accepted);step(e,2500);a.equal(e.snapshot().guest.team[0].statuses.sleep,undefined);
  a.equal(e.snapshot().guest.hp,100-C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,get('restorationwake','wakeupslap'),{sleeping:true}));e.close();
 }
 const solarRule={condition:'awake',dispatch:'timed',helper:'grass',chance:100,interval:2000,innerChance:100,sha256:'397cd5cae104567d322dc308e01bc10f9346a2b9b5eacb2f2c3c61eb29d4d323'};
 const sp=s=>s.key==='restorationsolar'?passiveProfile(s):profile(s),solarSource={schema:1,rules:{restorationsolar:{solarbeam:solarRule}}};
 a.equal(C.reviewedPassivePlan(catalog.restorationsolar,sp(catalog.restorationsolar).passive,solarSource).length,1);
 {
  const mt=match('restorationsolar','hyperfang',sp),e=make(mt,sp,solarSource),peer=make(mt,sp,solarSource);
  let release=0,charge=0,damage=0;
  for(let i=0;i<65;i++){const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());for(const q of es.filter(r=>r.role==='host'&&r.type==='area-phase')){if(q.magic.some(x=>x.id===189))charge=e.snapshot().clockMs;if(q.damage>0){release=e.snapshot().clockMs;damage+=q.damage;}}}
  a.equal(charge,2050);a.equal(release,3050);a.equal(damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,get('restorationsolar','solarbeam')));e.close();peer.close();
 }
 console.log('PASS BUILD33_SLEEP_RECOVERY_REFLECT_SOLAR source recovery, confusion, wake, sleep-only damage and healing, pinned reflect and charged passive replay');
}


// Build 33: source-pinned stateful buffs and shared attack-state semantics.
{
 const rows=[
  ['Focus','normal',139,{focus:.35},7000,'cc7623392c61228f62008a277281af1263ab3da8575ece476bd84c58a5fa3d6e'],
  ['Miracle Eye','psychic',138,{immuneBreak:1},5000,'df93d83a9bbf3a2e0ae54e43584a3b9639ec204fe50d64da19d982e717c21c21'],
  ['Dark Accurate','ghost',126,{immuneBreak:1},5000,'b192c9bf211d364ee34d403b3427d96c4585709b9587edd315be01e13371ecbf'],
  ['Invisible','ghost',128,{invisible:1},2900,'d9730ec0b21d29d5c75dfd8cb4cd1e62087fb913471e30744f3a95f35746c8ad'],
  ['Iron Defenses','normal',180,{defense:.35},5000,'8dc130dffeb8d55ad3ae28ec9752392df66c5821a41a2f55bd5e54c178944b27'],
  ['Furious Legs','fighting',24,{attack:.3,passiveChance:.5},7000,'0ba5aecfac869a318944d026e58602811f61f2dca2cc7117403637e5d8f99fab'],
  ['Ultimate Champion','fighting',23,{defense:.3,passiveChance:.5},7000,'f2450008869f28e64302538707e893754cb3c1a2d2ce83a8dc4848f56eba6a80'],
  ['Magic Coat','psychic',126,{reflect:.2},6000,'84343dd006d8d68850a8edd7a180e21f57a2afb3c36709cb48adff5de3deac22']
 ];
 const mv=(move,type)=>({move,type,lvl:1,distance:4,cd:55,target:true,originalRule:{sourcePower:[8],mechanics:[]}});
 const add=(key,type,moves)=>{catalog[key]={...species(100,key,key,moves[0].move,type),moves};};
 const get=(key,name)=>profile(catalog[key]).active.find(m=>BBTKCombat.norm(m.move)===name);
 const slot=(key,name)=>profile(catalog[key]).active.findIndex(m=>BBTKCombat.norm(m.move)===name);
 const act=(e,role,slot)=>{send(e,role,'cast',{slot});return e.advance().find(r=>r.role===role&&r.type==='cast');};
 const step=(e,t)=>{while(e.snapshot().clockMs<t&&!e.snapshot().outcome)e.advance();};
 const make=(h,g,p=profile,sourceOwnedPassives)=>C.createSkillDuel({match:match(h,g,p),arena:grid,catalog,profile:p,sourceOwnedPassives});
 for(const [name,type,fx,values,ms,sha256]of rows){
  const key='stateful'+BBTKCombat.norm(name),n=BBTKCombat.norm(name);
  add(key,type,[mv(name,type)]);const move=get(key,n),effect=C.buffSpec(move);
  a(effect,name);a.deepEqual(effect.values,values);a.equal(effect.ms,ms);
  a.equal(C.buffSpec({...move,_sourceSpec:{...B.sourceSpec(move),invented:true}}),null);
  a.equal(BBTKArenaSourceFX.plan(move,origin,{x:6,y:5,z:0}).magic[0].id,fx);
  const p=s=>s.key===key?passiveProfile(s):profile(s),rule={condition:'awake',dispatch:'buff',helper:type,chance:100,interval:2000,innerChance:100,sha256},source={schema:1,rules:{[key]:{[n]:rule}}};
  a.equal(C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,source).length,1,name);
  a.equal(C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,{schema:1,rules:{[key]:{[n]:{...rule,sha256:'wrong'}}}}).length,0,name);
  const e=make(key,'hyperfang',p,source),peer=make(key,'hyperfang',p,source);
  for(let i=0;i<41;i++){a.deepEqual(e.advance(),peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());}
  for(const [k,value]of Object.entries(values))a.deepEqual(e.snapshot().host.team[0].buffs[k],{value,until:2050+ms},name);
  step(e,2050+ms);a.deepEqual(e.snapshot().host.team[0].buffs,{},name+' expiration');e.close();peer.close();
 }
 add('focusedattacker','normal',[mv('Focus','normal'),mv('Hyper Fang','normal'),mv('Quick Attack','normal')]);
 {
  const h='focusedattacker',g='hyperfang',e=make(h,g),peer=make(h,g),mt=match(h,g);
  for(const q of [e,peer]){a(act(q,'host',slot(h,'focus')).accepted);step(q,500);}
  const m=get(h,'hyperfang'),expected=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m,{focus:.35});
  const hit=act(e,'host',slot(h,'hyperfang'));a.deepEqual(hit,act(peer,'host',slot(h,'hyperfang')));a.deepEqual(e.snapshot(),peer.snapshot());a.equal(hit.damage,expected);a.equal(e.snapshot().host.team[0].buffs.focus,undefined);
  a(expected>C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));e.close();peer.close();
 }
 add('focusedhealer','flying',[mv('Focus','normal'),mv('Roost','flying')]);
 {
  const e=make('focusedhealer','hyperfang');a(act(e,'guest',0).damage>0);const before=e.snapshot().host.hp;
  a(act(e,'host',slot('focusedhealer','focus')).accepted);step(e,e.snapshot().host.castAt);
  const r=act(e,'host',slot('focusedhealer','roost'));a.equal(r.heal,Math.round(Math.min(52.5,100-before)*1000)/1000);a.equal(e.snapshot().host.team[0].buffs.focus,undefined);e.close();
 }
 add('focusedstatus','normal',[mv('Focus','normal'),mv('Lovely Kiss','normal')]);
 {
  const e=make('focusedstatus','hyperfang');a(act(e,'host',slot('focusedstatus','focus')).accepted);step(e,e.snapshot().host.castAt);
  a(act(e,'host',slot('focusedstatus','lovelykiss')).accepted);a.equal(e.snapshot().guest.team[0].statuses.confusion.until,e.snapshot().clockMs+4500);a.equal(e.snapshot().host.team[0].buffs.focus,undefined);e.close();
 }
 add('immunitybreaker','psychic',[mv('Miracle Eye','psychic'),mv('Hyper Fang','normal'),mv('Quick Attack','normal')]);
 add('immunitytarget','ghost',[mv('Nightmare','ghost')]);
 {
  const h='immunitybreaker',g='immunitytarget',e=make(h,g),mt=match(h,g);
  a(act(e,'host',slot(h,'miracleeye')).accepted);step(e,e.snapshot().host.castAt);
  const m=get(h,'hyperfang'),expected=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m,{immuneBreak:true});
  a(expected>0);a.equal(C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m),0);
  a.equal(act(e,'host',slot(h,'hyperfang')).damage,expected);a.equal(e.snapshot().host.team[0].buffs.immuneBreak,undefined);
  step(e,e.snapshot().host.castAt);a.equal(act(e,'host',slot(h,'quickattack')).damage,0);e.close();
 }
 {
  const e=make('statefulinvisible','hyperfang');
  a(act(e,'host',0).accepted);a.equal(act(e,'guest',0).damage,0);a.equal(e.snapshot().host.hp,100);
  step(e,2950);a.deepEqual(e.snapshot().host.team[0].buffs,{});e.close();
 }
 console.log('PASS BUILD33_STATEFUL_BUFFS source pin, expiry, Focus launch/heal/status, one-use immunity and Invisible impact protection');
}


// Build33: source shoot, storm and target sequence aggregate.
{
 const cases=[
  ['Thrash','normal','shoot',186,36,null,[]],
  ['Multi-Kick','fighting','shoot',151,21,null,[]],
  ['Vital Throw','fighting','shoot',153,27,null,[],'5e2543f7cb545d1780d383de2e8c7d1f7f3b767d5c4d2a2b87902ffba64edcc5'],
  ['Epicenter','ground','shoot',185,null,null,[]],
  ['Inferno','fire','shoot',159,null,'burn',['doFireArea']],
  ['Great Love','normal','shoot',150,13,'confusion',['doConfusionArea'],'c97b7ed090d8c183acc5250aab511fb93726444682aa35634786cede0fc72b71'],
  ['Egg Rain','ghost','storm',165,9,null,[]],
  ['Shadow Storm','ghost','storm',127,14,null,[]],
  ['Silver Wind','bug','timed',105,null,null,[]],
  ['Sacred Fire','fire','immediate',182,2,'burn',['doFireArea']],
  ['Bone Slash','ground','sequence',155,5,null,[]]
 ];
 const enemy='areaaggregateenemy';
 catalog[enemy]=species(63,enemy,'Enemy','Tackle','psychic');catalog[enemy].moves[0].type='normal';catalog[enemy].moves[0].target=true;
 for(const [name,type,mode,art,shot,status,mechanics,hash]of cases){
  const key='areaaggregate'+BBTKCombat.norm(name),n=BBTKCombat.norm(name);
  catalog[key]=species(100,key,name,name,type);Object.assign(catalog[key].moves[0],{type,target:['immediate','sequence'].includes(mode),originalRule:{sourcePower:[8],mechanics}});
  const m=profile(catalog[key]).active[0],spec=B.sourceSpec(m),select=mode==='shoot'?C.shootSpec:mode==='storm'?C.stormSpec:mode==='timed'?C.fixedAreaSpec:mode==='immediate'?C.sourceBombSpec:C.multiHitSpec;
  a(select(m),name+' source '+JSON.stringify(spec));a.equal(select({...m,_sourceSpec:{...spec,unreviewed:true}}),null,name);
  if(mode==='shoot'){a.equal(C.shootSpec(m).projectile,shot);a.equal(C.shootSpec(m).art,art);}
  if(mode==='storm'){a.equal(C.stormSpec(m).projectile,shot);a.equal(C.stormSpec(m).art,art);}
  if(mode==='immediate')a(BBTKArenaSourceFX.plan(m,origin,{x:6,y:5,z:0}).magic.some(x=>x.id===art));
  if(mode==='sequence')a.equal(BBTKArenaSourceFX.sequencePlan(m,origin,{x:6,y:5,z:0},5).hits.length,5);
  let pt={x:6,y:5,z:0};
  if(mode==='shoot'||mode==='timed'||mode==='storm'){
   const candidates=mode==='storm'?C.stormCells(m,origin):C.fixedAreaPlan(m,origin,pt);
   a(candidates?.length,name+' valid source area');
   const choices=candidates.filter(v=>v.kind!=='flash'&&Math.max(Math.abs(v.x-origin.x),Math.abs(v.y-origin.y))<=4&&(v.x!==origin.x||v.y!==origin.y));
   a(choices.length,name+' reachable area');pt=choices.find(v=>v.x===6&&v.y===5)||choices.find(v=>v.x>origin.x&&Math.abs(v.y-origin.y)<=v.x-origin.x)||choices[0];
  }
  const arena={...grid,guest:{x:pt.x,y:pt.y}},mt=match(key,enemy),make=()=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make();
  for(const q of [e,peer])send(q,'host','cast',{slot:0});let total=0,accepted=false;
  for(let i=0;i<100;i++){
   const es=e.advance();a.deepEqual(es,peer.advance(),name+' deterministic events');a.deepEqual(e.snapshot(),peer.snapshot(),name+' deterministic frame');
   for(const r of es.filter(r=>r.role==='host'&&['cast','impact','area-phase'].includes(r.type))){total+=r.damage||0;if(r.type==='cast')accepted=r.accepted;}
  }
  a(accepted,name+' valid cast');a(total>0,name+' actual damage');a.equal(Math.round(total*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m),name+' finite damage budget');
  if(status)a(e.snapshot().guest.team[0].statuses[status],name+' original status');
  e.close();peer.close();
  if(hash){
   const rule={condition:'awake',dispatch:'timed',helper:type,chance:100,interval:2000,innerChance:100,sha256:hash},source={schema:1,rules:{[key]:{[n]:rule}}};
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,source).length,1,name+' source passive');
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{[n]:{...rule,sha256:'bad'}}}}).length,0,name+' wrong source hash');
  }
 }
 console.log('PASS BUILD33_AREA_ATTACK_BATCH source shoot without fake projectiles, exact storm/line/bomb/sequence, bounded damage and pinned passives');
}


// Build33 support and registered native area variants.
{
 const mv=(move,type,mechanics=[])=>({move,type,lvl:1,distance:4,cd:55,target:false,originalRule:{sourcePower:[8],mechanics}});
 const add=(key,type,moves)=>{catalog[key]={...species(100,key,key,moves[0].move,type),moves};};
 const get=(key,name)=>profile(catalog[key]).active.find(m=>BBTKCombat.norm(m.move)===name);
 const slot=(key,name)=>profile(catalog[key]).active.findIndex(m=>BBTKCombat.norm(m.move)===name);
 const act=(e,role,slot)=>{send(e,role,'cast',{slot});return e.advance().find(r=>r.role===role&&r.type==='cast');};
 const step=(e,t)=>{while(e.snapshot().clockMs<t&&!e.snapshot().outcome)e.advance();};
 const make=(h,g,p=profile,sourceOwnedPassives,arena=grid)=>C.createSkillDuel({match:match(h,g,p),arena,catalog,profile:p,sourceOwnedPassives});
 add('supportenemy','psychic',[mv('Tackle','normal')]);
 const directCases=[
  ['Icy Wind','ice',[169],['doFreezeArea'],'ice','23a7921befc0f7d00ca6f80a9ce80482f2aad7603cc853b674f8cd8d79da6050'],
  ['Round','normal',[147,148],[],'normal','e10148545a076355b7ff16b5aaa9a5ab7615eeef6122fcd3ddc636cac2e6b54c'],
  ['Super Vines','grass',[79,80,81,82,175],[],'grass','2c7b08538f0f28cb1477be00ba6ee5f91bb64f5246d1afe17cae1119d89a51d3']
 ];
 for(const [name,type,art,helpers,gate,sha256]of directCases){
  const n=BBTKCombat.norm(name),key='support'+n;add(key,type,[mv(name,type,helpers)]);
  const m=get(key,n),spec=B.sourceSpec(m),effect=C.remainingAreaSpec(m),pt={x:5,y:4,z:0};
  a(effect,name);a.equal(C.remainingAreaSpec({...m,_sourceSpec:{...spec,bogus:true}}),null);
  const plan=BBTKArenaSourceFX.plan(m,origin,pt);a(art.every(id=>plan.magic.some(q=>q.id===id)),name+' exact art');
  const arena={...grid,guest:{x:pt.x,y:pt.y}},mt=match(key,'supportenemy'),e=make(key,'supportenemy',profile,undefined,arena),peer=make(key,'supportenemy',profile,undefined,arena);
  const hit=act(e,'host',0);a.deepEqual(hit,act(peer,'host',0));a.deepEqual(e.snapshot(),peer.snapshot());a(hit.accepted);a.equal(hit.damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));
  if(n==='round')a.equal(e.snapshot().guest.team[0].statuses.confusion.until,10050);
  if(n==='icywind'){a.equal(effect.castHelper.chance,.2);a.equal(effect.castHelper.ms,5000);}
  e.close();peer.close();
  const rule={condition:'awake',dispatch:'direct',helper:gate,chance:100,interval:2000,innerChance:100,sha256},p=s=>s.key===key?passiveProfile(s):profile(s),source={schema:1,rules:{[key]:{[n]:rule}}};
  a.equal(C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,source).length,1,name+' registered passive');
  a.equal(C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,{schema:1,rules:{[key]:{[n]:{...rule,sha256:'bad'}}}}).length,0);
 }
 add('supportnativefrost','ice',[mv('Frost Breath','ice')]);
 const frostRule={condition:'awake',dispatch:'direct',helper:'ice',variant:'nativeFrost',chance:100,interval:2000,innerChance:100,sha256:'0b05f1f66824a6ab72c570c50f6108c0dbe9f17b8a6f82a15b367f1fabed9ab9'};
 const fp=s=>s.key==='supportnativefrost'?passiveProfile(s):profile(s),fs={schema:1,rules:{supportnativefrost:{frostbreath:frostRule}}};
 {
  const raw=fp(catalog.supportnativefrost).passive,planned=C.reviewedPassivePlan(catalog.supportnativefrost,raw,fs);
  a.equal(planned.length,1);a.equal(planned[0].move.type,'flying');a.equal(planned[0].move.balance.power,7);a.equal(planned[0].effect.helper.ms,7000);
  a.equal(C.reviewedPassivePlan(catalog.supportnativefrost,raw,{schema:1,rules:{}}).length,0);
  a.equal(C.reviewedPassivePlan(catalog.supportnativefrost,raw,{schema:1,rules:{supportnativefrost:{frostbreath:{...frostRule,sha256:'bad'}}}}).length,0);
  a(B.sourceSpec(raw[0]).timed);a(BBTKArenaSourceFX.plan(planned[0].move,origin,{x:5,y:4,z:0}).magic.some(q=>q.id===29));
  const arena={...grid,guest:{x:5,y:4}},e=make('supportnativefrost','supportenemy',fp,fs,arena),peer=make('supportnativefrost','supportenemy',fp,fs,arena);
  let hit;for(let i=0;i<41;i++){const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());hit=es.find(r=>r.role==='host'&&r.type==='passive')||hit;}
  a(hit&&hit.damage>0);a.equal(hit.damage,C.directAmount(match('supportnativefrost','supportenemy',fp).host.team[0],match('supportnativefrost','supportenemy',fp).guest.team[0],catalog,planned[0].move));e.close();peer.close();
 }
 add('supporthealarea','normal',[mv('Healarea','normal')]);
 add('supportprotection','normal',[mv('Focus','normal'),mv('Protection','normal')]);
 add('supportemergency','normal',[mv('Calm Mind','psychic'),mv('Emergency Call','normal')]);
 {
  const m=get('supporthealarea','healarea');a.equal(C.healSpec(m).fraction,.4);a(BBTKArenaSourceFX.plan(m,origin,{x:6,y:5,z:0}).magic.every(q=>q.id===23));
  const rule={condition:'injured',dispatch:'heal',helper:'normal',chance:100,interval:2000,innerChance:100,sha256:'89e775ada6ed0fbf0d920c28e9461765a6bdf713036448d8a8b76e76837374ec'};
  a.equal(C.reviewedPassivePlan(catalog.supporthealarea,passiveProfile(catalog.supporthealarea).passive,{schema:1,rules:{supporthealarea:{healarea:rule}}}).length,1);
  const e=make('supporthealarea','hyperfang');a(act(e,'guest',0).damage>0);const hp=e.snapshot().host.hp;const r=act(e,'host',0);a(r.accepted);a.equal(r.heal,Math.round(Math.min(40,100-hp)*1000)/1000);e.close();
 }
 {
  const m=get('supportprotection','protection'),plan=BBTKArenaSourceFX.plan(m,origin,{x:6,y:5,z:0});a(plan.magic.some(q=>q.id===180));a(plan.magic.some(q=>q.id===25));
  const e=make('supportprotection','hyperfang');a(act(e,'host',slot('supportprotection','focus')).accepted);step(e,e.snapshot().host.castAt);
  a(act(e,'host',slot('supportprotection','protection')).accepted);a.equal(e.snapshot().host.team[0].buffs.defense.until,e.snapshot().clockMs+15000);a.equal(e.snapshot().host.team[0].buffs.focus,undefined);e.close();
 }
 {
  const e=make('supportemergency','growlithe'),m=get('supportemergency','emergencycall');a(C.supportUtilitySpec(m));a(BBTKArenaSourceFX.plan(m,origin,{x:6,y:5,z:0}).magic.every(q=>q.id===24));
  a(act(e,'host',slot('supportemergency','calmmind')).accepted);a(act(e,'guest',0).accepted);step(e,1200);
  a(e.snapshot().host.team[0].statuses.burn);a(e.snapshot().host.team[0].buffs.attack);
  a(act(e,'host',slot('supportemergency','emergencycall')).accepted);a.equal(e.snapshot().host.team[0].statuses.burn,undefined);a.equal(e.snapshot().host.team[0].buffs.attack,undefined);e.close();
 }
 add('supportpowergem','rock',[mv('Power Gem','rock')]);
 {
  const m=get('supportpowergem','powergem'),plan=C.fixedAreaPlan(m,origin,{x:6,y:5,z:0});a(plan?.length&&plan.length<=48);a(plan.some(q=>q.effect===115&&q.impact===172));
  const rule={condition:'awake',dispatch:'timed',helper:'flying',chance:100,interval:2000,innerChance:100,sha256:'874998a065216398d942e5a7de9ae42b0bd391946e276aee6140c1ef9b328e2c'};
  a.equal(C.reviewedPassivePlan(catalog.supportpowergem,passiveProfile(catalog.supportpowergem).passive,{schema:1,rules:{supportpowergem:{powergem:rule}}}).length,1);
  const pt=plan.find(q=>q.x>origin.x&&Math.abs(q.y-origin.y)<q.x-origin.x&&Math.max(Math.abs(q.x-origin.x),Math.abs(q.y-origin.y))<=4);a(pt);
  const arena={...grid,guest:{x:pt.x,y:pt.y}},e=make('supportpowergem','supportenemy',profile,undefined,arena),peer=make('supportpowergem','supportenemy',profile,undefined,arena);
  for(const q of [e,peer])send(q,'host','cast',{slot:0});let damage=0;
  for(let i=0;i<30;i++){const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());damage+=es.filter(q=>q.role==='host').reduce((n,q)=>n+(q.damage||0),0);a(JSON.stringify(e.snapshot()).length<8192);}
  a.equal(damage,C.directAmount(match('supportpowergem','supportenemy').host.team[0],match('supportpowergem','supportenemy').guest.team[0],catalog,m));a(damage>0);e.close();peer.close();
 }
 require('../src/lan-visual.js');
 for(const [name,type,look,variant,sha256]of [['Acid Armor','poison',997,null,'5857898999dcd054a2cca72cf3041eb788bd44604451ca2da250f96b6ee56148'],['Substitute','normal',1019,'nativeSubstitute','f180a6013bd2cd8b0fa06bf5a63a51511d007011e6cf1672a45d14d747d90341']]){
  const n=BBTKCombat.norm(name),key='support'+n;add(key,type,[mv(name,type)]);
  const p=s=>s.key===key?passiveProfile(s):profile(s),rule={condition:'awake',dispatch:'buff',helper:type,chance:100,interval:2000,innerChance:100,sha256,...(variant?{variant}:{})},source={schema:1,rules:{[key]:{[n]:rule}}};
  const plans=C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,source);a.equal(plans.length,1,name);a.equal(plans[0].effect.values.protect,.5);a.equal(plans[0].effect.look.id,look);
  a.equal(C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,{schema:1,rules:{[key]:{[n]:{...rule,sha256:'bad'}}}}).length,0);
  const e=make(key,'hyperfang',p,source),v=BBTKLANVisual.create();step(e,2050);let f=e.snapshot();a.equal(f.host.team[0].buffs.sourcePose.value,look);a.equal(v.update(f).host.look,look);
  if(variant){a.equal(f.host.team[0].buffs.substituteLock.value,1);send(e,'host','move',{dx:0,dy:1});e.advance();a.equal(e.snapshot().host.y,f.host.y);}
  step(e,6950);f=e.snapshot();a.equal(v.update(f).host.look,undefined);a(f.host.team[0].buffs.protect);
  step(e,7050);a.equal(e.snapshot().host.team[0].buffs.protect,undefined);e.close();
 }
 console.log('PASS BUILD33_SUPPORT_AREA_AGGREGATE native frost, exact area helpers, support healing/cleanse/focus and source outfits');
}


// Installed Egg Rain may carry a different learned label. The exact
// reviewed Ghost storm controls damage and immunity, not the label.
{
 const key='eggRainDisplayLabel',foe='eggRainGhostTarget',normal='eggRainNormalTarget';
 catalog[key]=species(113,key,'Chansey','Egg Rain','normal');
 catalog[key].moves[0].type='normal';
 catalog[foe]=species(92,foe,'Gastly','Tackle','ghost');catalog[foe].moves[0].type='normal';
 catalog[normal]=species(52,normal,'Meowth','Tackle','normal');catalog[normal].moves[0].type='normal';
 const m=profile(catalog[key]).active[0];
 a.equal(C.stormSpec(m).element,'ghost');a.equal(C.stormSpec({...m,_sourceSpec:{...B.sourceSpec(m),unreviewed:true}}),null);
 for(const g of [foe,normal]){
  const mt=match(key,g),e=C.createSkillDuel({match:mt,arena:grid,catalog,profile}),peer=C.createSkillDuel({match:mt,arena:grid,catalog,profile});
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  const expected=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m),ghost=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,{...m,type:'ghost'});
  a.equal(expected,ghost);if(g===normal)a.equal(expected,0);else a(expected>0);
  let total=0;
  for(let i=0;i<50;i++){const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());total+=es.filter(q=>q.role==='host').reduce((n,q)=>n+(q.damage||0),0);}
  a.equal(Math.round(total*1000)/1000,expected);e.close();peer.close();
 }
 console.log('PASS BUILD33_EGG_RAIN_ELEMENT exact storm element overrides label and governs immunity');
}


// Native Substitute is an XML-only learned passive in the installed roster.
// Synthetic originalRule must not be a prerequisite for the pinned variant.
{
 const raw={move:'Substitute',kind:'support',type:'normal',index:0,lvl:1,cd:55,distance:4,target:false,passive:true};
 const key='nativeSubstituteNoLearnedRule',s={...species(122,key,'Mr. Mime','Substitute','psychic'),moves:[raw]};
 const rule={condition:'awake',dispatch:'buff',helper:'normal',variant:'nativeSubstitute',chance:40,interval:2000,innerChance:20,sha256:'f180a6013bd2cd8b0fa06bf5a63a51511d007011e6cf1672a45d14d747d90341'};
 const source={schema:1,rules:{[key]:{substitute:rule}}};
 const plans=C.reviewedPassivePlan(s,[raw],source);a.equal(plans.length,1);
 a.equal(plans[0].move.originalRule,undefined);
 a.deepEqual(plans[0].effect.values,{protect:.5,substituteLock:1});
 a.equal(plans[0].effect.requiresUnprotected,true);
 a.equal(plans[0].effect.look.id,1019);
 a.equal(C.buffSpec(raw),null);
 a.equal(C.buffSpec({...plans[0].move,_sourceOwnedPassive:false}),null);
 a.equal(C.buffSpec({...plans[0].move,_sourceSpec:{...B.sourceSpec(plans[0].move),outfit:997}}),null);
 a.equal(C.reviewedPassivePlan(s,[raw],{schema:1,rules:{}}).length,0);
 a.equal(C.reviewedPassivePlan(s,[raw],{schema:1,rules:{[key]:{substitute:{...rule,sha256:'wrong'}}}}).length,0);
 console.log('PASS BUILD33_NATIVE_SUBSTITUTE_XML_ONLY pinned native rule, no fabricated learned metadata, protection gate');
}


// Legacy installed Bone Slash is marked target=false, but the archived
// sequence explicitly hits only the selected target. Check the real flag
// combination without broadening other multi-hit gates.
{
 const key='boneslashLegacyAreaFlag';
 catalog[key]=species(104,key,'Cubone','Bone Slash','ground');
 Object.assign(catalog[key].moves[0],{type:'ground',target:false,originalRule:{sourcePower:[4],mechanics:[]}});
 const m=profile(catalog[key]).active[0];
 a.equal(m.balance.aoe,true);a.equal(B.sourceSpec(m).single,true);a.equal(C.multiHitSpec(m).multi,'bone');
 a.equal(C.multiHitSpec({...m,_sourceSpec:{...B.sourceSpec(m),single:false}}),null);
 a.equal(C.multiHitSpec({...m,move:'Bone Rush'}),null);
 const mt=match(key,'hyperfang'),e=C.createSkillDuel({match:mt,arena:grid,catalog,profile}),peer=C.createSkillDuel({match:mt,arena:grid,catalog,profile});
 for(const q of [e,peer])send(q,'host','cast',{slot:0});
 let cast,hits=[];
 for(let i=0;i<30;i++){
  const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());
  cast=es.find(q=>q.role==='host'&&q.type==='cast')||cast;
  hits.push(...es.filter(q=>q.role==='host'&&q.type==='impact'));
 }
 a(cast?.accepted);a(cast.multiCount>=2&&cast.multiCount<=5);a.equal(hits.length,cast.multiCount);
 a(hits.every(q=>q.target===mt.guest.team[0].id));
 a.equal(Math.round(hits.reduce((n,q)=>n+q.damage,0)*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));
 e.close();peer.close();
 console.log('PASS BUILD33_BONE_SLASH_LEGACY_FLAG exact target sequence with installed area hint');
}


// Source typed sequence and identity-bound delayed snapshots.
{
 const cases=[['Tri-Attack','normal'],['Water Sport','water'],['Seed Bomb','grass']];
 for(const [name,type]of cases){
  const n=BBTKCombat.norm(name),key='nextaggregate'+n,typed=n==='triattack';
  catalog[key]=species(100,key,name,name,type);Object.assign(catalog[key].moves[0],{type,target:typed,originalRule:{sourcePower:[8],mechanics:typed?['doFire','doSlow','doFreeze']:[]}});
  const m=profile(catalog[key]).active[0],spec=B.sourceSpec(m),select=typed?C.triAttackSpec:C.snapshotAreaSpec;
  a(select(m),name);a.equal(select({...m,_sourceSpec:{...spec,unreviewed:true}}),null);
  if(typed){const plan=BBTKArenaSourceFX.sequencePlan(m,origin,{x:6,y:5,z:0});a.equal(plan.projectile,14);a.deepEqual(plan.hits.map(p=>[p.delay,p.effect]),[[400,184],[800,184],[1200,184]]);}
  else{a(C.fixedAreaPlan(m,origin,{x:6,y:5,z:0}).some(p=>p.x===6&&p.y===5));const art=C.snapshotArtSchedule(m,origin,'a'.repeat(64),'host:0',m.index,50);a(art.length&&art.length<=160);a(art.every(p=>p.magic?p.magic.id===select(m).art:p.shot.id===select(m).projectile));}
  const mt=match(key,'hyperfang'),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make();
  const visual=BBTKArenaSourceFX.createStormFX(grid.rows),sequence=BBTKArenaSourceFX.createSequenceFX(),moves=(k,i)=>profile(catalog[k]).active.find(p=>p.index===i);
  for(const q of [e,peer])send(q,'host','cast',{slot:0});let total=0,impactTimes=[],art=new Set(),shots=new Set(),launch;
  for(let i=0;i<31;i++){
   const es=e.advance(),f=e.snapshot();a.deepEqual(es,peer.advance());a.deepEqual(f,peer.snapshot());a(JSON.stringify(f).length<8192);
   if(i===0)launch=f.host.timeline;
   for(const r of es.filter(p=>p.role==='host'&&['impact','area-phase'].includes(p.type)))if(r.damage>0){total+=r.damage;impactTimes.push(f.clockMs);}
   for(const fx of [visual.update(f,es,moves),sequence.update(f,es,moves),BBTKArenaSourceFX.confirmedAreaFX(es)]){fx.magic.forEach(p=>art.add(p.id));fx.projectiles.forEach(p=>shots.add(p.id));}
  }
  a(total>0,name+' damage');
  if(typed){
   a.deepEqual(launch.hits.map(p=>p.at),[450,850,1250]);a(launch.hits.every(p=>['fire','electric','ice','normal'].includes(p.type)));
   a.equal(Math.round(total*1000)/1000,Math.round(launch.hits.reduce((n,p)=>n+p.amount,0)*1000)/1000);a(art.has(184)&&shots.has(14));
   const rule={condition:'awake',dispatch:'timed',helper:'normal',chance:100,interval:2000,innerChance:100,sha256:'892f91bf1cb5a8e67a3a0c0af1b42cc61bb435aa762611f3b91e4098385b39a5'},source={schema:1,rules:{[key]:{triattack:rule}}};
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,source).length,1);
   a.equal(C.reviewedPassivePlan(catalog[key],passiveProfile(catalog[key]).passive,{schema:1,rules:{[key]:{triattack:{...rule,sha256:'wrong'}}}}).length,0);
  }else{
   a.deepEqual(impactTimes,[50+select(m).delay]);a(art.has(select(m).art)&&shots.has(select(m).projectile));
   const expected=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m);
   if(n==='watersport'){a.equal(total,expected);a(art.has(174));}else a(total===expected||total===Math.round(expected*500)/1000);
  }
  e.close();peer.close();
  const evaded=make();send(evaded,'host','cast',{slot:0});evaded.advance();send(evaded,'guest','switch',{slot:1});evaded.advance();
  for(let i=0;i<30;i++)a(evaded.advance().every(r=>r.role!=='host'||!r.damage));a.equal(evaded.snapshot().guest.hp,100);evaded.close();
 }
 {
  const key='nextaggregateseedbomb',enemy='hyperfang',mt=match(key,enemy),e=C.createSkillDuel({match:mt,arena:grid,catalog,profile});
  send(e,'guest','cast',{slot:0});a(e.advance().find(r=>r.role==='guest'&&r.type==='cast').damage>0);const before=e.snapshot().host.hp;
  send(e,'host','cast',{slot:0});e.advance();let hit;
  for(let i=0;i<20;i++)hit=e.advance().find(r=>r.role==='host'&&r.type==='area-phase')||hit;
  a(hit?.damage>0);a([Math.min(10,100-before),Math.min(20,100-before)].some(h=>Math.abs(h-hit.heal)<.001));e.close();
 }
 console.log('PASS BUILD33_TYPED_SNAPSHOT_AGGREGATE deterministic typed weights, delayed identity hits, source projectile zero, Seed Bomb heal and switch cancellation');
}


// Exact source live phases and one-shot Crusher Stomp. Art chunks carry
// no additional damage. Compare the stationary fixture to the source
// geometry, then verify the moving caster uses a live centre.
{
 catalog.phaseenemy=species(100,'phaseenemy','Enemy','Tackle','psychic');catalog.phaseenemy.moves[0].type='normal';
 for(const [name,type,mechanics,art]of [
  ['Night Slash','dark',[],[95,96,97,98,115]],
  ['Magma Storm','fire',['doFireArea'],[165,163,164]],
  ['Psyusion','psychic',['doConfusionArea'],[135,134,136]],
  ['Squishy Licking','normal',['doSlowArea'],[181]],
  ['Crusher Stomp','ground',['doSlowArea'],[154,185]]]){
  const n=BBTKCombat.norm(name),key='phase'+n;
  catalog[key]=species(100,key,name,name,type);Object.assign(catalog[key].moves[0],{type,target:false,originalRule:{sourcePower:[6],mechanics}});
  const m=profile(catalog[key]).active[0],select=n==='crusherstomp'?C.crusherStompSpec:C.livePhaseSpec,effect=select(m),spec=B.sourceSpec(m);
  a(effect,name+' exact source');a.equal(select({...m,_sourceSpec:{...spec,unknown:true}}),null);
  const p=C.fixedAreaPlan(m,origin,{x:6,y:5,z:0});
  a(p&&art.every(id=>p.some(v=>v.effect===id)),name+' source art');
  const b=p.find(v=>v.kind!=='flash'&&v.x===6&&v.y===5)||p.find(v=>v.kind!=='flash'&&Math.abs(v.x-5)<=4&&Math.abs(v.y-5)<=4&&v.x!==5);
  a(b,name+' reachable source cell');
  const arena={...grid,guest:{x:b.x,y:b.y}},mt=match(key,'phaseenemy'),make=()=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make(),observed=new Set();
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  let cast,total=0,hitCount=0;
  for(let i=0;i<42;i++){
   const es=e.advance(),f=e.snapshot();a.deepEqual(es,peer.advance());a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:es}).length<8192,name+' bounded frame');
   cast=es.find(q=>q.type==='cast'&&q.role==='host')||cast;
   for(const r of es.filter(q=>q.role==='host'&&q.type==='area-phase')){
    a(r.magic.length<=40);r.magic.forEach(q=>observed.add(q.id));if(r.damage>0){total+=r.damage;hitCount++;}
   }
  }
  a(cast?.accepted,name+' accepted');a(total>0,name+' damage');
  const budget=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m);
  a(total<=budget+.001,name+' finite source budget');
  if(n==='nightslash'||n==='crusherstomp'||n==='squishylicking')a.equal(Math.round(total*1000)/1000,budget);
  if(n==='crusherstomp'||n==='squishylicking')a.equal(hitCount,1);
  a(art.every(id=>observed.has(id)),name+' rendered art');
  a.equal(e.snapshot().host.timeline,null);e.close();peer.close();
 }
 const m=profile(catalog.phasenightslash).active[0],mt=match('phasenightslash','phaseenemy'),e=C.createSkillDuel({match:mt,arena:grid,catalog,profile});
 send(e,'host','cast',{slot:0});const launch=e.advance();a(launch.some(q=>q.role==='host'&&q.type==='area-phase'&&q.damage>0));
 send(e,'host','move',{dx:-1,dy:0});a(e.advance().some(q=>q.role==='host'&&q.type==='move'&&q.accepted));
 let extra=0;for(let i=0;i<20;i++)extra+=e.advance().filter(q=>q.role==='host'&&q.type==='area-phase').reduce((sum,q)=>sum+q.damage,0);
 a.equal(extra,0,'Night Slash second phase follows live caster and misses old tile');e.close();
 console.log('PASS BUILD33_LIVE_PHASE_AGGREGATE live origin, frozen direction, exact area art and bounded source damage');
}


// Special source states and native registered variants: no user-selected RNG.
{
 const mv=(move,type,mechanics=[])=>({move,type,lvl:1,distance:4,cd:55,target:false,originalRule:{sourcePower:[8],mechanics}});
 const add=(key,type,moves,name=key)=>{catalog[key]={...species(100,key,name,moves[0].move,type),moves};};
 const get=(key,name)=>profile(catalog[key]).active.find(m=>BBTKCombat.norm(m.move)===name);
 const slot=(key,name)=>profile(catalog[key]).active.findIndex(m=>BBTKCombat.norm(m.move)===name);
 const act=(e,role,slot)=>{send(e,role,'cast',{slot});return e.advance().find(r=>r.role===role&&r.type==='cast');};
 const step=(e,t)=>{while(e.snapshot().clockMs<t&&!e.snapshot().outcome)e.advance();};
 const make=(h,g,p=profile,sourceOwnedPassives,arena=grid,digest='a'.repeat(64))=>C.createSkillDuel({match:{...match(h,g,p),digest},arena,catalog,profile:p,sourceOwnedPassives});
 add('specialenemy','psychic',[mv('Tackle','normal')]);
 add('specialcharm','normal',[mv('Charm','normal')]);
 const branches=new Set();
 for(let i=0;i<24;i++){
  const e=make('specialcharm','specialenemy',profile,undefined,grid,i.toString(16).padStart(64,'0')),r=act(e,'host',0),f=e.snapshot(),bank=f.host.team[0].buffs,keys=Object.keys(bank);
  a(r.accepted);a.equal(keys.length,1);a(['attack','defense'].includes(keys[0]));a.deepEqual(bank[keys[0]],{value:.30,until:10050});a(r.magic.some(q=>q.id===149));branches.add(keys[0]);e.close();
 }
 a.deepEqual([...branches].sort(),['attack','defense']);
 const charmRule={condition:'awake',dispatch:'special',helper:'normal',special:'charm',chance:100,interval:2000,innerChance:100,sha256:'8523b682d681294f36f09a18fc61657d5893723713726a145c8783c7cc1d2bbe'};
 a.equal(C.reviewedPassivePlan(catalog.specialcharm,passiveProfile(catalog.specialcharm).passive,{schema:1,rules:{specialcharm:{charm:charmRule}}}).length,1);
 add('specialhands','fighting',[mv('Elemental Hands','fighting'),mv('Elemental Punch','fighting')],'Hitmonchan');
 {
  const e=make('specialhands','specialenemy'),peer=make('specialhands','specialenemy');
  for(const q of [e,peer]){const r=act(q,'host',slot('specialhands','elementalhands'));a(r.accepted);a(r.magic.some(v=>v.id===163));}
  a.deepEqual(e.snapshot(),peer.snapshot());a.equal(e.snapshot().host.team[0].buffs.sourcePose.value,775);a.equal(e.snapshot().host.team[0].buffs.sourcePose.until,Number.MAX_SAFE_INTEGER);
  const flashes=[];while(e.snapshot().clockMs<500){const es=e.advance();a.deepEqual(es,peer.advance());flashes.push(...es.flatMap(r=>r.magic||[]));}
  a(flashes.some(v=>v.id===152));
  const hit=act(e,'host',slot('specialhands','elementalpunch'));a.deepEqual(hit,act(peer,'host',slot('specialhands','elementalpunch')));
  a.deepEqual(hit.sourceBranch,{type:'fire',power:10,fx:145});a(hit.damage>0);a(e.snapshot().guest.team[0].statuses.burn);a.equal(e.snapshot().host.team[0].buffs.sourcePose.value,775);
  step(e,1000);send(e,'host','switch',{slot:1});e.advance();a.equal(e.snapshot().host.team[0].buffs.sourcePose,undefined);e.close();peer.close();
 }
 add('specialsun','fire',[mv('Sunny Day','fire',['doSilenceArea'])]);
 for(const far of [false,true]){
  const e=make('specialsun','specialenemy',profile,undefined,{...grid,guest:{x:far?10:6,y:5}}),r=act(e,'host',0);
  a(r.accepted);a(r.magic.some(q=>q.id===190));a.equal(e.snapshot().guest.hp,100);a.equal(e.snapshot().guest.team[0].statuses.silence?.until,far?undefined:10050);e.close();
 }
 add('specialflames','fire',[mv('Tri Flames','fire',['doFireArea'])]);
 {
  const m=get('specialflames','triflames');a.equal(C.remainingAreaSpec(m).helper.ms,20000);
  a(BBTKArenaSourceFX.plan(m,origin,{x:6,y:5,z:0}).magic.some(q=>q.id===164));
  const rule={condition:'awake',dispatch:'direct',helper:'fire',chance:100,interval:2000,innerChance:100,sha256:'5fe381eff9dcd6c61f5e1a528e2cf68c6205d6f9015807c6310f78b13aba801c'};
  a.equal(C.reviewedPassivePlan(catalog.specialflames,passiveProfile(catalog.specialflames).passive,{schema:1,rules:{specialflames:{triflames:rule}}}).length,1);
  const e=make('specialflames','specialenemy');const r=act(e,'host',0);a(r.accepted&&r.damage>0);a.equal(e.snapshot().guest.team[0].statuses.burn.until,20050);e.close();
 }
 add('specialsleep','normal',[mv('Rest','normal'),mv('Sleep Talk','normal')],'Snorlax');
 {
  const p=s=>{const v=profile(s);return s.key==='specialsleep'?{...v,active:v.active.filter(m=>BBTKCombat.norm(m.move)==='rest'),passive:v.active.filter(m=>BBTKCombat.norm(m.move)==='sleeptalk').map(m=>({...m,passive:true}))}:v;};
  const rule={condition:'sleep',dispatch:'special',chance:100,interval:2000,innerChance:100,sha256:'af39b6986c7fd8d52bf0d601b989b7fd911de6e71e7c7f6e2c022aa8da6cd2bb'},source={schema:1,rules:{specialsleep:{sleeptalk:rule}}};
  a.equal(C.reviewedPassivePlan(catalog.specialsleep,p(catalog.specialsleep).passive,source).length,1);
  const e=make('specialsleep','specialenemy',p,source),peer=make('specialsleep','specialenemy',p,source);
  for(let i=0;i<42;i++){const es=e.advance();a.deepEqual(es,peer.advance());a(!es.some(r=>r.role==='host'&&r.type==='passive'));}
  a(act(e,'host',0).accepted);a(act(peer,'host',0).accepted);let proc;
  for(let i=0;i<20;i++){const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());proc=es.find(r=>r.role==='host'&&r.type==='passive')||proc;}
  a(proc?.accepted&&proc.damage>0);a(proc.sourceBranch);a(e.snapshot().host.team[0].statuses.sleep);e.close();peer.close();
 }
 const raw={move:"Rock n'Roll",kind:'damage',type:'rock',index:0,lvl:1,cd:55,distance:4,target:false,passive:true};
 add('specialrock','rock',[raw]);
 {
  const rule={condition:'awake',dispatch:'timed',helper:'normal',variant:'nativeRockRoll',chance:100,interval:2000,innerChance:100,sha256:'e22d0d6ede159f9a26aa962b5e1a78ed779bab6811e730f6e84913c6fe924ae9'},source={schema:1,rules:{specialrock:{rocknroll:rule}}};
  const p=s=>s.key==='specialrock'?{active:[],passive:[raw],reserve:[]}:profile(s),plan=C.reviewedPassivePlan(catalog.specialrock,[raw],source)[0];a(plan);a.equal(plan.move.type,'normal');a.equal(plan.effect.phases.length,9);a.equal(plan.effect.phases[8].delay,2800);a.equal(C.reviewedPassivePlan(catalog.specialrock,[raw],{schema:1,rules:{}}).length,0);
  const e=make('specialrock','specialenemy',p,source),peer=make('specialrock','specialenemy',p,source);let damage=0,proc=0,art=new Set();
  for(let i=0;i<103;i++){const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());for(const r of es.filter(r=>r.role==='host')){damage+=r.damage||0;if(r.type==='passive')proc++;(r.magic||[]).forEach(q=>art.add(q.id));}}
  a.equal(proc,1);a(damage>0&&damage<=C.directAmount(match('specialrock','specialenemy',p).host.team[0],match('specialrock','specialenemy',p).guest.team[0],catalog,plan.move)+.001);a(art.has(166)&&art.has(148));e.close();peer.close();
 }
 console.log('PASS BUILD33_SPECIAL_STATE_AGGREGATE charm branches, elemental cycle/punch, sleep-only passive, silence area and native rock roll');
}


// Composite elemental layers, live rain and cancellable source Follow Me.
{
 const add=(key,move,type,mechanics=[])=>{catalog[key]=species(100,key,key,move,type);Object.assign(catalog[key].moves[0],{type,target:false,originalRule:{sourcePower:[8],mechanics}});};
 add('compositeenemy','Tackle','psychic');
 const make=(key,arena=grid,p=profile,sourceOwnedPassives)=>C.createSkillDuel({match:match(key,'compositeenemy',p),arena,catalog,profile:p,sourceOwnedPassives});
 for(const [name,type,mechanics,shots]of [['Drill Run','ground',[],[26]],['Fire Tornado','fire',['doFireArea'],[2,30]],['Sky Storm','dragon',[],[8,1]]]){
  const n=BBTKCombat.norm(name),key='composite'+n;add(key,name,type,mechanics);
  const m=profile(catalog[key]).active[0],spec=C.compositeSpec(m);a(spec,name);a.equal(C.compositeSpec({...m,_sourceSpec:{...B.sourceSpec(m),unknown:true}}),null);
  const plan=C.fixedAreaPlan(m,origin,{x:6,y:5,z:0});a(plan?.length&&plan.length<=128);
  const cell=plan.find(q=>q.x===6&&q.y===5)||plan.find(q=>q.x>5&&q.y===5&&q.x<=9);a(cell);
  const arena={...grid,guest:{x:cell.x,y:cell.y}},dir=B.facingFor(origin,cell),schedule=C.compositeSchedule(m,origin,dir,'a'.repeat(64),'host:0',m.index,50);
  a.deepEqual(schedule,C.compositeSchedule(m,origin,dir,'a'.repeat(64),'host:0',m.index,50));a(schedule.length<=256);a(schedule.every(q=>q.delay>=0&&q.delay<2000&&q.weight>0));
  const e=make(key,arena),peer=make(key,arena),fx=BBTKArenaSourceFX.createStormFX(arena.rows),mt=match(key,'compositeenemy'),seen=new Set(),magic=new Set(),hits=[];
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  for(let i=0;i<41;i++){
   const es=e.advance(),f=e.snapshot();a.deepEqual(es,peer.advance());a.deepEqual(f,peer.snapshot());a(JSON.stringify(f).length<8192);
   const v=fx.update(f,es,(k,i)=>profile(catalog[k]).active.find(q=>q.index===i));v.projectiles.forEach(q=>seen.add(q.id));v.magic.forEach(q=>magic.add(q.id));
   hits.push(...es.filter(q=>q.role==='host'&&q.type==='area-phase'&&q.damage>0));
  }
  const selected=schedule.filter(q=>q.cell.x===cell.x&&q.cell.y===cell.y),weights=selected.map(q=>q.weight),expected=selected.map((q,i)=>B.splitDamageBudget(Math.round(C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,{...m,type:q.element})*1000),weights)[i]/1000);
  a.deepEqual(hits.map(q=>q.damage),expected.filter(v=>v>0));a(hits.length>0&&hits.length<=4);a(shots.every(id=>seen.has(id)));a.equal(e.snapshot().host.timeline,null);e.close();peer.close();
  if(n==='skystorm'){
   const rule={condition:'awake',dispatch:'timed',helper:'dragon',chance:100,interval:2000,innerChance:100,sha256:'7befbf70c870e40b05299d353cf5029a287882dfee147917ef12737dba599a9d'},source={schema:1,rules:{[key]:{skystorm:rule}}};
   const p=s=>s.key===key?passiveProfile(s):profile(s);
   a.equal(C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,source).length,1);
   a.equal(C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,{schema:1,rules:{[key]:{skystorm:{...rule,sha256:'wrong'}}}}).length,0);
   const e=make(key,arena,p,source),peer=make(key,arena,p,source);let total=0,proc=0;
   for(let i=0;i<85;i++){const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());for(const q of es.filter(r=>r.role==='host')){total+=q.damage||0;if(q.type==='passive')proc++;}}
   a.equal(proc,1);a(total>0);e.close();peer.close();
  }
 }
 add('compositerain','Rain Dance','water');
 {
  const key='compositerain',m=profile(catalog[key]).active[0],mt=match(key,'compositeenemy'),e=make(key),peer=make(key),fx=BBTKArenaSourceFX.createStormFX(grid.rows),shots=new Set(),art=new Set(),pulses=[];
  a(C.rainDanceSpec(m));
  const preview=C.fixedAreaPlan(m,origin,{x:6,y:5,z:0});a.equal(preview?.length,216,'36 native cells x 6 preview phases');a.equal(Math.max(...preview.map(q=>q.delay)),4000);
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  let count=0;
  for(let i=0;i<150;i++){
   const es=e.advance(),f=e.snapshot();a.deepEqual(es,peer.advance());a.deepEqual(f,peer.snapshot());
   if(i===0){const cast=es.find(r=>r.role==='host'&&r.type==='cast');a(cast?.accepted,'Rain launch '+JSON.stringify(cast));}
   count=es.find(r=>r.type==='cast'&&r.rainCount)?.rainCount||count;
   for(const r of es.filter(r=>r.rainPulse))pulses.push({at:f.clockMs,damage:r.damage});
   const v=fx.update(f,es,(k,i)=>profile(catalog[k]).active.find(q=>q.index===i));v.magic.forEach(q=>art.add(q.id));v.projectiles.forEach(q=>shots.add(q.id));
  }
  a(count>=6&&count<=9);a.deepEqual(pulses.map(q=>q.at),Array.from({length:count},(_,i)=>50+i*800));a.equal(Math.round(pulses.reduce((n,q)=>n+q.damage,0)*1000)/1000,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));a(art.has(166)&&shots.has(1));a.equal(e.snapshot().host.timeline,null);e.close();peer.close();
  const evaded=make(key);send(evaded,'host','cast',{slot:0});evaded.advance();send(evaded,'guest','switch',{slot:1});evaded.advance();for(let i=0;i<30;i++)a(evaded.advance().every(r=>r.role!=='host'||!r.damage));a.equal(evaded.snapshot().guest.hp,100);evaded.close();
 }
 add('compositefollow','Follow Me','normal');
 for(const far of [false,true]){
  const e=make('compositefollow',{...grid,guest:{x:far?10:6,y:5}}),fx=BBTKArenaSourceFX.createSupportFX(),m=profile(catalog.compositefollow).active[0];a(C.specialCombatSpec(m));send(e,'host','cast',{slot:0});
  const es=e.advance(),r=es.find(q=>q.type==='cast');a(r.accepted&&r.magic.some(q=>q.id===192));a.equal(e.snapshot().guest.team[0].statuses.silence?.until,far?undefined:5050);
  const seen=[];fx.update(e.snapshot(),es,(k,i)=>profile(catalog[k]).active.find(q=>q.index===i));
  while(e.snapshot().clockMs<1050){const v=e.advance();seen.push(...fx.update(e.snapshot(),v,(k,i)=>profile(catalog[k]).active.find(q=>q.index===i)).magic);}
  a(seen.some(q=>q.id===192));send(e,'host','switch',{slot:1});e.advance();a.equal(e.snapshot().guest.team[0].statuses.silence,undefined);e.close();
 }
 console.log('PASS BUILD33_COMPOSITE_RAIN_FOLLOW typed weighted layers, native projectile replay, 6-9 rain pulses and Follow Me cancellation');
}


// Source-archive direct/area aggregate. Use the real installed learned
// actions/moves.lua parser, not synthetic _sourceSpec overrides.
{
 const fs=require('node:fs'),zlib=require('node:zlib'),content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync('assets/content.json.gz.b64','utf8'),'base64')));
 BBTKContent.compileSourceVisuals(content);
 const norm=BBTKCombat.norm;
 const learned=n=>Object.entries(content.moves).find(([k])=>norm(k)===n)?.[1];
 catalog.literalbatchenemy=species(100,'literalbatchenemy','Enemy','Tackle','psychic');catalog.literalbatchenemy.moves[0].type='normal';
 const cases=[['Clamp','water',173,2,false],['Multi-Slap','normal',120,null,true],['Cross Poison','poison',143,null,true],['Iron Head','steel',117,null,false],['Pay Day','normal',27,31,false],['Superpower','fighting',186,null,false]];
 for(const [name,type,art,shot,area]of cases){
  const n=norm(name),key='literalbatch'+n,rule=learned(n);
  a(rule,'Installed source rule '+name);
  catalog[key]=species(100,key,name,name,type);Object.assign(catalog[key].moves[0],{type,target:!area,originalRule:rule});
  const move=profile(catalog[key]).active[0],s=B.sourceSpec(move),effect=C.parsedPrioritySpec(move);
  a(effect,name+' exact learned shape '+JSON.stringify(s));
  a.equal(effect.kind,area?'area-damage':'damage');
  a.equal(C.parsedPrioritySpec({...move,_sourceSpec:{...s,unreviewed:true}}),null);
  const plan=BBTKArenaSourceFX.plan(move,origin,{x:6,y:5,z:0});
  a(plan?.magic.some(v=>v.id===art),name+' native art');a.deepEqual(plan.projectiles.map(v=>v.id),shot===null?[]:[shot]);
  if(area)a(B.sourceAreaCells(move,origin,{x:6,y:5,z:0}).some(v=>v.x===6&&v.y===5));
  const mt=match(key,'literalbatchenemy'),make=()=>C.createSkillDuel({match:mt,arena:grid,catalog,profile}),e=make(),peer=make();
  for(const q of [e,peer])send(q,'host','cast',{slot:0});
  const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());
  const hit=es.find(r=>r.role==='host'&&r.type==='cast');a(hit?.accepted,name+' accepted '+JSON.stringify(hit));a.equal(hit.damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,move));
  if(n==='crosspoison')a.equal(e.snapshot().guest.team[0].statuses.poison?.until,10050);
  else a.deepEqual(e.snapshot().guest.team[0].statuses,{});
  if(n==='payday')a(!Object.hasOwn(hit,'reward')&&!Object.hasOwn(hit,'coins'));
  e.close();peer.close();
  if(n==='superpower'){
   const pin={condition:'awake',dispatch:'direct',helper:'fighting',chance:100,interval:2000,innerChance:100,sha256:'6b8eea8b60acdf7b8588c864af9ac9b9d5ac19f9dbcbf3af52bcdecd5c209195'},p=s=>s.key===key?passiveProfile(s):profile(s),source={schema:1,rules:{[key]:{superpower:pin}}};
   a.equal(C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,source).length,1);
   a.equal(C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,{schema:1,rules:{[key]:{superpower:{...pin,sha256:'wrong'}}}}).length,0);
   const mt=match(key,'literalbatchenemy',p),q=C.createSkillDuel({match:mt,arena:grid,catalog,profile:p,sourceOwnedPassives:source});let proc;
   for(let i=0;i<43;i++)proc=q.advance().find(r=>r.role==='host'&&r.type==='passive')||proc;
   a(proc?.accepted&&proc.damage>0);q.close();
  }
 }
 console.log('PASS BUILD33_LITERAL_FINAL_BATCH source parser exact shapes, native art/projectiles, poison, no Pay Day economy, pinned Superpower');
}


// Registered native Mimic Wall. Exact 5s collision/LOS, no map/save edit.
{
 const key='mimicwallfixture',raw={move:'Mimic Wall',kind:'support',type:'psychic',index:0,lvl:1,cd:55,distance:4,target:false,passive:true};
 catalog[key]={...species(122,key,'Mr. Mime','Mimic Wall','psychic'),moves:[raw]};
 const pin={condition:'awake',dispatch:'special',helper:'psychic',special:'wall',variant:'nativeMimicWall',chance:100,interval:2000,innerChance:100,sha256:'bb9313606d5a29be098ba361ba1f3982c3961f459f0457f285f3f37f26586ba9'},source={schema:1,rules:{[key]:{mimicwall:pin}}};
 const p=s=>s.key===key?{active:[],passive:[raw],reserve:[]}:profile(s),plan=C.reviewedPassivePlan(catalog[key],[raw],source)[0];
 a(plan&&C.mimicWallSpec(plan.move));a.equal(C.reviewedPassivePlan(catalog[key],[raw],{schema:1,rules:{[key]:{mimicwall:{...pin,sha256:'wrong'}}}}).length,0);
 const arena={...grid,guest:{x:7,y:5}},initial=JSON.stringify(arena),mt=match(key,'hyperfang',p),make=()=>C.createSkillDuel({match:mt,arena,catalog,profile:p,sourceOwnedPassives:source});
 a.deepEqual(C.wallCells(plan.move,origin,{x:7,y:5,z:0},arena.rows).map(w=>[w.x,w.y,w.cid]),[[6,4,2129],[6,5,2129],[6,6,2129]]);
 a.equal(C.wallCells(plan.move,origin,{x:6,y:5,z:0},arena.rows).length,2);
 const e=make(),peer=make();let proc;
 for(let i=0;i<41;i++){const es=e.advance();a.deepEqual(es,peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());proc=es.find(q=>q.role==='host'&&q.type==='passive')||proc;}
 a(proc?.accepted&&proc.wallCount===3);a.equal(e.snapshot().walls.length,3);a(e.snapshot().walls.every(w=>w.until===7050&&w.owner==='host:0'));
 for(const q of [e,peer])send(q,'guest','move',{dx:-1,dy:0});
 const deniedMove=e.advance();a.deepEqual(deniedMove,peer.advance());a(deniedMove.some(q=>q.role==='guest'&&q.type==='move'&&!q.accepted));a.equal(e.snapshot().guest.x,7);
 for(const q of [e,peer])send(q,'guest','cast',{slot:0});const denied=e.advance();a.deepEqual(denied,peer.advance());a(denied.some(q=>q.role==='guest'&&q.type==='cast'&&q.reason==='line-of-sight'));
 while(e.snapshot().clockMs<7000){a.deepEqual(e.advance(),peer.advance());a.deepEqual(e.snapshot(),peer.snapshot());}
 a.equal(e.snapshot().walls.length,3);
 for(const q of [e,peer])send(q,'guest','move',{dx:-1,dy:0});
 const passed=e.advance();a.deepEqual(passed,peer.advance());a(passed.some(q=>q.role==='guest'&&q.type==='move'&&q.accepted));a.equal(e.snapshot().guest.x,6);a.equal(e.snapshot().walls,undefined);
 a.equal(JSON.stringify(arena),initial);e.close();peer.close();
 const swap=make();for(let i=0;i<41;i++)swap.advance();a.equal(swap.snapshot().walls.length,3);send(swap,'host','switch',{slot:1});swap.advance();a.equal(swap.snapshot().walls,undefined);swap.close();
 console.log('PASS BUILD33_MIMIC_WALL native pinned passive, 5s overlay, actual move and LOS block, expiry and switch isolation');
}
