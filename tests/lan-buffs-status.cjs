'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {World}=require('../src/core.js');
for(const f of ['combat','balance','source-traits','owned-passives','lan-duel-movement','lan-battle-contract','lan-direct-combat'])require('../src/'+f+'.js');
require('../src/arena-source-fx.js');require('../src/lan-visual.js');require('../src/offline-trainer.js');
const {createContract}=BBTKLANBattle,{createSkillDuel,buffSpec,statusSpec,passiveRoll}=BBTKLANDirectCombat;
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('assets/data.js','utf8')+';this.D=GAME_DATA;',ctx);
const species=JSON.parse(JSON.stringify(ctx.D.species)).find(s=>s.key==='pikachu');
const move=(name,type='normal',distance=1)=>({move:name,lvl:1,type,distance,cd:12,target:true,originalRule:{sourcePower:[10],mechanics:[]}});
const moves=[move('Quick Attack'),move('Harden'),move('Rage'),move('Hypnosis','psychic',4),move('Protect')];
const healMoves=[move('Quick Attack'),move('Recover'),move('Rest')];
const catalog={fighter:{...species,key:'fighter',moves},reserve:{...species,key:'reserve',moves},healer:{...species,key:'healer',name:'Alakazam',type1:'psychic',type2:'none',moves:healMoves},sleeper:{...species,key:'sleeper',name:'Snorlax',type1:'normal',type2:'none',moves:healMoves}};
const base=BBTKCombat.profile;
// Explicit canonical fixture: passive Rage is a separate original index, not
// allowed through the six active slots. Production install is audited below.
const profile=s=>{const p=base(s);const rage=p.active.find(m=>m.move==='Rage');return rage?{...p,active:p.active.filter(m=>m!==rage),passive:[...p.passive,rage]}:p;};
const rules='a'.repeat(64),room='b'.repeat(32),c=createContract({rules,catalog,profile}),arena={rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:2,y:2}};
const packed={schema:1,rules:{fighter:{rage:{dispatch:'buff',condition:'awake',chance:50,interval:2000,innerChance:25,helper:'dragon'}}}};
const slot=name=>profile(catalog.fighter).active.findIndex(m=>m.move===name),quick=slot('Quick Attack'),harden=slot('Harden'),hypnosis=slot('Hypnosis'),protect=slot('Protect');
assert([quick,harden,hypnosis,protect].every(i=>i>=0));
assert.equal(buffSpec(profile(catalog.fighter).active[harden]).ms,10000);
assert.deepEqual(statusSpec(profile(catalog.fighter).active[hypnosis]),{kind:'sleep',ms:3000});
const h=c.project('Host',[{key:'fighter',level:100},{key:'reserve',level:100}]),g=c.project('Guest',[{key:'fighter',level:100},{key:'reserve',level:100}]);
const send=(s,role,type,fields)=>{const f=s.snapshot();assert.equal(s.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...fields}),'queued');};
const cast=(s,r,slot)=>send(s,r,'cast',{slot}),wait=(s,ms)=>{while(s.snapshot().clockMs<ms)s.advance();};
const member=(s,r,i=0)=>s.snapshot()[r].team[i];
(async()=>{
 const p=await c.propose(room,h,g),match=await c.lock(room,h,g,{host:p.digest,guest:p.digest}),original=JSON.stringify(match);
 const create=(extra={})=>createSkillDuel({match,arena,catalog,profile,...extra});
 const neutral=create();cast(neutral,'host',quick);const damage=neutral.advance()[0].damage;
 const sameTick=create();cast(sameTick,'host',quick);cast(sameTick,'guest',harden);assert.equal(sameTick.advance()[0].damage,damage,'No same-tick buff priority');assert.deepEqual(member(sameTick,'guest').buffs.defense,{value:.2,until:10050});
 const defended=create();cast(defended,'guest',harden);defended.advance();cast(defended,'host',quick);assert(defended.advance()[0].damage<damage);
 wait(defended,10050);assert.deepEqual(member(defended,'guest').buffs,{});
 const protection=create();cast(protection,'guest',protect);protection.advance();cast(protection,'host',quick);assert(protection.advance()[0].damage<damage);
 const sleep=create();cast(sleep,'host',hypnosis);cast(sleep,'guest',quick);const first=sleep.advance();assert(first.every(r=>r.accepted));assert.equal(member(sleep,'guest').statuses.sleep.until,3050);
 assert.equal(member(sleep,'guest').immuneUntil,8050);
 send(sleep,'guest','move',{dx:0,dy:1});assert.equal(sleep.advance()[0].reason,'status-blocked');
 cast(sleep,'guest',quick);assert.equal(sleep.advance()[0].reason,'status-blocked');
 wait(sleep,3050);assert.deepEqual(member(sleep,'guest').statuses,{});send(sleep,'guest','move',{dx:0,dy:1});assert(sleep.advance()[0].accepted);
 const swap=create();cast(swap,'guest',harden);swap.advance();send(swap,'guest','switch',{slot:1});assert(swap.advance()[0].accepted);assert.deepEqual(member(swap,'guest').buffs,{});assert(member(swap,'guest').recharge[profile(catalog.fighter).active[harden].index]>0);
 const bench=create();cast(bench,'host',hypnosis);bench.advance();send(bench,'guest','switch',{slot:1});assert(bench.advance()[0].accepted);assert(member(bench,'guest').statuses.sleep);wait(bench,3050);assert.deepEqual(member(bench,'guest').statuses,{});
 // Read-only source buff classifier and XML/Lua double gate; exact poll
 // timestamps and independent deterministic replay, no injected random.
 const rage=profile(catalog.fighter).passive.find(m=>m.move==='Rage'),a=create({sourceOwnedPassives:packed}),b=create({sourceOwnedPassives:packed});
 a.advance();b.advance();assert.equal(member(a,'host').poll[rage.index],2050);assert.deepEqual(member(a,'host').buffs,{});
 let firstProc=null;
 for(let i=0;i<12000&&!firstProc;i++){
  const x=a.advance(),y=b.advance();assert.deepEqual(x,y);assert.deepEqual(a.snapshot(),b.snapshot());
  firstProc=x.find(e=>e.role==='host'&&e.type==='passive')||null;
 }
 assert(firstProc,'Deterministic fixture eventually passes the two source rolls');
 assert.equal(firstProc.moveIndex,rage.index);
 assert.deepEqual(member(a,'host').buffs.attack,{value:.2,until:a.snapshot().clockMs+10000});
 assert(member(a,'host').recharge[rage.index]>a.snapshot().clockMs);
 assert(passiveRoll(p.digest,'host:0',rage.index,2050,0)>=1&&passiveRoll(p.digest,'host:0',rage.index,2050,0)<=100);
 const disabled=create();wait(disabled,5000);assert.deepEqual(member(disabled,'host').poll,{});assert.deepEqual(member(disabled,'host').buffs,{});
 assert.equal(JSON.stringify(match),original);a.close();assert.deepEqual(a.advance(),[]);
 const C=BBTKLANDirectCombat,healSlot=(key,n)=>profile(catalog[key]).active.findIndex(x=>x.move===n);
 const recover=healSlot('healer','Recover'),rest=healSlot('sleeper','Rest');assert(recover>=0&&rest>=0);
 const healMatch=async key=>{const a=c.project('Heal',[{key,level:100},{key:'reserve',level:100}]),b=c.project('Enemy',[{key:'fighter',level:100}]),p=await c.propose(room,a,b);return c.lock(room,a,b,{host:p.digest,guest:p.digest});};
 const hm=await healMatch('healer'),hmCreate=()=>createSkillDuel({match:hm,arena,catalog,profile}),he=hmCreate(),peer=hmCreate();
 for(const x of [he,peer])cast(x,'guest',quick);assert.deepEqual(he.advance(),peer.advance());
 const injured=member(he,'host').hp;assert(injured<100);
 for(const x of [he,peer])cast(x,'host',recover);const recovery=he.advance(),r2=peer.advance();assert.deepEqual(recovery,r2);assert.deepEqual(he.snapshot(),peer.snapshot());assert.equal(member(he,'host').hp,Math.min(100,injured+50));assert.equal(recovery.find(x=>x.type==='cast').heal,Math.min(100-injured,50));assert.equal(C.healSpec(profile(catalog.healer).active[recover]).fraction,.35);
 const far={rows:Array(12).fill('.'.repeat(12)),host:{x:1,y:1},guest:{x:10,y:10}},long=createSkillDuel({match:hm,arena:far,catalog,profile});cast(long,'host',recover);assert(long.advance().find(x=>x.type==='cast').accepted);long.close();he.close();peer.close();
 const rm=await healMatch('sleeper'),re=createSkillDuel({match:rm,arena,catalog,profile}),rv=BBTKLANVisual.create(),support=BBTKArenaSourceFX.createSupportFX(),lookup=(key,index)=>profile(catalog[key]).active.find(x=>x.index===index);
 cast(re,'guest',quick);re.advance();assert(member(re,'host').hp<100);
 cast(re,'host',rest);let rr=re.advance(),f=re.snapshot();assert.equal(f.host.hp,100);assert.equal(member(re,'host').statuses.sleep.until,f.clockMs+10000);assert.equal(rv.update(f,rr,lookup).host.look,258);
 const start=f.clockMs;support.update(f,rr,lookup);send(re,'host','move',{dx:0,dy:1});assert.equal(re.advance().find(x=>x.type==='move').reason,'status-blocked');cast(re,'host',healSlot('sleeper','Quick Attack'));assert.equal(re.advance().find(x=>x.type==='cast').reason,'status-blocked');
 let repeats=0;while(re.snapshot().clockMs<start+1000){rr=re.advance();repeats+=support.update(re.snapshot(),rr,lookup).magic.filter(x=>x.id===146).length;}assert.equal(repeats,1);
 send(re,'host','switch',{slot:1});assert(re.advance().find(x=>x.type==='switch').accepted);assert(member(re,'host').statuses.sleep&&!member(re,'host').statuses.sleep.rest);assert.equal(rv.update(re.snapshot(),[],lookup).host.look,undefined);re.close();
 console.log('PASS SHARED_HEAL_RECOVER_REST exact balanced recovery, voluntary sleep, range independence, native rest pose/repeat, swap cleanup and peer replay');
 console.log('PASS LAN source buffs, Hypnosis sleep and immunity, simultaneous ordering, expiry/bench/switch, deterministic XML/Lua self-buff passive and detached match');
})().catch(e=>{console.error(e);process.exitCode=1;});
