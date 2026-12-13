'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,catalog=world.catalog,check=(ok,n)=>{if(!ok)throw Error(n);},report=[];
  for(const id of [120,121,155])check(D.content.effects[id]&&!world.isCaptureEffect(id),'Native magic '+id);
  for(const id of [5,12])check(D.nativeWorld.projectiles[id],'Native projectile '+id);
  const room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  for(const [name,bone]of [['bonerush',true],['furyattack',false]]){
   const rows=[];for(const s of Object.values(catalog))for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)===name){const supported=!!C.multiHitSpec(m);rows.push({key:s.key,slot,type:m.type,rawType:s.moves[m.index]?.type,rawTarget:s.moves[m.index]?.target,source:!!m.originalRule,kind:m.kind,aoe:m.balance?.aoe,supported});if(supported)check(B.moveDamageClass(m).effective==='physical','Installed physical '+name);}
   if(!bone){const birds=rows.filter(r=>['spearow','fearow','shiny spearow','shiny fearow'].includes(r.key));console.log('FURY_BIRD_SOURCE '+JSON.stringify(birds));check(birds.length===4&&birds.every(r=>r.supported&&r.type==='normal'&&r.aoe===false),'All four real bird Fury Attack slots: '+JSON.stringify(birds));}
   const row=rows.find(r=>r.supported);if(!row){report.push({name,rows,installedActive:false});continue;}
   const m=profile(catalog[row.key]).active[row.slot],h=contract.project('Host',[{key:row.key,level:100}]),g=contract.project('Guest',[{key:'rattata',level:100}]),pr=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest}),distance=Math.min(2,world.combatMoveRange(m)),arena={rows:Array(12).fill('.'.repeat(12)),host:{x:4,y:5},guest:{x:4+distance,y:5}},e=C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:D.pokemonSizes}),v=BBTKLANVisual.create(),fx=BBTKArenaSourceFX.createSequenceFX(),moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index);
   const f=e.snapshot();check(e.submit('host',{digest:f.digest,seq:1,member:f.host.member,type:'cast',slot:row.slot})==='queued','Actual cast '+name);
   let count=C.multiHitCount(match.digest,'host:0',m.index,50),damage=0,magic=[],shots=[],hitAt=[];
   for(let i=0;i<32;i++){const r=e.advance(),f=e.snapshot(),pose=v.update(f,r,moveFor).host,plan=fx.update(f,r,moveFor);if(i===0)check(r.find(q=>q.type==='cast')?.multiCount===count,'Authoritative count');for(const q of r.filter(x=>x.role==='host'&&x.type==='impact')){check(q.accepted,'Actual impact');hitAt.push(f.clockMs);damage+=q.damage;}
    magic.push(...plan.magic.map(q=>q.id));shots.push(...plan.projectiles.map(q=>q.id));check(pose.hitCount===(!bone&&f.clockMs<850?count:0),'Confirmed hit counter');check(f.host.x===4,'No movement');
   }
   check(JSON.stringify(hitAt)===JSON.stringify(Array.from({length:count},(_,i)=>50+i*(bone?300:150)))&&shots.length===(bone?count:count-1)&&shots.every(x=>x===(bone?5:12))&&JSON.stringify(magic)===JSON.stringify(bone?Array(count).fill(155):[count%2===0?120:121,...(count===4?[120]:[])])&&Math.round(damage*1000)===Math.round(C.directAmount(match.host.team[0],match.guest.team[0],catalog,m)*1000),'Exact source budget '+name);
   report.push({name,rows,installedActive:true,owner:row.key,count,hitAt,damage,magic,shots});e.close();
  }
  check(JSON.stringify(world.save())===before,'Save isolation');return report;
 });a.deepEqual(errors,[]);console.log('PASS VARIABLE_TARGET_HITS_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
