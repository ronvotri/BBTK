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
   if(this.keys.has(key))return false;
   const distance=(cx-this.width/2)**2+(cy-this.height/2)**2;
   const entry={key,cx,cy,r,profile:p,distance,kind};
   if(this.sources.length>=this.max){
    let worst=0;for(let i=1;i<this.sources.length;i++)if(this.sources[i].distance>this.sources[worst].distance)worst=i;
    if(this.sources[worst].distance<=distance)return false;
    this.keys.delete(this.sources[worst].key);this.sources[worst]=entry;
   }else this.sources.push(entry);
   this.keys.add(key);return true;
  }
 }
 function bufferSize(width,height){
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)return [0,0];
  const factor=Math.min(.5,512/Math.max(width,height));
  return [Math.max(1,Math.round(width*factor)),Math.max(1,Math.round(height*factor))];
 }
 const api={lookup,item,outfit,magic,projectile,rgb,profile,falloff,Frame,bufferSize};
 root.BBTKLighting=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
