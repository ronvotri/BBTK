'use strict';
const zlib=require('node:zlib');
// Derive original floor material/footprint from exact source tile rows.
// Mark's 1220 and Heather's 1221/1218 are NOT generally flagged safe.
// Never expand into other ground materials or unbounded exterior space.
function pack(source){
 const cache=new Map(),key=(x,y,z)=>[x,y,z].join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 function tile(x,y,z){if(x<0||y<0||z<0||z>15)return null;const k=key(Math.floor(x/32),Math.floor(y/32),z);if(!cache.has(k)){const r=source.chunks[k]?JSON.parse(zlib.gunzipSync(Buffer.from(source.chunks[k],'base64'))):[],m=new Map();for(let i=0;i<r.length;i+=2)m.set(r[i],r[i+1]);cache.set(k,m);}const i=cache.get(k).get((y%32)*32+x%32);return i===undefined?null:source.palette[i];}
 const anchors=[],marks=new Map();
 for(const n of source.npcs){if(n.name==='Mark'){const k=key(n.x,n.y,0);if(!marks.has(k))marks.set(k,[]);marks.get(k).push(n);}else if(n.script==='heal.lua'||/^Nurse\b/i.test(n.name))anchors.push({...n,kind:'heal',always:true});else if(n.script==='buy pkm.lua')anchors.push({...n,kind:'shop',always:false});}
 for(const list of marks.values()){list.sort((a,b)=>b.z-a.z);const base=list[0];anchors.push({...base,kind:'shop',always:true});for(const n of list.slice(1))anchors.push({...n,kind:'shop',always:false});
  if(!list.some(n=>n.z===base.z-1)&&base.z>0)anchors.push({...base,id:'upper-'+base.id,z:base.z-1,kind:'shop',always:false,upper:true});
 }
 const rooms=[],missing=[];
 for(const n of anchors){const pos=[n.x,n.y,n.z],seed=tile(...pos);
  if(!seed?.[0]?.length){missing.push({id:n.id,pos,reason:'missing floor seed'});continue;}
  const ground=seed[0][0],safe=!!(seed[1]&2),roofed=!!tile(n.x,n.y,n.z-1),knownShop=n.kind==='shop'&&/^(0:1220:|0:1221:|0:1218:)/.test(ground);
  // Clinic tile1214 is a safe-zone material. Allow interior roof holes and
  // underground recovery rooms; other material needs roof or safe enclosure.
  const knownClinic=n.kind==='heal'&&safe&&ground.startsWith('0:1214:');
  const accept=(x,y)=>{const t=tile(x,y,n.z);return !!t&&t[0][0]===ground&&(!safe||!!(t[1]&2))&&(knownShop||knownClinic||n.z>=8||roofed&&!!tile(x,y,n.z-1));};
  if(!accept(n.x,n.y)){missing.push({id:n.id,pos,ground,reason:'unverified enclosed service floor'});continue;}
  const cells=[[n.x,n.y]],seen=new Set([key(n.x,n.y,n.z)]);let truncated=false;
  for(let i=0;i<cells.length;i++){const [x,y]=cells[i];for(const [dx,dy]of dirs){const xx=x+dx,yy=y+dy,k=key(xx,yy,n.z);if(seen.has(k)||!accept(xx,yy))continue;if(Math.max(Math.abs(xx-n.x),Math.abs(yy-n.y))>14||cells.length>=360){truncated=true;continue;}seen.add(k);cells.push([xx,yy]);}}
  if(truncated||cells.length<3){missing.push({id:n.id,pos,ground,reason:truncated?'unbounded floor material':'too few verified room cells',cells:cells.length});continue;}
  rooms.push({id:n.id,kind:n.kind,always:n.always,pos,ground,cells});
 }
 return {schema:1,rooms,missing,scope:'Source floor-material footprint; conservative mask, not complete wall/roof classification.'};
}
module.exports={pack};
