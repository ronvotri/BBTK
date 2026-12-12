'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),check=(ok,n)=>{if(!ok)throw Error(n);},B=BBTKBalance,C=BBTKLANDirectCombat,catalog=world.catalog,profile=BBTKCombat.profile,sizes=D.pokemonSizes,rows=[];
  for(const s of Object.values(catalog))for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)==='twister'){
   const reviewed=!!C.twisterSpec(m);rows.push({owner:s.key,slot,index:m.index,type:m.type,reviewed});if(!reviewed)continue;
   check(B.moveDamageClass(m).effective==='special','Installed dragon special');
   for(const dir of [0,1,2,3]){const o={x:12,y:12,z:0,dir},p=C.fixedAreaPlan(m,o,null),shots=C.twisterShots(m,o,null);check(JSON.stringify(p)===JSON.stringify(B.sourceTimedPlan(m,o))&&p.filter(v=>v.kind!=='flash').length===16&&shots.length===14,'Actual four directions');}
  }
  const row=rows.find(v=>v.owner==='dragonite'&&v.reviewed)||rows.find(v=>v.reviewed);check(row,'Installed active Twister '+JSON.stringify(rows));
  for(const id of [171,172])check(D.content.effects[id]&&!world.isCaptureEffect(id),'Installed magic '+id);
  for(const id of [8,3])check(D.nativeWorld.projectiles[id],'Installed projectile '+id);
  const s=catalog[row.owner],move=profile(s).active[row.slot],room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)}),h=contract.project('Host',Array.from({length:6},()=>({key:s.key,level:100}))),g=contract.project('Guest',Array.from({length:6},()=>({key:'rattata',level:100}))),pr=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest});
  const arena={rows:Array(24).fill('.'.repeat(24)),host:{x:11,y:12},guest:{x:12,y:12}},make=()=>C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:sizes}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(arena.rows),fx2=BBTKArenaSourceFX.createStormFX(arena.rows),moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index);
  const send=q=>{const f=q.snapshot(),v={digest:f.digest,seq:1,member:f.host.member,type:'cast',slot:row.slot};check(q.submit('host',v)==='queued','Cast intent');return v;};const command=send(e);send(peer);
  let max=0,total=0,hits=0,shot8=0,shot3=0,art171=0,art172=0;
  for(let i=0;i<12;i++){
   const r=e.advance(),rr=peer.advance(),f=e.snapshot();check(JSON.stringify(r)===JSON.stringify(rr)&&JSON.stringify(f)===JSON.stringify(peer.snapshot()),'Exact replay');
   if(i===0)check(r.some(v=>v.type==='cast'&&v.accepted),'Accepted actual Twister');
   const wire={v:5,room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:{host:i===0?command:null,guest:null},frame:f,results:r}};max=Math.max(max,new TextEncoder().encode(JSON.stringify(wire)).length);check(max<=BBTKLAN.MAX_PACKET,'Packet bound');
   const x=fx.update(f,r,moveFor),y=fx2.update(f,rr,moveFor);check(JSON.stringify(x)===JSON.stringify(y),'Exact visual replay');
   for(const v of x.projectiles){if(v.id===8){check(f.clockMs===50,'First shot');shot8++;}else{check(v.id===3&&f.clockMs===150,'Second shot');shot3++;}}
   for(const v of r.filter(v=>v.role==='host'&&v.type==='area-phase')){if(v.damage>0){check(f.clockMs===50,'Instant damage');total+=v.damage;hits++;}for(const q of v.magic){if(q.id===171){check(f.clockMs===250,'First art');art171++;}else{check(q.id===172&&f.clockMs===350,'Second art');art172++;}}}
  }
  const budget=C.directAmount(match.host.team[0],match.guest.team[0],catalog,move);check(total===budget&&hits===1&&shot8===7&&shot3===7&&art171===7&&art172===7,'One damage, two art layers');check(JSON.stringify(world.save())===before,'Save isolation');
  return {owner:s.key,rows,damageCells:16,visualCells:7,damage:budget,maxPacket:max,shots:[shot8,shot3],art:[art171,art172],teams:'6v6',replay:true};
 });a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/twister.json',JSON.stringify(report,null,2)+'\n');console.log('PASS TWISTER_BROWSER '+JSON.stringify(report));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
