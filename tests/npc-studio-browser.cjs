const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BBTK_BROWSER});
 try{
 const p=await browser.newPage({hasTouch:true,viewport:{width:1280,height:800}});
 p.setDefaultTimeout(5500);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,140))});
 await p.addInitScript(()=>{window.qaPads=[];Object.defineProperty(navigator,'getGamepads',{value:()=>qaPads});});
 await p.goto(pathToFileURL(process.env.BBTK_NPC_ENTRY||'test-results/npc-studio/index.html').href);

 const start=async()=>{
  await p.waitForFunction(()=>document.querySelector('#nsArt')?.childElementCount&&typeof world!=='undefined');
  await p.waitForTimeout(950);
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  await p.click('#nsOpen');
 };
 await start();
 const id=await p.innerText('#nsId');
 const save=async()=>{await p.click('#nsForm .primary');await p.waitForFunction(()=>nsMsg.innerText.startsWith('Đã lưu'));};
 await save();
 await p.reload();await start();
 assert.equal(await p.innerText('#nsId'),id);
 await p.fill('#nsName','Iris Blue');await p.selectOption('#nsColor0','85');
 await p.locator('#nsFaces input').nth(1).setInputFiles('assets/app-icon.png');
 await p.waitForFunction(()=>document.getElementById('ns-happy').src.startsWith('data:image/png')&&document.getElementById('ns-happy').naturalWidth===232);
 await p.selectOption('#nsMood','happy');
 await p.check('#nsQuest');await p.check('#nsShop');await save();
 await p.evaluate(()=>ns.scrollTop=0);
 await p.screenshot({path:'test-results/npc-editor.png'});
 await p.click('#nsClone');assert.notEqual(await p.innerText('#nsId'),id);
 await p.click('#nsExit');
 await p.waitForTimeout(500);
 const point=await p.evaluate(()=>{
  const l=renderedNpcHits.find(h=>h.npc.studio).label,b=canvas.getBoundingClientRect();
  return [b.left+(l.x+l.w/2)*zoom*b.width/canvas.width,b.top+(l.y+l.h/2)*zoom*b.height/canvas.height];
 });
 for(const method of ['mouse','touch']){
  if(method==='mouse')await p.mouse.click(...point);else await p.touchscreen.tap(...point);
  await p.waitForSelector('#npcDialog[open]');
  assert.equal(await p.innerText('#npcName'),'Iris Blue');
  assert(await p.isVisible('#npcFace'));
  await p.click('#npcActions button');await p.waitForTimeout(250);
 }
 await p.evaluate(()=>{qaPads=[{index:0,id:'Xbox Wireless Controller',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];});
 await p.waitForFunction(()=>padState.family==='xbox'&&!padState.blocked);
 const press=async i=>{
  await p.evaluate(i=>qaPads[0].buttons[i]={pressed:true,value:1},i);
  await p.waitForTimeout(100);
  await p.evaluate(i=>qaPads[0].buttons[i]={pressed:false,value:0},i);
  await p.waitForTimeout(200);
 };
 await p.evaluate(([x,y])=>Object.assign(padState.cursor,{x,y}),point);
 await press(7);
 await p.waitForSelector('#npcDialog[open]');
 assert.equal(await p.innerText('#npcName'),'Iris Blue');
 await press(0);
 await p.waitForSelector('#npcDialog[open]',{state:'hidden'});
 assert.deepEqual(await p.evaluate(()=>{
  const n=world.npcs.find(n=>n.studio),s=n.studio;
  const open=m=>BBTKCore.World.prototype.npcAvailable.call({gameCalendar:()=>({minute:m})},{studio:{from:'22:00',to:'06:00'}});
  return [n.id,npcUniform(n,[])[0],s.quest,s.shop,open(1320),open(359),open(360),world.save().version,localStorage.getItem('pokebbtk-standalone-v001')];
 }),[id,85,true,true,true,true,false,1,null]);
 await p.click('#nsOpen');
 const download=p.waitForEvent('download');await p.click('#nsExport');
 const json=JSON.parse(require('node:fs').readFileSync(await (await download).path(),'utf8'));
 assert.equal(json.npcs[0].name,'Iris Blue');
 await p.setInputFiles('#nsImport',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...json,npcs:json.npcs.concat(json.npcs)}))});
 await p.waitForFunction(()=>nsMsg.innerText.includes('trùng'));
 await p.click('#nsExit');
 await p.setViewportSize({width:390,height:844});await p.tap('#nsOpen');
 assert(await p.evaluate(()=>ns.scrollWidth<=ns.clientWidth+1));
 await p.setViewportSize({width:844,height:390});
 assert(await p.evaluate(()=>ns.scrollWidth<=ns.clientWidth+1));
 await p.fill('#nsx','0');await p.fill('#nsy','0');await p.click('#nsForm .primary');
 await p.waitForFunction(()=>nsMsg.innerText.includes('chặn'));
 assert.deepEqual(errors,[]);
 console.log('PASS NPC Studio persistence, clone, colors, roles, overnight, mouse, touch, gamepad, save isolation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,450));process.exitCode=1});
