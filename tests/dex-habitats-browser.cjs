'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const sample=await p.evaluate(async()=>{
  const s=D.spawns.find(p=>p.name==='pikachu'&&typeof p.sourceName==='string'&&world.sourceWildRange(p));if(!s)throw Error('No certified Pikachu spawn');
  const pos={x:s.x,y:s.y,z:s.z};await D.world.around(pos.x,pos.y,pos.z);paused=true;Object.assign(world.player,pos);world.placePet();world.storyState().exploredMap={};world._explorePosition=null;world.storyState().defeated={};world.storyState().counts={};world.storyState().dexCaptured={};
  if(world.dexHabitat('pikachu').kind!=='locked')throw Error('Unknown habitat revealed');
  world.storyState().defeated.pikachu=true;const hidden=world.dexHabitat('pikachu');if(hidden.explored!==0||hidden.sites.length)throw Error('Fog leak');
  world.revealMap();const h=world.dexHabitat('pikachu');if(!h.sites.some(p=>p.x===pos.x&&p.y===pos.y&&p.z===pos.z))throw Error('Actual source spawn not revealed');
  const rows=D.spawns.filter(p=>p.name==='pikachu'&&typeof p.sourceName==='string'&&p.sourceName.trim()&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&Number.isInteger(p.z)&&p.x>=0&&p.y>=0&&p.x<4096&&p.y<4096&&p.z>=0&&p.z<16);
  if(h.total!==new Set(rows.map(p=>[p.x,p.y,p.z].join(','))).size)throw Error('Source count mismatch');
  if(!h.sites.every(p=>world.isMapExplored(p.x,p.y,p.z)))throw Error('Unexplored site');const first=h.sites[0];openDex();$('dexSearch').value='25';$('dexSearch').dispatchEvent(new Event('input'));chooseDexEntry('pikachu');return {first,explored:h.explored,total:h.total,origin:pos,levels:h.levels,save:JSON.stringify(world.save())};
 });
 const section=p.locator('.dexHabitat');a.equal(await section.getAttribute('data-habitat'),'wild');a.match(await section.textContent(),new RegExp(sample.explored+'/'+sample.total));a(await section.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'portrait habitat fits');
 const button=section.locator('[data-habitat-point]').first();a.equal(await button.getAttribute('data-habitat-point'),[sample.first.x,sample.first.y,sample.first.z].join(','));
 await button.tap();a(await p.locator('#worldMap').isVisible());a.equal(await p.locator('#mapFloor').inputValue(),String(sample.first.z));await p.waitForFunction(()=>document.querySelector('#fullMap').dataset.viewFloor===document.querySelector('#mapFloor').value);
 await p.waitForFunction(()=>document.querySelector('#fullMap').dataset.habitatSpriteState==='ready'&&Number(document.querySelector('#fullMap').dataset.habitatMarkerCount)>0);
 a.match(await p.locator('#mapStatus').textContent(),/Nơi xuất hiện · Pikachu/);
 const spriteAudit=await p.evaluate(()=>{
  const c=$('fullMap'),g=c.getContext('2d'),overlay=mapHabitatOverlay,im=overlay.sprite,draws=[],arcs=[],orig=g.drawImage,arc=g.arc;
  // Observe actual draws without replacing any artwork or skipping drawing.
  g.drawImage=function(src,...args){if(src===im)draws.push(args);return orig.call(this,src,...args);};
  g.arc=function(...args){arcs.push(args);return arc.apply(this,args);};
  try{paintOverview();}finally{g.drawImage=orig;g.arc=arc;}
  const floor=Number($('mapFloor').value),pixels=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
  const opaque=Array.from({length:pixels.length/4},(_,i)=>pixels[i*4+3]).some(a=>a>0);
  const size=Math.max(12,Math.min(38,Math.round(10+mapScale*6))),scale=size/Math.max(im.width,im.height),w=Math.max(1,Math.round(im.width*scale)),h=Math.max(1,Math.round(im.height*scale));
  const expected=overlay.sites.filter(p=>p.z===floor).map(p=>[Math.round(mapOffsetX+(p.x+.5-mapBounds.x)*mapScale-w/2),Math.round(mapOffsetY+(p.y+.5-mapBounds.y)*mapScale-h),w,h]).filter(([x,y,w,h])=>x+w>0&&x<c.width&&y+h>0&&y<c.height);
  return {key:overlay.key,sourceKind:overlay.sourceKind,opaque,actual:draws.map(JSON.stringify).sort(),expected:expected.map(JSON.stringify).sort(),oldDot:arcs.some(a=>a[2]===6),count:Number(c.dataset.habitatMarkerCount)};
 });
 a.equal(spriteAudit.key,'pikachu');a(spriteAudit.opaque);a(['native-idle','legacy-idle','pmd-idle','normal-body'].includes(spriteAudit.sourceKind));a.deepEqual(spriteAudit.actual,spriteAudit.expected,'Standing sprites cover every on-screen explored spawn at its real tile');a.equal(spriteAudit.oldDot,false,'Habitat does not draw the old gold objective dot');a.equal(spriteAudit.count,spriteAudit.actual.length);a(spriteAudit.count>0);
 await p.locator('#mapZoomIn').tap();a.equal(await p.locator('#fullMap').getAttribute('data-habitat-sprite-state'),'ready');
 a(Number(await p.locator('#fullMap').getAttribute('data-habitat-marker-count'))>0);
 fs.mkdirSync('test-results',{recursive:true});await p.screenshot({path:'test-results/dex-habitat-standing-sprites.png'});

 const point=await p.evaluate(()=>({point:questMapPoint,player:{x:world.player.x,y:world.player.y,z:world.player.z},save:JSON.stringify(world.save())}));a.deepEqual(point.player,sample.origin);a.deepEqual([point.point.x,point.point.y,point.point.z],[sample.first.x,sample.first.y,sample.first.z]);a.equal(point.save,sample.save,'map guide did not move or change save');
 await p.locator('#closeMap').tap();a.equal(await p.locator('#fullMap').getAttribute('data-habitat-species'),null);a.equal(await p.evaluate(()=>mapHabitatOverlay),null);await p.evaluate(()=>{world.storyState().defeated.ditto=true;world.storyState().defeated.omanyte=true;openDex();$('dexSearch').value='132';$('dexSearch').dispatchEvent(new Event('input'));chooseDexEntry('ditto');});
 a.equal(await section.getAttribute('data-habitat'),'safari');a.equal(await section.locator('[data-habitat-point]').count(),0);
 await p.evaluate(()=>{$('dexSearch').value='138';$('dexSearch').dispatchEvent(new Event('input'));chooseDexEntry('omanyte');});
 a.equal(await section.getAttribute('data-habitat'),'fossil');a.equal(await section.locator('[data-habitat-point]').count(),0);
 a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/dex-habitats-browser.json',JSON.stringify({sample:{...sample,save:undefined},fog:true,actualMapPoint:true,standingSprite:{...spriteAudit,actual:undefined,expected:undefined},fixture:'temporary synthetic discovery and actual canonical spawn',physicalPhone:false},null,2));console.log('PASS real authored Pikachu sites, exploration privacy, exact map marker/no teleport and Safari/fossil routes');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
