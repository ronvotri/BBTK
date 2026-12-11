'use strict';
const {chromium}=require('./gameplay-browser.cjs'),fs=require('fs'),path=require('path'),a=require('node:assert/strict'),{pathToFileURL}=require('url');
(async()=>{const b=await chromium.launch({headless:true});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const audit=await p.evaluate(async()=>{
  const check=(v,n)=>{if(!v)throw Error(n);};paused=true;const pack=D.world.pack;
  check(D.mapImport.policy==='studio-world-v3','must preserve Studio map');
  const rawRows=Object.entries(D.content.mapItems).flatMap(([k,items])=>items.map(i=>({k,sid:i.sid,hex:i.nativeAttributes?.['6']})).filter(r=>r.hex));
  const decoded=rawRows.map(r=>({...r,text:BBTKMapSigns.decode(r.hex,D.mapSignLegacyFont)})),valid=decoded.filter(r=>r.text);check(valid.length>0,'No readable original signs in certified map');
  let sample=null;
  for(const row of valid.filter(r=>r.sid===1434).concat(valid)){
   const [x,y,z]=row.k.split(',').map(Number);await D.world.around(x,y,z);world=new BBTKCore.World(D);world.wild=[];const p={x,y,z};
   if(world.mapActionAt(x,y,z)||world.depotAt(x,y,z)||world.pcAt(x,y,z)||world.npcs.some(n=>n.x===x&&n.y===y&&n.z===z))continue;
   for(let dy=-1;dy<=1&&!sample;dy++)for(let dx=-1;dx<=1&&!sample;dx++){const from={x:x+dx,y:y+dy,z};if(!world.canWalk(from.x,from.y,z)||world.occupiedNpc(from.x,from.y,z)||!world.lineOfSight(from,p,true))continue;Object.assign(world.player,from);world.placePet();const ref=world.mapSignAt(x,y,z);if(!ref)continue;sample={...row,from};}
   if(sample)break;
  }
  check(sample,'No reachable readable sign');const [x,y,z]=sample.k.split(',').map(Number),ref=world.mapSignAt(x,y,z),before=JSON.stringify(world.save());check(world.readMapSign(ref),'Actual original sign read');check(world.events.at(-1).includes(sample.text),'Exact original text in log');check(JSON.stringify(world.save())===before,'Read must not alter save');world.player.z=z===15?14:z+1;check(!world.readMapSign(ref),'Cannot read through floors');Object.assign(world.player,sample.from);world.placePet();motion.clear();paused=false;draw();const [sx,sy]=screen(x,y,z),r=canvas.getBoundingClientRect();
  toastSignature='';world.events=[];canvas.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+(sx+16)*zoom*r.width/canvas.width,clientY:r.top+(sy+16)*zoom*r.height/canvas.height}));check(world.events.at(-1)?.includes(sample.text),'Real sign click writes original log');
  const authored=pack.npcs,ids=new Set(world.npcs.map(n=>n.id));check(ids.size===world.npcs.length,'Duplicate runtime NPC ID');const bindings=authored.map(n=>{const found=world.npcs.find(a=>a.id===n.id||a.name===n.name&&a.x===n.x&&a.y===n.y&&a.z===n.z);return {id:n.id,name:n.name,script:n.script,found:!!found,source:!n.script||!!D.originalScripts[n.script]};});check(bindings.every(n=>n.found),'Authored NPC missing at runtime');
  const heathers=world.npcs.filter(n=>n.script==='buy pkm.lua');check(heathers.every(n=>world.isPokemonBuyer(n.id)),'All source Heather bindings restored');
  return {signs:rawRows.length,decoded:valid.length,decodeFailures:decoded.length-valid.length,sample:{sid:sample.sid,text:sample.text,position:sample.k},authoredNpcs:bindings.length,heathers:heathers.length,missingScripts:bindings.filter(n=>!n.source),mapSha:D.mapImport.worldSha256};
 });
 a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/build30-integrated.json',JSON.stringify(audit,null,2));console.log('BUILD30_INTEGRATED '+JSON.stringify(audit));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
