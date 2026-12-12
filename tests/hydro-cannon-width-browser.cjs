'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),check=(ok,n)=>{if(!ok)throw Error(n);},B=BBTKBalance,C=BBTKLANDirectCombat,catalog=world.catalog,profile=BBTKCombat.profile,sizes=D.pokemonSizes,rows=[];
  for(const s of Object.values(catalog)){
   const p=profile(s),supported=C.reviewedPassivePlan(s,p.passive,D.sourceOwnedPassives);
   for(const kind of ['active','passive'])for(const raw of p[kind])if(['hydrocannon','muddywater'].includes(BBTKCombat.norm(raw.move))){
    const name=BBTKCombat.norm(raw.move),entry=kind==='passive'?supported.find(e=>e.move.index===raw.index):null,rule=kind==='passive'?world.ownedSourcePassiveRule(s,raw):null,m=kind==='passive'?(entry?.move||world.reviewedOwnedPassiveMove(raw,rule)):raw,member={key:s.key,level:100,hp:100,sizeScale:1,nature:'hardy',boost:0,shinyPower:s.shiny?20:0},q=B.reviewedLineGeometry(m,s,member,sizes);
    const row={owner:s.key,index:m.index,name,kind,reviewed:!!q,shared:!!(kind==='active'?C.fixedAreaSpec(m):entry),dispatch:rule?.dispatch??null,tier:q?.tier,width:q?.width};rows.push(row);if(!q)continue;
    const twin=name==='hydrocannon'&&['blastoise','shinyblastoise'].includes(BBTKCombat.norm(s.name)),spec=B.sourceSpec(m).timed;
    check(B.moveDamageClass(m).effective==='special'&&[1,3,5].includes(q.width)&&q.length===6&&(q.tier==='twin')===twin,'Actual '+name+' geometry '+s.key);
    for(const dir of [0,1,2,3]){
     const origin={x:8,y:8,z:0,dir},plan=C.fixedAreaPlan(m,origin,null,{species:s,member,sizes});
     check(plan?.filter(x=>x.kind!=='flash').length===q.width*6&&plan.filter(x=>x.kind==='flash'&&x.effect===spec.flash[dir]).length===6*(twin?2:spec.flashEach?q.width:1),'Four actual facing plans '+s.key+' '+name);
     if(twin)check(JSON.stringify(plan)===JSON.stringify(B.sourceTimedPlan(m,origin,null,s.name)),'Unchanged twin source plan');
    }
   }
  }
  const results=[];
  for(const [owner,name]of [['blastoise','hydrocannon'],['seadra','muddywater']]){
   const row=rows.find(x=>x.owner===owner&&x.name===name&&x.reviewed&&x.shared);
   check(row,'Installed reviewed '+owner+' '+name+' slots '+JSON.stringify(rows.filter(r=>r.name===name)));
   const s=catalog[row.owner],p=profile(s),slot=p.active.findIndex(m=>m.index===row.index),entry=row.kind==='passive'?C.reviewedPassivePlan(s,p.passive,D.sourceOwnedPassives).find(e=>e.move.index===row.index):null,move=entry?.move||p.active[slot],contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
   const only=entry?{schema:1,rules:{[s.dexBase||s.key]:{[name]:entry.rule}}}:undefined,roster=Array.from({length:6},()=>({key:s.key,level:100,nature:'modest'})),h=contract.project('Host',roster),g=contract.project('Guest',roster),at=entry?50+Math.ceil(entry.rule.interval/50)*50:50;
   let match=null,room=null;
   for(let n=0;n<4096&&!match;n++){
    const room2=n.toString(16).padStart(32,'0'),pr=await contract.propose(room2,h,g);
    if(entry&&!['host:0','guest:0'].every(id=>C.passiveRoll(pr.digest,id,entry.move.index,at,0)<=entry.rule.chance&&C.passiveRoll(pr.digest,id,entry.move.index,at,1)<=entry.rule.innerChance))continue;
    match=await contract.lock(room2,h,g,{host:pr.digest,guest:pr.digest});room=room2;
   }
   check(match,'Exact real registered proc gates');
   const geometry=B.reviewedLineGeometry(move,s,match.host.team[0],sizes),spec=B.sourceSpec(move).timed,arena={rows:Array(18).fill('.'.repeat(18)),host:{x:7,y:8},guest:{x:7+Math.min(2,world.combatMoveRange(move)),y:8}},make=()=>C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:sizes,sourceOwnedPassives:only}),e=make(),peer=make();
   const command=(engine,role)=>{const f=engine.snapshot(),v={digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type:'cast',slot};check(engine.submit(role,v)==='queued','Cast command');return v;};
   const commands=entry?{host:null,guest:null}:{host:command(e,'host'),guest:command(e,'guest')};if(!entry){command(peer,'host');command(peer,'guest');}
   let max=0,cells=0,flashes=0,total={host:0,guest:0},hits={host:0,guest:0},launches=0;
   for(let i=0;i<(at+1250)/50;i++){
    const r=e.advance(),r2=peer.advance(),f=e.snapshot();check(JSON.stringify(r)===JSON.stringify(r2)&&JSON.stringify(f)===JSON.stringify(peer.snapshot()),'Replay exact');
    launches+=r.filter(x=>x.type===(entry?'passive':'cast')&&x.moveIndex===move.index&&x.accepted).length;
    if(f.clockMs===at)check(f.host.timeline?.widthTier===geometry.tier&&!f.host.timeline.pulses,'Compact source launch '+name);
    const packet={v:5,room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:i===0?commands:{host:null,guest:null},frame:f,results:r}};max=Math.max(max,new TextEncoder().encode(JSON.stringify(packet)).length);check(max<=BBTKLAN.MAX_PACKET,'Packet bound');
    for(const hit of r.filter(x=>x.type==='area-phase'&&x.moveIndex===move.index)){cells+=hit.magic.filter(x=>x.id===spec.areaEffect).length;flashes+=hit.magic.filter(x=>spec.flash.includes(x.id)).length;total[hit.role]+=hit.damage;hits[hit.role]+=Number(hit.damage>0);}
   }
   const budget=C.directAmount(match.host.team[0],match.guest.team[0],catalog,move);check(launches===2&&Math.round(total.host*1000)===Math.round(budget*1000)&&Math.round(total.guest*1000)===Math.round(budget*1000)&&hits.host===1&&hits.guest===1,'One full damage budget '+name);
   check(cells===geometry.width*6*2&&flashes===12*(geometry.tier==='twin'?2:spec.flashEach?geometry.width:1),'Actual per-cell magic '+name);
   check(e.snapshot().host.team[0].recharge[move.index]>at,'Actual cooldown');
   if(name==='hydrocannon')check(geometry.tier==='twin'&&flashes===24,'Exact twin source variant');
   if(name==='muddywater')check(!e.snapshot().host.team[0].statuses.slow&&!e.snapshot().guest.team[0].statuses.slow,'Forward damage does not expand lateral helper');
   results.push({owner,name,slot:row.kind,tier:geometry.tier,damageCells:geometry.width*6,maxPacket:max,damage:budget,flashes,launches,interval:entry?.rule.interval??null,chance:entry?.rule.chance??null,innerChance:entry?.rule.innerChance??null,replay:true});e.close();peer.close();
  }
  check(JSON.stringify(world.save())===before,'Save isolation');
  return {slots:rows,results,teams:'6v6',saveIsolation:true};
 });a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/water-timed-slots.json',JSON.stringify(report,null,2)+'\n');console.log('PASS WATER_TIMED_SLOTS_BROWSER '+JSON.stringify(report));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
