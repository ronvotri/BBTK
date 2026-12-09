/* Native immersive mode supplies physical cutout insets in CSS pixels. */
(function(){
 const root=document.documentElement;
 function safeArea(raw){
  let data=raw;try{if(typeof data==='string')data=JSON.parse(data);}catch{return;}
  for(const edge of ['top','right','bottom','left']){
   const value=Number(data?.[edge]);root.style.setProperty('--native-safe-'+edge,(Number.isFinite(value)?Math.max(0,Math.min(256,value)):0)+'px');
  }
 }
 if(window.BBTK_NATIVE_CONTAINER==='android'){
  try{safeArea(window.BBTKNativeHost?.safeAreaInsets?.());}catch{}
  window.addEventListener('bbtk-native-safe-area',e=>safeArea(e.detail));
 }
})();
