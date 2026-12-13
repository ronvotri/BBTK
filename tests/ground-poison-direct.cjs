'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','arena-source-fx','offline-trainer'])require('../src/'+f+'.js');
const C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile;
const defs=[['shot','Mud Shot','ground','special',144,31,'slow',15],['slap','Mud Slap','ground','special',120,null,'slow',15],['fang','Poison Fang','poison','physical',191,null,'poison',20],['mud','Mud Bomb','ground','special',144,4,'slow',10],['sludge','Sludge Bomb','poison','special',143,4,'poison',10]];
const helper=(kind,seconds)=>kind==='slow'?{kind,seconds,chance:1,effect:141,element:'ground',speedFactor:.5}:{kind,seconds,chance:1,effect:143};
const catalog=Object.fromEntries(defs.map(([key,move,type,cls,id,shot,status,seconds],i)=>{const bomb=key==='mud'||key==='sludge',raw={move,type,lvl:1,distance:6,cd:55,target:!bomb,originalRule:{sourcePower:[8],mechanics:[status==='slow'?'doSlow':'doPoison']}};if(!bomb)raw._sourceSpec={events:[{id,anchor:'target'}],projectiles:shot===null?[]:[{id:shot,from:'caster',to:'target'}],helpers:[],single:true,explicitOnly:true,...(shot===null?{}:{projectileReviewed:true}),hitStatuses:[helper(status,seconds)],reviewedHelpers:[status==='slow'?'doSlow':'doPoison']};return [key,{id:i+1,key,name:key,type1:'normal',type2:'none',hp:100,atk:45,def:100,spatk:50,spdef:100,speed:60,moves:[raw]}];}));
catalog.fly={...catalog.shot,key:'fly',type1:'flying'};
catalog.steel={...catalog.shot,key:'steel',type1:'steel'};
catalog.poison={...catalog.shot,key:'poison',type1:'poison'};
const field={rows:Array(16).fill('.'.repeat(16)),host:{x:6,y:6},guest:{x:7,y:6}},origin={...field.host,z:0},target={...field.guest,z:0};
const match=(h,g)=>{const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:profile(catalog[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host',h),guest:side('guest',g)};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const [key,name,type,cls,id,shot,status,seconds]of defs){
 const m=profile(catalog[key]).active[0],spec=C.parsedPrioritySpec(m)||C.sourceBombSpec(m),plan=BBTKArenaSourceFX.plan(m,origin,target),bomb=key==='mud'||key==='sludge';
 a(spec);a.equal(B.moveDamageClass(m).effective,cls);a.equal(spec.helper.ms,seconds*1000);a.equal(spec.helper.kind,status);
 a.equal(plan.magic.length,bomb?9:1);a(plan.magic.every(q=>q.id===id));a.deepEqual(plan.projectiles,shot===null?[]:[{id:shot,from:origin,to:target}]);
 const invalid={...m,_sourceSpec:{...B.sourceSpec(m),hitStatuses:[helper(status,seconds+1)]}};a.equal(C.parsedPrioritySpec(invalid)||C.sourceBombSpec(invalid),null);
 for(const enemy of ['shot',status==='slow'?'fly':'steel',...(status==='poison'?['poison']:[])]){
  const mt=match(key,enemy),make=()=>C.createSkillDuel({match:mt,arena:field,catalog,profile}),e=make(),peer=make();for(const q of [e,peer])send(q,'host','cast',{slot:0});const r=e.advance(),rr=peer.advance(),f=e.snapshot(),cast=r.find(q=>q.type==='cast');a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(cast.accepted);a.equal(cast.damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));const applied=f.guest.team[0].statuses[status];a.equal(!!applied,enemy==='shot');if(applied){a.equal(applied.until,50+seconds*1000);if(status==='slow')a.equal(applied.speedFactor,.5);}a.equal(BBTKArenaSourceFX.confirmedAreaFX(r).magic.filter(x=>x.id===(status==='slow'?141:143)).length,enemy==='shot'&&key!=='sludge'?1:0);e.close();peer.close();
 }
}
console.log('PASS GROUND_POISON_DIRECT exact source target/3x3, category, helper duration and immunity, projectile and confirmed art, replay');
