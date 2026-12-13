'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','arena-source-fx','offline-trainer'])require('../src/'+f+'.js');
const C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile;
const defs=[['butterfree','Bug Bite','bug','physical',191,null],['zubat','Bite','dark','physical',132,null],['dugtrio','Slash','normal','physical',119,null],['farfetch','Drill Peck','flying','physical',120,null],['snorlax','Headbutt','normal','physical',154,null],['gastly','Shadow Ball','ghost','special',127,14],['abra','Psychic','psychic','special',136,null]];
const matrix=[[0,0,1,1,1,0,0],[0,1,1,1,1,1,0],[1,1,1,1,1,1,1],[1,1,1,2,1,1,1],[1,1,1,1,1,1,1],[0,1,1,1,1,1,0],[0,0,1,1,1,0,0]];
const catalog=Object.fromEntries(defs.map(([key,move,type,cls,id,shot],i)=>[key,{id:i+1,key,name:key,type1:'normal',type2:'none',hp:100,atk:50,def:100,spatk:45,spdef:100,speed:60,moves:[{move,type,lvl:1,distance:6,cd:55,target:key!=='abra',originalRule:{sourcePower:[8],mechanics:[]},_sourceSpec:key==='abra'?{area:{matrix,directional:false,effect:136,impact:null,element:'psychic'},helpers:[],projectiles:[],single:false,explicitOnly:true}:{events:[{id,anchor:'target'}],projectiles:shot===null?[]:[{id:shot,from:'caster',to:'target'}],helpers:[],single:true,explicitOnly:true,...(shot===null?{}:{projectileReviewed:true})}}]}]));
catalog.ghost={...catalog.gastly,key:'ghost',type1:'ghost'};
catalog.dark={...catalog.zubat,key:'dark',type1:'dark'};
const field={rows:Array(16).fill('.'.repeat(16)),host:{x:6,y:6},guest:{x:7,y:6}},origin={...field.host,z:0},target={...field.guest,z:0};
const match=(h,g,digest='a'.repeat(64))=>{const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:profile(catalog[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest,host:side('host',h),guest:side('guest',g)};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const [key,name,type,cls,id,shot]of defs){
 const m=profile(catalog[key]).active[0],rule=C.parsedPrioritySpec(m),plan=BBTKArenaSourceFX.plan(m,origin,target);a(rule);a.equal(B.moveDamageClass(m).effective,cls);a.equal(rule.kind,key==='abra'?'area-damage':'damage');a.equal(C.parsedPrioritySpec({...m,type:'water'}),null);a.equal(C.parsedPrioritySpec({...m,_sourceSpec:{...B.sourceSpec(m),invented:true}}),null);a.equal(C.parsedPrioritySpec({...m,balance:{...m.balance,status:'burn'}}),null);
 if(key==='abra'){a.equal(B.sourceAreaCells(m,origin,target).length,36);a.equal(plan.magic.length,36);a(plan.magic.every(q=>q.id===136));}
 else a.deepEqual(plan.magic,[{id,x:target.x,y:target.y,z:0,delay:0}]);
 a.deepEqual(plan.projectiles,shot===null?[]:[{id:shot,from:origin,to:target}]);
 const enemy=key==='gastly'?'ghost':'butterfree',mt=match(key,enemy),make=(arena=field)=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make();for(const q of [e,peer])send(q,'host','cast',{slot:0});const r=e.advance(),rr=peer.advance(),f=e.snapshot(),cast=r.find(q=>q.type==='cast');a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(cast.accepted&&cast.damage>0);a.equal(cast.damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));a.equal(f.host.timeline,null);a.deepEqual(f.guest.team[0].statuses,{});
 const blocked=make({...field,guest:{x:8,y:6},rows:field.rows.map((row,i)=>i===6?row.slice(0,7)+'#'+row.slice(8):row)});send(blocked,'host','cast',{slot:0});// Bite is deliberately melee-only: the two-tile fixture fails range before LOS.
 a.equal(blocked.advance().find(q=>q.type==='cast').reason,BBTKCore.World.prototype.combatMoveRange(m)<2?'out-of-range':'line-of-sight');
 if(['normal','ghost','psychic'].includes(type)){const q=C.createSkillDuel({match:match(key,type==='normal'?'ghost':type==='ghost'?'butterfree':'dark'),arena:field,catalog,profile});send(q,'host','cast',{slot:0});const hit=q.advance().find(x=>x.type==='cast');a.equal(hit.damage,0);a.equal(q.snapshot().guest.hp,100);}
 const aiMatch=match(enemy,key),ai=BBTKOfflineTrainer.create({catalog,profile,arena:field,kit:aiMatch.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:aiMatch.guest.team});a.deepEqual(ai.choose(C.createSkillDuel({match:aiMatch,arena:field,catalog,profile}).snapshot()),{type:'cast',slot:0});
}
console.log('PASS PRIORITY_PARSED exact source plan/element, source target and radial FX, no invented status, replay, immunity, LOS and AI');
