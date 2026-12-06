const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:640,height:480}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{globalThis.qaPads=[{index:0,id:'Synthetic Android pad',mapping:'',connected:true,axes:[0,0,-1,0,0,-1],buttons:Array.from({length:17},()=>({value:0,pressed:false}))}];Object.defineProperty(navigator,'getGamepads',{value:()=>qaPads,configurable:true});});
 await p.goto(process.env.BBTK_TEST_URL||pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const before=await p.evaluate(()=>JSON.stringify(world.storyState().gamepad||null));
 await p.evaluate(()=>openControls('pad'));await p.waitForSelector('#padRecorderStart');await p.selectOption('#gamepadProfile','android6');
 await p.click('#padRecorderStart');await p.waitForTimeout(100);
 await p.evaluate(()=>{qaPads[0].buttons[6]={value:.3,pressed:false};});await p.waitForTimeout(100);await p.evaluate(()=>{qaPads[0].buttons[0]={value:1,pressed:true};});await p.keyboard.press('KeyA');await p.waitForTimeout(100);
 await p.evaluate(()=>{qaPads[0].buttons[0]={value:0,pressed:false};qaPads[0].buttons[6]={value:0,pressed:false};padRecorder.until=performance.now()+50;});
 await p.waitForFunction(()=>!padRecorder.on);
 const r=JSON.parse(await p.inputValue('#padRecorderResult'));
 assert.equal(r.format,'bbtk-pad-record-2');assert(r.samples.length>=3);assert(r.samples.some(s=>s.d?.some(x=>x.b?.[6]===.3)));assert(r.samples.some(s=>s.d?.some(x=>x.b?.[0]===1)));const live=await p.textContent('#padDeviceInfo');assert(r.keys.some(k=>k.code==='KeyA'));assert.equal(r.samples[0].pads[0].axes.length,6);assert(live.includes('Nút gốc đang giữ'));
 assert(!await p.locator('#padRecorderCopy').isDisabled());
 assert.equal(await p.inputValue('#gamepadProfile'),'android6','Draft survives recording');
 assert.equal(await p.evaluate(()=>JSON.stringify(world.storyState().gamepad||null)),before,'Recorder does not touch the save');
 assert.deepEqual(errors,[]);console.log('PASS pad raw-input recorder: samples, key events, copy, draft and save untouched (synthetic pad; no hardware claim).');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
