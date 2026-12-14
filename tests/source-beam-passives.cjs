'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','owned-passives','lan-duel-movement','lan-direct-combat','arena-source-fx','offline-trainer'])require('../src/'+f+'.js');
const C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile;
const species=(id,key,type,move,mt)=>({id,key,name:key,type1:type,type2:'none',hp:100,atk:45,def:100,spatk:50,spdef:100,speed:60,moves:[{move,type:mt,lvl:1,distance:6,cd:55,target:false,originalRule:{sourcePower:[8],mechanics:move==='Aurora Beam'?['doFreezeArea']:move==='Zap Cannon'?['doSlowArea']:[]}}]});
const catalog={ice:species(1,'ice','ice','Aurora Beam','ice'),electric:species(2,'electric','electric','Zap Cannon','electric'),normal:species(3,'normal','normal','Aurora Beam','ice'),ground:species(4,'ground','ground','Zap Cannon','electric'),bug:species(5,'bug','bug','Pin Missile','bug'),grass:species(6,'grass','grass','Petal Dance','grass'),water:species(7,'water','water','Brine','water'),psychic:species(8,'psychic','psychic','Psybeam','psychic')};
const field={rows:Array(18).fill('.'.repeat(18)),host:{x:8,y:8},guest:{x:9,y:8}},origin={...field.host,z:0},target={...field.guest,z:0};
const match=(h,g,digest='a'.repeat(64),p=profile)=>{const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:p(catalog[key]).active.map(m=>m.index),passiveMoves:p(catalog[key]).passive.map(m=>m.index),hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest,host:side('host',h),guest:side('guest',g)};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const [key,kind,ms,n]of [['ice','freeze',7000,6],['electric','slow',5000,18]]){
 const m=profile(catalog[key]).active[0],rule=C.sourceBeamSpec(m),counts=new Set();a(rule);a.equal(B.moveDamageClass(m).effective,'special');a.equal(rule.helper.ms,ms);a.equal(C.sourceBeamSpec({...m,_sourceSpec:{...B.sourceSpec(m),hitStatus:{...B.sourceSpec(m).hitStatus,chance:.55}}}),null);
 for(const dir of [0,1,2,3]){
  const o={...origin,dir},cells=B.sourceAreaCells(m,o);a.equal(cells.length,n);
  const t={x:o.x+[[0,-1],[1,0],[0,1],[-1,0]][dir][0],y:o.y+[[0,-1],[1,0],[0,1],[-1,0]][dir][1],z:0},plan=BBTKArenaSourceFX.plan(m,o,t);
  a(plan&&plan.magic.some(x=>x.id===(key==='ice'?169:125)));a.equal(plan.projectiles.length,0);
 }
 for(let i=0;i<48;i++){
  const mt=match(key,'normal',i.toString(16).padStart(64,'0')),make=()=>C.createSkillDuel({match:mt,arena:field,catalog,profile}),e=make(),peer=make();for(const q of [e,peer])send(q,'host','cast',{slot:0});const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());const cast=r.find(q=>q.type==='cast'),s=f.guest.team[0].statuses[kind];a(cast.accepted&&cast.damage>0);a.equal(cast.damage,C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m));counts.add(!!s);
  if(s)a.equal(s.until,50+ms);if(key==='electric')a.equal(s.speedFactor,.5);
  a.equal(BBTKArenaSourceFX.confirmedAreaFX(r).magic.filter(x=>x.id===142).length,key==='ice'&&s?1:0);
  a.equal(e.snapshot().host.timeline,null);e.close();peer.close();
 }
 a.deepEqual([...counts].sort(),key==='ice'?[false,true]:[true]);
 const mt=match(key,key==='ice'?'ice':'ground'),e=C.createSkillDuel({match:mt,arena:field,catalog,profile});send(e,'host','cast',{slot:0});e.advance();a.equal(e.snapshot().guest.team[0].statuses[kind],undefined);
}
for(const [key,helper,sha,chance,inner]of [['bug','bug','9d1b7fce0216be8c2e64e6f03188b95ac95e9578233ada092842c988b32f271f',50,40],['grass','grass','098bf6d2182f5875f91280c051efe74513ef5676877adbb5bb862c97768cba71',50,45],['water','water','78dbfab263d49c8a2ebe9cd05815615e072f63972461e9a2c2c0fad48f878871',50,40]]){
 const original=profile(catalog[key]).active[0],name=BBTKCombat.norm(original.move),raw={...catalog[key].moves[0],index:0,kind:'damage',passive:true},rule={sha256:sha,condition:'awake',dispatch:'timed',helper,chance,innerChance:inner,interval:2000},sourceOwnedPassives={schema:1,rules:{[key]:{[name]:rule}}},p=s=>s.key===key?{active:[],passive:[raw],reserve:[]}:profile(s);
 a(C.reviewedShootPassive(original,rule));a.equal(C.reviewedShootPassive(original,{...rule,sha256:'0'.repeat(64)}),null);const kit=C.describeCombatKit(catalog[key],{profile:p,sourceOwnedPassives});a.equal(kit.active.length,0);a.equal(kit.passive[0].supported,true);
 let digest=null;for(let i=0;i<1000;i++){const d=i.toString(16).padStart(64,'0');if(C.passiveRoll(d,'host:0',0,2050,0)<=chance&&C.passiveRoll(d,'host:0',0,2050,1)<=inner){digest=d;break;}}a(digest);
 const mt=match(key,'normal',digest,p),make=()=>C.createSkillDuel({match:mt,arena:field,catalog,profile:p,sourceOwnedPassives}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(field.rows),fx2=BBTKArenaSourceFX.createStormFX(field.rows),passiveMoveFor=()=>original;
 let procs=0,damage=0,shots=0,first=0;
 for(let i=0;i<65;i++){const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());const v=fx.update(f,r,()=>null,passiveMoveFor);a.deepEqual(v,fx2.update(peer.snapshot(),rr,()=>null,passiveMoveFor));shots+=v.projectiles.length;a(v.projectiles.every(x=>x.id===C.shootSpec(original).projectile));for(const q of r.filter(q=>q.role==='host')){if(q.type==='passive'){a.equal(f.clockMs,2050);a(q.shoot);procs++;}if(q.type==='area-phase'&&q.damage>0){first||=f.clockMs;damage+=q.damage;}}if(f.clockMs<=2050)a.equal(f.guest.hp,100);}
 a.equal(procs,1);a(first>2050&&shots>0);a.equal(Math.round(damage*1000),Math.round(C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,original)*1000));a.equal(e.snapshot().host.timeline,null);
}
const psy=profile(catalog.psychic).active[0],psyRule=C.sourceBeamSpec(psy);
a(psyRule);a.equal(B.moveDamageClass(psy).effective,'special');a.equal(psyRule.helper.ms,5000);a.equal(C.sourceBeamSpec({...psy,_sourceSpec:{...B.sourceSpec(psy),hitStatuses:[]}}),null);
for(const dir of [0,1,2,3]){
 const o={...origin,dir},t={x:o.x+[[0,-1],[1,0],[0,1],[-1,0]][dir][0],y:o.y+[[0,-1],[1,0],[0,1],[-1,0]][dir][1],z:0};
 a.equal(B.sourceAreaCells(psy,o,t).length,4);const plan=BBTKArenaSourceFX.plan(psy,o,t);a(plan.magic.every(x=>x.id===[73,74,73,74][dir]));a.equal(plan.magic.length,4);
}
const psiMatch=match('psychic','normal'),psiMake=()=>C.createSkillDuel({match:psiMatch,arena:field,catalog,profile}),psi=psiMake(),psiPeer=psiMake();for(const e of [psi,psiPeer])send(e,'host','cast',{slot:0});const hit=psi.advance(),again=psiPeer.advance();a.deepEqual(hit,again);a.deepEqual(psi.snapshot(),psiPeer.snapshot());a(hit.some(x=>x.type==='cast'&&x.accepted&&x.damage>0));a.equal(psi.snapshot().guest.team[0].statuses.confusion.until,5050);a.equal(psi.snapshot().host.timeline,null);a.equal(BBTKArenaSourceFX.confirmedAreaFX(hit).magic.filter(x=>x.id===149).length,1);psi.close();psiPeer.close();
console.log('PASS PSYBEAM exact directional source, confusion helper, replay and source special category');
console.log('PASS SOURCE_BEAM_PASSIVES exact direction/area, freeze and slow helper branches, type immunity, pinned passive shoot proc/replay/budget/art');
