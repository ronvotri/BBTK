'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-battle-contract','lan-direct-combat'])require('../src/'+f+'.js');
const {createContract}=BBTKLANBattle,{createSkillDuel,extraEffect,directAmount}=BBTKLANDirectCombat;
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('assets/data.js','utf8')+';this.D=GAME_DATA;',ctx);
const species=JSON.parse(JSON.stringify(ctx.D.species)).find(s=>s.key==='pikachu');
const move=(name,type='normal',distance=1)=>({move:name,lvl:1,type,distance,cd:12,target:true,originalRule:{sourcePower:[10],mechanics:[]}});
const mk=(key,moves,extra={})=>({...species,key,moves,...extra});
const mask=[[0,1,1,1,0],[1,1,1,1,1],[1,1,2,1,1],[1,1,1,1,1],[0,1,1,1,0]],wave=[[1,1,1,1,1],[0,1,1,1,0],[0,1,1,1,0],[0,0,1,0,0],[0,0,2,0,0]],singMask=[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,2,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]];
const control=(name,type,area,kind,seconds,effect,helpers,extra={})=>({...move(name,type,5),target:false,originalRule:{sourcePower:[3],mechanics:helpers},_sourceSpec:{area,helpers:[],hitStatuses:[{kind,seconds,chance:1,effect,...(kind==='slow'?{element:type==='electric'?'electric':'stun',speedFactor:.5}:{})}],reviewedHelpers:helpers,...extra}});
const parsed={projectiles:[],single:false,explicitOnly:true};
const controlMoves=[control('Sleep Powder','grass',{matrix:mask,directional:false,effect:28,impact:null},'sleep',7,146,['doSleepArea'],{...parsed,statusOnly:'sleep',sourceStatusSeconds:7}),control('Stun Spore','grass',{matrix:mask,directional:false,effect:27,impact:null},'slow',10,141,['doSlowArea'],{...parsed,statusOnly:'slow',sourceStatusSeconds:10}),control('Sing','normal',{matrix:singMask,directional:false,effect:147,impact:null},'sleep',7,146,['doSleepArea','doFocus'],{statusOnly:'sleep',sourceStatusSeconds:7,focusStatusSeconds:4.5}),control('Thunder Wave','electric',{matrix:wave,directional:true,effect:125,impact:125,element:'electric'},'slow',10,125,['doSlowArea'],parsed)];
const confuseRay={...move('Confuse Ray','ghost',4),originalRule:{sourcePower:[7],mechanics:['doConfusion']},_sourceSpec:{events:[{id:178,anchor:'target'}],projectiles:[{id:14,from:'caster',to:'target'}],helpers:[],single:true,explicitOnly:true,projectileReviewed:true,hitStatuses:[{kind:'confusion',seconds:5,chance:1,effect:149}],reviewedHelpers:['doConfusion']}};
const content=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(fs.readFileSync('assets/content.json.gz.b64','utf8'),'base64')));BBTKContent.compileSourceVisuals(content);
const lua=content.scripts['actions/scripts/moves.lua'],block=lua.match(/(?:if|elseif)\s+moves\s*==\s*['"]Leech Seed['"]\s+then[\s\S]*?(?=(?:if|elseif)\s+moves\s*==\s*['"]|$)/i)?.[0];assert(block&&!/doDamageElementTarget\s*\(/.test(block)&&/doLeech\(cid, target, 15\)/.test(block)&&/doSendDistanceShoot\(getThingPos\(cid\), getThingPos\(target\), 0\)/.test(block),'Original Leech Seed projectile and pure seed call');
const seedRaw={...move('Leech Seed','grass',4),originalRule:content.moves['leech seed']};assert(seedRaw.originalRule);
const catalog={
 seeder:mk('seeder',[seedRaw,move('Stomp','ground',4)],{type1:'grass',type2:'none'}),
 confuse:mk('confuse',[move('Super Sonic','normal',4),{...move('Confusion','psychic',4),target:false,originalRule:{sourcePower:[8],mechanics:['doConfusionArea']}},confuseRay]),
 control:mk('control',controlMoves),
 attacker:mk('attacker',[move('Fire Fang','fire'),move('Ice Punch','ice'),move('Thunder Fang','electric'),move('Triple Kick','fighting'),move('Poison Powder','poison',4),move('Taunt','dark',4)]),
 target:mk('target',[move('Quick Attack')],{type1:'normal',type2:'none'}),
 ground:mk('ground',[move('Quick Attack')],{type1:'ground',type2:'none'}),
 poison:mk('poison',[move('Quick Attack')],{type1:'poison',type2:'none'}),
 fire:mk('fire',[move('Quick Attack')],{type1:'fire',type2:'none'})
};
const profile=BBTKCombat.profile,rules='a'.repeat(64),room='b'.repeat(32),c=createContract({rules,catalog,profile});
const slot=name=>profile(catalog.attacker).active.findIndex(m=>m.move===name);
const fire=slot('Fire Fang'),ice=slot('Ice Punch'),thunder=slot('Thunder Fang'),triple=slot('Triple Kick'),poison=slot('Poison Powder'),taunt=slot('Taunt');
assert([fire,ice,thunder,triple,poison,taunt].every(x=>x>=0));
for(const m of profile(catalog.attacker).active)assert(extraEffect(m),m.move);
const arena={rows:['.......','.......','.......','.......','.......','.......','.......'],host:{x:2,y:3},guest:{x:3,y:3}};
const send=(s,role,type,fields)=>{const f=s.snapshot();assert.equal(s.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...fields}),'queued');};
const cast=(s,slot)=>send(s,'host','cast',{slot}),member=(s,r='guest',i=0)=>s.snapshot()[r].team[i];
const wait=(s,ms)=>{const out=[];while(s.snapshot().clockMs<ms&&!s.snapshot().outcome)out.push(...s.advance());return out;};
(async()=>{
 async function make(key='target',grid=arena,owner='attacker'){
  const h=c.project('Host',[{key:owner,level:50}]),g=c.project('Guest',[{key,level:50},{key:'target',level:50}]),p=await c.propose(room,h,g),match=await c.lock(room,h,g,{host:p.digest,guest:p.digest});
  return {match,s:createSkillDuel({match,arena:grid,catalog,profile})};
 }
 const a=await make(),s=a.s,before=JSON.stringify(a.match);cast(s,triple);let impacts=s.advance().filter(r=>r.type==='impact');assert.equal(impacts.length,1);
 assert.equal(s.snapshot().host.timeline.hits.length,2);impacts.push(...wait(s,350).filter(r=>r.type==='impact'));assert.equal(impacts.length,3);assert.equal(s.snapshot().host.timeline,null);
 const attack=profile(catalog.attacker).active[triple],total=directAmount(a.match.host.team[0],a.match.guest.team[0],catalog,attack);
 assert.equal(Math.round(impacts.reduce((n,r)=>n+r.damage,0)*1000),Math.round(total*1000));assert.equal(Math.round((100-member(s).hp)*1000),Math.round(total*1000));
 assert.equal(JSON.stringify(a.match),before);
 const dodged=(await make()).s;cast(dodged,triple);dodged.advance();send(dodged,'guest','move',{dx:1,dy:0});assert(dodged.advance()[0].accepted);assert(wait(dodged,350).filter(r=>r.type==='impact').every(r=>r.reason==='evaded'&&r.damage===0));
 const switched=(await make()).s;cast(switched,triple);switched.advance();send(switched,'guest','switch',{slot:1});switched.advance();wait(switched,350);assert.equal(member(switched,'guest',1).hp,100);assert.equal(switched.snapshot().host.timeline,null);
 const frozen=(await make()).s;cast(frozen,ice);frozen.advance();assert.equal(member(frozen).statuses.freeze.until,5050);send(frozen,'guest','move',{dx:0,dy:1});assert.equal(frozen.advance()[0].reason,'status-blocked');wait(frozen,5050);assert(!member(frozen).statuses.freeze);
 const slow=(await make()).s;cast(slow,thunder);slow.advance();assert.deepEqual(member(slow).statuses.slow,{until:10050,speedFactor:.5});send(slow,'guest','move',{dx:0,dy:1});assert(slow.advance()[0].accepted);assert.equal(slow.snapshot().guest.nextAt,850);
 const immune=(await make('ground')).s;cast(immune,thunder);immune.advance();assert.equal(member(immune).hp,100);assert(!member(immune).statuses.slow);
 const burned=(await make()).s;cast(burned,fire);burned.advance();const initial=member(burned).hp;assert.equal(member(burned).statuses.burn.dotTicks,20);wait(burned,20050);assert.equal(Math.round((initial-member(burned).hp)*1000),10000);assert(!member(burned).statuses.burn);
 const fireImmune=(await make('fire')).s;cast(fireImmune,fire);fireImmune.advance();assert(!member(fireImmune).statuses.burn);
 const poisoned=(await make()).s;cast(poisoned,poison);poisoned.advance();assert.equal(member(poisoned).hp,100);assert.equal(member(poisoned).statuses.poison.dotTicks,15);send(poisoned,'guest','switch',{slot:1});poisoned.advance();wait(poisoned,15050);assert.equal(member(poisoned).hp,90);assert.equal(member(poisoned,'guest',1).hp,100);
 const poisonImmune=(await make('poison')).s;cast(poisonImmune,poison);poisonImmune.advance();assert(!member(poisonImmune).statuses.poison);
 const outside=(await make('target',{...arena,guest:{x:5,y:3}})).s;cast(outside,poison);assert.equal(outside.advance()[0].reason,'outside-area');
 const silenced=(await make()).s;cast(silenced,taunt);silenced.advance();assert.equal(member(silenced).statuses.silence.until,10050);send(silenced,'guest','cast',{slot:0});assert.equal(silenced.advance()[0].reason,'status-blocked');send(silenced,'guest','move',{dx:0,dy:1});assert(silenced.advance()[0].accepted);
 const controlSlot=name=>profile(catalog.control).active.findIndex(m=>m.move===name);
 for(const m of profile(catalog.control).active){assert(extraEffect(m),m.move);assert.equal(extraEffect({...m,_sourceSpec:{...BBTKBalance.sourceSpec(m),invented:true}}),null);}
 const sleep=(await make('target',arena,'control')).s;cast(sleep,controlSlot('Sleep Powder'));sleep.advance();assert.equal(member(sleep).hp,100);assert.equal(member(sleep).statuses.sleep.until,7050);assert.equal(member(sleep).immuneUntil,12050);wait(sleep,500);cast(sleep,controlSlot('Sing'));const singRetry=sleep.advance().find(x=>x.type==='cast');assert.equal(singRetry.reason,'status-immune');assert.equal(member(sleep).statuses.sleep.until,7050);wait(sleep,7050);assert(!member(sleep).statuses.sleep);assert.equal(member(sleep).immuneUntil,12050);
 const spore=(await make('target',arena,'control')).s;cast(spore,controlSlot('Stun Spore'));spore.advance();assert.equal(member(spore).hp,100);assert.deepEqual(member(spore).statuses.slow,{until:10050,speedFactor:.5});
 const electric=(await make('target',arena,'control')).s;cast(electric,controlSlot('Thunder Wave'));const waveHit=electric.advance().find(x=>x.type==='cast');assert(waveHit.accepted&&waveHit.damage>0);assert.deepEqual(member(electric).statuses.slow,{until:10050,speedFactor:.5});
 const waveImmune=(await make('ground',arena,'control')).s;cast(waveImmune,controlSlot('Thunder Wave'));const groundHit=waveImmune.advance().find(x=>x.type==='cast');assert.equal(groundHit.damage,0);assert.equal(member(waveImmune).hp,100);assert(!member(waveImmune).statuses.slow);
 const missed=(await make('target',{...arena,guest:{x:5,y:3}},'control')).s;cast(missed,controlSlot('Sleep Powder'));assert.equal(missed.advance().find(x=>x.type==='cast').reason,'outside-area');
 console.log('PASS SOURCE_CONTROL_AREA sleep 7s, existing 5s hard-control immunity, no refresh, Stun Spore and Thunder Wave slow, Electric immunity and geometry');
 const C=BBTKLANDirectCombat,B=BBTKBalance,confSlot=n=>profile(catalog.confuse).active.findIndex(m=>m.move===n);
 const sonic=confSlot('Super Sonic'),ray=confSlot('Confuse Ray'),conf=confSlot('Confusion');assert(sonic>=0&&ray>=0&&conf>=0);
 assert.deepEqual(C.statusSpec(profile(catalog.confuse).active[sonic]),{kind:'confusion',ms:3000});assert(C.extraEffect(profile(catalog.confuse).active[conf]));assert(C.extraEffect(profile(catalog.confuse).active[ray]));
 const cfixture=await make('fire',arena,'confuse'),ce=cfixture.s;
 cast(ce,sonic);assert(ce.advance().find(x=>x.type==='cast').accepted);assert.equal(member(ce).hp,100);assert.equal(member(ce).statuses.confusion.until,3050);
 const enemyMove=profile(catalog.fire).active[0],amount=C.directAmount(cfixture.match.guest.team[0],cfixture.match.host.team[0],catalog,enemyMove,{confused:true});assert(amount<C.directAmount(cfixture.match.guest.team[0],cfixture.match.host.team[0],catalog,enemyMove));
 send(ce,'guest','cast',{slot:0});const weakened=ce.advance().find(x=>x.type==='cast');assert(weakened.accepted&&weakened.damage===amount,'Confusion weakens rather than blocks casts');
 wait(ce,500);cast(ce,ray);const retry=ce.advance().find(x=>x.type==='cast');assert(retry.damage>0&&retry.reason==='status-immune',JSON.stringify(retry));assert.equal(member(ce).statuses.confusion.until,3050);
 const rayEngine=(await make('fire',arena,'confuse')).s;cast(rayEngine,ray);assert(rayEngine.advance().find(x=>x.type==='cast').damage>0);assert.equal(member(rayEngine).statuses.confusion.until,5050);
 const rayImmune=(await make('target',arena,'confuse')).s;cast(rayImmune,ray);assert.equal(rayImmune.advance().find(x=>x.type==='cast').damage,0);assert(!member(rayImmune).statuses.confusion);rayImmune.close();
 const baseConf=await make('target',arena,'confuse');let moved=false;
 for(let i=0;i<32&&!moved;i++){
  const mt={...baseConf.match,digest:i.toString(16).padStart(64,'0')},makePeer=()=>createSkillDuel({match:mt,arena,catalog,profile}),one=makePeer(),two=makePeer();
  for(const x of [one,two])cast(x,conf);
  const hit=one.advance(),sameHit=two.advance();assert.deepEqual(hit,sameHit);assert.equal(member(one).statuses.confusion.until,10050);
  for(let t=0;t<220;t++){const a=one.advance(),b=two.advance();assert.deepEqual(a,b);assert.deepEqual(one.snapshot(),two.snapshot());if(a.some(x=>x.type==='confusion-step')){const p=one.snapshot().guest;assert(arena.rows[p.y]?.[p.x]==='.'&&!(p.x===one.snapshot().host.x&&p.y===one.snapshot().host.y));moved=true;}}
  assert(!member(one).statuses.confusion);one.close();two.close();
 }assert(moved,'Deterministic legal confusion misstep must be exercised');
 console.log('PASS SOURCE_CONFUSION actual damage weakening, source duration, nonrefresh, deterministic legal misstep, expiry and peer replay');
 const seedSlot=profile(catalog.seeder).active.findIndex(x=>x.move==='Leech Seed'),stompSlot=profile(catalog.seeder).active.findIndex(x=>x.move==='Stomp'),seedMove=profile(catalog.seeder).active[seedSlot],stomp=profile(catalog.seeder).active[stompSlot];
 assert(C.leechSeedSpec(seedMove),JSON.stringify({source:B.sourceSpec(seedMove),rule:seedMove.originalRule}));assert(C.stompSpec(stomp));assert.equal(B.moveDamageClass(stomp).effective,'physical');
 assert.equal(C.leechSeedSpec({...seedMove,_sourceSpec:{...B.sourceSpec(seedMove),reviewedHelpers:['doFire']}}),null);
 const sm=await make('target',arena,'seeder'),seedEngine=sm.s,seedPeer=createSkillDuel({match:sm.match,arena,catalog,profile});
 for(const v of [seedEngine,seedPeer])send(v,'guest','cast',{slot:0});
 assert.deepEqual(seedEngine.advance(),seedPeer.advance());const injured=member(seedEngine,'host').hp;assert(injured<100);
 for(const v of [seedEngine,seedPeer])cast(v,seedSlot);
 const seedHit=seedEngine.advance();assert.deepEqual(seedHit,seedPeer.advance());assert(seedHit.find(x=>x.type==='cast').accepted&&!seedHit.find(x=>x.type==='cast').damage);assert(seedHit.find(x=>x.type==='cast').magic.some(x=>x.id===176));const seeded=member(seedEngine).statuses.seed,beforeSeed=member(seedEngine).hp;assert.equal(seeded.dotNoHeal,true);assert.equal(seeded.until,15100);
 for(let i=0;i<300;i++){assert.deepEqual(seedEngine.advance(),seedPeer.advance());assert.deepEqual(seedEngine.snapshot(),seedPeer.snapshot());}
 assert.equal(beforeSeed,100);assert.equal(member(seedEngine).hp,Math.max(0,beforeSeed-10));assert.equal(member(seedEngine,'host').hp,injured,'Source seed must not heal');assert(!member(seedEngine).statuses.seed);seedEngine.close();seedPeer.close();
 const st=(await make('target',arena,'seeder')).s;cast(st,stompSlot);assert(st.advance().find(x=>x.type==='cast').damage>0);assert.deepEqual(member(st).statuses.slow,{until:10050,speedFactor:.5});st.close();
 console.log('PASS SOURCE_SEED_STOMP original pure seed/no-heal 15s budget, Stomp native ground area and slow, peer replay');
 const replay=createSkillDuel({match:a.match,arena,catalog,profile});cast(replay,triple);replay.advance();wait(replay,350);assert.deepEqual(replay.snapshot(),s.snapshot());
 console.log('PASS source status area geometry, burn/poison DOT budget and expiry, elemental immunity, freeze/slow/silence, Triple Kick 0/150/300ms impacts, evasion, switch cancellation and deterministic replay');
})().catch(e=>{console.error(e);process.exitCode=1;});
