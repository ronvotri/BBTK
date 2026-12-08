const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const results=[];
 for(const platform of ['web','android','windows']){
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 if(platform!=='web')await p.addInitScript(platform=>{window.BBTK_NATIVE_CONTAINER=platform;const state={build:12,latestBuild:12,phase:'current',enabled:true,auto:true,ready:false};window.BBTKNativeHost={updateStatus:()=>JSON.stringify(state),update(){},isFullscreen:()=>true};window.BBTKNativeDesktop={status:async()=>state,check:async()=>state};},platform);
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true').catch(async e=>{console.error('Settings startup diagnostic',platform,errors,await p.locator('#loading').textContent().catch(()=>''));throw e;});
 for(const [width,height]of [[320,740],[390,844],[430,932],[360,360],[640,640],[844,390],[1280,720]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(80);
 const r=await p.evaluate(()=>{closeOwnedWindows();const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};const hero=$('allyHUD'),button=$('partyButton'),status=$('allyStatus');
 const original=status.style.cssText;if(innerHeight>innerWidth*1.4){status.style.fontSize='17px';status.style.lineHeight='1.5';}
 const forced={hero:rect(hero),button:rect(button)};status.style.cssText=original;
 const hud={hero:rect(hero),button:rect(button),stage:rect($('stage'))};openParty();const party=rect($('partyDialog'));closeParty();
 openMenu('settings');const panel=document.querySelector('[data-panel="settings"]'),head=$('closeMenu'),tabs=$('menuTabs');const first=rect(head),t=rect(tabs);
 panel.scrollTop=panel.scrollHeight;const last=rect(head),t2=rect(tabs);
 const auto=$('nativeAuto'),visible=id=>{const el=$(id);return !!el&&el.getClientRects().length>0&&getComputedStyle(el).display!=='none';};
 const res={forced,hud,party,head:first,headAfter:last,tabs:t,tabsAfter:t2,overflow:panel.scrollWidth>panel.clientWidth+1,groups:['settingsControls','settingsScreen','settingsLight','settingsSave','settingsAdvanced'].every(id=>visible(id)),key:padIsFocusable($('keybindButton')),pad:padIsFocusable($('gamepadBindButton')),save:padIsFocusable($('mobileSave')),duplicateSave:visible('saveButton')||visible('loadButton'),native:!!auto,nativeStatus:$('nativeUpdateStatus')?.textContent||'',nativeCheckbox:auto?.checked||false,duplicateUpdate:!!auto&&visible('updateButton'),helpClosed:!$('settingsHelp').open,helpVisible:visible('settingsHelp'),audioClosed:!$('settingsAudio')?.open};panel.scrollTop=0;return res;});
 assert(r.forced.button.y>=r.forced.hero.bottom+4,JSON.stringify(r.forced));assert(r.hud.button.y>=r.hud.hero.bottom+4,'party button overlaps portrait');
 assert(Math.abs(r.hud.button.x-r.hud.hero.x)<1,'party alignment');
 assert(r.party.y>=r.hud.hero.bottom&&r.party.right<=r.hud.stage.right+1&&r.party.bottom<=r.hud.stage.bottom+1,'party dialog out of stage '+JSON.stringify(r.party));
 assert.deepEqual(r.head,r.headAfter,'Close must stay visible during settings scroll');assert.deepEqual(r.tabs,r.tabsAfter,'Tabs must stay visible');
 assert(!r.overflow&&r.groups&&r.key&&r.pad&&r.save&&!r.duplicateSave&&r.helpClosed&&r.helpVisible&&r.audioClosed,JSON.stringify(r));
 if(platform!=='web')assert(r.native&&r.nativeCheckbox&&r.nativeStatus.includes('Build 12')&&!r.duplicateUpdate,JSON.stringify(r));
 if(width===390)await p.screenshot({path:'test-results/settings-layout-'+platform+'-portrait.png'});
 await p.evaluate(()=>closeMobileMenu());results.push({platform,width,height,passed:true});
 }
 assert.deepEqual(errors,[]);await p.close();
 }fs.writeFileSync('test-results/settings-layout-browser.json',JSON.stringify({results,physicalAndroid:false},null,2));console.log('PASS portrait/landscape/square settings groups, fixed tabs, HUD party separation under enlarged text, native update status and controller focus');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
