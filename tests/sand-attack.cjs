'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','arena-source-fx','offline-trainer'])require('../src/'+f+'.js');
const C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,W=BBTKCore.World.prototype;
const raw={move:'Sand Attack',type:'ground',lvl:1,distance:6,cd:12,target:false,originalRule:{sourcePower:[],mechanics:['doSlowArea']}};
const species=(id,key,type)=>({id,key,name:key,type1:type,type2:'none',hp:100,atk:50,def:100,spatk:45,spdef:100,speed:60,moves:[raw]});
const catalog={sand:species(1,'sand','ground'),normal:species(2,'normal','normal'),fly:species(3,'fly','flying')};
const move=profile(catalog.sand).active[0],rule=C.sandAttackSpec(move),origin={x:5,y:5,z:0},target={x:7,y:5,z:0};
a(rule?.statusOnly);a.equal(C.sandAttackSpec({...move,_sourceSpec:{...B.sourceSpec(move),sourceStatusSeconds:11}}),null);
for(let dir=0;dir<4;dir++){const o={...origin,dir},plan=C.fixedAreaPlan(move,o,null);a.deepEqual(plan,B.sourceTimedPlan(move,o));a.equal(plan.filter(p=>p.kind!=='flash').length,6);a.deepEqual(plan.filter(p=>p.kind!=='flash').map(p=>p.delay),[0,175,350,525,700,875]);a.deepEqual(plan.filter(p=>p.kind==='flash').map(p=>p.effect),Array(3).fill(49+dir));}
const field={rows:Array(16).fill('.'.repeat(16)),host:{x:5,y:5},guest:{x:7,y:5}};
const match=(g='normal')=>{const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:profile(catalog[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host','sand'),guest:side('guest',g)};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const g of ['normal','fly']){
 const mt=match(g),make=(arena=field)=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make();for(const q of [e,peer])send(q,'host','cast',{slot:0});let helper=0,art=0;
 for(let i=0;i<24;i++){const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());if(i===0)a(r.find(q=>q.type==='cast').accepted);a.equal(f.guest.hp,100);a(r.every(q=>!q.damage));const magic=BBTKArenaSourceFX.confirmedAreaFX(r).magic;helper+=magic.filter(q=>q.id===141).length;art+=magic.filter(q=>q.id===50).length;if(f.clockMs<225)a.equal(f.guest.team[0].statuses.slow,undefined);}
 a.equal(art,3);a.equal(helper,g==='normal'?1:0);a.deepEqual(e.snapshot().guest.team[0].statuses,g==='normal'?{slow:{until:10250,speedFactor:.5}}:{});a.equal(e.snapshot().host.timeline,null);
 const sw=make();send(sw,'host','cast',{slot:0});sw.advance();send(sw,'guest','switch',{slot:1});sw.advance();for(let i=0;i<25;i++)sw.advance();a.equal(sw.snapshot().host.timeline,null);a.deepEqual(sw.snapshot().guest.team[1].statuses,{});
 const wall=make({...field,rows:field.rows.map((r,i)=>i===5?r.slice(0,6)+'#'+r.slice(7):r)});send(wall,'host','cast',{slot:0});a.equal(wall.advance().find(q=>q.type==='cast').reason,'line-of-sight');
 const off=make({...field,guest:{x:7,y:6}});send(off,'host','cast',{slot:0});a.equal(off.advance().find(q=>q.type==='cast').reason,'outside-area');
}
const mt=match(),ai=BBTKOfflineTrainer.create({catalog,profile,arena:field,kit:mt.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:mt.guest.team});a.deepEqual(ai.choose(C.createSkillDuel({match:mt,arena:field,catalog,profile}).snapshot()),{type:'cast',slot:0});
console.log('PASS SAND_ATTACK source control only, six cells and timing, no HP loss, Flying immunity, LOS, switch and AI');
