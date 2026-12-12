'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),check=(ok,n)=>{if(!ok)throw Error(n);},B=BBTKBalance,C=BBTKLANDirectCombat,catalog=world.catalog,profile=BBTKCombat.profile,sizes=D.pokemonSizes,rows=[];
  for(const s of Object.values(catalog)){
   const p=profile(s),passives=C.reviewedPassivePlan(s,p.passive,D.sourceOwnedPassives);
   for(const kind of ['active','passive'])for(const raw of p[kind])if(BBTKCombat.norm(raw.move)==='sludgewave'){
    const entry=kind==='passive'?passives.find(x=>x.move.index===raw.index):null,m=entry?.move||(kind==='passive'?world.reviewedOwnedMove(raw):raw),q=B.sludgeWaveGeometry(m,s,{nature:'hardy',sizeScale:1},sizes);
    rows.push({owner:s.key,slot:kind,index:m.index,reviewed:!!q,shared:!!(kind==='active'?C.fixedAreaSpec(m):entry),tier:q?.tier,width:q?.width});if(!q)continue;
    check(B.moveDamageClass(m).effective==='special','Poison special class');
    for(const dir of [0,1,2,3]){const o={x:8,y:8,z:0,dir},plan=B.sludgeWavePlan(m,o,null,q.tier);check(plan.length===q.width*6&&B.sludgeWaveHelperCells(m,o,dir,0).length===3,'Actual exact plans');}
   }
  }
  const row=rows.find(x=>x.owner==='muk'&&x.slot==='passive'&&x.shared)||rows.find(x=>x.shared);check(row,'Real reviewed Sludge Wave slots '+JSON.stringify(rows));
  const s=catalog[row.owner],p=profile(s),entry=row.slot==='passive'?C.reviewedPassivePlan(s,p.passive,D.sourceOwnedPassives).find(x=>x.move.index===row.index):null,slot=p.active.findIndex(m=>m.index===row.index),move=entry?.move||p.active[slot],contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  const h=contract.project('Host',Array.from({length:6},()=>({key:s.key,level:100,nature:'modest'}))),g=contract.project('Guest',Array.from({length:6},()=>({key:'rattata',level:100}))),at=entry?50+Math.ceil(entry.rule.interval/50)*50:50;
  let match=null,room=null;for(let i=0;i<1024&&!match;i++){const r=i.toString(16).padStart(32,'0'),pr=await contract.propose(r,h,g);if(entry&&(C.passiveRoll(pr.digest,'host:0',entry.move.index,at,0)>entry.rule.chance||C.passiveRoll(pr.digest,'host:0',entry.move.index,at,1)>entry.rule.innerChance))continue;match=await contract.lock(r,h,g,{host:pr.digest,guest:pr.digest});room=r;}
  check(match,'Real proc gates');
  const geometry=B.sludgeWaveGeometry(move,s,match.host.team[0],sizes),arena={rows:Array(18).fill('.'.repeat(18)),host:{x:7,y:8},guest:{x:7+Math.min(2,world.combatMoveRange(move)),y:8}},sourceOwnedPassives=entry?{schema:1,rules:{[s.dexBase||s.key]:{sludgewave:entry.rule}}}:undefined,make=()=>C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:sizes,sourceOwnedPassives}),e=make(),peer=make();
  if(!entry)for(const x of [e,peer]){const f=x.snapshot();check(x.submit('host',{digest:f.digest,seq:1,member:f.host.member,type:'cast',slot})==='queued','Cast');}
  let max=0,cells=0,burn=0,hit=0,damage=0,impact=0,launch=0;
  for(let i=0;i<(at+1250)/50;i++){
   const r=e.advance(),rr=peer.advance(),f=e.snapshot();check(JSON.stringify(r)===JSON.stringify(rr)&&JSON.stringify(f)===JSON.stringify(peer.snapshot()),'Exact replay');
   const wire={v:5,room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:{host:null,guest:null},frame:f,results:r}};max=Math.max(max,new TextEncoder().encode(JSON.stringify(wire)).length);check(max<=BBTKLAN.MAX_PACKET,'Packet bound');
   for(const v of r.filter(x=>x.role==='host')){if(v.type===(entry?'passive':'cast')&&v.accepted&&v.moveIndex===move.index)launch++;if(v.type==='area-phase'){cells+=v.magic.filter(x=>x.id===161).length;burn+=v.magic.filter(x=>x.id===145).length;impact+=v.magic.filter(x=>x.id===143).length;damage+=v.damage;hit+=Number(v.damage>0);}}
   check(!f.guest.team[0].statuses.poison,'No invented poison DOT');
  }
  const state=e.snapshot().guest.team[0].statuses.burn;check(launch===1&&cells===geometry.width*6&&burn===1&&impact===1&&hit===1&&state?.dotTicks===5&&state.dotBudget===10,'Exact source phase and burn');
  check(damage===C.directAmount(match.host.team[0],match.guest.team[0],catalog,move),'One damage budget');check(JSON.stringify(world.save())===before,'Save isolation');
  return {owner:s.key,slot:row.slot,width:geometry.width,cells,burn,impact,damage,maxPacket:max,rows,replay:true,actualProc:!!entry};
 });a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/sludge-wave.json',JSON.stringify(report,null,2)+'\n');console.log('PASS SLUDGE_WAVE_BROWSER '+JSON.stringify(report));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
