/* Spatially paged original world. Embedded gzip data; no game/network server. */
(function(root){
 'use strict';
 const mapImport=root.BBTKMapImport||(typeof module!=='undefined'?require('./map-import.js'):null);
 const key=(x,y,z)=>`${x},${y},${z}`,chunkKey=(x,y,z)=>key(Math.floor(x/32),Math.floor(y/32),z);
 // Preserve the surface/above-ground view. In caves render up to two
 // deeper source floors, furthest first, using the same projected tiles as
 // above ground. The current floor remains last and owns collision/targets.
 const visibleFloors=z=>{const bottom=z<=7?7:Math.min(15,z+2);return Array.from({length:bottom-z+1},(_,i)=>bottom-i);};
 async function unzip(encoded,expectedHash){
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  if(typeof DecompressionStream==='undefined')throw Error('Cần Chrome/Edge/Firefox/Safari mới để đọc map nén.');
  const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(expectedHash){
   const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('');
   if(actual!==expectedHash)throw Error('Imported world checksum mismatch');
  }
  return JSON.parse(new TextDecoder().decode(raw));
 }
 function installSourceVariants(data,variants){
  data._studioSourceVariants=variants;
  if(!data.content)return;
    for(const [name,v]of Object.entries(variants||{})){
     if(data.content?.monsterDefinitions?.[name])continue;
     const base=data.content?.monsterDefinitions?.[v.prototype];
     if(!base||!Array.isArray(v.levels)||v.levels.length!==2||!v.levels.every(Number.isInteger)||v.levels[0]<1||v.levels[1]>255||v.levels[1]<v.levels[0]||v.look?.type!==base.look?.type)throw Error('Invalid source level variant '+name);
     data.content.monsterDefinitions[name]={...base,name:v.name,source:v.source,look:{...base.look,legs:String(v.levels[0]),feet:String(v.levels[1])}};
    }
 }
 // Keep restored Eltie in Oak's upstairs room without blocking access to
 // the original stairs, computers, depot or another walkable cell.
 function oakUpperPlacement(data,npc){
  const pcs=(data.services?.pcs||[]).filter(p=>p.id.startsWith('oak-pc-')&&p.z===npc.z);
  if(!pcs.length)return null;
  const z=npc.z,dist=(x,y,p)=>Math.max(Math.abs(x-p.x),Math.abs(y-p.y)),near=(x,y)=>pcs.some(p=>dist(x,y,p)<=7);
  const portals={...data.world.pack.transitions};for(const [k,v]of Object.entries(data.fieldActions?.stairs||{}))if(v.destination)portals[k]=v.destination;
  const occupied=new Set(data.npcs.map(n=>key(n.x,n.y,n.z))),reserved=new Set(pcs.map(p=>key(p.x,p.y,p.z)));
  // The two original red depots and the verified approach remain free.
  for(const [x,y]of [[1022,1021],[1022,1023],[1023,1022]])reserved.add(key(x,y,z));
  const entrances=[];for(const [k,to]of Object.entries(portals)){
   const [x,y,floor]=k.split(',').map(Number);if(floor===z&&near(x,y))reserved.add(k);
   if(to[2]===z&&near(to[0],to[1])){const end=key(...to);reserved.add(end);if(floor===z+1&&near(x,y))entrances.push({x:to[0],y:to[1]});}
  }
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const pass=(x,y)=>near(x,y)&&!!data.tiles[key(x,y,z)]?.walk&&!occupied.has(key(x,y,z));
  const flood=(seed,blocked='')=>{
   const seen=new Map(),queue=[seed];if(!pass(seed.x,seed.y)||key(seed.x,seed.y,z)===blocked)return seen;
   seen.set(key(seed.x,seed.y,z),seed);
   for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy]of dirs){
    const x=p.x+dx,y=p.y+dy,k=key(x,y,z);
    if(seen.has(k)||k===blocked||!pass(x,y)||portals[k])continue;
    const next={x,y};seen.set(k,next);queue.push(next);
   }}return seen;
  };
  const rooms=entrances.map(seed=>({seed,cells:flood(seed)})).filter(r=>pcs.some(p=>dirs.some(([dx,dy])=>r.cells.has(key(p.x+dx,p.y+dy,z)))));
  const options=new Map();for(const {cells}of rooms)for(const [k,p]of cells){
   if(reserved.has(k)||data.tiles[k]?.solid||pcs.every(pc=>dist(p.x,p.y,pc)>5))continue;
   // Need a clear talk approach and preserve every previously reachable tile.
   if(dirs.filter(([dx,dy])=>cells.has(key(p.x+dx,p.y+dy,z))).length<2)continue;
   options.set(k,p);
  }
  const ordered=[...options.entries()].sort((a,b)=>dist(a[1].x,a[1].y,npc)-dist(b[1].x,b[1].y,npc)||a[1].y-b[1].y||a[1].x-b[1].x);
  for(const [k,p]of ordered)if(rooms.every(r=>!r.cells.has(k)||flood(r.seed,k).size===r.cells.size-1))return p;
  return null;
 }
 function canonicalNpcRoles(npcs,start){
  const roles={'Professor Oak':['oak','quest'],'Delia Ketchum':['delia','heal'],'Mark':['mark','shop']},selected=new Map();
  const score=n=>Math.abs(n.x-start[0])+Math.abs(n.y-start[1])+100*Math.abs(n.z-start[2]);
  for(const n of npcs)if(roles[n.name]&&(!selected.has(n.name)||score(n)<score(selected.get(n.name))))selected.set(n.name,n);
  return npcs.map(n=>{const role=roles[n.name];return role&&selected.get(n.name)===n?{...n,id:role[0],role:role[1]}:{...n};});
 }
 async function prepare(data,encoded,position){
  if(!data.world){
   const pack=await unzip(encoded,data.mapImport?.worldSha256),original=data.tiles,loaded=new Map(),loading=new Map(),size=32;
   if(data.mapImport)mapImport.validate(data.mapImport,pack,data.mapImport.worldSha256,data.mapImportProofs);
   mapImport.installWorld(data,pack);
   // Runtime-only counters: distinguish ready-region requests from actual decodes.
   const stats={regionRequests:0,readyRegions:0,chunkDecodes:0,sharedDecodes:0,chunkErrors:0};
   if(typeof STORY_RULES!=='undefined')pack.loot={...pack.loot,...STORY_RULES.loot};
   const load=async ck=>{
    if(loaded.has(ck))return loaded.get(ck);
    if(loading.has(ck)){stats.sharedDecodes++;return loading.get(ck);}
    if(!pack.chunks[ck])return null;
    stats.chunkDecodes++;
    const promise=unzip(pack.chunks[ck]).then(rows=>{const cells=new Map();for(let i=0;i<rows.length;i+=2)cells.set(rows[i],rows[i+1]);loaded.set(ck,cells);return cells;})
     .catch(error=>{stats.chunkErrors++;throw error;})
     .finally(()=>{loading.delete(ck);});
    loading.set(ck,promise);return promise;
   };
   let tileCache=new Map();
   function lookupTile(x,y,z,k=key(x,y,z)){
    const cells=loaded.get(chunkKey(x,y,z));if(!cells)return original[k];
    const index=cells.get((y%size)*size+x%size);if(index===undefined)return undefined;
    if(tileCache.has(k))return tileCache.get(k);
    const [art,flags]=pack.palette[index],tile={art,sourceBlocked:data.sourceRules?.tiles?.[k]===0,walk:data.sourceRules?.tiles?.[k]===0?false:!!(flags&1),safe:!!(flags&2),solid:!!(flags&4)};
    tileCache.set(k,tile);if(tileCache.size>18000)tileCache.clear();return tile;
   }
   const tileProxy=new Proxy(original,{get(target,k){
    if(typeof k!=='string'||!/^\d+,\d+,\d+$/.test(k))return target[k];
    const [x,y,z]=k.split(',').map(Number);return lookupTile(x,y,z,k);
   }});data.tiles=tileProxy;
   const offset=data.atlases.length;data.atlases.push(...pack.atlases);
   for(const [k,m]of Object.entries(pack.images))data.images[k]={...m,atlas:m.atlas+offset};
   data.npcs=canonicalNpcRoles(pack.npcs,data.start);
   if(pack.studioActors){
    if(!data.mapImport||!['studio-actors-v2','studio-world-v3'].includes(data.mapImport.policy))throw Error('Uncertified map-authored actors');
    installSourceVariants(data,pack.sourceVariants);
   }
   const catalog=new Set(data.species.map(s=>s.key));data.spawns=pack.spawns.filter(s=>catalog.has(s.name));
   data.originalQuests=pack.quests;data.originalScripts=pack.scripts;
   data.world={pack,loaded,load,loading,stats,tileAt(x,y,z){
    // Runtime hot path: coordinates are already numbers, so skip regex,
    // string splitting and conversion in the compatibility Proxy.
    return data.tiles===tileProxy&&Number.isInteger(x)&&x>=0&&Number.isInteger(y)&&y>=0&&Number.isInteger(z)&&z>=0?lookupTile(x,y,z):data.tiles[key(x,y,z)];
   },async around(x,y,z){
    stats.regionRequests++;
    const cx=Math.floor(x/size),cy=Math.floor(y/size),jobs=[];
    const floors=visibleFloors(z);
    // Existing decoded chunks and nonexistent chunks need no async load.
    // Still share an in-flight decode, and preserve all requested floors.
    for(const floor of floors)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const ck=key(cx+dx,cy+dy,floor);
     if(!loaded.has(ck)&&pack.chunks[ck])jobs.push(load(ck));
    }
    if(jobs.length)await Promise.all(jobs);else stats.readyRegions++;
    if(loaded.size>96)for(const ck of loaded.keys()){const [a,b,c]=ck.split(',').map(Number);if(!floors.includes(c)||Math.abs(a-cx)>1||Math.abs(b-cy)>1)loaded.delete(ck);if(loaded.size<=96)break;}
   },async travel(x,y,z){await this.around(x,y,z);return data.tiles[key(x,y,z)]?.walk;}};
  }
  const p=position&&Number.isInteger(position.x)&&Number.isInteger(position.y)&&Number.isInteger(position.z)?position:{x:data.start[0],y:data.start[1],z:data.start[2]};
  await data.world.around(p.x,p.y,p.z);
  if(typeof RESTORED_NPCS!=='undefined'&&!data._restoredNpcs){
   await data.world.around(data.start[0],data.start[1],data.start[2]);
   for(const npc of RESTORED_NPCS){if(data.npcs.some(n=>n.name===npc.name)||data.world.pack.npcAuthority?.includes(npc.name))continue;
    await data.world.around(npc.x,npc.y,npc.z);
    if(npc.id==='restored-eltie'&&npc.ownerFixedPlacement){const spot=oakUpperPlacement(data,npc);if(!spot)throw Error('Không tìm được vị trí Eltie trên lầu Oak có đường đi an toàn');data.npcs.push({...npc,...spot});continue;}
    let spot=null;for(let radius=0;radius<=4&&!spot;radius++)for(let dy=-radius;dy<=radius&&!spot;dy++)for(let dx=-radius;dx<=radius;dx++)if(data.tiles[key(npc.x+dx,npc.y+dy,npc.z)]?.walk&&!data.npcs.some(n=>n.x===npc.x+dx&&n.y===npc.y+dy&&n.z===npc.z)){spot={x:npc.x+dx,y:npc.y+dy};break;}if(spot)data.npcs.push({...npc,...spot});}
   data._restoredNpcs=true;
  }
  return data.world;
 }
 const W=root.BBTKCore.World,move=W.prototype.move;
 W.prototype.travelThrough=function(destination){
  if(this.travelling)return false;
  this.travelling=true;const p=this.player;
  this.data.world.travel(...destination).then(ok=>{if(ok&&this.canWalk(...destination)&&!this.occupiedNpc(...destination)){[p.x,p.y,p.z]=destination;this.path=[];this.cancelTarget();this.placePet();this.message('Đã chuyển sang tầng '+p.z+'.');}else this.message('Điểm đến của cầu thang chưa có lối đi.');}).catch(()=>this.message('Không đọc được điểm đến.')).finally(()=>{this.travelling=false;});return true;
 };
 W.prototype.move=function(dx,dy){
  if(this.travelling)return false;
  const transition=this.data.world?.pack.transitions[key(this.player.x+dx,this.player.y+dy,this.player.z)];
  if(transition&&!this.canWalk(this.player.x+dx,this.player.y+dy,this.player.z))return this.travelThrough(transition);
  const result=move.call(this,dx,dy);
  if(result&&this.data.world){
   const p=this.player;this.data.world.around(p.x,p.y,p.z).catch(()=>this.message('Không đọc được vùng map. Hãy tải lại game.'));
   const destination=this.data.world.pack.transitions[key(p.x,p.y,p.z)];
   if(destination&&!this.travelling)this.travelThrough(destination);
  }
  return result;
 };
 root.BBTKWorld={prepare,unzip,visibleFloors,installSourceVariants,canonicalNpcRoles};if(typeof module!=='undefined')module.exports=root.BBTKWorld;
})(typeof globalThis!=='undefined'?globalThis:this);
