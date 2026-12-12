/* Included only after explicit local quest package admission. */
(function(root){
 'use strict';
 const settings=BBTK_QUEST_TEST_SETTINGS;
 const key='bbtk-quest-test-v1-'+settings.payloadSha256;
 const route='/quest-test/'+settings.payloadSha256+'/';
 function guard(){
  if(location.protocol!=='http:'||location.hostname!=='127.0.0.1'||location.pathname!==route+'index.html'
     ||root.BBTK_NATIVE_CONTAINER||root.BBTKNativeHost||root.BBTKNativeDesktop||navigator.serviceWorker?.controller)
   throw Error('Quest Test requires its dedicated localhost server and an uncontrolled browser page');
  // Fail before constructing a World if the dedicated storage key cannot
  // be written; never silently fall back to the stable save.
  const probe=key+'-storage-probe';
  localStorage.setItem(probe,'1');localStorage.removeItem(probe);
 }
 function verifyData(data){
  guard();
  if(data.mapImport?.worldSha256!==settings.worldSha256||!root.BBTKMapImport.isVerified(data.mapImport,settings.worldSha256))
   throw Error('Quest Test map verification failed');
 }
 function createWorld(data,saved){
  verifyData(data);
  const w=new root.BBTKCore.World(data,saved);
  try{root.BBTKCustomQuestWorld.attach(w,settings.runtime,settings.worldSha256);}
  catch(error){
   const loading=document.getElementById('loading');
   if(loading)loading.textContent='Quest Test: '+error.message;
   throw error;
  }
  return w;
 }
 function noUpdate(){
  const label=document.getElementById('updateStatus');
  if(label)label.textContent='Quest Test riêng · không kết nối cập nhật.';
  return Promise.resolve(false);
 }
 function installUI(){
  root.BBTKCustomQuestUI.install();
  document.title='BBTK — QUEST TEST (LOCAL ONLY)';
  document.body.dataset.questTest=settings.payloadSha256;
  const note=document.createElement('div');note.id='questTestNotice';note.textContent='QUEST TEST · Save riêng · Không phát hành';
  note.style.cssText='position:fixed;left:8px;bottom:8px;z-index:1900;pointer-events:none;padding:3px 8px;border-radius:5px;background:#352919;color:#ffe3ab;font:bold 11px sans-serif';
  document.body.append(note);
  const stop=()=>{
   for(const id of ['updateButton','loadButton','characterImport','saveFile']){
    const n=document.getElementById(id);if(n)n.disabled=true;
   }
   noUpdate();
  };
  stop();
  // Character dialog is created by asynchronous ordinary app startup.
  const observer=new MutationObserver(()=>{if(document.body.dataset.ready==='true'&&document.getElementById('characterImport')){stop();observer.disconnect();}});
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-ready']});
 }
 root.BBTKQuestTest=Object.freeze({storageKey:key,guard,verifyData,createWorld,noUpdate,installUI});
})(globalThis);
