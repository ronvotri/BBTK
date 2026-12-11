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
 a.match(await p.locator('#mapStatus').textContent(),/Nơi xuất hiện · Pikachu/);
 const point=await p.evaluate(()=>({point:questMapPoint,player:{x:world.player.x,y:world.player.y,z:world.player.z},save:JSON.stringify(world.save())}));a.deepEqual(point.player,sample.origin);a.deepEqual([point.point.x,point.point.y,point.point.z],[sample.first.x,sample.first.y,sample.first.z]);a.equal(point.save,sample.save,'map guide did not move or change save');
 await p.locator('#closeMap').tap();await p.evaluate(()=>{world.storyState().defeated.ditto=true;world.storyState().defeated.omanyte=true;openDex();$('dexSearch').value='132';$('dexSearch').dispatchEvent(new Event('input'));chooseDexEntry('ditto');});
 a.equal(await section.getAttribute('data-habitat'),'safari');a.equal(await section.locator('[data-habitat-point]').count(),0);
 await p.evaluate(()=>{$('dexSearch').value='138';$('dexSearch').dispatchEvent(new Event('input'));chooseDexEntry('omanyte');});
 a.equal(await section.getAttribute('data-habitat'),'fossil');a.equal(await section.locator('[data-habitat-point]').count(),0);
 a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/dex-habitats-browser.json',JSON.stringify({sample:{...sample,save:undefined},fog:true,actualMapPoint:true,fixture:'temporary synthetic discovery and actual canonical spawn',physicalPhone:false},null,2));console.log('PASS real authored Pikachu sites, exploration privacy, exact map marker/no teleport and Safari/fossil routes');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
