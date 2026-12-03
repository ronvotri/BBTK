const {chromium}=require('./gameplay-browser.cjs'),path=require('path'),assert=require('assert'),{pathToFileURL}=require('url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
 const result=await page.evaluate(async()=>{
  paused=true;await D.world.around(1011,995,7);Object.assign(world.player,{x:1011,y:995,z:7});world.setAutoAttack(false);world.wild=[];world._sourceMonsters=true;
  const output=[];
  for(const name of ['Recover','Softboiled','Roost','Rest','Nightmare','Dream Eater']){
   const owner=D.species.find(s=>BBTKBalance.profile(s).active.some(m=>m.move.toLowerCase()===name.toLowerCase()));if(!owner)throw Error('Missing real owner '+name);
   world.team[0].key=owner.key;world.team[0].level=100;world.team[0].hp=10;world.summoned=true;world.placePet();world.petOrder=null;world.pet.statuses={};world._sourceRests?.clear();world.sourceBuffBank?.clear?.();world.healCooldowns();world.castReadyAt=0;world.swapUntil=0;world.nativeEffects=[];
   const p=[];for(let y=992;y<=998;y++)for(let x=1008;x<=1014;x++){const q={x,y,z:7};if(!world.safe(q)&&world.canWalk(x,y,7)&&!world.occupiedNpc(x,y,7)&&world.distance(world.pet,q)<=3&&world.lineOfSight(world.pet,q))p.push(q);}if(!p.length)throw Error('No combat tile');
   const t=world.spawnLocal('tentacool',25,p[0],{peaceful:true});Object.assign(t,{hp:1000,maxHp:1000,wanderAt:Infinity,stepAt:Infinity,nextSkillAt:Infinity,attackAt:0});world.selectTarget(t.id);world.nextBasic=world.nextPetStep=Infinity;
   if(name==='Nightmare'||name==='Dream Eater')world.actorStatuses(t).sleep={remaining:3000,tick:1000};
   const slot=world.activeMoves().findIndex(m=>m.move===name),cast=world.cast(slot),healed=world.team[0].hp,damage=1000-t.hp,sleep=world.actorStatuses(world.pet).sleep?.remaining||0;
   if(!cast||world.target!==t)throw Error(name+' cast/lock failed');if(name==='Nightmare'&&healed!==10)throw Error('Nightmare healed');if(name==='Dream Eater'&&(healed!==40||damage<=0))throw Error('Dream Eater failed');if(name==='Rest'&&(healed!==100||sleep<7000))throw Error('Rest failed');
   output.push({name,owner:owner.key,healed,damage,sleep,effects:world.nativeEffects.map(e=>e.id)});world.wild=[];world.actorStatuses(world.pet).sleep=null;
  }
  // Native Snorlax pose is already in the original outfit pack, not generated artwork.
  world.team[0].key='snorlax';world.team[0].hp=5;world.placePet();world.healCooldowns();world.castReadyAt=0;world.swapUntil=0;world.activeMoves=()=>[{move:'Rest',kind:'support',index:0,lvl:1,cd:28,type:'normal',originalRule:D.content.moves.rest}];if(!world.cast(0)||world.sourceVisualOutfit(world.pet)!==258)throw Error('Native Rest outfit missing');
  const im=nativeImage('outfits',258);if(!im.complete)await new Promise(resolve=>{im.onload=resolve;im.onerror=resolve;});if(!im.naturalWidth)throw Error('Rest sheet failed');skillSignature='';teamSignature='';renderUI();draw();return output;
 });
 for(const r of result){assert(r.effects.length>0,r.name+' native effect');if(['Recover','Softboiled','Roost'].includes(r.name))assert(r.healed>10);}
 await page.screenshot({path:path.resolve(__dirname,'../test-results/healing-rest-native.png')});assert.deepEqual(errors,[]);console.log('PASS browser real active healing/sleep casts, target lock, native effect sheets and original Rest outfit',JSON.stringify(result));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
