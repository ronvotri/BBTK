/* Candidate audio UI and actual Web Audio host. Opt-in to a checked pack
 * only; no save mutation, remote media, or gameplay RNG.
 */
(function(){
 'use strict';
 const pack=BBTK_AUDIO_PACK,musicPack=typeof NATIVE_MUSIC_PACK!=='undefined'?NATIVE_MUSIC_PACK:null;
 if(!pack||!Object.keys(pack.assets).length)return;
 const prefKey='bbtk-audio-settings-v1';
 let stored={};try{stored=JSON.parse(localStorage.getItem(prefKey)||'{}');}catch{}
 const restored=BBTKAudio.restorePreferences(stored);
 const mixer=new BBTKAudio.Mixer({...pack.assets,...(musicPack?.assets||{})},{settings:restored.settings});
 function storePreferences(){try{localStorage.setItem(prefKey,JSON.stringify({...mixer.settings,revision:BBTKAudio.preferenceRevision}));}catch{}}
 if(restored.migrated)storePreferences();
 const director=new BBTKAudioEvents.Director(mixer,pack.routes,pack.cryByDex),shinyEntrance=new BBTKAudioEvents.ShinyEntrance();
 let preview=null,observedContext=null,ambientJob=null,lastWorld=null,lastEvent='',received=0,ambientWanted=null,musicPreview=null,musicJob=null;const musicGate=new BBTKMusicScenes.Gate(),gestureAttempts=new WeakMap();let activationAttempts=0,lastSignalAt=-Infinity,loopSignalSince=null;
 const labels={master:'Âm lượng tổng',music:musicPack?'Nhạc nền':'Nhạc nền (chưa có bản nhạc)',ambience:'Môi trường',combat:'Bước chân và chiến đấu',creature:'Tiếng sinh vật',ui:'Giao diện và Pokéball'};
 const settings=document.querySelector('[data-panel="settings"]');
 if(!settings)return;
 const panel=document.createElement('section');panel.id='audioPilotPanel';panel.style.cssText='margin-top:12px;display:grid;gap:8px;max-width:100%';
 panel.innerHTML='<button type="button" id="audioToggle"></button><button type="button" id="audioUnlock">Khôi phục âm thanh</button><p id="audioPilotStatus" class="muted" aria-live="polite"></p><div id="audioVolumeControls" style="display:grid;gap:6px"></div><div id="audioQaControls" hidden><label for="audioSample">Nghe thử hiệu ứng</label><select id="audioSample"><option value="step">Bước chân</option><option value="cast.fire">Kỹ năng lửa</option><option value="cast.generic">Kỹ năng chung</option><option value="cast.electric">Điện</option><option value="cast.water">Nước</option><option value="cast.ice">Băng</option><option value="cast.slash">Chém</option><option value="cast.heal">Hồi máu</option><option value="hit">Va chạm</option><option value="shiny.appear">Shiny lấp lánh</option><option value="travel.fly">Bay</option><option value="travel.surf">Lướt nước</option><option value="travel.dive">Lặn</option><option value="summon">Tiếng Pokémon đang chọn</option><option value="capture.success">Bắt thành công</option><option value="ui">Giao diện</option></select><button type="button" id="audioPlaySample">Nghe thử</button><label for="audioAmbientPreview">Nghe thử môi trường</label><select id="audioAmbientPreview"><option value="birds">Chim hót</option><option value="wind">Gió</option><option value="rain">Mưa</option><option value="river">Sông</option></select><button type="button" id="audioPlayAmbience">Nghe thử môi trường</button><button type="button" id="audioStopAmbience">Dừng nghe thử</button><p class="muted">Ngoài trời có thể nghe chim, gió hoặc mưa theo thời tiết. Tiếng sông hiện chỉ nghe thử. Điều chỉnh âm lượng môi trường tại đây.</p></div>';
 const audioFold=document.createElement('details');audioFold.id='settingsAudio';audioFold.className='settingsAudio';const audioHeading=document.createElement('summary');audioHeading.textContent='Âm thanh';audioFold.append(audioHeading,panel);settings.insertBefore(audioFold,settings.querySelector('#settingsSave'));
 const $a=id=>document.getElementById(id);
 const qaControls=$a('audioQaControls');
 // Explicit test-only URL; preview controls never occupy the ordinary settings UI.
 if(new URLSearchParams(location.search).get('bbtk-audio-qa')==='1'){qaControls.hidden=false;qaControls.style.cssText='display:grid;gap:8px';}
 if(musicPack){
  const info=document.createElement('p');info.id='audioMusicStatus';info.className='muted';info.textContent='Nhạc nền theo khu vực và thời gian';
  const label=document.createElement('label');label.htmlFor='audioMusicPreview';label.textContent='Nghe thử nhạc nền';
  const select=document.createElement('select');select.id='audioMusicPreview';
  for(const [id,title]of Object.entries(musicPack.titles)){const o=document.createElement('option');o.value=id;o.textContent=title;select.append(o);}
  const play=document.createElement('button'),stop=document.createElement('button');play.type=stop.type='button';play.id='audioPlayMusic';stop.id='audioStopMusic';play.textContent='Nghe thử nhạc';stop.textContent='Trở về nhạc khu vực';
  panel.append(info);qaControls.append(label,select,play,stop);
  play.addEventListener('click',async e=>{if(!await unlock(e)&&mixer.context?.state!=='running')return;syncAudioWorld();musicPreview=select.value;chooseMusic();});
  stop.addEventListener('click',()=>{musicPreview=null;musicGate.reset();chooseMusic();});
 }
 function sync(){
  $a('audioToggle').textContent=mixer.settings.enabled?'Tắt âm thanh':'Bật âm thanh';
  $a('audioToggle').setAttribute('aria-pressed',String(mixer.settings.enabled));
  $a('audioUnlock').disabled=!mixer.settings.enabled;
  const running=mixer.context?.state==='running',now=performance.now(),signal=mixer.outputSignal();
  $a('audioUnlock').textContent=running?'Khôi phục âm thanh':'Bật âm thanh';
  if(!running||!mixer.settings.enabled||mixer.settings.master===0){lastSignalAt=-Infinity;loopSignalSince=null;}
  else if(signal.available&&signal.peak>.0003)lastSignalAt=now;
  if(running&&mixer.loops.size&&loopSignalSince===null)loopSignalSince=now;
  if(!mixer.loops.size)loopSignalSince=null;
  const status=!mixer.settings.enabled?'Âm thanh đang tắt':mixer.settings.master===0?'Âm lượng tổng đang ở 0%':!running?'Chạm hoặc nhấn Bật âm thanh để trình duyệt cho phép phát.':now-lastSignalAt<5000?'Game đang phát tín hiệu âm thanh. Nếu không nghe, kiểm tra tiếng của tab và thiết bị.':signal.available&&loopSignalSince!==null&&now-loopSignalSince>5000?'Chưa có tín hiệu âm thanh. Thử Khôi phục âm thanh.':mixer.lastError?'Không phát được âm thanh. Thử Khôi phục âm thanh.':'Âm thanh đã kết nối.';
  if($a('audioPilotStatus').textContent!==status)$a('audioPilotStatus').textContent=status;
 }
 function persist(){storePreferences();sync();}
 for(const [key,label]of Object.entries(labels)){
  const row=document.createElement('label'),text=document.createElement('span'),select=document.createElement('select');
  row.style.cssText='display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap';text.textContent=label;select.id='audioVolume-'+key;select.setAttribute('aria-label',label);
  for(let v=0;v<=100;v+=10){const o=document.createElement('option');o.value=String(v);o.textContent=v+'%';select.append(o);}
  select.value=String(Math.round(mixer.settings[key]*10)*10);
  select.addEventListener('change',()=>{mixer.setPreferences({[key]:Number(select.value)/100});persist();});row.append(text,select);$a('audioVolumeControls').append(row);
 }
 const captureSounds=[...(pack.routes['capture.success']||[]),...(pack.routes['capture.fail']||[])];
 function warmCapture(){mixer.preload(captureSounds).catch(()=>{});}
 function resumeScenes(){if(mixer.context?.state==='running'){warmCapture();chooseAmbience();chooseMusic();}sync();}
 function watchContext(){
  const ctx=mixer.context;
  if(!ctx||ctx===observedContext)return;
  observedContext=ctx;
  ctx.addEventListener?.('statechange',()=>{
   if(ctx!==mixer.context)return;
   if(ctx.state==='running'&&mixer.foreground&&!document.hidden&&mixer.settings.enabled){
    mixer.hasUnlocked=true;resumeScenes();
   }else sync();
  });
 }
 async function unlock(event){
  if(!event?.isTrusted||document.hidden||!mixer.settings.enabled)return false;
  // Touch/pen activation is granted on release, not necessarily pointerdown.
  // Capture release/click even if a map gesture cancels the synthetic click.
  if(event.type==='pointerdown'&&event.pointerType&&event.pointerType!=='mouse')return false;
  if(gestureAttempts.has(event))return gestureAttempts.get(event);
  if(!mixer.foreground)mixer.setForeground(true).catch(()=>{});
  if(mixer.context?.state==='running'){if(!mixer.hasUnlocked){mixer.hasUnlocked=true;resumeScenes();}return true;}
  activationAttempts++;
  const attempt=mixer.unlock().then(ok=>{if(ok)resumeScenes();else sync();return ok;});
  watchContext();gestureAttempts.set(event,attempt);
  // A different trusted release/click can retry even if a prior resume
  // remains unresolved. Only deduplicate handlers of the same event.
  return attempt;
 }
 function clearPreview(){preview=null;ambientWanted=null;musicPreview=null;musicGate.reset();}
 function syncAudioWorld(){if(lastWorld===world)return;lastWorld=world;director.reset(world);clearPreview();}
 function chooseAmbience(){
  if(document.hidden||!mixer.settings.enabled||mixer.context?.state!=='running'||ambientJob)return;
  syncAudioWorld();
  if(preview&&(!mobileMenuOpen||currentPanel!=='settings')){preview=null;ambientWanted=null;}
  const phase=world.gameCalendar().phase;
  const mix=preview?{scene:preview,gain:1}:BBTKAudioScenes.mix(world,phase),id=mix.scene?pack.ambience[mix.scene]:null;
  const voice=mixer.loops.get('ambience'),current=voice?.id||null;
  if(id===current&&(!id||voice.sceneGain===mix.gain))return;
  ambientWanted=id;
  ambientJob=mixer.setLoop('ambience',id,{gain:mix.gain}).catch(()=>false).finally(()=>{ambientJob=null;});
 }
 // No per-frame sound allocation. This low-frequency probe shares the
 // existing clock and never requests additional world chunks.
 function chooseMusic(){
  if(!musicPack||document.hidden||!mixer.settings.enabled||mixer.context?.state!=='running'||musicJob)return;
  syncAudioWorld();
  if(musicPreview&&(!mobileMenuOpen||currentPanel!=='settings')){musicPreview=null;musicGate.reset();}
  const service=$a('shopDialog')?.open?'shop':($a('pcDialog')?.open||$a('depotDialog')?.open)?'pc':null;
  const scene=BBTKMusicScenes.resolve(world,world.gameCalendar(),{service}),stable=musicGate.choose(world,scene,performance.now());
  const wanted=mixer.settings.music>0?(musicPreview||stable):null,id=wanted&&Object.hasOwn(musicPack.assets,wanted)?wanted:null;
  const current=mixer.loops.get('music')?.id||null;
  const info=$a('audioMusicStatus'),label=current?'Đang phát: '+musicPack.titles[current]:'Nhạc nền đang tắt / chuyển cảnh';
  if(info&&info.textContent!==label)info.textContent=label;
  if(current===id)return;
  musicJob=mixer.setLoop('music',id).catch(()=>false).finally(()=>{musicJob=null;});
 }
 const timer=setInterval(()=>{chooseAmbience();chooseMusic();if(audioFold.open&&mobileMenuOpen&&currentPanel==='settings')sync();},250);
 function receiveAudioEvent(name,context){
  if(document.hidden||!mixer.settings.enabled)return;
  syncAudioWorld();
  // A real game action ends a manual environment preview.
  if(preview){preview=null;ambientWanted=null;mixer.setLoop('ambience',null).catch(()=>{});}
  if(name==='capture.throw')warmCapture();
  lastEvent=name;received++;return director.event(name,context);
 }
 BBTKAudioEvents.install(BBTKCore.World.prototype,{activeWorld:()=>world,emit:receiveAudioEvent,onShinyRoll:(w,a)=>shinyEntrance.forget(w,a)});
 function observeShiny(w,actors){
  if(w!==world||document.hidden||paused||!mixer.settings.enabled||mixer.context?.state!=='running')return false;
  return shinyEntrance.observe(w,actors,a=>receiveAudioEvent('shiny.appear',{world:w,clock:w.clock,actor:{x:a.x,y:a.y,z:a.z}}));
 }
 function unlockFromDocument(e){if(!e.target?.closest?.('#audioUnlock'))unlock(e);}
 for(const type of ['pointerdown','pointerup','touchend','click'])document.addEventListener(type,unlockFromDocument,{capture:true,passive:true});
 document.addEventListener('keydown',unlockFromDocument,true);
 function pauseAudio(){clearPreview();mixer.setForeground(false).catch(()=>{});sync();}
 function restoreAudio(){if(document.hidden)return;mixer.setForeground(true).then(resumeScenes).catch(()=>sync());}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAudio();else restoreAudio();});
 window.addEventListener('pagehide',pauseAudio);
 window.addEventListener('pageshow',restoreAudio);
 window.addEventListener('focus',restoreAudio);
 window.addEventListener('bbtk-native-audio-lifecycle',e=>{if(e.detail?.foreground===true)restoreAudio();else if(e.detail?.foreground===false)pauseAudio();});
 $a('audioToggle').addEventListener('click',async e=>{
  const enabled=!mixer.settings.enabled;mixer.setPreferences({enabled});clearPreview();persist();
  if(enabled)await unlock(e);
 });
 $a('audioUnlock').addEventListener('click',async e=>{
  if(!e.isTrusted||document.hidden||!mixer.settings.enabled)return;
  if(mixer.context?.state!=='running'){await unlock(e);return;}
  clearPreview();lastSignalAt=-Infinity;loopSignalSince=null;activationAttempts++;
  const attempt=mixer.restartOutput();watchContext();if(await attempt)resumeScenes();else sync();
 });
 $a('audioPlaySample').addEventListener('click',async e=>{
  if(!await unlock(e)&&mixer.context?.state!=='running')return;
  const sample=$a('audioSample').value,id=sample==='summon'?pack.cryByDex?.[world.form()?.id]:pack.routes[sample]?.[0];
  if(id)await mixer.play(id,{gain:sample==='summon'?BBTKAudioEvents.cryGains.summon:1});
  else if(sample==='summon')$a('audioPilotStatus').textContent='Chưa có gói tiếng Pokémon cho loài này.';
 });
 $a('audioPlayAmbience').addEventListener('click',async e=>{
  if(!await unlock(e)&&mixer.context?.state!=='running')return;
  syncAudioWorld();preview=$a('audioAmbientPreview').value;
  chooseAmbience();
 });
 $a('audioStopAmbience').addEventListener('click',()=>{clearPreview();mixer.setLoop('ambience',null).catch(()=>{});});
 // Read-only counters for browser/device QA; never expose the save or audio bytes.
 globalThis.BBTKAudioPilot=Object.freeze({stats:()=>({...mixer.stats(),enabled:mixer.settings.enabled,context:mixer.context?.state||'not-started',foreground:mixer.foreground,unlocked:mixer.hasUnlocked,activationAttempts,received,lastEvent,ambient:mixer.loops.get('ambience')?.id||null,preview,music:mixer.loops.get('music')?.id||null,musicCount:Object.keys(musicPack?.assets||{}).length,musicPreview,assetCount:Object.keys(pack.assets).length,designCount:pack.designCount||0,cryCount:Object.keys(pack.cryByDex||{}).length}),preferences:()=>({...mixer.settings}),observeShiny,captureResult:(w,e,actor)=>{if(w!==world)return false;return receiveAudioEvent(e.success?'capture.success':'capture.fail',{world:w,clock:w.clock,actor:{x:actor.x,y:actor.y,z:actor.z}});}});
 sync();
})();
