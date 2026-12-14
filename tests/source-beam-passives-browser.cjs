'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,catalog=world.catalog,check=(ok,n)=>{if(!ok)throw Error(n);},report=[],sourceOwnedPassives=D.sourceOwnedPassives;
  for(const id of [63,64,69,70,114,125,142,169,22,175,112,198,174,73,74,149])check(D.content.effects[id]&&!world.isCaptureEffect(id),'Native magic '+id);
  for(const id of [10,23,33,1])check(D.nativeWorld.projectiles[id],'Native projectile '+id);
  const room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  for(const [name,owner,spec,cls]of [['aurorabeam','dewgong',C.sourceBeamSpec,'special'],['zapcannon','jolteon',C.sourceBeamSpec,'special'],['pinmissile','beedrill',C.shootSpec,'physical'],['petaldance','vileplume',C.shootSpec,'special'],['spikecannon','omastar',C.shootSpec,'physical'],['discharge','magneton',C.shootSpec,'special'],['brine','wartortle',C.shootSpec,'special'],['psybeam','kadabra',C.sourceBeamSpec,'special']]){
   const rows=[],active=[],registered=[];for(const s of Object.values(catalog)){
    for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)===name)active.push({key:s.key,slot,supported:!!spec(m)});
    for(const raw of profile(s).passive.filter(m=>BBTKCombat.norm(m.move)===name)){const rule=world.ownedSourcePassiveRule(s,raw);if(rule)registered.push({key:s.key,index:raw.index});}
    for(const entry of C.reviewedPassivePlan(s,profile(s).passive,sourceOwnedPassives))if(BBTKCombat.norm(entry.move.move)===name){check(spec(entry.move)&&B.moveDamageClass(entry.move).effective===cls,'Source passive type '+name);rows.push({key:s.key,index:entry.move.index,chance:entry.rule.chance,innerChance:entry.rule.innerChance,interval:entry.rule.interval});}
   }
   check(registered.every(x=>rows.some(r=>r.key===x.key&&r.index===x.index)),'Registered passive coverage '+name+': '+JSON.stringify({registered,rows,active}));
   if(name==='psybeam')check(active.length>=14&&active.every(x=>x.supported)&&rows.length>=4,'Actual Psybeam coverage '+JSON.stringify({active,rows}));
   const row=rows.find(x=>x.key===owner)||rows[0];
   if(!row){check(['spikecannon','discharge'].includes(name)&&!registered.length&&active.length&&active.every(x=>x.supported),'Expected installed slot '+name+': '+JSON.stringify({registered,rows,active}));report.push({name,active,rows,registered,route:'active-verified-by-shoot-area-browser',passiveNotEquipped:true});continue;}
   const s=catalog[row.key],entry=C.reviewedPassivePlan(s,profile(s).passive,sourceOwnedPassives).find(x=>x.move.index===row.index),m=entry.move,rule=entry.rule,shoot=C.shootSpec(m),beam=C.sourceBeamSpec(m);
   const h=contract.project('Host',[{key:s.key,level:100}]),g=contract.project('Guest',[{key:'rattata',level:100}]),pr=await contract.propose(room,h,g),locked=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest}),arena={rows:Array(18).fill('.'.repeat(18)),host:{x:8,y:8},guest:{x:9,y:8}},origin={...arena.host,z:0},target={...arena.guest,z:0};
   const exactProfile=sp=>{const p=profile(sp);return {...p,passive:sp.key===s.key?p.passive.filter(x=>x.index===m.index):[]};};
   const at=50+rule.interval;let digest=null;for(let i=0;i<10000;i++){const d=i.toString(16).padStart(64,'0');if(C.passiveRoll(d,'host:0',m.index,at,0)<=rule.chance&&C.passiveRoll(d,'host:0',m.index,at,1)<=rule.innerChance){digest=d;break;}}check(digest,'Passive poll fixture');
   const match={...locked,digest,host:{...locked.host,team:locked.host.team.map(x=>({...x,passiveMoves:[m.index]}))},guest:{...locked.guest,team:locked.guest.team.map(x=>({...x,passiveMoves:[]}))}},make=()=>C.createSkillDuel({match,arena,catalog,profile:exactProfile,pokemonSizes:D.pokemonSizes,sourceOwnedPassives}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(arena.rows),fx2=BBTKArenaSourceFX.createStormFX(arena.rows),moveFor=()=>null,passiveMoveFor=()=>m;
   let casts=0,damage=0,shots=0,first=0,magic=[],art=[];
   for(let i=0;i<Math.ceil((at+1100)/50);i++){
    const r=e.advance(),rr=peer.advance(),f=e.snapshot(),v=fx.update(f,r,moveFor,passiveMoveFor);check(JSON.stringify(r)===JSON.stringify(rr)&&JSON.stringify(f)===JSON.stringify(peer.snapshot())&&JSON.stringify(v)===JSON.stringify(fx2.update(peer.snapshot(),rr,moveFor,passiveMoveFor)),'Exact passive replay '+name);shots+=v.projectiles.length;art.push(...v.magic.map(x=>x.id));if(shoot)check(v.projectiles.every(x=>x.id===shoot.projectile),'Source shot');
    for(const q of r.filter(x=>x.role==='host')){if(q.type==='passive'){check(q.accepted&&f.clockMs===at,'XML proc timing '+name);casts++;if(shoot)check(q.shoot?.born===at,'Confirmed shoot launch');}if(['passive','area-phase'].includes(q.type)){damage+=q.damage||0;if(q.damage>0&&!first)first=f.clockMs;magic.push(...(q.magic||[]).map(x=>x.id));}}
    if(f.clockMs<at)check(f.guest.hp===100,'No early passive damage');
   }
   check(casts===1&&damage>0&&Math.round(damage*1000)===Math.round(C.directAmount(match.host.team[0],match.guest.team[0],catalog,m)*1000),'One source budget '+name);
   if(shoot){check(first>at&&shots>0,'Actual passive shoot '+name);if(shoot.caster!==undefined)check(art.includes(shoot.caster),'Caster source art');}
   else{const plan=BBTKArenaSourceFX.plan(m,origin,target),status=e.snapshot().guest.team[0].statuses[beam.helper.kind];check(plan?.magic.some(x=>x.id===(name==='aurorabeam'?169:name==='psybeam'?74:125)),'Source beam art');if(name==='zapcannon')check(status?.until===at+5000&&status.speedFactor===.5,'Actual slow');else if(name==='psybeam')check(status?.until===at+5000&&magic.includes(149),'Actual confusion helper');else check(magic.includes(142)===!!status,'Actual freeze helper');}
   report.push({name,owner:s.key,rows,active,casts,damage,shots,first,magic,art});e.close();peer.close();
  }
  check(JSON.stringify(world.save())===before,'Save isolation');return report;
 });a.deepEqual(errors,[]);console.log('PASS SOURCE_BEAM_PASSIVES_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
