/* Original DAT light metadata and OTClient-compatible local light profiles.
 * Reference: edubart/otclient, MIT, notice in vendor/otclient/LICENSE.
 * Scene preview is opt-in; the original server world clock remains unresolved. */
(function(root){
 'use strict';
 function integer(v){if(typeof v==='number')return Number.isSafeInteger(v)&&v>=0?v:null;if(typeof v==='string'&&/^\d+$/.test(v)){const n=Number(v);return Number.isSafeInteger(n)?n:null;}return null;}
 function lookup(data,category,datId){
  const id=integer(datId);if(id===null||id===0)return null;
  const rows=data?.nativeLighting?.categories?.[category];
  return rows&&Object.hasOwn(rows,id)?rows[id]:null;
 }
 function item(data,artKey){
  if(typeof artKey!=='string')return null;
  const direct=artKey.match(/^0:(\d+):\d+:\d+$/);
  if(direct)return lookup(data,'items',direct[1]);
  const overlay=artKey.match(/^native:(\d+)$/);
  // native: keys in the content renderer are server item IDs, not DAT IDs.
  return overlay?lookup(data,'items',data?.content?.images?.[overlay[1]]?.clientId):null;
 }
 function outfit(data,look){return lookup(data,'outfits',look);}
 function magic(data,id){const n=integer(id);return n===null?null:lookup(data,'magicEffects',n+1);}
 function projectile(data,id){const n=integer(id);return n===null?null:lookup(data,'distanceProjectiles',n+1);}
 function rgb(code){
  if(!Number.isInteger(code)||code<=0||code>=216)return [0,0,0];
  return [Math.floor(code/36)*51,Math.floor(code/6)%6*51,code%6*51];
 }
 function profile(raw){
  if(!Array.isArray(raw)||raw.length!==2)return null;
  const [level,color]=raw;
  // Keep unexpected wide values in metadata, but do not guess custom-client
  // truncation. Zero or black palette entries cannot produce a visible light.
  if(!Number.isInteger(level)||level<1||level>255||!Number.isInteger(color)||color<1||color>215)return null;
  const intensity=Math.min(level,8),brightness=.5+intensity/16;
  return {radiusTiles:intensity,brightness,rgb:rgb(color)};
 }
 function falloff(normalizedRadius){
  if(!Number.isFinite(normalizedRadius)||normalizedRadius<0)return 0;
  const t=Math.max(0,Math.min(1,(1-normalizedRadius)/.9));
  return t*t;
 }
 // Sprite destination matches the actual bottom-right tile anchor. Keep a
 // one-output-pixel guard for fractional transforms; retain offscreen art if
 // its light reaches the viewport. Invalid bounds fail open.
 function effectVisible(width,height,zoom,x,y,w,h,dx=0,dy=0,raw=null){
  if(![width,height,zoom,x,y,w,h,dx,dy].every(Number.isFinite)||width<=0||height<=0||zoom<=0||w<=0||h<=0)return true;
  const right=(x+32-dx)*zoom,bottom=(y+32-dy)*zoom,left=right-w*zoom,top=bottom-h*zoom;
  if(right>=-1&&bottom>=-1&&left<=width+1&&top<=height+1)return true;
  const p=profile(raw);if(!p)return false;
  const cx=(x+16)*zoom,cy=(y+16)*zoom,r=p.radiusTiles*32*zoom;
  return cx+r>0&&cy+r>0&&cx-r<width&&cy-r<height;
 }
 // Source collection is rebuilt each draw, in canvas-pixel coordinates.
 class Frame{
  constructor(width,height,zoom,floor,max=128){
   this.width=width;this.height=height;this.zoom=zoom;this.floor=floor;
   this.max=Math.max(1,Math.min(128,Math.trunc(max)||128));this.sources=[];this.keys=new Set();
  }
  add(raw,x,y,z,kind){
   if(z!==this.floor||![x,y,this.width,this.height,this.zoom].every(Number.isFinite)||this.zoom<=0)return false;
   const p=profile(raw);if(!p)return false;
   const cx=(x+16)*this.zoom,cy=(y+16)*this.zoom,r=p.radiusTiles*32*this.zoom;
   if(cx+r<=0||cy+r<=0||cx-r>=this.width||cy-r>=this.height)return false;
   const key=[Math.round(cx),Math.round(cy),p.radiusTiles,p.rgb.join(',')].join(':');
   const distance=(cx-this.width/2)**2+(cy-this.height/2)**2;
   const entry={key,cx,cy,r,profile:p,distance,kind};
   // Flash is a player action, not an optional decorative source. Promote
   // coincident light without drawing it twice, keeping Flash's exact center.
   if(this.keys.has(key)){
    if(kind!=='flash')return false;
    const i=this.sources.findIndex(s=>s.key===key);
    if(i<0||this.sources[i].kind==='flash')return false;
    this.sources[i]=entry;return true;
   }
   if(this.sources.length>=this.max){
    // Keep nearest ordinary sources, but never evict visible Flash for them.
    let worst=-1;
    for(let i=0;i<this.sources.length;i++)if(this.sources[i].kind!=='flash'&&(worst<0||this.sources[i].distance>this.sources[worst].distance))worst=i;
    if(worst<0||(kind!=='flash'&&this.sources[worst].distance<=distance))return false;
    this.keys.delete(this.sources[worst].key);this.sources[worst]=entry;
   }else this.sources.push(entry);
   this.keys.add(key);return true;
  }
 }
 // Exact equality of completed light scenes. Do not use rounded dedup keys
 // alone: fractional camera/actor movement must invalidate the cached buffer.
 function sameScene(a,b,ambientA,ambientB){
  if(!a||!b||ambientA!==ambientB||a.width!==b.width||a.height!==b.height||
   a.zoom!==b.zoom||a.floor!==b.floor||a.sources.length!==b.sources.length)return false;
  for(let i=0;i<a.sources.length;i++){
   const x=a.sources[i],y=b.sources[i];
   if(x.key!==y.key||x.cx!==y.cx||x.cy!==y.cy||x.r!==y.r||
    x.kind!==y.kind||x.profile.brightness!==y.profile.brightness)return false;
  }
  return true;
 }
 function bufferSize(width,height){
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)return [0,0];
  const factor=Math.min(.5,512/Math.max(width,height));
  return [Math.max(1,Math.round(width*factor)),Math.max(1,Math.round(height*factor))];
 }
 // Optional historical OpenTibia reference, NOT verified original BBTK settings.
 // Source: opentibia/server @ 33a81ef95a9b407533e0a7ce48aff12204b4f3b1,
 // game.h:55,674-677; game.cpp:69-77,5057-5110. Independent offline adapter.
 const referenceConfig=Object.freeze({stepMs:10000,minutesPerStep:4,day:250,night:40,sunrise:430,sunset:1305,color:215,periodMs:3600000});
 // A full cycle repeats from the documented initial daytime midpoint.
 // Precompute at most 360 small immutable samples; no catch-up loops or timers.
 const referenceSamples=(()=>{
  const c=referenceConfig,out=[];let minute=c.sunrise+Math.floor((c.sunset-c.sunrise)/2),level=c.day,phase='day';
  for(let i=0;i<c.periodMs/c.stepMs;i++){
   out.push(Object.freeze({minute,level,phase,color:c.color}));
   minute=(minute+c.minutesPerStep)%1440;
   if(Math.abs(minute-c.sunrise)<2*c.minutesPerStep)phase='sunrise';
   else if(Math.abs(minute-c.sunset)<2*c.minutesPerStep)phase='sunset';
   const delta=Math.floor((c.day-c.night)/30);
   if(phase==='sunrise')level=Math.min(c.day,level+delta);
   else if(phase==='sunset')level=Math.max(c.night,level-delta);
   if(level===c.day)phase='day';
   else if(level===c.night)phase='night';
  }
  return Object.freeze(out);
 })();
 function referenceClock(ms){
  const time=Number.isFinite(ms)&&ms>=0?ms:0;
  return referenceSamples[Math.floor((time%referenceConfig.periodMs)/referenceConfig.stepMs)];
 }
 function previewAmbient(mode,floor,ms,enabled){
  if(!enabled)return Math.round(255*.64);
  if(mode==='reference')return floor>=8?Math.round(255*.64):referenceClock(ms).level;
  const pct=Number(mode);return Math.round(255*([25,50,75].includes(pct)?pct:50)/100);
 }
 const api={lookup,item,outfit,magic,projectile,rgb,profile,falloff,effectVisible,Frame,sameScene,bufferSize,referenceConfig,referenceClock,previewAmbient};
 root.BBTKLighting=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
