'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,catalog=world.catalog,check=(ok,n)=>{if(!ok)throw Error(n);},report=[];
  for(const id of [32,144,141,143,174,164,145])check(D.content.effects[id]&&!world.isCaptureEffect(id),'Native magic '+id);for(const id of [4,24,1,2])check(D.nativeWorld.projectiles[id],'Native projectile '+id);
  const room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)}),sourceOwnedPassives=D.sourceOwnedPassives;
  for(const [name,spec,cls]of [['venoshock',C.venoshockSpec,'special'],['magnetbomb',C.magnetBombSpec,'physical'],['waterball',C.sourceBombSpec,'custom-special'],['fireball',C.sourceBombSpec,'custom-special']]){
   const rows=[],passives=[];
   for(const s of Object.values(catalog)){
    for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)===name){const supported=!!spec(m);rows.push({key:s.key,slot,supported});if(supported)check(cls==='custom-special'?B.specialDamage(m)===true:B.moveDamageClass(m).effective===cls,'Installed class '+name);}
    for(const v of C.reviewedPassivePlan(s,profile(s).passive,sourceOwnedPassives))if(BBTKCombat.norm(v.move.move)===name){check(!!spec(v.move),'Reviewed passive '+name);passives.push({key:s.key,index:v.move.index,chance:v.rule.chance,innerChance:v.rule.innerChance,interval:v.rule.interval});}
   }
   if(['waterball','fireball'].includes(name)){const min=name==='waterball'?18:13;check(rows.length>=min&&rows.every(r=>r.supported),'Installed target bomb coverage '+name+' '+JSON.stringify(rows));}
   const row=rows.find(r=>r.supported),passive=passives.find(r=>r.key===(name==='venoshock'?'muk':'magnemite'))||passives[0];check(row||passive,'Installed source slot '+name);
   const s=catalog[(row||passive).key],entry=!row&&C.reviewedPassivePlan(s,profile(s).passive,sourceOwnedPassives).find(x=>x.move.index===passive.index),m=row?profile(s).active[row.slot]:entry.move;
   const h=contract.project('Host',[{key:s.key,level:100}]),g=contract.project('Guest',[{key:'rattata',level:100}]),pr=await contract.propose(room,h,g),locked=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest}),distance=Math.min(2,world.combatMoveRange(m)),arena={rows:Array(16).fill('.'.repeat(16)),host:{x:6,y:6},guest:{x:6+distance,y:6}};
   // Exercise a real active slot if present, otherwise isolate the exact
   // registered passive without promoting it or changing its XML values.
   const exactProfile=sp=>{const p=profile(sp);return {...p,passive:!row&&sp.key===s.key?p.passive.filter(x=>x.index===m.index):[]};};
   const at=row?50:50+entry.rule.interval;let digest=locked.digest;
   if(!row){digest=null;for(let n=0;n<10000;n++){const d=n.toString(16).padStart(64,'0');if(C.passiveRoll(d,'host:0',m.index,at,0)<=entry.rule.chance&&C.passiveRoll(d,'host:0',m.index,at,1)<=entry.rule.innerChance){digest=d;break;}}check(digest,'Passive roll fixture');}
   const match={...locked,digest,host:{...locked.host,team:locked.host.team.map(x=>({...x,passiveMoves:row?[]:[m.index]}))},guest:{...locked.guest,team:locked.guest.team.map(x=>({...x,passiveMoves:[]}))}};
   const make=()=>C.createSkillDuel({match,arena,catalog,profile:exactProfile,pokemonSizes:D.pokemonSizes,sourceOwnedPassives}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(arena.rows),peerFX=BBTKArenaSourceFX.createStormFX(arena.rows),moveFor=(key,index)=>profile(catalog[key]).active.find(x=>x.index===index),passiveMoveFor=()=>m;
   if(row)for(const q of [e,peer]){const f=q.snapshot();check(q.submit('host',{digest:f.digest,seq:1,member:f.host.member,type:'cast',slot:row.slot})==='queued','Actual cast');}
   let damage=0,magic=[],shots=0,first=0,casts=0;
   for(let i=0;i<Math.ceil((at+1100)/50);i++){const r=e.advance(),rr=peer.advance(),f=e.snapshot(),v=fx.update(f,r,moveFor,passiveMoveFor);check(JSON.stringify(r)===JSON.stringify(rr)&&JSON.stringify(f)===JSON.stringify(peer.snapshot())&&JSON.stringify(v)===JSON.stringify(peerFX.update(peer.snapshot(),rr,moveFor,passiveMoveFor)),'Exact replay');shots+=v.projectiles.length;for(const q of r.filter(x=>x.role==='host')){if(q.type===(row?'cast':'passive')){check(q.accepted&&f.clockMs===at,'Original launch');casts++;}if(['cast','passive','area-phase'].includes(q.type)){damage+=q.damage||0;if(q.damage>0&&!first)first=f.clockMs;magic.push(...(q.magic||[]).map(x=>x.id));}}}
   check(casts===1&&damage>0,'Actual source damage '+name);
   if(name==='venoshock'){const status=e.snapshot().guest.team[0].statuses;check(first>=at+450&&shots>0&&magic.filter(x=>x===141).length===1&&magic.filter(x=>x===143).length===1&&status.slow?.until===first+10000&&status.poison?.until===first+15000,'Dual source helpers');}
   else{const plan=BBTKArenaSourceFX.plan(m,{...arena.host,z:0},{...arena.guest,z:0}),bomb=name==='magnetbomb'?[9,32,24]:name==='waterball'?[21,174,1]:[21,164,2];check(plan.magic.length===bomb[0]&&plan.magic.every(x=>x.id===bomb[1])&&plan.projectiles.length===1&&plan.projectiles[0].id===bomb[2],'Target-centered source blast '+name);if(name==='fireball')check(e.snapshot().guest.team[0].statuses.burn?.until===at+10000,'Original burn status');}
   report.push({name,rows,passives,owner:s.key,route:row?'active':'passive',damage,magic,shots,first});e.close();peer.close();
  }
  check(JSON.stringify(world.save())===before,'Save isolation');return report;
 });a.deepEqual(errors,[]);console.log('PASS VENOSHOCK_MAGNET_BOMB_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
