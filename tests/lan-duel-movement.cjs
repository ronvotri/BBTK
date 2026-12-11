'use strict';
const assert=require('node:assert/strict');
const {World}=require('../src/core.js');require('../src/pokemon-size.js');
const {createContract}=require('../src/lan-battle-contract.js');
const {createMovement,baseStepMs,TICK_MS,SWAP_MS}=require('../src/lan-duel-movement.js');
const catalog={pikachu:{id:25},raichu:{id:26}},pokemonSizes={humanSpeedReference:60,species:{25:{baseSpeed:90},26:{baseSpeed:110}}};
const rules='a'.repeat(64),room='b'.repeat(32),profile=()=>({active:[{index:0}],passive:[]});
const c=createContract({catalog,profile,rules});
const host=c.project('Host',[{key:'pikachu',level:40,sizeScale:.9},{key:'raichu',level:50,sizeScale:1.1}]),guest=c.project('Guest',[{key:'pikachu',level:40,sizeScale:.9}]);
const cleanArena={rows:['.....','.....','.....','.....','.....'],host:{x:1,y:2},guest:{x:3,y:2}};
(async()=>{
 const p=await c.propose(room,host,guest),match=await c.lock(room,host,guest,{host:p.digest,guest:p.digest}),original=JSON.stringify(match);
 const factory=(arena=cleanArena)=>createMovement({match,arena,catalog,pokemonSizes});
 const make=(s,role,patch)=>({digest:p.digest,seq:s.snapshot()[role].lastSeq+1,member:s.snapshot()[role].member,...patch});
 const move=(s,role,dx,dy)=>s.submit(role,make(s,role,{type:'move',dx,dy}));
 const swap=(s,role,slot)=>s.submit(role,make(s,role,{type:'switch',slot}));
 const advanceTo=(s,ms)=>{while(s.snapshot().clockMs<ms)s.advance();};
 const base=Object.create(World.prototype);base.data={pokemonSizes};
 for(const m of host.team)assert.equal(baseStepMs(m,catalog[m.key],pokemonSizes),base.pokemonStepMs(m,catalog[m.key]),'Uses existing source-derived size/speed formula');
 for(const order of [['host','guest'],['guest','host']]){
  const s=factory();for(const role of order)assert.equal(move(s,role,role==='host'?1:-1,0),'queued');
  const results=s.advance();assert.equal(results.length,2);assert(results.every(r=>!r.accepted&&r.reason==='simultaneous-collision'));assert.equal(s.snapshot().host.x,1);assert.equal(s.snapshot().guest.x,3);
 }
 const s=factory();assert.equal(move(s,'host',0,-1),'queued');assert.equal(move(s,'host',-1,0),'busy');assert.equal(s.snapshot().clockMs,0);
 assert.equal(s.advance()[0].accepted,true);assert.equal(s.snapshot().host.y,1);assert.equal(s.snapshot().host.nextAt,TICK_MS+Math.ceil(baseStepMs(host.team[0],catalog.pikachu,pokemonSizes)));
 assert.equal(move(s,'host',-1,0),'queued');assert.equal(s.advance()[0].reason,'cooldown');assert.equal(s.snapshot().host.x,1);
 assert.equal(move(s,'guest',1,0),'queued');assert.equal(s.advance()[0].accepted,true);assert.equal(s.snapshot().guest.x,4);
 advanceTo(s,s.snapshot().host.nextAt);assert.equal(swap(s,'host',1),'queued');assert(s.advance()[0].accepted);assert.equal(s.snapshot().host.member,'host:1');assert.equal(s.snapshot().host.nextAt,s.snapshot().clockMs+SWAP_MS);
 const stale=make(s,'host',{type:'move',dx:0,dy:1,member:'host:0'});assert.equal(s.submit('host',stale),'invalid-intent');
 advanceTo(s,s.snapshot().host.nextAt);assert.equal(move(s,'host',0,1),'queued');assert(s.advance()[0].accepted);assert.equal(s.snapshot().host.y,2);
 const actual=s.snapshot();actual.host.x=999;assert.notEqual(s.snapshot().host.x,999);
 const bad=factory(),v=make(bad,'host',{type:'move',dx:1,dy:0});
 for(const input of [{...v,side:'guest'},{...v,damage:100},{...v,member:'guest:0'},{...v,digest:'f'.repeat(64)},{...v,seq:2},{...v,dx:2},{...v,dx:0},{...v,dx:NaN}])assert.notEqual(bad.submit('host',input),'queued');
 assert.equal(bad.submit('other',v),'invalid-role');assert.equal(bad.submit('host',{...v,type:'cast',slot:0}),'unsupported-intent');
 assert.equal(bad.snapshot().host.lastSeq,0);assert.equal(bad.submit('host',v),'queued');assert.equal(bad.submit('host',v),'invalid-intent');
 bad.close();assert.equal(bad.submit('host',v),'closed');assert.deepEqual(bad.advance(),[]);assert.equal(bad.snapshot().host.x,1);
 // Static dry diagonal passage mirrors the two-wall owner rule; one wall,
 // out-of-bounds, forbidden terrain and a dynamic corner block the step.
 for(const [rows,expected] of [
  [['.....','..#..','.#...','.....','.....'],true],
  [['.....','..#..','.....','.....','.....'],false],
  [['.....','..X..','.X...','.....','.....'],false],
  [['.....','.....','.....','.....','.....'],true]
 ]){
  const a=factory({rows,host:{x:1,y:1},guest:{x:4,y:4}});move(a,'host',1,1);assert.equal(a.advance()[0].accepted,expected);
  if(expected)assert.equal(a.snapshot().host.nextAt,TICK_MS+Math.ceil(baseStepMs(host.team[0],catalog.pikachu,pokemonSizes)*Math.SQRT2));
 }
 const corner=factory({...cleanArena,host:{x:1,y:1},guest:{x:2,y:1}});move(corner,'host',1,1);assert.equal(corner.advance()[0].accepted,false);
 const occupied=factory({...cleanArena,host:{x:1,y:2},guest:{x:2,y:2}});move(occupied,'host',1,0);move(occupied,'guest',-1,0);assert(occupied.advance().every(r=>!r.accepted));
 const edge=factory({...cleanArena,host:{x:0,y:0}});move(edge,'host',-1,0);assert(!edge.advance()[0].accepted);
 assert.throws(()=>factory({...cleanArena,guest:cleanArena.host}),/invalid-arena-start/);assert.throws(()=>factory({...cleanArena,rows:['???','???']}),/invalid-arena/);
 assert.equal(JSON.stringify(match),original,'Locked snapshot and owned inputs untouched');
 console.log('PASS LAN isolated host fixed-step movement, canonical size speed, symmetric collision, bounded intents, switch lock, role/sequence/replay guards and cancellation');
})().catch(e=>{console.error(e);process.exitCode=1;});
