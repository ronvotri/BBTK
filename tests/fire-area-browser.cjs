'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,catalog=world.catalog,check=(ok,n)=>{if(!ok)throw Error(n);},rows=[];
  for(const s of Object.values(catalog))for(const entry of C.reviewedPassivePlan(s,profile(s).passive,D.sourceOwnedPassives))if(BBTKCombat.norm(entry.move.move)==='flamewheel')rows.push({key:s.key,...entry});
  const entry=rows.find(r=>r.key==='growlithe');check(entry&&entry.rule.chance===50&&entry.rule.innerChance===45&&entry.rule.interval===2000,'Actual source passive rule');
  check(B.moveDamageClass(entry.move).effective==='physical','Installed Flame Wheel physical');
  for(const id of [151,164,145])check(!!D.content.effects[id]&&!world.isCaptureEffect(id),'Actual native magic '+id);
  const contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)}),h=contract.project('Host',Array.from({length:6},()=>({key:entry.key,level:100}))),g=contract.project('Guest',Array.from({length:6},()=>({key:'rattata',level:100}))),at=2050;let match=null;
  for(let n=0;n<1024&&!match;n++){const room=n.toString(16).padStart(32,'0'),pr=await contract.propose(room,h,g);if(C.passiveRoll(pr.digest,'host:0',entry.move.index,at,0)>entry.rule.chance||C.passiveRoll(pr.digest,'host:0',entry.move.index,at,1)>entry.rule.innerChance)continue;match=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest});}
  check(match,'Source passive RNG gates');const arena={rows:Array(12).fill('.'.repeat(12)),host:{x:5,y:5},guest:{x:6,y:5}},rules={schema:1,rules:{growlithe:{flamewheel:entry.rule}}},make=()=>C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:D.pokemonSizes,sourceOwnedPassives:rules}),e=make(),peer=make();
  let total=0,procs=0,art=0,burn=0,max=0;
  for(let n=0;n<60;n++){const r=e.advance(),rr=peer.advance(),f=e.snapshot();check(JSON.stringify(r)===JSON.stringify(rr)&&JSON.stringify(f)===JSON.stringify(peer.snapshot()),'Deterministic actual passive replay');max=Math.max(max,new TextEncoder().encode(JSON.stringify({frame:f,results:r})).length);check(max<BBTKLAN.MAX_PACKET,'Packet bound');for(const v of r.filter(x=>x.role==='host')){if(v.type==='passive'&&v.accepted)procs++;if(v.type==='area-phase'){total+=v.damage;art+=v.magic.filter(x=>x.id===164).length;burn+=v.magic.filter(x=>x.id===145).length;}}}
  check(procs===1&&art===8&&burn===1&&total===C.directAmount(match.host.team[0],match.guest.team[0],catalog,entry.move),'Actual passive ring, one budget and burn');check(e.snapshot().guest.team[0].statuses.burn?.until===17050,'Burn duration');
  const kick=[];for(const s of Object.values(catalog))for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)==='blazekick'&&C.fireAreaSpec(m)){check(B.moveDamageClass(m).effective==='physical','Installed Blaze Kick physical');for(const dir of [0,1,2,3]){const o={x:6,y:6,z:0,dir},plan=C.fixedAreaPlan(m,o,null);check(JSON.stringify(plan)===JSON.stringify(B.sourceTimedPlan(m,o))&&plan.length===6,'Actual directional plan');}kick.push({key:s.key,slot});}
  const lineCoverage=[];
  for(const [name,activeMin,passiveMin,kind,ms]of [['fireblast',8,14,'burn',15000],['waterpulse',8,10,'confusion',3000]]){
   const active=[],passive=[];
   for(const s of Object.values(catalog)){
    for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)===name){check(C.statusLineSpec(m)&&B.moveDamageClass(m).effective==='special','Actual line active '+s.key+' '+name);active.push({key:s.key,slot});}
    for(const p of C.reviewedPassivePlan(s,profile(s).passive,D.sourceOwnedPassives))if(BBTKCombat.norm(p.move.move)===name){check(C.statusLineSpec(p.move),'Actual line passive '+s.key+' '+name);passive.push({key:s.key,index:p.move.index});}
   }
   check(active.length>=activeMin&&passive.length>=passiveMin,'Installed line coverage '+name+' '+JSON.stringify({active,passive}));
   const owner=catalog[passive[0].key],entry=C.reviewedPassivePlan(owner,profile(owner).passive,D.sourceOwnedPassives).find(p=>p.move.index===passive[0].index),m=entry.move;
   const local=contract.project('Line passive',[{key:owner.key,level:100}]),remote=contract.project('Opponent',[{key:'rattata',level:100}]),room='b'.repeat(32),pr=await contract.propose(room,local,remote),locked=await contract.lock(room,local,remote,{host:pr.digest,guest:pr.digest}),at=50+entry.rule.interval;
   let digest=null;for(let n=0;n<10000;n++){const d=n.toString(16).padStart(64,'0');if(C.passiveRoll(d,'host:0',m.index,at,0)<=entry.rule.chance&&C.passiveRoll(d,'host:0',m.index,at,1)<=entry.rule.innerChance){digest=d;break;}}check(digest,'Passive two gates '+name);
   const match={...locked,digest,host:{...locked.host,team:locked.host.team.map(x=>({...x,passiveMoves:[m.index]}))},guest:{...locked.guest,team:locked.guest.team.map(x=>({...x,passiveMoves:[]}))}},p=s=>({...profile(s),passive:s.key===owner.key?profile(s).passive.filter(x=>x.index===m.index):[]}),arena={rows:Array(18).fill('.'.repeat(18)),host:{x:8,y:8},guest:{x:9,y:8}},make=()=>C.createSkillDuel({match,arena,catalog,profile:p,pokemonSizes:D.pokemonSizes,sourceOwnedPassives:D.sourceOwnedPassives}),e=make(),peer=make();let procs=0,hits=0,total=0,fx=0,first=0;
   try{for(let i=0;i<Math.ceil((at+1400)/50);i++){const r=e.advance(),rr=peer.advance(),f=e.snapshot();check(JSON.stringify(r)===JSON.stringify(rr)&&JSON.stringify(f)===JSON.stringify(peer.snapshot()),'Exact line replay '+name);for(const x of r.filter(q=>q.role==='host')){if(x.type==='passive')procs++;if(x.type==='area-phase'){if(x.damage>0){first=f.clockMs;hits++;total+=x.damage;}fx+=x.magic.length;}}}
    check(procs===1&&hits===1&&first===at&&total===C.directAmount(match.host.team[0],match.guest.team[0],catalog,m)&&fx>0&&!e.snapshot().host.timeline,'One actual source damage budget '+name);const status=e.snapshot().guest.team[0].statuses[kind];if(name==='fireblast'||status)check(status?.until===at+ms,'Exact landed status '+name);lineCoverage.push({name,active,passive,procs,hits,total,fx,first});
   }finally{e.close();peer.close();}
  }
  check(JSON.stringify(world.save())===before,'No save change');return {passiveSlots:rows.map(r=>r.key),procs,art,burn,total,max,blazeKickActiveSlots:kick,lineCoverage};
 });a.deepEqual(errors,[]);console.log('PASS FIRE_AREA_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
