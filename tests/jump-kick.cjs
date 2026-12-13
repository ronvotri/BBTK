'use strict';
const a=require('node:assert/strict');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-direct-combat','offline-trainer','arena-source-fx','lan-visual'])require('../src/'+f+'.js');
const B=BBTKBalance,C=BBTKLANDirectCombat,M=BBTKLANDuelMovement,profile=BBTKCombat.profile,W=BBTKCore.World.prototype;
const s={id:106,key:'hitmonlee',name:'Hitmonlee',type1:'fighting',type2:'none',hp:100,atk:45,def:100,spatk:30,spdef:100,speed:60,moves:[{move:'Jump Kick',type:'fighting',lvl:1,distance:6,cd:55,target:true,originalRule:{sourcePower:[7],mechanics:['doSetCreatureOutfit','doTeleportThing']}}]},catalog={hitmonlee:s},move=profile(s).active[0];
a.equal(B.moveDamageClass(move).effective,'physical');a.equal(C.jumpKickSpec(move)?.jumpKick,true);a.equal(C.jumpKickLook(move,'hitmonlee'),301);a.equal(C.jumpKickLook(move,'Elite Hitmonlee'),527);a.equal(C.jumpKickLook(move,'rattata'),null);a.equal(C.jumpKickPower(1),9);a.equal(C.jumpKickPower(6),18);a.equal(C.jumpKickSpec({...move,_sourceSpec:{...B.sourceSpec(move),distancePower:false}}),null);
const grid={rows:Array(12).fill('.'.repeat(12)),host:{x:3,y:5},guest:{x:7,y:5}};
const match=(()=>{const side=role=>({active:0,team:Array.from({length:6},(_,i)=>({id:role+':'+i,key:s.key,level:100,boost:0,sizeScale:1,gender:'none',nature:'hardy',shinyPower:0,sourceTraits:null,activeMoves:[move.index],passiveMoves:[],hp:100,recharge:{},statuses:{}}))});return {schema:1,room:'b'.repeat(32),digest:'a'.repeat(64),host:side('host'),guest:side('guest')};})();
const make=(arena=grid)=>C.createSkillDuel({match,arena,catalog,profile}),send=(e,role,type,args)=>{const f=e.snapshot();a.equal(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args}),'queued');};
const amount=d=>C.directAmount(match.host.team[0],match.guest.team[0],catalog,move,{distance:d});
a(amount(4)>amount(1));
const e=make(),peer=make(),fx=BBTKArenaSourceFX.createSequenceFX(),v=BBTKLANVisual.create(),moveFor=()=>move;for(const q of [e,peer])send(q,'host','cast',{slot:0});
let damage=0,landings=0,flashes=0;
for(let i=0;i<12;i++){
 const r=e.advance(),rr=peer.advance(),f=e.snapshot();a.deepEqual(r,rr);a.deepEqual(f,peer.snapshot());a(JSON.stringify({frame:f,results:r}).length<8192);const pose=v.update(f,r,moveFor).host;
 const hit=r.find(x=>x.role==='host'&&x.type==='impact'),dash=r.find(x=>x.role==='host'&&x.type==='dash');
 if(hit){a.equal(f.clockMs,50);a(hit.accepted);damage+=hit.damage;}
 if(dash){a.equal(f.clockMs,250);a(dash.accepted);a.deepEqual(dash.landing,{x:6,y:5});landings++;a.equal(dash.damage,0);}
 for(const p of fx.update(f,r,moveFor).magic){a.equal(p.id,128);a.equal(p.x,3);a.equal(p.y,5);flashes++;}
 a.equal(f.host.x,f.clockMs<250?3:6);a.equal(f.host.y,5);a.equal(pose.look,f.clockMs<550?301:undefined);
}
a.equal(damage,amount(4));a.equal(landings,1);a.equal(flashes,1);a.equal(e.snapshot().host.timeline,null);
const near=make({...grid,host:{x:6,y:5}});send(near,'host','cast',{slot:0});a.equal(near.advance().find(r=>r.type==='impact').damage,amount(1));for(let i=0;i<4;i++)near.advance();a.equal(near.snapshot().host.x,6);
const swap=make();send(swap,'host','cast',{slot:0});swap.advance();send(swap,'guest','switch',{slot:1});swap.advance();for(let i=0;i<8;i++)a(!swap.advance().some(x=>x.type==='dash'));a.equal(swap.snapshot().host.x,3);a.equal(swap.snapshot().guest.hp,100);
const wallRows=grid.rows.map((r,i)=>i===5?r.slice(0,5)+'#'+r.slice(6):r);const wall=make({...grid,rows:wallRows});send(wall,'host','cast',{slot:0});a.equal(wall.advance().find(x=>x.type==='cast').reason,'line-of-sight');
const far=make({...grid,guest:{x:9,y:5},host:{x:1,y:5}});send(far,'host','cast',{slot:0});a.equal(far.advance().find(x=>x.type==='cast').reason,'out-of-range');
const moving=make({...grid,host:{x:1,y:5}});send(moving,'host','cast',{slot:0});moving.advance();send(moving,'guest','move',{dx:1,dy:0});a(moving.advance().some(r=>r.type==='move'&&r.accepted));let d;for(let i=0;i<5;i++)d=moving.advance().find(x=>x.type==='dash')||d;a.equal(d?.accepted,false);a.equal(moving.snapshot().host.x,1);
const atomic=M.createMovement({match,arena:grid,catalog});
const req=(role,to)=>({member:role+':0',target:(role==='host'?'guest':'host')+':0',from:grid[role],to});
a.deepEqual(atomic.resolveLandings({host:req('host',{x:5,y:5}),guest:req('guest',{x:5,y:5})}),{host:'simultaneous-collision',guest:'simultaneous-collision'});a.equal(atomic.snapshot().host.x,3);a.equal(atomic.snapshot().guest.x,7);
a.equal(atomic.resolveLandings({host:req('host',{x:7,y:5})}).host,'blocked');
const blocked=M.createMovement({match,arena:{...grid,rows:wallRows},catalog});a.equal(blocked.resolveLandings({host:req('host',{x:5,y:5})}).host,'blocked');
const ai=BBTKOfflineTrainer.create({catalog,profile,arena:grid,kit:match.guest.team.map(q=>C.describeCombatKit(catalog[q.key],{profile})),team:match.guest.team});a.deepEqual(ai.choose(make().snapshot()),{type:'cast',slot:0});
console.log('PASS JUMP_KICK distance power, native 128/301/527, immediate hit, 200ms landing, 500ms pose, atomic collision, walls, range, switch and deterministic replay');
