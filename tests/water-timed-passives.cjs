'use strict';
const a=require('node:assert/strict');
require('../src/core.js');require('../src/combat.js');require('../src/content.js');require('../src/balance.js');require('../src/source-traits.js');require('../src/owned-passives.js');require('../src/lan-duel-movement.js');require('../src/lan-direct-combat.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,baseProfile=BBTKCombat.profile;
const raw=name=>({move:name,type:'water',lvl:1,distance:4,cd:12,target:false,originalRule:{sourcePower:[10],mechanics:[]}});
const hydro={id:1,key:'blastoise',name:'Blastoise',type1:'water',type2:'none',hp:65,atk:30,def:50,spatk:100,spdef:50,speed:60,moves:[raw('Hydro Cannon')]};
const muddy={...hydro,id:2,key:'seadra',name:'Seadra',spatk:180,moves:[raw('Muddy Water')]},flying={...muddy,id:3,key:'bird',name:'Bird',type1:'flying'},catalog={blastoise:hydro,seadra:muddy,bird:flying};
const sizes={skillGeometryVersion:1,species:{1:{baseSpeed:60,weightKg:80},2:{baseSpeed:60,weightKg:6},3:{baseSpeed:60,weightKg:400}},humanSpeedReference:60};
const profile=s=>({active:[],passive:baseProfile(s).active.map(m=>({...m,passive:true})),reserve:[]}),activeProfile=s=>baseProfile(s),member={nature:'hardy',sizeScale:1,boost:0,shinyPower:0};
const wm=baseProfile(muddy).active[0];a.equal(B.moveDamageClass(wm).effective,'special');a.equal(C.fixedAreaSpec(wm).liveHelper.ms,7000);
const expected={compact:6,standard:18,wide:30};
for(const [s,t]of [[{...muddy,spatk:40},'compact'],[{...muddy,spatk:100},'standard'],[muddy,'wide']]){
 const g=B.muddyWaterGeometry(wm,s,member,sizes);a.equal(g.tier,t);
 for(const dir of [0,1,2,3]){
  const o={x:8,y:8,z:0,dir},plan=B.muddyWaterPlan(wm,o,null,t),helper=B.muddyWaterHelperCells(wm,o,dir);
  a.equal(plan.filter(p=>p.kind!=='flash').length,expected[t]);a.equal(plan.filter(p=>p.kind==='flash'&&p.effect===33+dir).length,expected[t]);a.equal(helper.length,3);
  a(helper.every(p=>Math.max(Math.abs(p.x-o.x),Math.abs(p.y-o.y))<=1));
  if(t==='standard')a.deepEqual(plan,B.sourceTimedPlan(wm,o));
 }
}
a.equal(B.muddyWaterGeometry({...wm,_sourceSpec:{...B.sourceSpec(wm),helperGeometry:{matrix:[[1,1,3,1,1]],directional:true,when:'pulse'}}}),null);
const rules={schema:1,rules:{blastoise:{hydrocannon:{condition:'awake',dispatch:'timed',helper:'water',chance:100,interval:2000,innerChance:100}},seadra:{muddywater:{condition:'awake',dispatch:'timed',helper:'water',chance:100,interval:2000,innerChance:100}}}};
function match(h='blastoise',g=h,p=profile){const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:p(catalog[key]).active.map(m=>m.index),passiveMoves:p(catalog[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host',h),guest:side('guest',g)};}
const arena={rows:Array(18).fill('.'.repeat(18)),host:{x:7,y:8},guest:{x:9,y:8}},make=(mt=match(),grid=arena,p=profile,source=rules)=>C.createSkillDuel({match:mt,arena:grid,catalog,pokemonSizes:sizes,profile:p,sourceOwnedPassives:source});
let reports=[];
for(const key of ['blastoise','seadra']){
 const p=C.reviewedPassivePlan(catalog[key],profile(catalog[key]).passive,rules);a.equal(p.length,1);a.equal(p[0].effect.kind,'timed-area');
 const mt=match(key),e=make(mt),peer=make(mt);let launches=0,max=0,magic=0,hits=0,total=0;
 for(let i=0;i<68;i++){
  const r=e.advance(),r2=peer.advance(),f=e.snapshot();a.deepEqual(r,r2);a.deepEqual(f,peer.snapshot());
  const wire={v:5,room:mt.room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:{host:null,guest:null},frame:f,results:r}};max=Math.max(max,JSON.stringify(wire).length);a(max<8192);
  if(f.clockMs<2050)a.equal(f.guest.hp,100);
  if(f.clockMs===2050){a(f.host.timeline?.passive&&!f.host.timeline.pulses);a.equal(f.host.timeline.widthTier,key==='blastoise'?'twin':'wide');}
  launches+=r.filter(x=>x.type==='passive'&&x.accepted).length;
  for(const x of r.filter(x=>x.type==='area-phase'&&x.role==='host')){magic+=x.magic.length;hits+=Number(x.damage>0);total+=x.damage;}
  a(!f.guest.team[0].statuses.slow);
 }
 const budget=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,p[0].move);a.equal(total,budget);a.equal(hits,1);a.equal(launches,2);a.equal(magic,key==='blastoise'?42:61);
 reports.push({key,launches,hits,total,maxPacket:max,magic});
}
// Legal movement: caster moves northeast while target is two tiles away;
// target then moves one tile west into the live caster's vertical helper
// row. This does not change the frozen east-facing damage strip.
const mt=match('seadra','bird',activeProfile),noRules={schema:1,rules:{}},normal={...flying,type1:'water'},run=(targetSpecies)=>{
 const cat={...catalog,bird:targetSpecies},e=C.createSkillDuel({match:mt,arena,catalog:cat,pokemonSizes:sizes,profile:activeProfile,sourceOwnedPassives:noRules});
 const send=(role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
 send('host','cast',{slot:0});e.advance();
 send('host','move',{dx:1,dy:-1});let moved=e.advance();a(moved.some(r=>r.type==='move'&&r.accepted),'Caster legal diagonal '+JSON.stringify(moved));
 send('guest','move',{dx:-1,dy:0});moved=e.advance();a(moved.some(r=>r.type==='move'&&r.accepted),'Target enters helper row '+JSON.stringify(moved));
 let first=null,fx=0;
 for(let i=0;i<24;i++){for(const r of e.advance())fx+=(r.magic||[]).filter(x=>x.id===141).length;const s=e.snapshot().guest.team[0].statuses.slow;if(s){first??=s.until;a.equal(s.until,first);a.equal(s.speedFactor,.5);}}
 return {first,fx};
};
const yes=run(normal),no=run(flying);a.equal(yes.fx,1);a(yes.first>7000);a.equal(no.fx,0);a.equal(no.first,null);
console.log('PASS WATER_TIMED_PASSIVES '+JSON.stringify({reports,helper:{liveRow:true,noRefresh:true,flyingImmune:true},preservedSlots:true}));
