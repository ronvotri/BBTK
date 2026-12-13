'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),C=BBTKLANDirectCombat,profile=BBTKCombat.profile,catalog=world.catalog,check=(ok,n)=>{if(!ok)throw Error(n);},rows=[];
  for(const s of Object.values(catalog))for(const [slot,m]of profile(s).active.entries())if(C.spinSpec(m)){const look=C.spinLook(m,s.name);rows.push({name:BBTKCombat.norm(m.move),key:s.key,slot,look});if(look)check(!!D.nativeWorld.outfits[look],'Installed outfit '+look);}
  const room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)}),report=[];
  for(const name of ['hurricane','rollout']){
   const row=rows.find(r=>r.name===name&&r.look);check(row,'Actual active '+name);const h=contract.project('Host',[{key:row.key,level:100}]),g=contract.project('Guest',[{key:'rattata',level:100}]),pr=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest}),arena={rows:Array(12).fill('.'.repeat(12)),host:{x:5,y:5},guest:{x:6,y:5}},e=C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:D.pokemonSizes}),f=e.snapshot(),visual=BBTKLANVisual.create(),moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index);
   check(e.submit('host',{digest:f.digest,seq:1,member:f.host.member,type:'cast',slot:row.slot})==='queued','Cast');const r=e.advance(),pose=visual.update(e.snapshot(),r,moveFor).host;check(r.some(x=>x.type==='cast'&&x.accepted)&&pose.look===row.look,'Confirmed native outfit');
   const canvas=document.createElement('canvas');canvas.width=canvas.height=64;let drawn=null;const cell=(id,dir,age)=>{const entry=D.nativeWorld.outfits[id],meta=entry.meta,frame=Math.floor(age/125)%meta.frames,row=[2,1,1,1,0,3,3,3][dir]??2;return {meta,row,frame,image:worldNativeCell('outfits',String(id),entry,BBTKNativeWorld.rect(meta,frame,row,0))};};
   for(let n=0;n<80&&!drawn;n++){drawn=BBTKLANVisual.draw(canvas,catalog[row.key],pose,()=>null,cell);if(!drawn)await new Promise(resolve=>setTimeout(resolve,25));}
   check(drawn?.variant==='native-outfit-'+row.look,'Actual source outfit rendered');check(canvas.getContext('2d').getImageData(0,0,64,64).data.some((v,i)=>i%4===3&&v>0),'Visible native sprite');
   report.push({name,key:row.key,look:row.look,rendered:true});e.close();
  }
  check(JSON.stringify(world.save())===before,'No save mutation');return report;
 });a.deepEqual(errors,[]);console.log('PASS SPIN_BROWSER '+JSON.stringify(report));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
