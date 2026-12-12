'use strict';
const a=require('node:assert/strict');
require('../src/core.js');require('../src/combat.js');require('../src/content.js');require('../src/balance.js');require('../src/source-traits.js');require('../src/lan-duel-movement.js');require('../src/lan-direct-combat.js');require('../src/arena-source-fx.js');require('../src/offline-trainer.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,profile=BBTKCombat.profile,W=BBTKCore.World.prototype;
const raw={move:'Twister',type:'dragon',lvl:1,distance:1,cd:55,target:false,originalRule:{sourcePower:[18],mechanics:[]}};
const s={id:1,key:'dragonite',name:'Dragonite',type1:'dragon',type2:'flying',hp:65,atk:180,def:50,spatk:80,spdef:50,speed:60,moves:[raw]},foe={...s,id:2,key:'normal',name:'Normal',type1:'normal',type2:'none'},catalog={dragonite:s,normal:foe},move=profile(s).active[0],sizes={skillGeometryVersion:1,species:{1:{baseSpeed:60,weightKg:210},2:{baseSpeed:60,weightKg:10}},humanSpeedReference:60};
a.equal(B.moveDamageClass(move).effective,'special');a.equal(C.twisterSpec(move).kind,'timed-area');a.equal(C.twisterSpec({...move,type:'flying'}),null);a.equal(C.twisterSpec({...move,_sourceSpec:{...B.sourceSpec(move),projectile:[8,4]}}),null);
for(const dir of [0,1,2,3]){
 const o={x:8,y:8,z:0,dir},p=C.fixedAreaPlan(move,o,null),shots=C.twisterShots(move,o,null);
 a.deepEqual(p,B.sourceTimedPlan(move,o));a.equal(p.filter(v=>v.kind!=='flash').length,16);a(p.filter(v=>v.kind!=='flash').every(v=>v.delay===0&&v.type==='dragon'&&v.effect===null));
 a.equal(p.filter(v=>v.effect===171&&v.kind==='flash'&&v.delay===200).length,7);a.equal(p.filter(v=>v.effect===172&&v.kind==='flash'&&v.delay===300).length,7);
 a.equal(shots.length,14);for(const [id,delay,art]of [[8,0,171],[3,100,172]]){const destinations=shots.filter(v=>v.id===id);a.equal(destinations.length,7);a(destinations.every(v=>v.delay===delay&&v.from.x===o.x&&v.from.y===o.y&&p.some(q=>q.effect===art&&q.x===v.to.x&&q.y===v.to.y)));}
}
const match=(h='dragonite',g='dragonite')=>{const side=(role,key)=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:profile(catalog[key]).active.map(m=>m.index),passiveMoves:[],hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host',h),guest:side('guest',g)};};
const arena={rows:Array(24).fill('.'.repeat(24)),host:{x:11,y:12},guest:{x:12,y:12}},make=(m=match(),grid=arena)=>C.createSkillDuel({match:m,arena:grid,catalog,profile,pokemonSizes:sizes});
const send=(e,role,type,args)=>{const f=e.snapshot(),v={digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args};a.equal(e.submit(role,v),'queued');return v;};
const moveFor=(k,i)=>profile(catalog[k]).active.find(m=>m.index===i);
const e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(arena.rows),fx2=BBTKArenaSourceFX.createStormFX(arena.rows),cmd={host:send(e,'host','cast',{slot:0}),guest:send(e,'guest','cast',{slot:0})};for(const role of ['host','guest'])send(peer,role,'cast',{slot:0});
let max=0,damage={host:0,guest:0},hits=0,art171=0,art172=0,shot8=0,shot3=0;
for(let i=0;i<12;i++){
 const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());
 const wire={v:5,room:match().room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:i===0?cmd:{host:null,guest:null},frame:f,results:r}};max=Math.max(max,JSON.stringify(wire).length);a(max<8192);
 const x=fx.update(f,r,moveFor),y=fx2.update(f,rr,moveFor);a.deepEqual(x,y);a.deepEqual(fx.update(f,r,moveFor),{magic:[],projectiles:[]});a.equal(x.magic.length,0);
 for(const p of x.projectiles){if(p.id===8){a.equal(f.clockMs,50);shot8++;}else{a.equal(p.id,3);a.equal(f.clockMs,150);shot3++;}}
 for(const v of r.filter(v=>v.type==='area-phase')){if(v.damage>0){a.equal(f.clockMs,50);damage[v.role]+=v.damage;hits++;}for(const p of v.magic){if(p.id===171){a.equal(f.clockMs,250);art171++;}else{a.equal(p.id,172);a.equal(f.clockMs,350);art172++;}}}
}
const budget=C.directAmount(match().host.team[0],match().guest.team[0],catalog,move);a.equal(damage.host,budget);a.equal(damage.guest,budget);a.equal(hits,2);a.equal(shot8,14);a.equal(shot3,14);a.equal(art171,14);a.equal(art172,14);a.equal(e.snapshot().host.timeline,null);
// A replacement target cannot inherit visual-only phases, or receive damage.
const swap=make(),tracker=BBTKArenaSourceFX.createStormFX(arena.rows);send(swap,'host','cast',{slot:0});let events=swap.advance();a.equal(tracker.update(swap.snapshot(),events,moveFor).projectiles.length,7);send(swap,'guest','switch',{slot:1});events=swap.advance();a.equal(tracker.update(swap.snapshot(),events,moveFor).projectiles.length,0);for(let i=0;i<10;i++){events=swap.advance();a.equal(tracker.update(swap.snapshot(),events,moveFor).projectiles.length,0);a(!events.some(v=>v.type==='area-phase'));}a.equal(swap.snapshot().guest.hp,100);
// The nearest diagonal tile is not part of the exact source mask.
const miss=make(match(),{...arena,guest:{x:12,y:13}});send(miss,'host','cast',{slot:0});a.equal(miss.advance()[0].reason,'outside-area');
const wallRows=arena.rows.slice();wallRows[12]=wallRows[12].slice(0,14)+'#'+wallRows[12].slice(15);const wall=make(match(),{...arena,rows:wallRows}),wallFX=BBTKArenaSourceFX.createStormFX(wallRows);send(wall,'host','cast',{slot:0});const first=wall.advance();const shots=wallFX.update(wall.snapshot(),first,moveFor).projectiles;a(shots.length<7&&shots.length>0);a(shots.every(v=>W.lineOfSight.call({tileAt:(x,y)=>wallRows[y]?.[x]===undefined?null:{solid:wallRows[y][x]!=='.'}},v.from,v.to)));
const ai=BBTKOfflineTrainer.create({catalog,profile,arena,kit:match().guest.team.map(m=>C.describeCombatKit(catalog[m.key],{profile})),pokemonSizes:sizes,team:match().guest.team});a.deepEqual(ai.choose(make().snapshot()),{type:'cast',slot:0});
console.log('PASS TWISTER '+JSON.stringify({damageCells:16,visualCells:7,twoPeers:true,teams:'6v6',maxPacket:max,damage:budget,shots:[shot8,shot3],art:[art171,art172],hitAt:50,swap:true,wall:true,ai:true}));
