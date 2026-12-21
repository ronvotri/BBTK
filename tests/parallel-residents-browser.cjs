const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BBTK_BROWSER||undefined});
 try{
  const p=await b.newPage({viewport:{width:360,height:360}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('dist/index.html')).href);
  await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
  const go=async name=>p.evaluate(async name=>{
   closeOwnedWindows();
   const n=world.npcs.find(n=>n.name===name);
   await D.world.around(n.x,n.y,n.z);
   for(let y=n.y-2;y<=n.y+2;y++)for(let x=n.x-2;x<=n.x+2;x++){
    if(!world.playerTileClear(x,y,n.z)||!world.canTalkFrom(n.id,{x,y,z:n.z}))continue;
    Object.assign(world.player,{x,y,z:n.z});world.placePet();motion.clear();draw();navigateNpc(n.id);
    return activeNpc===n.id;
   }
  },name);
  assert(await go('Brock'));
  assert.deepEqual(await p.evaluate(async()=>{
   await Promise.all(dialogueSheets.map(async src=>{const im=new Image;im.src=src;await im.decode()}));
   const actions=$('npcActions'),moods=[];
   for(const btn of actions.querySelectorAll('button')){padMenuFocus(btn);moods.push(face.dataset.mood)}
   return [storyName('Brock Mark Misty Mysty Professor Oak'),faceSlot({name:'Dialga'})===undefined,
    face.getBoundingClientRect().left>=actions.getBoundingClientRect().right,
    dialogue.scrollWidth<=dialogue.clientWidth,[...new Set(moods)].sort()];
  }),['Cole Finn Brooke Brooke Professor Alex',true,true,true,['happy','neutral','sad']]);
  await p.setViewportSize({width:390,height:844});
  assert(await go('Mark'));
  assert.deepEqual(await p.evaluate(()=>{
   padMenuFocus(padMenuDefault(dialogue));const start=document.activeElement.dataset.service;
   padMenuDirection(dialogue,0,1);const next=document.activeElement.dataset.service;
   padMenuConfirm(dialogue);
   return [start,next,$('shopDialog').open,!!$('shopDetail').querySelector('[data-field-quest]')];
  }),['shop','quests',true,true]);
  assert.deepEqual(await p.evaluate(async()=>{
   closeOwnedWindows();
   const bird=world.wild.find(w=>w.alive&&w.name==='pidgey'&&w.z===7&&!world.safe(w));
   await D.world.around(bird.x,bird.y,7);
   const spot=[1,-1].map(dx=>({x:bird.x+dx,y:bird.y,z:7})).find(s=>!world.safe(s)&&world.canWalk(s.x,s.y,s.z));
   Object.assign(world.player,spot);world.wild=[bird];world.summoned=true;world.placePet();world.cancelTarget();
   function step(ms){world.clock+=ms;updateWorldCamera();return Math.round(100*zoom/baseZoom)}
   const normal=step(3200);world.selectTarget(bird.id);
   const samples=[normal,step(220),step(220)];
   world.cancelTarget();samples.push(step(0),step(1900));
   world.selectTarget(bird.id);samples.push(step(200));
   world.damage(bird,999);samples.push(step(0),step(2000),step(550),step(550));
   return samples;
  }),[100,105,110,110,110,110,110,110,105,100]);
  assert.deepEqual(errors,[]);console.log('PASS English aliases, native fallback, right portraits, moods, controller quest entry, wild camera');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
