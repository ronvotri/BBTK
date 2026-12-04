const{chromium}=require('./gameplay-browser.cjs'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
try{const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
const result=await p.evaluate(async()=>{
 paused=true;let checks=0;const check=(v,m)=>{checks++;if(!v)throw Error(m);},rows=[];
 const binding=D.content.actions.find(a=>a.value==='boost machine.lua');check(!!binding,'real source boost registration');
 for(const sid of [8684,8685,8686]){
  check(binding.itemid.includes(sid),'registered SID '+sid);
  const points=Object.entries(D.content.mapItems).filter(([,items])=>items.some(i=>i.sid===sid));
  let verified=false;
  for(const [k]of points){
   const [x,y,z]=k.split(',').map(Number);await D.world.around(x,y,z);const w=new BBTKCore.World(D),ref=w.mapActionAt(x,y,z);
   if(ref?.item.sid!==sid||ref.binding.value!=='boost machine.lua')continue;
   const spot=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].map(([dx,dy])=>({x:x+dx,y:y+dy,z})).find(q=>w.canWalk(q.x,q.y,q.z)&&!w.occupiedNpc(q.x,q.y,q.z));
   if(!spot)continue;
   Object.assign(w.player,spot);w.placePet();const member=w.team[w.active];member.boost=49;w.addItem(2361,2);
   const count=w.itemCount(2361),before=member.boost;
   check(!await w.useMapAction(ref)&&member.boost===before&&w.itemCount(2361)===count,'research gate '+sid);
   w.storyState().storage[50005]=5;
   const success=await w.useMapAction(ref);
   check(success===(sid===8686),'source SID activation '+sid);
   check(member.boost===(sid===8686?50:49)&&w.itemCount(2361)===count-(sid===8686?1:0),'exact source cost '+sid);
   const saved=JSON.parse(JSON.stringify(w.save())),reload=new BBTKCore.World(D,saved);
   check(saved.version===1&&reload.team[reload.active].boost===member.boost&&reload.itemCount(2361)===w.itemCount(2361),'save reload '+sid);
   check(!await w.useMapAction(ref)&&w.itemCount(2361)===count-(sid===8686?1:0),'repeat blocked '+sid);
   rows.push({sid,placements:points.length,position:[x,y,z],status:'REAL_MAP_VERIFIED'});verified=true;break;
  }
  if(!verified)rows.push({sid,placements:points.length,status:points.length?'NO_REACHABLE_BOUND_PLACEMENT':'NO_EXPORTED_PLACEMENT'});
 }
 return {checks,rows};
});assert.deepEqual(errors,[]);assert.equal(result.rows.length,3);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/boost-machine-browser.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
