'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {World}=require('../src/core.js');require('../src/combat.js');require('../src/balance.js');require('../src/source-traits.js');
require('../src/lan-duel-movement.js');
const {createContract}=require('../src/lan-battle-contract.js'),{createSkillDuel,directAmount,cooldown,reviewed}=require('../src/lan-direct-combat.js');
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('assets/data.js','utf8')+';this.D=GAME_DATA;',ctx);
const data=JSON.parse(JSON.stringify(ctx.D.species)),base=data.find(s=>s.key==='pikachu'),ground=data.find(s=>s.key==='diglett');
assert(base&&ground);
// Actual base species stats + explicit single-handler fixtures. Install the
// real balance profile; the complete runtime source import is tested later.
const species=(s,key,moves,extra={})=>({...s,key,moves,...extra});
const move=(name,lvl,type,distance,cd=12)=>({move:name,lvl,type,distance,cd,target:true,originalRule:{sourcePower:[10],mechanics:[]}});
const catalog={
 pikachu:species(base,'pikachu',[move('Thunder Shock',5,'electric',4),move('Quick Attack',10,'normal',1),move('Iron Tail',30,'steel',1),{move:'Thunder Wave',lvl:1,type:'electric',distance:4,cd:12,target:true}]),
 diglett:species(ground,'diglett',[move('Tackle',1,'normal',1)]),
 ditto:species(base,'ditto',[]),
};
catalog['shiny pikachu']=species(catalog.pikachu,'shiny pikachu',catalog.pikachu.moves,{shiny:true,dexBase:'pikachu'});
const profile=BBTKCombat.profile,rules='a'.repeat(64),room='b'.repeat(32),c=createContract({rules,catalog,profile});
const grid={rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:2,y:2}};
const slot=(key,name)=>profile(catalog[key]).active.findIndex(m=>m.move===name);
const thunder=slot('pikachu','Thunder Shock'),quick=slot('pikachu','Quick Attack'),iron=slot('pikachu','Iron Tail'),wave=slot('pikachu','Thunder Wave');
assert(thunder>=0&&quick>=0&&iron>=0&&wave>=0);
const m=(key='pikachu',level=100,extra={})=>({key,level,...extra});
(async()=>{
 async function factory(host=[m()],guest=[m()],arena=grid){
  const h=c.project('Host',host),g=c.project('Guest',guest),p=await c.propose(room,h,g),match=await c.lock(room,h,g,{host:p.digest,guest:p.digest}),before=JSON.stringify(match);
  const s=createSkillDuel({match,arena,catalog,profile});
  return {s,match,before};
 }
 const send=(s,role,type,fields)=>{const state=s.snapshot();return s.submit(role,{digest:state.digest,seq:state[role].lastSeq+1,member:state[role].member,type,...fields});};
 const cast=(s,role,slot)=>send(s,role,'cast',{slot}),step=(s,ms)=>{while(s.snapshot().clockMs<ms&&!s.snapshot().outcome)s.advance();};
 const direct=profile(catalog.pikachu).active[thunder];assert(reviewed(direct));
 const p=await factory(),{s,match}=p;const amount=directAmount(match.host.team[0],match.guest.team[0],catalog,direct);
 const raw=Object.create(World.prototype);Object.assign(raw,{team:[match.host.team[0]],active:0,form:()=>catalog.pikachu,catalog,data:{},pet:{},sourceBuffValue:()=>0,actorStatuses:()=>({}),shinyPower:()=>0});
 assert.equal(amount,raw.balancedMoveAmount(direct,{name:'pikachu'}),'Exact current neutral source attack formula');
 assert.equal(cooldown(match.host.team[0],catalog.pikachu,catalog,direct),raw.sourceCooldownMs(direct.cd));
 assert.equal(cast(s,'host',thunder),'queued');assert.equal(cast(s,'guest',thunder),'queued');const hits=s.advance();
 assert(hits.every(h=>h.accepted&&h.damage===amount));assert.equal(s.snapshot().host.hp,s.snapshot().guest.hp);assert.equal(s.snapshot().guest.hp,100-amount);
 assert.equal(s.snapshot().host.castAt,500);
 cast(s,'host',quick);assert.equal(s.advance()[0].reason,'cooldown');step(s,500);cast(s,'host',thunder);assert.equal(s.advance()[0].reason,'cooldown');
 cast(s,'host',quick);assert(s.advance()[0].accepted);assert.equal(JSON.stringify(match),p.before);
 const lvl=(await factory([m('pikachu',1)])).s;cast(lvl,'host',thunder);assert.equal(lvl.advance()[0].reason,'level-locked');assert.deepEqual(lvl.snapshot().host.team[0].recharge,{});
 const unsupported=(await factory()).s;cast(unsupported,'host',wave);assert.equal(unsupported.advance()[0].reason,'unsupported-skill');assert.equal(unsupported.snapshot().guest.hp,100);
 const immune=(await factory([m()],[m('diglett')])).s;cast(immune,'host',thunder);assert.equal(immune.advance()[0].reason,'immune');assert.equal(immune.snapshot().guest.hp,100);
 const wall=(await factory([m()],[m()],{...grid,rows:['.....','.....','..#..','.....','.....'],guest:{x:3,y:2}})).s;
 cast(wall,'host',thunder);assert.equal(wall.advance()[0].reason,'line-of-sight');
 const range=(await factory([m()],[m()],{...grid,guest:{x:4,y:2}})).s;cast(range,'host',quick);assert.equal(range.advance()[0].reason,'out-of-range');
 const shiny=await factory([m('shiny pikachu',100,{shinyPower:30,boost:50})],[m()]);const normal=await factory();
 const sm=profile(catalog['shiny pikachu']).active.find(x=>x.move==='Thunder Shock');
 assert(reviewed(sm));assert(cooldown(shiny.match.host.team[0],catalog['shiny pikachu'],catalog,sm)<cooldown(normal.match.host.team[0],catalog.pikachu,catalog,direct));
 assert(directAmount(shiny.match.host.team[0],normal.match.guest.team[0],catalog,sm)>amount);
 assert(directAmount(normal.match.host.team[0],shiny.match.host.team[0],catalog,direct)<amount);
 const switcher=(await factory([m(),m()])).s;cast(switcher,'host',thunder);switcher.advance();send(switcher,'host','switch',{slot:1});assert(switcher.advance()[0].accepted);cast(switcher,'host',thunder);assert.equal(switcher.advance()[0].reason,'cooldown');step(switcher,switcher.snapshot().host.swapAt);cast(switcher,'host',thunder);assert(switcher.advance()[0].accepted);assert(switcher.snapshot().host.team[0].recharge[direct.index]>0);
 const draw=(await factory([m('pikachu',255)],[m('pikachu',255)])).s;
 for(let i=0;i<30&&!draw.snapshot().outcome;i++){
  cast(draw,'host',quick);cast(draw,'guest',quick);draw.advance();step(draw,draw.snapshot().clockMs+12000);
 }
 assert.equal(draw.snapshot().outcome,'draw');assert.equal(draw.snapshot().host.hp,0);assert.equal(draw.snapshot().guest.hp,0);assert.deepEqual(draw.advance(),[]);assert.equal(cast(draw,'host',quick),'finished');
 const ko=(await factory([m('pikachu',255)],[m('pikachu',1),m('pikachu',1)])).s;
 for(let i=0;i<30&&ko.snapshot().guest.hp>0;i++){cast(ko,'host',quick);ko.advance();step(ko,ko.snapshot().clockMs+12000);}
 assert.equal(ko.snapshot().guest.hp,0);assert.equal(ko.snapshot().outcome,null);send(ko,'guest','move',{dx:0,dy:1});assert.equal(ko.advance()[0].reason,'fainted');send(ko,'guest','switch',{slot:1});assert(ko.advance()[0].accepted);assert.equal(ko.snapshot().guest.hp,100);
 // Both original and copied recharge banks are duel-local. A switch
 // returns to Ditto without refreshing previously spent copied slots.
 const C=BBTKLANDirectCombat;catalog['shiny ditto']=species(catalog.ditto,'shiny ditto',[],{shiny:true,dexBase:'ditto'});
 const copyFixture=await factory([m('ditto'),m('diglett')],[m('shiny pikachu',100,{shinyPower:30})]),q=copyFixture.s;
 cast(q,'host',0);const transform=q.advance()[0];assert(transform.accepted&&transform.transform.key==='pikachu'&&transform.transform.percent===70);assert.deepEqual(transform.magic.map(p=>p.id),[199]);
 const transformed=q.snapshot();assert.equal(transformed.host.key,'pikachu');assert.equal(transformed.host.baseKey,'ditto');assert.equal(transformed.host.member,'host:0');assert.equal(transformed.host.hp,100);assert.equal(transformed.host.transformRecharge[0],12050);assert.deepEqual(transformed.host.team[0].recharge,{});
 step(q,500);cast(q,'host',quick);const copiedHit=q.advance()[0];assert(copiedHit.accepted&&copiedHit.damage>0);const copiedDeadline=q.snapshot().host.team[0].recharge[profile(catalog.pikachu).active[quick].index];
 assert.equal(copiedHit.damage,C.directAmount(copyFixture.match.host.team[0],copyFixture.match.guest.team[0],catalog,profile(catalog.pikachu).active[quick],{attackerForm:{key:'pikachu',percent:70}}));
 send(q,'host','switch',{slot:1});assert(q.advance()[0].accepted);step(q,q.snapshot().host.swapAt);send(q,'host','switch',{slot:0});assert(q.advance()[0].accepted);assert.equal(q.snapshot().host.key,'ditto');assert.equal(q.snapshot().host.team[0].recharge[0],12050);
 step(q,12050);cast(q,'host',0);assert(q.advance()[0].transform);assert.equal(q.snapshot().host.team[0].recharge[profile(catalog.pikachu).active[quick].index],copiedDeadline);
 assert.equal(JSON.stringify(copyFixture.match),copyFixture.before);q.close();assert.equal(q.snapshot().host.key,'ditto');
 const impossible=(await factory([m('ditto')],[m('shiny ditto',100,{shinyPower:30})])).s;cast(impossible,'host',0);assert.equal(impossible.advance()[0].reason,'invalid-transform-target');assert.deepEqual(impossible.snapshot().host.team[0].recharge,{});
 const full=await factory([m('shiny ditto',100,{shinyPower:30})],[m('pikachu')]);cast(full.s,'host',0);assert.equal(full.s.advance()[0].transform.percent,100);
 const normalAttacker={...full.match.host.team[0],key:'pikachu',shinyPower:0,sourceTraits:null};
 assert.equal(C.directAmount(full.match.host.team[0],full.match.guest.team[0],catalog,direct,{attackerForm:{key:'pikachu',percent:100}}),C.directAmount(normalAttacker,full.match.guest.team[0],catalog,direct));
 assert.equal(C.directAmount(full.match.guest.team[0],full.match.host.team[0],catalog,direct,{defenderForm:{key:'pikachu',percent:100}}),C.directAmount(full.match.guest.team[0],normalAttacker,catalog,direct));
 full.s.close();impossible.close();
 console.log('PASS BUILD33_DITTO_TRANSFORM canonical copy, 70/100 percent, same member, 12s transform cooldown, independent skill bank, no double shiny bonus, switch and immutable match');
 const bad=(await factory()).s;const v={digest:bad.snapshot().digest,seq:1,member:'host:0',type:'cast',slot:thunder};
 assert.equal(bad.submit('guest',v),'invalid-intent');assert.equal(bad.submit('host',{...v,damage:999}),'invalid-intent');assert.equal(bad.submit('host',{...v,slot:6}),'invalid-slot');assert.equal(bad.submit('host',v),'queued');assert.equal(bad.submit('host',v),'invalid-intent');bad.close();assert.deepEqual(bad.advance(),[]);assert.equal(bad.snapshot().guest.hp,100);
 console.log('PASS internal symmetric direct skills: actual source formula/cooldown, six-slot and level guards, line of sight, immunity, Shiny/Boost, simultaneous KO, switch/recharge and save isolation');
})().catch(e=>{console.error(e);process.exitCode=1;});
