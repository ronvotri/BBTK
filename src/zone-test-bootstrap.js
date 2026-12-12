/* Included only after explicit local zone package admission. */
(function(root){
 'use strict';
 const settings=BBTK_ZONE_TEST_SETTINGS;
 const key='bbtk-zone-test-v1-'+settings.payloadSha256;
 const route='/zone-test/'+settings.payloadSha256+'/';
 function guard(){
  if(location.protocol!=='http:'||location.hostname!=='127.0.0.1'||location.pathname!==route+'index.html'
     ||root.BBTK_NATIVE_CONTAINER||root.BBTKNativeHost||root.BBTKNativeDesktop||navigator.serviceWorker?.controller)
   throw Error('Zone Test requires its dedicated localhost server and an uncontrolled browser page');
  // Fail before constructing a World if the dedicated storage key cannot
  // be written; never silently fall back to the stable save.
  const probe=key+'-storage-probe';
  localStorage.setItem(probe,'1');localStorage.removeItem(probe);
 }
 function verifyData(data){
  guard();
  if(data.mapImport?.worldSha256!==settings.worldSha256||!root.BBTKMapImport.isVerified(data.mapImport,settings.worldSha256))
   throw Error('Zone Test map verification failed');
 }
 function createWorld(data,saved){
  verifyData(data);
  try{
   const runtime=settings.runtime,v2=['bbtk-zone-runtime-v2','bbtk-zone-runtime-v3'].includes(runtime?.schema);
   if((!v2&&runtime?.schema!=='bbtk-no-landing-runtime-v1')||runtime.activation!=='REVIEWED_CANDIDATE'||!Array.isArray(runtime.zones)||(v2&&!Array.isArray(runtime.arenas)))
    throw Error('Invalid admitted zone runtime');
   if(v2)root.BBTKArenaZones.installReviewedArenaZones(data,runtime.arenas,settings.worldSha256);
   root.BBTKZoneRuntime.installNoLandingZones(data,runtime.zones);
   return new root.BBTKCore.World(data,saved);
  }
  catch(error){
   const loading=document.getElementById('loading');
   if(loading)loading.textContent='Zone Test: '+error.message;
   throw error;
  }
 }
 function noUpdate(){
  const label=document.getElementById('updateStatus');
  if(label)label.textContent='Zone Test riêng · không kết nối cập nhật.';
  return Promise.resolve(false);
 }
 function installUI(){
  document.title='BBTK — ZONE TEST (LOCAL ONLY)';
  document.body.dataset.zoneTest=settings.payloadSha256;
  const note=document.createElement('div');note.id='zoneTestNotice';note.textContent='ZONE TEST · '+settings.runtime.zones.length+' vùng cấm đáp · '+(settings.runtime.arenas?.length||0)+' Arena · Save riêng';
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
 root.BBTKZoneTest=Object.freeze({storageKey:key,guard,verifyData,createWorld,noUpdate,installUI});
})(globalThis);
