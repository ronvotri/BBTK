'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const report=await p.evaluate(()=>{
  const B=BBTKBalance,rows=[];
  for(const s of Object.values(world.catalog)){
   const p=BBTKCombat.profile(s);
   for(const slot of ['active','passive','reserve'])for(const m of p[slot]||[]){
    const reviewed=slot==='active'?m:world.reviewedOwnedMove(m),c=B.moveDamageClass(reviewed);
    rows.push({pokemon:s.key,dex:s.id,baseKanto:s.id>=1&&s.id<=151&&(!s.dexBase||s.dexBase===s.key)&&!s.shiny&&!/^shiny[ _-]/i.test(s.key),slot,index:m.index,skill:m.move,type:reviewed.type,runtimeKind:reviewed.kind,...c});
   }
  }
  const counts=rr=>({slots:rr.length,reference:rr.filter(r=>r.reference).length,effective:rr.filter(r=>r.effective).length,custom:rr.filter(r=>!r.reference).length,conflicts:rr.filter(r=>r.basis.endsWith('conflict')).length});
  const eq=rows.filter(r=>r.skill.toLowerCase()==='earthquake'&&r.slot==='active'&&r.effective==='physical');
  const meteor=rows.filter(r=>r.skill.toLowerCase()==='meteor mash'&&r.slot==='active');
  if(meteor.length!==2||meteor.some(r=>r.type!=='normal'||r.referenceType!=='steel'||r.effective!=='physical'||r.basis!=='reviewed-source-type-override'||!['clefable','shiny clefable'].includes(r.pokemon)))throw Error('Installed Meteor Mash source-type evidence drift '+JSON.stringify(meteor));
  const sourceExceptions=new Map([['meteor mash',['normal','steel']],['mega punch',['fighting','normal']],['mega kick',['fighting','normal']],['stomp',['ground','normal']]]);
  const validOverride=r=>r.basis==='reviewed-source-type-override'&&sourceExceptions.has(r.skill.toLowerCase())&&r.type===sourceExceptions.get(r.skill.toLowerCase())[0]&&r.referenceType===sourceExceptions.get(r.skill.toLowerCase())[1]&&r.effective==='physical';
  // BBTK's archived Whirlwind is damage, whereas canonical Whirlwind is status.
  // Only the exact reviewed source-class override may differ from that reference.
  const validClassOverride=r=>r.basis==='reviewed-source-class-override'&&r.skill.toLowerCase()==='whirlwind'&&r.type==='flying'&&r.referenceType==='normal'&&r.reference==='status'&&r.runtimeKind==='damage'&&r.effective==='special';
  const wind=rows.filter(r=>r.skill.toLowerCase()==='whirlwind'&&r.type==='flying');
  if(!wind.length||wind.some(r=>!validClassOverride(r)))throw Error('Installed Whirlwind source-class evidence drift '+JSON.stringify(wind));
  if(!eq.length||rows.some(r=>r.effective&&r.basis!=='reviewed-source-pilot'&&!validOverride(r)&&!validClassOverride(r)))throw Error('Actual source pilot missing or unreviewed category promoted');
  return {all:counts(rows),kanto:counts(rows.filter(r=>r.baseKanto)),earthquakeOwners:eq.map(r=>r.pokemon),pending:[...new Set(rows.filter(r=>!r.effective&&r.runtimeKind==='damage').map(r=>r.skill))].sort(),rows};
 });
 a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/move-category-audit.json',JSON.stringify(report,null,2)+'\n');
 const cols=['pokemon','dex','slot','index','skill','type','runtimeKind','reference','referenceType','effective','basis'];const csv=v=>'"'+String(v??'').replaceAll('"','""')+'"';
 fs.writeFileSync('test-results/move-category-audit.csv',cols.join(',')+'\n'+report.rows.map(r=>cols.map(k=>csv(r[k])).join(',')).join('\n')+'\n');
 console.log('PASS MOVE_CATEGORY_BROWSER '+JSON.stringify({all:report.all,kanto:report.kanto,earthquakeOwners:report.earthquakeOwners,pendingUniqueDamage:report.pending.length}));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
