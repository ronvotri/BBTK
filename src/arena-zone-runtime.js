/* Explicit reviewed Arena geometry for isolated practice sessions.
   Merely entering a rectangle never starts a match or grants PvP permission.
   Definitions/room receipts are runtime-only, never restored from a save. */
(function(root){
 'use strict';
 const indexes=new WeakMap(),receipts=new WeakMap(),sandboxes=new WeakMap();
 const key=(x,y,z)=>[x,y,z].join(','),slug=k=>typeof k==='string'&&/^bbtk\.zone\.[a-z0-9][a-z0-9-]{0,47}$/.test(k);
 const point=p=>p&&[p.x,p.y,p.z].every((n,i)=>Number.isInteger(n)&&n>=0&&n<=(i===2?15:65535));
 const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
 const verified=(data,sha)=>!!(data?.world?.pack?.studioWorld&&root.BBTKMapImport?.isVerified(data.mapImport,sha));
 const inside=(r,p)=>point(p)&&r.floors.includes(p.z)&&p.x>=r.rect[0]&&p.x<=r.rect[2]&&p.y>=r.rect[1]&&p.y<=r.rect[3];
 function installReviewedArenaZones(data,rows,worldSha256){
  if(!verified(data,worldSha256)||!Array.isArray(rows)||rows.length>512)throw Error('Verified Studio world and bounded Arena definitions required');
  const byKey=new Map(),byFloor=Array.from({length:16},()=>[]);let total=0;
  for(const row of rows){
   if(!row||Object.keys(row).sort().join(',')!=='floors,key,rect'||!slug(row.key)||byKey.has(row.key)
    ||!Array.isArray(row.rect)||row.rect.length!==4||!row.rect.every(n=>Number.isInteger(n)&&n>=0&&n<=65535)
    ||!Array.isArray(row.floors)||!row.floors.length||!row.floors.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=15&&(!i||n>row.floors[i-1])))
    throw Error('Invalid Arena definition');
   const [x1,y1,x2,y2]=row.rect,cells=(x2-x1+1)*(y2-y1+1)*row.floors.length;
   if(x1>x2||y1>y2||cells>65536||(total+=cells)>262144)throw Error('Arena cell budget exceeded');
   const entry=Object.freeze({key:row.key,rect:Object.freeze(row.rect.slice()),floors:Object.freeze(row.floors.slice())});
   for(const z of row.floors){
    if(byFloor[z].some(r=>x1<=r.rect[2]&&x2>=r.rect[0]&&y1<=r.rect[3]&&y2>=r.rect[1]))throw Error('Conflicting Arena definitions on same floor');
    byFloor[z].push(entry);
   }
   byKey.set(entry.key,entry);
  }
  indexes.set(data,{worldSha256,byKey,byFloor});return byKey.size;
 }
 function arenaAt(data,x,y,z){
  const index=indexes.get(data),p={x,y,z};
  if(!index||!point(p)||!verified(data,index.worldSha256))return null;
  return index.byFloor[z].find(r=>inside(r,p))?.key||null;
 }
 async function preparePracticeRoom(w,roomKey){
  const data=w.data,index=indexes.get(data),room=index?.byKey.get(roomKey),origin={x:w.player.x,y:w.player.y,z:w.player.z},map=data.world;
  if(!room||!verified(data,index.worldSha256)||!inside(room,origin)||w._practice||w.travelState()||w.travelling||w.gymBattle)return null;
  const [x1,y1,x2,y2]=room.rect,z=origin.z,area=(x2-x1+1)*(y2-y1+1);
  // Per-session bound; a larger reviewed room is not silently clipped.
  if(area>4096||typeof map.load!=='function')return null;
  try{
   for(let cy=y1>>5;cy<=y2>>5;cy++)for(let cx=x1>>5;cx<=x2>>5;cx++)await map.load(key(cx,cy,z));
   if(indexes.get(data)!==index||!verified(data,index.worldSha256)||!same(w.player,origin)||w._practice||w.travelState()||w.travelling||w.gymBattle)return null;
   const valid=new Set();
   for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
    const k=key(x,y,z),tile=w._landTile?.(x,y,z)||w.tileAt(x,y,z),terrain=w.terrainAt?.(x,y,z)||[];
    if(!tile?.walk||tile.solid||tile.sourceBlocked||tile.safe||tile.air||!w.canWalk(x,y,z)||w.occupiedNpc(x,y,z)
       ||map.pack.transitions?.[k]||data.fieldActions?.stairs?.[k]||w.manualSpecial?.(x,y,z)
       ||terrain.some(t=>['water','underwater','air','rope'].includes(t)))continue;
    valid.add(k);
   }
   const start=key(origin.x,origin.y,z);if(!valid.has(start))return null;
   const allowed=new Set([start]),queue=[[origin.x,origin.y]];let opponent=false;
   for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i],d=Math.max(Math.abs(x-origin.x),Math.abs(y-origin.y));
    if(d>=2&&d<=5)opponent=true;
    for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
     const nx=x+dx,ny=y+dy,k=key(nx,ny,z);
     if(valid.has(k)&&!allowed.has(k)){allowed.add(k);queue.push([nx,ny]);}
    }
   }
   if(!opponent)return null;
   const receipt=Object.freeze({roomKey,entry:Object.freeze([origin.x,origin.y,z]),walkableCells:allowed.size});
   receipts.set(receipt,{w,data,index,origin,allowed});return receipt;
  }catch{return null;}
 }
 function bindPractice(w,p,receipt){
  const r=receipts.get(receipt);
  if(!r||r.w!==w||w===p||indexes.get(r.data)!==r.index||!verified(r.data,r.index.worldSha256)
    ||!same(w.player,r.origin)||!same(p.player,r.origin)||p.data.world!==r.data.world||p._practice?.original!==w
    ||p._practice.questBoss||sandboxes.has(p))return false;
  receipts.delete(receipt);sandboxes.set(p,r.allowed);return true;
 }
 function allowsTile(p,x,y,z){const allowed=sandboxes.get(p);return allowed?point({x,y,z})&&allowed.has(key(x,y,z)):undefined;}
 const api=Object.freeze({installReviewedArenaZones,arenaAt,preparePracticeRoom,bindPractice,allowsTile});
 root.BBTKArenaZones=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
