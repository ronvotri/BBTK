'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','owned-passives','lan-duel-movement','lan-direct-combat','arena-source-fx','offline-trainer'])require('../src/'+f+'.js');
const C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile;
const species=(id,key,type,move,mt)=>({id,key,name:key,type1:type,type2:'none',hp:100,atk:45,def:100,spatk:50,spdef:100,speed:60,moves:[{move,type:mt,lvl:1,distance:4,cd:55,target:false,originalRule:{sourcePower:[8],mechanics:move==='Venoshock'?['doSlowArea','doPoisonArea']:[]}}]});
const catalog={muk:species(89,'muk','poison','Venoshock','poison'),normal:species(19,'normal','normal','Magnet Bomb','steel'),fly:species(16,'fly','flying','Magnet Bomb','steel'),steel:species(81,'steel','steel','Magnet Bomb','steel'),water:species(7,'water','water','Waterball','water'),fire:species(4,'fire','fire','Fireball','fire')};
const venom=profile(catalog.muk).active[0],magnet=profile(catalog.normal).active[0],origin={x:6,y:6,z:0},target={x:8,y:6,z:0};
a.equal(B.moveDamageClass(venom).effective,'special');a.equal(B.moveDamageClass(magnet).effective,'physical');a.equal(C.stormCells(venom,origin).length,68);a.equal(C.stormCells(venom,origin,null,'wide'),null);
a.equal(C.venoshockSpec({...venom,_sourceSpec:{...B.sourceSpec(venom),hitStatuses:[]}}),null);a.equal(C.magnetBombSpec({...magnet,_sourceSpec:{...B.sourceSpec(magnet),projectile:2}}),null);
const cells=B.sourceAreaCells(magnet,origin,target),plan=BBTKArenaSourceFX.plan(magnet,origin,target);
a.equal(cells.length,9);a(cells.some(p=>p.x===target.x&&p.y===target.y));a.equal(plan.magic.length,9);a(plan.magic.every(p=>p.id===32&&Math.abs(p.x-target.x)<=1&&Math.abs(p.y-target.y)<=1));a.deepEqual(plan.projectiles,[{id:24,from:origin,to:target}]);
const field={rows:Array(16).fill('.'.repeat(16)),host:{x:6,y:6},guest:{x:8,y:6}};
const match=(h,g,digest='a'.repeat(64))=>{const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:profile(catalog[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest,host:side('host',h),guest:side('guest',g)};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const g of ['normal','fly','muk','steel']){
 const mt=match('muk',g),make=(arena=field)=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(field.rows),peerFX=BBTKArenaSourceFX.createStormFX(field.rows),moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index);for(const q of [e,peer])send(q,'host','cast',{slot:0});
 let total=0,slow=0,poison=0,first=0,art=0,shots=0;
 for(let i=0;i<40;i++){
  const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);
  const visual=fx.update(f,r,moveFor);a.deepEqual(visual,peerFX.update(peer.snapshot(),rr,moveFor));a(visual.magic.every(p=>p.id===144));a(visual.projectiles.every(p=>p.id===4));art+=visual.magic.length;shots+=visual.projectiles.length;
  for(const h of r.filter(q=>q.type==='area-phase'&&q.role==='host')){a(h.accepted);if(h.damage>0&&!first)first=f.clockMs;total+=h.damage;slow+=h.magic.filter(p=>p.id===141).length;poison+=h.magic.filter(p=>p.id===143).length;}
  if(f.clockMs<=450)a.equal(f.guest.hp,100);
 }
 const amount=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,venom);a.equal(Math.round(total*1000),Math.round(amount*1000));a(art>0&&art===shots);
 const statuses=e.snapshot().guest.team[0].statuses,expectSlow=amount>0&&g!=='fly',expectPoison=amount>0&&!['muk','steel'].includes(g);
 a.equal(slow,Number(expectSlow));a.equal(poison,Number(expectPoison));a.equal(statuses.slow?.until,expectSlow?first+10000:undefined);a.equal(statuses.poison?.until,expectPoison?first+15000:undefined);a.equal(e.snapshot().host.timeline,null);
 const swap=make();send(swap,'host','cast',{slot:0});swap.advance();send(swap,'guest','switch',{slot:1});swap.advance();for(let i=0;i<40;i++)a(!swap.advance().some(q=>q.type==='area-phase'));a.equal(swap.snapshot().guest.hp,100);
}
const mt=match('normal','normal'),e=C.createSkillDuel({match:mt,arena:field,catalog,profile});send(e,'host','cast',{slot:0});const cast=e.advance().find(q=>q.type==='cast');a(cast.accepted&&cast.damage>0);a.equal(cast.damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,magnet));a.equal(e.snapshot().host.timeline,null);
const wall={...field,rows:field.rows.map((r,y)=>y===6?r.slice(0,7)+'#'+r.slice(8):r)},blocked=C.createSkillDuel({match:mt,arena:wall,catalog,profile});send(blocked,'host','cast',{slot:0});a.equal(blocked.advance().find(q=>q.type==='cast').reason,'line-of-sight');
const pm=match('muk','muk'),ai=BBTKOfflineTrainer.create({catalog,profile,arena:field,kit:pm.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:pm.guest.team});a.deepEqual(ai.choose(C.createSkillDuel({match:pm,arena:field,catalog,profile}).snapshot()),{type:'cast',slot:0});
for(const [key,name,id,shot] of [['water','Waterball',174,1],['fire','Fireball',164,2]]){
 const m=profile(catalog[key]).active[0],rule=C.sourceBombSpec(m);
 a(rule,name+' exact source');a.equal(B.specialDamage(m),true,'Preserve existing source special formula');
 a.equal(C.sourceBombSpec({...m,_sourceSpec:{...B.sourceSpec(m),projectile:999}}),null);
 const plan=BBTKArenaSourceFX.plan(m,origin,target);a.equal(plan.magic.length,21);a(plan.magic.every(p=>p.id===id&&Math.abs(p.x-target.x)<=2&&Math.abs(p.y-target.y)<=2));a.deepEqual(plan.projectiles,[{id:shot,from:origin,to:target}]);
 const locked=match(key,'normal'),make=()=>C.createSkillDuel({match:locked,arena:field,catalog,profile}),e=make(),peer=make();for(const q of [e,peer])send(q,'host','cast',{slot:0});
 const results=e.advance(),replayed=peer.advance();a.deepEqual(results,replayed);a.deepEqual(e.snapshot(),peer.snapshot());const cast=results.find(q=>q.type==='cast');
 a(cast.accepted&&cast.damage>0);a.equal(cast.damage,C.directAmount(locked.host.team[0],locked.guest.team[0],catalog,m));a.equal(e.snapshot().host.timeline,null);a.equal(e.snapshot().guest.team[0].statuses.burn?.until,key==='fire'?10050:undefined);
 if(key==='fire'){const immune=C.createSkillDuel({match:match(key,'fire'),arena:field,catalog,profile});send(immune,'host','cast',{slot:0});immune.advance();a(!immune.snapshot().guest.team[0].statuses.burn);immune.close();}
 e.close();peer.close();
}
console.log('PASS SOURCE_TARGET_BOMBS 21 cells, original art and shot, single damage budget, burn immunity, replay');
console.log('PASS VENOSHOCK_MAGNET_BOMB native masks, acquisition, one budget, independent statuses/type immunities, replay, switch/LOS/AI');
