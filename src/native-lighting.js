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
 // Keep the saved historical reference-clock phase, one game day per
 // 60 simulation minutes, and the native DAT light colors. Dawn/dusk and
 // strength are owner-facing offline design, not claimed original server constants.
 const referenceConfig=Object.freeze({stepMs:10000,minutesPerStep:4,day:250,night:40,sunrise:300,sunriseEnd:420,sunset:1050,sunsetEnd:1170,initialMinute:867,color:215,periodMs:3600000,realDayMs:7200000});
 const c=referenceConfig,clamp01=n=>Math.min(1,Math.max(0,n)),smooth=t=>{t=clamp01(t);return t*t*(3-2*t);};
 function skyAtMinute(minute){
  const m=((minute%1440)+1440)%1440;
  if(m<c.sunrise||m>=c.sunsetEnd)return {level:c.night,phase:'night'};
  if(m<c.sunriseEnd)return {level:c.night+(c.day-c.night)*smooth((m-c.sunrise)/(c.sunriseEnd-c.sunrise)),phase:'sunrise'};
  if(m<c.sunset)return {level:c.day,phase:'day'};
  return {level:c.day-(c.day-c.night)*smooth((m-c.sunset)/(c.sunsetEnd-c.sunset)),phase:'sunset'};
 }
 // HUD remains a stable, immutable 4-minute display sample; ambient is
 // continuous in simulation time and quantized only to the final RGB byte.
 const phaseTime=ms=>Number.isFinite(ms)&&ms>=0?ms%c.periodMs:0;
 const referenceSamples=Object.freeze(Array.from({length:c.periodMs/c.stepMs},(_,i)=>{
  const minute=(c.initialMinute+i*c.minutesPerStep)%1440,sky=skyAtMinute(minute);
  return Object.freeze({minute,level:Math.round(sky.level),phase:sky.phase,color:c.color});
 }));
 function referenceClock(ms){return referenceSamples[Math.floor(phaseTime(ms)/c.stepMs)];}
 function ambientAtClock(ms){return skyAtMinute(c.initialMinute+phaseTime(ms)*1440/c.periodMs).level;}
 function lightingInfluence(mode){if(mode==='reference'||mode==='100')return 1;const n=Number(mode);return [25,50,75].includes(n)?n/100:.5;}
 // The old UI defaulted to reference/100%, even though HTML selected 50%.
 // Version this preference independently of save schema1. Existing partial
 // influence and disabled choices survive; unversioned reference resets once.
 function preferences(pref){
  const valid=['25','50','75','reference'].includes(pref?.ambient);
  const ambient=valid&&(pref.ambient!=='reference'||pref.revision===2)?pref.ambient:'50';
  return {enabled:pref?.enabled!==false,ambient,revision:2};
 }
 function previewAmbient(mode,floor,ms,enabled){
  if(!enabled)return Math.round(255*.64); // Flash-only compatibility.
  const ambient=floor>=8?Math.round(255*.64):ambientAtClock(ms);
  return Math.round(255-(255-ambient)*lightingInfluence(mode));
 }
 const api={lookup,item,outfit,magic,projectile,rgb,profile,falloff,effectVisible,Frame,sameScene,bufferSize,referenceConfig,referenceClock,ambientAtClock,skyAtMinute,lightingInfluence,preferences,previewAmbient};
 root.BBTKLighting=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
