'use strict';
// Use the packaged game, real traversal commands and actual keyboard/touch/
// controller input. No map edit or relaxation of travel/combat restrictions.
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{window.qaPads=[];Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.qaPads});});
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open,null,{timeout:90000});
 // Find an actual water/underwater pair in the unchanged approved world.
 const sites=await p.evaluate(async()=>{
  const w=world,pack=D.world.pack,c=D.content;
  function terrain(index){const [arts,flags]=pack.palette[index];if(flags&4)return [];
   const clients=arts.map(k=>k.startsWith('native:')?c.images[k.split(':')[1]]?.clientId:k.startsWith('0:')?Number(k.split(':')[1]):undefined).filter(Number.isFinite);
   const ground=clients.filter(id=>c.itemTraits?.[id]?.ground),k=c.paletteTerrain[ground.at(-1)??clients[0]]||[];
   return k.includes('water')&&clients.some(id=>c.bridgeClients?.includes(id))?k.filter(t=>t!=='water'&&t!=='fishingWater'):k;
  }
  const water=new Set(),deep=new Set();for(let i=0;i<pack.palette.length;i++){const t=terrain(i);if(t.includes('water'))water.add(i);if(t.includes('underwater'))deep.add(i);}
  let sea=null;
  for(const [key,value] of Object.entries(pack.chunks)){
   const [cx,cy,z]=key.split(',').map(Number);if(z<=7)continue;
   const upper=[cx,cy,z-1].join(',');if(!pack.chunks[upper])continue;
   const below=await BBTKWorld.unzip(value);if(!below.some((v,i)=>i%2===1&&deep.has(v)))continue;
   const above=await BBTKWorld.unzip(pack.chunks[upper]),cells=new Map();for(let i=0;i<above.length;i+=2)cells.set(above[i],above[i+1]);
   for(let i=0;i<below.length;i+=2){const index=below[i];if(!deep.has(below[i+1])||!water.has(cells.get(index)))continue;
    const x=cx*32+index%32,y=cy*32+Math.floor(index/32);
    if(D.sourceRules?.tiles?.[[x,y,z].join(',')]===0||D.sourceRules?.tiles?.[[x,y,z-1].join(',')]===0)continue;
    sea={x,y,z:z-1};break;
   }if(sea)break;
  }
  if(!sea)throw Error('No real source water/underwater pair');
  await D.world.around(...D.start);
  let land=null;for(let y=D.start[1]+3;y<D.start[1]+22&&!land;y++)for(let x=D.start[0]-12;x<D.start[0]+12;x++){const z=D.start[2],t=w._landTile(x,y,z);if(t?.walk&&!t.solid&&!t.sourceBlocked&&!w.occupiedNpc(x,y,z)&&!w.terrainAt(x,y,z).some(v=>['water','underwater','air'].includes(v))&&!w._landTile(x,y,z-1)&&!w.manualSpecial(x,y,z)){land={x,y,z};break;}}
  if(!land)throw Error('No real outdoor flight column');
  return {land,sea};
 });
 const state=()=>p.evaluate(()=>({mode:world.travelState()?.mode||null,underwater:!!world.storyState().underwater,position:[world.player.x,world.player.y,world.player.z],summoned:world.summoned,member:world.team[world.active].key,hp:world.team[world.active].hp,travel:JSON.stringify(world.storyState().travel),paused,open:$('worldMap').open}));
 const ready=()=>p.waitForFunction(()=>$('worldMap').open&&!$('mapStatus').dataset.loading&&$('fullMap').dataset.viewFloor===$('mapFloor').value,null,{timeout:90000});
 const same=(before,after)=>{const {open,paused,...x}=after;const {open:oldOpen,paused:oldPause,...y}=before;a.deepEqual(x,y,'Map must preserve mount, altitude, member and position');};
 const cases=[];
 for(const [mode,form] of [['fly','dragonite'],['surf','lapras'],['ride','venusaur'],['bike','pikachu'],['dive','lapras']]){
  await p.evaluate(async({mode,form,sites})=>{
   closeOwnedWindows();closeMobileMenu();
   const spot=['surf','dive'].includes(mode)?sites.sea:sites.land;
   await D.world.around(spot.x,spot.y,spot.z);
   world=new BBTKCore.World(D);world.wild=[];world.npcs=[];world.tick=()=>{};world.storyState().storage[60008]=-1;world.storyState().storage[60004]=-1;
   Object.assign(world.player,spot);Object.assign(world.team[0],{key:form,hp:100,level:100});world.active=0;world.summoned=true;world.placePet();
   if(mode==='bike'){world.addItem(805,1);if(!world.toggleBike())throw Error('Bike setup failed');}
   else if(!world.beginTravel(mode==='dive'?'surf':mode))throw Error(mode+' '+world.events.at(-1));
   if(mode==='fly'){if(!await world.changeAltitude(-1))throw Error('Actual flight ascent failed');}
   if(mode==='dive'){world.storyState().storage[50013]=4;if(!await world.dive(1))throw Error('Actual Dive failed '+JSON.stringify(spot)+' '+world.events.at(-1));}
   motion.clear();keys.clear();syncOverlayPause();renderUI();draw();
  },{mode,form,sites});
  const before=await state();a.equal(before.mode,mode==='dive'?null:mode);a.equal(before.underwater,mode==='dive');a.equal(before.paused,false);
  const verify=async input=>{await ready();const open=await state();a.equal(open.paused,true);same(before,open);
   a.equal(await p.locator('#mapFloor').inputValue(),String(mode==='dive'?before.position[2]:7));
   await p.locator('#closeMap').tap();await p.waitForFunction(()=>!$('worldMap').open&&!paused);same(before,await state());cases.push({mode,input,floor:mode==='dive'?before.position[2]:7});};
  // The configured M key must not fall into the combat/mounted early return.
  await p.keyboard.press('m');await verify('keyboard M');
  // Touch layouts use the real minimap button and pointer hit testing.
  if(mode==='ride')await p.setViewportSize({width:390,height:844});
  else if(mode==='bike')await p.setViewportSize({width:720,height:720});
  else await p.setViewportSize({width:844,height:390});
  await p.locator('#miniMapButton').tap();await verify('touch');
  await p.evaluate(()=>{if(!qaPads.length)qaPads=[{index:0,id:'Xbox Wireless Controller',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];qaPads[0].buttons.forEach(b=>{b.pressed=false;b.value=0;});});
  // A closed DOM dialog is not sufficient: wait until the gamepad poll has
  // observed the modal transition and re-armed on a neutral controller.
  // Otherwise a press can race the intentional release-to-rearm guard.
  const padSnapshot=()=>p.evaluate(()=>({dialog:padState.dialog?.id||null,openDialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),paused,focus:padState.focus,hidden:document.hidden,blocked:padState.blocked,index:padState.index,sameWorld:padState.world===world,previous:padState.previous,mapBinding:padBindings().map,mapButton:qaPads[0].buttons[padBindings().map],mode:world.travelState()?.mode||null,underwater:!!world.storyState().underwater}));
  let armed;
  try{
   await p.waitForFunction(()=>padState.index===0&&padState.world===world&&padState.focus&&!document.hidden&&!paused&&!padState.dialog&&!padState.blocked&&padState.previous.length>0&&!padState.previous.some(Boolean)&&!document.querySelector('dialog[open]'),null,{timeout:15000});
   armed=await padSnapshot();
   await p.evaluate(()=>{const i=padBindings().map;qaPads[0].buttons[i]={pressed:true,value:1};});
   await p.waitForFunction(()=>$('worldMap').open,null,{timeout:15000});
  }catch(error){console.error('TRAVEL_MAP_CONTROLLER_FAILURE',JSON.stringify({mode,armed,after:await padSnapshot()}));throw error;}
  await p.evaluate(()=>qaPads[0].buttons.forEach(b=>{b.pressed=false;b.value=0;}));await verify('controller');
 }
 a.equal(cases.length,15);a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/travel-map-access-browser.json',JSON.stringify({cases,sites,physicalDevice:false},null,2));
 console.log('PASS mounted map via M, touch and controller; actual fly ascent, surf, ride, bike and Dive; exact travel state preserved '+JSON.stringify({cases,sites}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
