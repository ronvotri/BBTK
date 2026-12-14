'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','offline-trainer','arena-source-fx'])require('../src/'+f+'.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile;
const defs=[['beedrill','Pin Missile','bug','physical',7,10,22,true],['cloyster','Spike Cannon','normal','physical',8,10,22,true],['hitmonlee','Rolling Kick','fighting','physical',8,21,153,false],['vileplume','Petal Dance','grass','special',8,23,175,true],['dark','Night Daze','dark','special',8,31,null,false],['electric','Discharge','electric','special',5,33,null,false],['water','Brine','water','special',8,1,null,true]];
const catalog=Object.fromEntries(defs.map(([key,move,type],i)=>[key,{id:i+1,key,name:key,type1:'normal',type2:'none',hp:100,atk:45,def:100,spatk:30,spdef:100,speed:60,moves:[{move,type,lvl:1,distance:7,cd:55,target:false,originalRule:{sourcePower:[8],mechanics:[]}}]}]));
const grid={rows:Array(18).fill('.'.repeat(18)),host:{x:8,y:8},guest:{x:9,y:8}};
const match=(key,digest)=>{const side=role=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:[],hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest,host:side('host'),guest:side('guest')};};
const send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
for(const [key,name,type,cls,speed,shot,impact,directional]of defs){
 const m=profile(catalog[key]).active[0],rule=C.shootSpec(m),origin={...grid.host,z:0},target={...grid.guest,z:0},counts=new Set();
 a.equal(B.moveDamageClass(m).effective,cls);a.equal(rule.speed,speed);a.equal(rule.projectile,shot);a.equal(rule.impact,impact);a.equal(rule.directional,directional);a.equal(C.shootSpec({...m,_sourceSpec:{...B.sourceSpec(m),projectile:999}}),null);
 for(const dir of [0,1,2,3]){
  const o={...origin,dir},cells=C.fixedAreaPlan(m,o,null);a.deepEqual(cells,B.sourceTimedPlan(m,o,null));a.equal(cells.length,rule.matrix?36:directional?16:68);a(cells.every(p=>p.delay===0));
  const schedule=C.shootSchedule(m,origin,dir,'a'.repeat(64),'host:0',m.index,50);a.equal(schedule.length,cells.length);a(schedule.every(p=>p.first>=1&&(p.second===null||p.second>p.first)));
 }
 for(let n=0;n<128&&counts.size<2;n++){
  const digest=n.toString(16).padStart(64,'0'),mt=match(key,digest),schedule=C.shootSchedule(m,origin,1,digest,'host:0',m.index,50),cell=schedule.find(p=>p.x===target.x&&p.y===target.y);a(cell);const count=cell.second===null?1:2;if(counts.has(count))continue;counts.add(count);
  const make=(arena=grid)=>C.createSkillDuel({match:mt,arena,catalog,profile}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(grid.rows),peerFx=BBTKArenaSourceFX.createStormFX(grid.rows),moveFor=()=>m;for(const q of [e,peer])send(q,'host','cast',{slot:0});
  const delays=count===1?[cell.first]:[cell.first,cell.second],budget=C.directAmount(mt.host.team[0],mt.guest.team[0],catalog,m),shares=B.splitDamageBudget(Math.round(budget*1000),delays.map(()=>1));let hits=[],magic=[],shots=[],areaArt=[];
  for(let i=0;i<30;i++){
   const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);
   const visual=fx.update(f,r,moveFor);a.deepEqual(visual,peerFx.update(peer.snapshot(),rr,moveFor));a.equal(fx.update(f,r,moveFor).projectiles.length,0);
   if(i===0)a.equal(r.find(q=>q.type==='cast').shoot.dir,1);
   for(const h of r.filter(q=>q.type==='area-phase'&&q.role==='host')){a(h.accepted);hits.push([f.clockMs,Math.round(h.damage*1000)]);magic.push(...h.magic.map(x=>x.id));}
   for(const p of visual.projectiles){a.equal(p.id,shot);a.deepEqual(p.from,origin);a(schedule.some(q=>q.x===p.to.x&&q.y===p.to.y));shots.push(p);}
   areaArt.push(...visual.magic);a(visual.magic.every(q=>q.id===rule.art||q.id===rule.caster));if(i===0&&rule.caster!==undefined)a(visual.magic.some(q=>q.id===rule.caster&&q.x===origin.x&&q.y===origin.y));a.equal(f.host.x,8);a.equal(f.guest.x,9);
  }
  a.deepEqual(hits,shares.map((x,i)=>[50+Math.ceil(delays[i]/50)*50,x]));a.deepEqual(magic,impact===null?[]:Array(count).fill(impact));a.equal(shots.length,schedule.reduce((sum,p)=>sum+Number(p.shot1)+Number(p.shot2),0));a.equal(areaArt.length,schedule.reduce((sum,p)=>sum+Number(p.art1)+Number(p.art2),0)+Number(rule.caster!==undefined));a.equal(e.snapshot().host.timeline,null);
  const swap=make();send(swap,'host','cast',{slot:0});swap.advance();send(swap,'guest','switch',{slot:1});swap.advance();for(let i=0;i<25;i++)a(!swap.advance().some(q=>q.type==='area-phase'));a.equal(swap.snapshot().guest.hp,100);
  const wall=make({...grid,guest:{x:10,y:8},rows:grid.rows.map((r,i)=>i===8?r.slice(0,9)+'#'+r.slice(10):r)});send(wall,'host','cast',{slot:0});a.equal(wall.advance().find(q=>q.type==='cast').reason,'line-of-sight');
  if(directional){const hole=make({...grid,guest:{x:10,y:8}});send(hole,'host','cast',{slot:0});a.equal(hole.advance().find(q=>q.type==='cast').reason,'outside-area');}
  const ai=BBTKOfflineTrainer.create({catalog,profile,arena:grid,kit:mt.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:mt.guest.team});a.deepEqual(ai.choose(make().snapshot()),{type:'cast',slot:0});
 }
 a.deepEqual([...counts].sort(),[1,2]);
}
console.log('PASS SHOOT_AREA exact rotated sparse/radial source geometry, both callback branches, original art/projectile, bounded deterministic peer replay, range/LOS/hole/swap/AI');
