'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const report=await p.evaluate(()=>{
  paused=true;world.tick=()=>{};const B=BBTKBalance,W=BBTKCore.World.prototype,check=(v,msg)=>{if(!v)throw Error(msg);};
  const catalog=world.catalog,sizes=D.pokemonSizes,before=JSON.stringify(world.save()),rows=[];
  for(const s of Object.values(catalog))for(const m of BBTKCombat.profile(s).active)if(BBTKCombat.norm(m.move)==='blizzard'){
   const member={key:s.key,level:100,hp:100,sizeScale:1,nature:'hardy',boost:0,shinyPower:0};
   const q=B.blizzardGeometry(m,s,member,sizes);check(q&&B.moveDamageClass(m).effective==='special','Actual Blizzard reviewed '+s.key);
   const count=B.blizzardCells(m,{x:10,y:10,z:7},q.tier).length;
   check([48,68,80].includes(count),'Bounded installed Blizzard mask');
   const facade=Object.create(W),pet={x:10,y:10,z:7};
   Object.assign(facade,{data:{pokemonSizes:sizes},catalog,team:[member],active:0,pet,form:()=>s,sourceTraitValue:()=>0,dittoCombatStat:(k,v)=>v});
   check(facade.sourceBlizzardGeometry(m,pet).tier===q.tier,'Actual PvE geometry');
   const corner={x:14,y:14,z:7};check(facade.sourceCastPosition(m,pet,corner)===(q.tier==='wide'),'Actual acquisition mask');
   const small=B.blizzardGeometry(m,s,{...member,sizeScale:.9},sizes),large=B.blizzardGeometry(m,s,{...member,sizeScale:1.1},sizes);
   check(small.scale===large.scale,'Special independent of size');
   const art=B.stormArtPlan(pet,B.sourceSpec(m),()=>0,q.matrix);check(art.length===2*count&&art.every(e=>e.effect===170&&e.projectile===8),'Exact native art and projectile refs');
   rows.push({owner:s.key,slot:m.index,tier:q.tier,scale:q.scale,cells:count});
  }
  check(sizes.skillGeometryVersion===1&&rows.length>0,'Installed pilot missing');check(JSON.stringify(world.save())===before,'Read-only installed audit');
  return {scope:'Installed active Blizzard owners; actual source plans and acquisition, not physical-device performance',rows};
 });
 a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/blizzard-geometry.json',JSON.stringify(report,null,2)+'\n');
 console.log('PASS BLIZZARD_GEOMETRY_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
