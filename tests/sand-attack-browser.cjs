'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.text().startsWith('LEGENDARY_SOURCE_ROSTER '))console.log(m.text());});await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,catalog=world.catalog,check=(ok,n)=>{if(!ok)throw Error(n);},report=[];
  for(const id of [49,50,51,52,141])check(D.content.effects[id]&&!world.isCaptureEffect(id),'Native source magic '+id);
  const room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  const legendarySource=['articuno','zapdos','moltres','mewtwo','mew','ditto'].map(key=>{const s=catalog[key],p=profile(s),def=D.content.monsterDefinitions?.[key],rules=D.sourceOwnedPassives?.rules?.[key]||{};return {key,raw:s.moves.map(m=>({move:m.move,type:m.type,lvl:m.lvl,cd:m.cd,distance:m.distance,target:m.target,source:!!m.originalRule})),active:p.active.map(m=>m.move),passive:p.passive.map(m=>m.move),definition:def?.source??null,registered:Object.keys(rules),variants:Object.keys(D.content.monsterDefinitions||{}).filter(k=>k!==key&&k.includes(key)).slice(0,12)};});console.log('LEGENDARY_SOURCE_ROSTER '+JSON.stringify(legendarySource));
  const rows=[];for(const s of Object.values(catalog))for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)==='sandattack')rows.push({key:s.key,slot,level:m.lvl,supported:!!C.sandAttackSpec(m)});
  check(rows.filter(r=>['articuno','zapdos','moltres'].includes(r.key)&&r.supported).length===3,'Three actual legendary source slots: '+JSON.stringify(rows));
  for(const key of ['articuno','zapdos','moltres']){
   const s=catalog[key],prf=profile(s),slot=prf.active.findIndex(m=>BBTKCombat.norm(m.move)==='sandattack'),m=prf.active[slot];
   const h=contract.project('Host',[{key,level:Math.max(100,m.lvl)}]),g=contract.project('Guest',[{key:'rattata',level:100}]),pr=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest}),arena={rows:Array(16).fill('.'.repeat(16)),host:{x:5,y:5},guest:{x:7,y:5}},e=C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:D.pokemonSizes}),peer=C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:D.pokemonSizes});
   for(const q of [e,peer]){const f=q.snapshot();check(q.submit('host',{digest:f.digest,seq:1,member:f.host.member,type:'cast',slot})==='queued','Actual cast '+key);}
   let helper=0,art=0;for(let i=0;i<24;i++){const r=e.advance(),rr=peer.advance(),f=e.snapshot();check(JSON.stringify(r)===JSON.stringify(rr)&&JSON.stringify(f)===JSON.stringify(peer.snapshot()),'Replay '+key);if(i===0)check(r.find(q=>q.type==='cast')?.accepted,'Accepted actual control '+key);check(f.guest.hp===100&&r.every(q=>!q.damage),'No damage '+key);const magic=BBTKArenaSourceFX.confirmedAreaFX(r).magic;helper+=magic.filter(q=>q.id===141).length;art+=magic.filter(q=>q.id===50).length;}
   check(helper===1&&art===3&&e.snapshot().guest.team[0].statuses.slow?.until===10250,'Actual legendary source slow '+key);
   report.push({key,slot,helper,art,raw:s.moves.map(x=>({move:x.move,type:x.type,level:x.lvl,original:!!x.originalRule})),active:prf.active.map(x=>x.move),passive:prf.passive.map(x=>x.move),sourceDefinition:D.content.monsterDefinitions?.[key]?.source??null});e.close();peer.close();
  }
  check(JSON.stringify(world.save())===before,'Save isolation');return {rows,report};
 });a.deepEqual(errors,[]);console.log('PASS SAND_ATTACK_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
