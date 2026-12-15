const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:640,height:480}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{globalThis.qaPads=[{index:0,id:'Synthetic Android pad',mapping:'',connected:true,axes:[0,0,-1,0,0,-1],buttons:Array.from({length:17},()=>({value:0,pressed:false}))}];Object.defineProperty(navigator,'getGamepads',{value:()=>qaPads,configurable:true});});
 await p.goto(process.env.BBTK_TEST_URL||pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 await p.evaluate(()=>{closeOwnedWindows();openControls('pad');});
 await p.waitForFunction(()=>!padState.blocked&&padState.index===0);
 for(const id of ['padDeviceInfo','padRecorder','padWatchStart','gamepadProfile','bbtkNativePadDialog'])assert.equal(await p.locator('#'+id).count(),0,'Removed diagnostic UI: '+id);
 assert.equal(await p.locator('#gamepadEnabled').count(),1);assert.equal(await p.locator('#gamepadFamily').count(),1);assert.equal(await p.locator('#gamepadDeadzone').count(),1);assert.equal(await p.locator('[data-pad-button]').count(),16);
 const result=await p.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg);},cycle=scope=>{const list=padButtons(scope);check(list.length>0,'empty menu');padMenuFocus(list[0]);const seen=new Set([document.activeElement]);for(let i=0;i<list.length;i++){padMenuDirection(scope,0,1);seen.add(document.activeElement);}check(list.every(n=>seen.has(n)),'Unreachable control '+list.filter(n=>!seen.has(n)).map(n=>n.id||n.outerHTML.slice(0,80)));return list.length;};
  const editor=cycle(keybindDialog),before=JSON.stringify(world.storyState().gamepad||null);
  const binding=keybindDialog.querySelector('[data-pad-binding=skill0]');padMenuFocus(binding);padMenuDirection(keybindDialog,1,0);check(document.activeElement.dataset.padBinding==='skill0','Rebuilt select lost focus');
  const family=$('gamepadFamily');padMenuFocus(family);padMenuDirection(keybindDialog,1,0);check(document.activeElement.id==='gamepadFamily','Family rebuild lost focus');
  check(JSON.stringify(world.storyState().gamepad||null)===before,'Draft must not save itself');
  closeKeybinds();openMenu('settings');const scope=$('sidePanel'),settings=cycle(scope);const retired=$('settingsRetiredDiagnostics'),legacy=$('gameplayPerformance');check(retired?.hidden&&retired.inert&&legacy&&retired.contains(legacy),'Advanced diagnostics must stay retired');check(!padButtons(scope).some(el=>retired.contains(el)),'Retired diagnostic controls reachable');const details=$('settingsLightInfo'),summary=details?.querySelector('summary');check(details&&summary&&padButtons(scope).includes(summary),'Visible details missing');details.open=false;padMenuFocus(summary);check(document.activeElement===summary,'Details focus inaccessible');padMenuActivate(document.activeElement);check(details.open,'Details inaccessible');cycle(scope);
  const extra=document.createElement('textarea');extra.id='testPadText';scope.querySelector('[data-panel=settings]').append(extra);const text=cycle(scope);check(padButtons(scope).includes(extra),'Textarea inaccessible');extra.remove();
  return{editor,settings,text,focusRetained:true,diagnosticsRemoved:true};
 });
 assert(result.editor>16&&result.settings>4);assert.deepEqual(errors,[]);console.log('PASS controller editor without raw diagnostics, all visible settings/editor controls reachable, visible details/textareas, retired diagnostics excluded, rebuilt select focus and unsaved drafts',JSON.stringify(result));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
