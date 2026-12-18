const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BBTK_BROWSER});
 try{
 const p=await b.newPage(),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,140))});
 await p.goto(require('node:url').pathToFileURL(process.env.BBTK_NPC_ENTRY||'test-results/npc-studio/index.html').href);
 await p.waitForFunction(()=>typeof world!=='undefined'&&typeof openNpc==='function',null,{timeout:8000});
 await p.waitForTimeout(1000);
 assert.equal(await p.locator('#nsOpen').count(),0);
 if(process.argv[2]){
  const expected=JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8')).npcs;
  const actual=await p.evaluate(()=>world.npcs.filter(n=>n.studio).map(n=>n.studio));
  const byId=(a,b)=>a.id.localeCompare(b.id);
  assert.deepEqual(actual.sort(byId),expected.sort(byId));
  assert.deepEqual(errors,[]);
  console.log('PASS play-only NPC data',actual.length);
  return;
 }
 const result=await p.evaluate(()=>{
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  const n=world.npcs.find(n=>n.studio);
  return [n?.name,n&&openNpc(n.id),$('npcText').textContent,localStorage.getItem('pokebbtk-standalone-v001')];
 });
 assert.deepEqual(result,['Iris',true,'Xin chào 1',null]);
 assert.deepEqual(errors,[]);
 console.log('PASS play-only map dialogue');
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,320));process.exitCode=1});
