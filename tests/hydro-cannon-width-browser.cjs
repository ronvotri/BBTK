'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),check=(ok,n)=>{if(!ok)throw Error(n);},B=BBTKBalance,C=BBTKLANDirectCombat,catalog=world.catalog,profile=BBTKCombat.profile,sizes=D.pokemonSizes,rows=[];
  for(const s of Object.values(catalog))for(const m of profile(s).active)if(BBTKCombat.norm(m.move)==='hydrocannon'){
   const member={key:s.key,level:100,hp:100,sizeScale:1,nature:'hardy',boost:0,shinyPower:s.shiny?20:0},q=B.hydroCannonGeometry(m,s,member,sizes);
   if(!q||!C.fixedAreaSpec(m)){rows.push({owner:s.key,index:m.index,reviewed:false});continue;}
   const twin=['blastoise','shinyblastoise'].includes(BBTKCombat.norm(s.name));
   check(B.moveDamageClass(m).effective==='special'&&[1,3,5].includes(q.width)&&q.length===6&&(q.tier==='twin')===twin,'Installed exact Hydro Cannon variant');
   rows.push({owner:s.key,index:m.index,reviewed:true,tier:q.tier,width:q.width,cells:q.width*6,flashes:twin?12:6});
   for(const dir of [0,1,2,3]){
    const origin={x:8,y:8,z:0,dir},plan=C.fixedAreaPlan(m,origin,null,{species:s,member,sizes});
    check(plan.filter(x=>x.kind!=='flash').length===q.width*6&&plan.filter(x=>x.kind==='flash'&&x.effect===41+dir).length===(twin?12:6),'Four actual facing plans');
    if(twin)check(JSON.stringify(plan)===JSON.stringify(B.sourceTimedPlan(m,origin,null,s.name)),'Unchanged installed twin source plan');
   }
  }
  const row=rows.find(x=>x.owner==='blastoise'&&x.reviewed&&x.tier==='twin');check(row,'Installed Blastoise twin Hydro Cannon');
  const s=catalog[row.owner],slot=profile(s).active.findIndex(m=>m.index===row.index),move=profile(s).active[slot],room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  const roster=Array.from({length:6},()=>({key:s.key,level:100,nature:'modest'})),h=contract.project('Host',roster),g=contract.project('Guest',roster),pr=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest});
  const geometry=B.hydroCannonGeometry(move,s,match.host.team[0],sizes),arena={rows:Array(18).fill('.'.repeat(18)),host:{x:7,y:8},guest:{x:7+Math.min(2,world.combatMoveRange(move)),y:8}},make=()=>C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:sizes}),e=make(),peer=make();
  const command=(engine,role)=>{const f=engine.snapshot(),v={digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type:'cast',slot};check(engine.submit(role,v)==='queued','Cast command');return v;};
  const commands={host:command(e,'host'),guest:command(e,'guest')};command(peer,'host');command(peer,'guest');let max=0,cells=0,flashes=0,total={host:0,guest:0},hits={host:0,guest:0};
  for(let i=0;i<30;i++){
   const r=e.advance(),r2=peer.advance(),f=e.snapshot();check(JSON.stringify(r)===JSON.stringify(r2)&&JSON.stringify(f)===JSON.stringify(peer.snapshot()),'Replay exact');
   if(i===0)check(r.filter(x=>x.type==='cast'&&x.accepted).length===2&&f.host.timeline?.widthTier==='twin'&&!f.host.timeline.pulses,'Compact twin launch');
   const packet={v:5,room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:i===0?commands:{host:null,guest:null},frame:f,results:r}};max=Math.max(max,new TextEncoder().encode(JSON.stringify(packet)).length);check(max<=BBTKLAN.MAX_PACKET,'Packet bound');
   for(const hit of r.filter(x=>x.type==='area-phase')){cells+=hit.magic.filter(x=>x.id===174).length;flashes+=hit.magic.filter(x=>x.id>=41&&x.id<=44).length;total[hit.role]+=hit.damage;hits[hit.role]+=Number(hit.damage>0);}
  }
  const budget=C.directAmount(match.host.team[0],match.guest.team[0],catalog,move);check(Math.round(total.host*1000)===Math.round(budget*1000)&&Math.round(total.guest*1000)===Math.round(budget*1000)&&hits.host===1&&hits.guest===1,'One damage budget');
  check(geometry.tier==='twin'&&cells===60&&flashes===24,'Actual twin per-cell magic and two native flashes per pulse');check(JSON.stringify(world.save())===before,'Save isolation');
  return {owner:s.key,owners:rows,width:5,cells:30,teams:'6v6',maxPacket:max,damage:budget,flashes,replay:true,twin:true};
 });a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/hydro-cannon-width.json',JSON.stringify(report,null,2)+'\n');console.log('PASS HYDRO_CANNON_WIDTH_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
