'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','owned-passives','lan-duel-movement','lan-direct-combat','offline-trainer'])require('../src/'+f+'.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile;
const species=(id,key,name,move,type='fire')=>({id,key,name,type1:type,type2:'none',hp:100,atk:70,def:100,spatk:70,spdef:100,speed:60,moves:[{move,type:'fire',lvl:1,distance:4,cd:55,target:false,originalRule:{sourcePower:[10],mechanics:move==='Flame Wheel'?['doFireArea']:[]}}]});
const catalog={growlithe:species(58,'growlithe','Growlithe','Flame Wheel'),kick:species(257,'kick','Kick','Blaze Kick'),normal:species(19,'normal','Normal','Blaze Kick','normal'),fire:species(77,'fire','Fire','Blaze Kick')};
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
console.log('PASS FIRE_AREA exact ring and directional source masks, 100/200ms, one damage, burn, fire immunity, reviewed passive, bounded replay');
