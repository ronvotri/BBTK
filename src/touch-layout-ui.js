/* Native immersive mode supplies physical cutout insets in CSS pixels.
 * In portrait, measure the actual party cluster and dock only on layout
 * changes. The left HUD is a normal stack, not a set of fixed offsets. */
(function(){
 const root=document.documentElement,body=document.body;
 const stage=document.getElementById('stage'),ally=document.querySelector('.top .allyCluster'),map=document.getElementById('miniMapButton'),party=document.getElementById('partyButton'),dock=document.getElementById('dock');
 let nativeGeometry=null,queued=false;
 const set=(node,key,value)=>{
  if(value===null){if(node.style.getPropertyValue(key))node.style.removeProperty(key);}
  else if(node.style.getPropertyValue(key)!==value)node.style.setProperty(key,value);
 };
 function layout(){
  queued=false;
  if(!body.classList.contains('touch-portrait-v2')||!stage||!ally||!map||!dock)return;
  const box=stage.getBoundingClientRect(),g=nativeGeometry;
  // A genuine centered cutout need not push BOTH corner controls down.
  // Never bypass the conservative full-width inset for unknown geometry,
  // orientation transitions, zoomed viewports, or a corner intersecting it.
  const top=Number(g?.top),width=Number(g?.viewportWidth),rs=g?.topCutouts;
  const valid=top>0&&Math.abs(width-box.width)<=2&&Math.abs(box.left)<=1&&Math.abs(box.top)<=1&&
   Array.isArray(rs)&&rs.length>0&&rs.length<=8&&rs.every(r=>[r.left,r.right,r.top,r.bottom].every(Number.isFinite)&&r.left>=0&&r.right<=width+1&&r.right>r.left&&r.top>=0&&r.top<top&&r.bottom>r.top&&r.bottom<=top+2)&&Math.abs(Math.max(...rs.map(r=>r.bottom))-top)<=2;
  function corner(el,key){
   const r=el.getBoundingClientRect();
   const clear=valid&&rs.every(c=>r.right+3<=c.left||r.left-3>=c.right);
   set(body,key,clear?'max(3px,env(safe-area-inset-top,0px))':null);
  }
  corner(ally,'--portrait-corner-top-left');corner(map,'--portrait-corner-top-right');
  const a=ally.getBoundingClientRect(),d=dock.getBoundingClientRect(),b=party.getBoundingClientRect();
  const y=Math.max(0,Math.ceil(a.bottom-box.top+5)),limit=d.height>0?d.top-box.top-8:box.height-12;
  set(body,'--portrait-info-top',y+'px');
  set(body,'--portrait-info-height',Math.max(0,Math.floor(limit-y))+'px');
  set(body,'--portrait-party-top',Math.round(b.top)+'px');
  set(body,'--portrait-party-left',Math.round(b.right+6)+'px');
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(layout);}}
 function safeArea(raw){
  let data=raw;try{if(typeof data==='string')data=JSON.parse(data);}catch{return;}
  nativeGeometry=data;
  for(const edge of ['top','right','bottom','left']){
   const value=Number(data?.[edge]);set(root,'--native-safe-'+edge,(Number.isFinite(value)?Math.max(0,Math.min(256,value)):0)+'px');
  }
  schedule();
 }
 if(window.BBTK_NATIVE_CONTAINER==='android'){
  try{safeArea(window.BBTKNativeHost?.safeAreaInsets?.());}catch{}
  window.addEventListener('bbtk-native-safe-area',e=>safeArea(e.detail));
 }
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(schedule);
  for(const node of [stage,ally,map,dock])if(node)observer.observe(node);
 }
 if(typeof MutationObserver==='function')new MutationObserver(schedule).observe(body,{attributes:true,attributeFilter:['class']});
 window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);
 schedule();
})();
