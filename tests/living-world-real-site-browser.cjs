'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.qaPads=[];Object.defineProperty(navigator,'getGamepads',{value:()=>qaPads});});
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const setup=await p.evaluate(async()=>{
  const check=(v,n)=>{if(!v)throw Error(n);};
  paused=true;const cfg=BBTKLighting.referenceConfig,phase=m=>((m-cfg.initialMinute+1440)%1440)*cfg.periodMs/1440;
  const s=world.save();s.story.gameClockDay=1;s.story.gameClockPhaseMs=phase(1200);s.story.lightingSettings={enabled:true,ambient:'50',revision:2};
  // The real original starting town is used. Temporarily omit encounter
  // actors to model a campsite where the player has cleared nearby threats.
  // No mocked terrain, roof, canWalk or schedule functions.
  const mark=D.npcs.find(n=>n.id==='mark');check(mark,'real Mark');
  world=new BBTKCore.World(D,s);world.wild=[];world.tick=()=>{};
  await D.world.around(mark.x,mark.y,mark.z);
  const room=D.serviceRooms.rooms.find(r=>r.kind==='shop'&&r.always&&r.pos[0]===mark.x&&r.pos[1]===mark.y&&r.pos[2]===mark.z);
  check(room,'source footprint for Pallet Mark');
  const inside=room.cells.map(([x,y])=>({x,y,z:mark.z})).find(q=>world.canWalk(q.x,q.y,q.z)&&!world.occupiedNpc(q.x,q.y,q.z)&&!world.manualSpecial(q.x,q.y,q.z));
  check(inside,'verified walkable room floor');
  Object.assign(world.player,inside);world.placePet();motion.clear();lightingSync();miniAt=0;renderMiniMap();check($('miniFloor').textContent==='20:00','exact schedule HUD');
  lightingClockStatus();check($('lightClockStatus').textContent.startsWith('20:00'),'exact lighting status');
  // Render ambient-only frame with the actual room mask. Sampling the
  // compositor instead of the final sprite pixel avoids art-dependent colors.
  draw();check(lightingBuffer&&lightingPreviousRoomKey,'room compositor enabled');
  function sample(q){const [sx,sy]=tileScreen(q.x,q.y,q.z),px=Math.floor((sx+16)*zoom*lightingBuffer.width/width),py=Math.floor((sy+16)*zoom*lightingBuffer.height/height);if(px<0||py<0||px>=lightingBuffer.width||py>=lightingBuffer.height)return null;return Array.from(lightingBuffer.getContext('2d').getImageData(px,py,1,1).data).slice(0,3);}
  lightingFrame=new BBTKLighting.Frame(width,height,zoom,world.player.z);lightingFinish();
  const lit=sample(inside),ambient=BBTKLighting.previewAmbient('50',world.player.z,world.gameClockMs(),true);
  check(lit&&lit.every(v=>v>=224),'actual service tile light buffer');
  let outside=null,unlit=null;
  const covers=(q,r)=>r?.runs.some(([x,y,n])=>y===q.y&&x<=q.x&&x+n>q.x);
  const mask=BBTKLivingWorld.roomRects(world,viewPlayer,zoom);
  for(let i=0;i<120;i++)check(BBTKLivingWorld.roomRects(world,{...viewPlayer},zoom)===mask,'stationary room query reuses exact result');
  const movedMask=BBTKLivingWorld.roomRects(world,{...viewPlayer,x:viewPlayer.x+.25},zoom);check(movedMask!==mask,'fractional camera invalidates exact projection');
  for(let dy=-7;dy<=7&&!outside;dy++)for(let dx=-7;dx<=7;dx++){const q={x:inside.x+dx,y:inside.y+dy,z:inside.z};if(!world.tileAt(q.x,q.y,q.z)||covers(q,mask))continue;const pixel=sample(q);if(pixel&&pixel.every(v=>Math.abs(v-ambient)<=1)){outside=q;unlit=pixel;break;}}
  check(outside,'same frame contains unchanged ambient outside room');
  check(await BBTKLivingWorld.prepareCamp(world),'indoor camp denied');
  const lightReport={inside,lit,outside,unlit,ambient,maskCount:D.serviceRooms.rooms.length,missing:D.serviceRooms.missing.length};
  // Find a real ground cell in the original map near Pallet. First load the
  // actual roof chunks once per candidate chunk; inspect actual collision.
  // This fixture relocates the player to a verified site for deterministic QA.
  const origin={...mark},candidates=[];
  for(let r=3;r<=28;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=origin.x+dx,y=origin.y+dy,z=7,t=world.tileAt(x,y,z);if(t?.walk&&!t.safe&&!t.solid&&!world.occupiedNpc(x,y,z)&&!world.manualSpecial(x,y,z))candidates.push({x,y,z});}
  let site=null,attempts=0;
  for(const q of candidates){if(++attempts>1800)break;Object.assign(world.player,q);world.placePet();const prepared=await BBTKLivingWorld.prepareTent(world);if(!prepared.reason&&prepared.position){site=q;break;}}
  check(site,'real original outdoor campsite');motion.clear();world.path=[];world.target=null;
  world.team[world.active].hp=77;world.cooldowns[0]=world.clock+12345;
  world.random=()=>{throw Error('camp consumed gameplay RNG');};
  const before=world.save();window.campQA={calendar:world.gameCalendar(),clock:world.clock,hp:77,cooldowns:JSON.stringify(world.cooldowns),coins:world.coins,captures:world.captures,day:world.gameCalendar().day,save:before};
  return {lightReport,site,attempts};
 });
 await p.screenshot({path:'test-results/camp-real-site-before.png'});
 await p.evaluate(()=>{openFieldCommands();qaPads=[{id:'Xbox Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array(17).fill(0)}];});
 await p.waitForFunction(()=>padState.index===0&&!padState.blocked);
 const neutral=async()=>{await p.evaluate(()=>{qaPads[0].buttons.fill(0);window.releaseAt=performance.now();});await p.waitForFunction(()=>padState.last>releaseAt&&!padState.blocked&&!padState.previous.some(Boolean));};
 const press=async i=>{await neutral();await p.evaluate(i=>qaPads[0].buttons[i]=1,i);await p.waitForFunction(i=>padState.previous[i]||padState.blocked,i);await neutral();};
 await p.evaluate(()=>$('fieldCampButton').focus());await press(0);await p.waitForFunction(()=>$('campDialog').open&&!$('campOptions').firstElementChild.disabled);
 const art=await p.evaluate(()=>{const a=D.campArt,v=campVisual;if(a.serverId!==7617||a.clientId!==265||!v||!BBTKLivingWorld.validTent(world,v)||!campArtImage.complete||campArtImage.naturalWidth!==64)throw Error('source art and placement');const original=ctx.drawImage;let rendered=0;try{ctx.drawImage=function(im,...args){if(im===campArtImage)rendered++;return original.call(this,im,...args);};draw();}finally{ctx.drawImage=original;}if(!rendered)throw Error('source tent not drawn in world');return {serverId:a.serverId,clientId:a.clientId,pixelSha256:a.pixelSha256,pos:[v.x,v.y,v.z],rendered};});
 await p.screenshot({path:'test-results/camp-real-site-dialog.png'});
 await p.waitForFunction(()=>document.activeElement.dataset.campRest==='2');await press(13);await press(15);
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.campRest),'morning');
 await press(0);await p.waitForFunction(()=>$('campDialog').open===false);
 const after=await p.evaluate(()=>{const a=campQA,s=world.save(),n=world.gameCalendar();if(n===a.calendar||campVisual||n.day!==a.day+1||n.minute!==480||world.clock!==a.clock||world.team[world.active].hp!==a.hp||JSON.stringify(world.cooldowns)!==a.cooldowns||world.coins!==a.coins||world.captures!==a.captures||s.version!==1)throw Error('Calendar-only camp invariant failed');if(!world.npcAvailable(world.npcs.find(n=>n.id==='oak')))throw Error('NPC not open at 08:00');return {day:n.day,minute:n.minute,clock:world.clock,hp:world.team[world.active].hp};});
 await p.screenshot({path:'test-results/camp-real-site-after.png'});
 await p.evaluate(()=>openCamp());await p.waitForFunction(()=>$('campDialog').open&&!$('campOptions').firstElementChild.disabled);await press(1);assert(!await p.evaluate(()=>$('campDialog').open||campVisual));
 // Restore from the persisted actual campsite save.
 await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true');
 assert(await p.evaluate(()=>world.story.gameClockDay===2&&world.story.gameClockPhaseMs===((480-BBTKLighting.referenceConfig.initialMinute+1440)%1440)*2500));
 assert.deepEqual(errors,[]);
 fs.writeFileSync('test-results/living-world-real-site.json',JSON.stringify({setup,after,art,controller:true,terrainMocked:false,encounterActorsOmitted:true,physicalController:false},null,2));
 console.log('PASS real source indoor/outdoor light buffer samples, actual original campsite, controller rest/back and save reload '+JSON.stringify({setup,after,art}));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
