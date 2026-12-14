'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','arena-source-fx','offline-trainer'])require('../src/'+f+'.js');
const C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile;
const defs=[['weedle','Poison Sting','poison','physical',167,12,'poison'],['acid','Acid','poison','special',167,11,null],['ember','Ember','fire','special',145,2,'burn'],['sky','Sky Uppercut','fighting','physical',153,27,null],['crab','Crabhammer','water','physical',156,null,null],['claw','Metal Claw','steel','physical',123,null,null],['signal','Signal Beam','bug','special',null,null,null],['earth','Earth Power','ground','special',null,null,null]];
const catalog=Object.fromEntries(defs.map(([key,move,type],i)=>[key,{id:i+1,key,name:key,type1:'normal',type2:'none',hp:100,atk:45,def:100,spatk:50,spdef:100,speed:60,moves:[{move,type,lvl:1,distance:6,cd:55,target:!['signal','earth'].includes(key),originalRule:{sourcePower:[8],mechanics:[]}}]}]));
catalog.steel={...catalog.acid,key:'steel',type1:'steel'};
catalog.absorb={...catalog.acid,key:'absorb',type1:'grass',moves:[{move:'Absorb',type:'grass',lvl:1,distance:4,cd:55,target:true,originalRule:{sourcePower:[6],mechanics:[]}}]};
// CI #503's installed Acid has poison metadata, including Grimer's XML
// area flag. It must follow the existing PvE single-target fallback.
for(const target of [true,false]){const raw={...catalog.acid.moves[0],target,originalRule:{sourcePower:[4],mechanics:['doPoison']}};const m=profile({...catalog.acid,moves:[raw]}).active[0];a.equal(m.balance.status,'poison');a.deepEqual(C.basicTargetSpec(m)?.helper,{kind:'poison',ms:6000,chance:.25});}
catalog.fire={...catalog.ember,key:'fire',type1:'fire'};
catalog.poison={...catalog.weedle,key:'poison',type1:'poison'};
const field={rows:Array(16).fill('.'.repeat(16)),host:{x:6,y:6},guest:{x:7,y:6}},origin={...field.host,z:0},target={...field.guest,z:0};
const match=(h,g,digest='a'.repeat(64))=>{const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:profile(catalog[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest,host:side('host',h),guest:side('guest',g)};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const [key,name,type,cls,id,shot,status]of defs){
 const m=profile(catalog[key]).active[0],rule=C.basicTargetSpec(m)||C.priorityAreaSpec(m),plan=BBTKArenaSourceFX.plan(m,origin,target),counts=new Set();a(rule);a.equal(B.moveDamageClass(m).effective,cls);
 if(id!==null){a.equal(rule.kind,'damage');a.deepEqual(plan.magic,[{id,x:target.x,y:target.y,z:0,delay:0}]);a.deepEqual(plan.projectiles,shot===null?[]:[{id:shot,from:origin,to:target}]);if(key==='claw'){for(const sourceName of ['scizor','Krabby','Shiny Krabby','Kingler','Shiny Kingler'])a.deepEqual(BBTKArenaSourceFX.plan(m,{...origin,sourceName},target).magic,[{id:156,x:target.x,y:target.y,z:0,delay:0}]);a.equal(C.basicTargetSpec({...m,_sourceSpec:{...B.sourceSpec(m),variantTarget:999}}),null);}a.equal(C.basicTargetSpec({...m,_sourceSpec:{...B.sourceSpec(m),projectile:999}}),null);if(key==='sky'){a.equal(C.basicTargetSpec({...m,balance:{...m.balance,status:'burn'}}),null);a.equal(C.basicTargetSpec({...m,type:'fire'}),null);a.equal(C.basicTargetSpec({...m,_sourceSpec:{...B.sourceSpec(m),invented:true}}),null);}}
 else{a.equal(rule.kind,'area-damage');a.equal(B.sourceAreaCells(m,origin,target).length,key==='signal'?13:8);a.equal(plan.magic.length,1);a.equal(plan.magic[0].id,key==='signal'?76:185);a.equal(C.priorityAreaSpec({...m,_sourceSpec:{...B.sourceSpec(m),area:{...B.sourceSpec(m).area,effect:999}}}),null);}
 for(let i=0;i<(status?48:2);i++){
  const mt=match(key,'acid',i.toString(16).padStart(64,'0')),make=(arena=field)=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make();for(const q of [e,peer])send(q,'host','cast',{slot:0});const r=e.advance(),rr=peer.advance(),f=e.snapshot(),cast=r.find(q=>q.type==='cast');a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(cast.accepted&&cast.damage>0);a.equal(cast.damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));a.equal(f.host.timeline,null);
  const s=f.guest.team[0].statuses;counts.add(!!s[status]);if(status&&s[status])a.equal(s[status].until,6050);a.equal(Object.keys(s).length,status&&s[status]?1:0);
  e.close();peer.close();
 }
 a.deepEqual([...counts].sort(),status?[false,true]:[false]);
 const wall={...field,guest:{x:8,y:6},rows:field.rows.map((r,i)=>i===6?r.slice(0,7)+'#'+r.slice(8):r)},blocked=C.createSkillDuel({match:match(key,'acid'),arena:wall,catalog,profile});send(blocked,'host','cast',{slot:0});a.equal(blocked.advance().find(q=>q.type==='cast').reason,'line-of-sight');
 if(status){for(let i=0;i<16;i++){const e=C.createSkillDuel({match:match(key,status==='poison'?'poison':'fire',i.toString(16).padStart(64,'0')),arena:field,catalog,profile});send(e,'host','cast',{slot:0});e.advance();a.equal(e.snapshot().guest.team[0].statuses[status],undefined);}}
 const mt=match('acid',key),ai=BBTKOfflineTrainer.create({catalog,profile,arena:field,kit:mt.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:mt.guest.team});a.deepEqual(ai.choose(C.createSkillDuel({match:mt,arena:field,catalog,profile}).snapshot()),{type:'cast',slot:0});
}
const absorb=profile(catalog.absorb).active[0],absorbRule=C.basicTargetSpec(absorb),absorbFX=BBTKArenaSourceFX.plan(absorb,origin,target);
a(absorbRule);a.equal(absorbRule.drain,.35);a.equal(B.moveDamageClass(absorb).effective,'special');a.deepEqual(absorbFX.magic,[{id:139,...origin,delay:0}]);a.equal(absorbFX.projectiles.length,0);
a.equal(C.basicTargetSpec({...absorb,_sourceSpec:{...B.sourceSpec(absorb),invented:true}}),null);
const drainMatch=match('absorb','acid'),drainMake=()=>C.createSkillDuel({match:drainMatch,arena:field,catalog,profile}),d1=drainMake(),d2=drainMake();
for(const e of [d1,d2])send(e,'guest','cast',{slot:0});a.deepEqual(d1.advance(),d2.advance());a(d1.snapshot().host.hp<100);
for(const e of [d1,d2])send(e,'host','cast',{slot:0});
const oldHP=d1.snapshot().host.hp,oldTarget=d1.snapshot().guest.hp,hit=d1.advance(),replay=d2.advance(),cast=hit.find(x=>x.type==='cast');a.deepEqual(hit,replay);a.deepEqual(d1.snapshot(),d2.snapshot());a(cast.accepted&&cast.damage>0);const landed=oldTarget-d1.snapshot().guest.hp,heal=Math.round(Math.min(100-oldHP,Math.max(1,landed*.35))*1000)/1000;a.equal(cast.heal,heal);a.equal(Math.round(d1.snapshot().host.hp*1000),Math.round((oldHP+heal)*1000));d1.close();d2.close();
const full=drainMake();send(full,'host','cast',{slot:0});const fullCast=full.advance().find(x=>x.type==='cast');a.equal(fullCast.heal,0);a.equal(full.snapshot().host.hp,100);full.close();
console.log('PASS ABSORB actual landed damage drain, cap, original caster art, deterministic replay');
console.log('PASS PRIORITY_DIRECT exact native projectile/area, bounded existing status fallback, immunity, deterministic replay, LOS and AI');
