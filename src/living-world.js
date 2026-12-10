/* Shared world schedule, campsite eligibility and source-derived room light.
 * Never remove NPC records or rewrite map data; time skip is calendar-only.
 */
(function(root){
 'use strict';
 const OPEN=480,CLOSE=1200,dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y,z)=>[x,y,z].join(',');
 const always=n=>!!n&&(n.role==='heal'||n.script==='heal.lua'||/^Nurse\b/i.test(n.name||'')||n.name==='Mark'&&n.role!=='pokemonBuyer');
 const daytime=minute=>Number.isFinite(minute)&&minute>=OPEN&&minute<CLOSE;
 // Existing essential exits in active instances retain their original behavior.
 const instance=w=>!!(w._practice||w.gymBattle||w.story?.arena?.active||w.story?.arena?.pendingReturn||w.story?.digitalRealmOrigin||w.story?.safariOrigin);
 function available(w,n){return !!n&&(always(n)||instance(w)||daytime(w.gameCalendar().minute));}
 function restDuration(now,option,c){
  if(!now||!Number.isFinite(now.dayMs)||!c?.periodMs)return null;
  if([2,4,6].includes(option))return option*c.periodMs/24;
  if(option!=='morning')return null;
  const at=OPEN*c.periodMs/1440;return now.dayMs<at?at-now.dayMs:c.periodMs-now.dayMs+at;
 }
 function campReason(w){
  const p=w?.player,map=w?.data?.world;
  if(!p||!map?.pack?.chunks||!map.loaded||typeof map.tileAt!=='function')return 'Chưa có dữ liệu địa hình.';
  if(instance(w)||w.travelling||w.travelState?.()||w.story?.underwater||w.controlledWild)return 'Không thể dựng lều trong trận, khu thử thách hoặc khi đang di chuyển.';
  if(p.z!==7)return 'Chỉ dựng lều trên mặt đất ngoài trời.';
  const tile=w.tileAt(p.x,p.y,p.z),terrain=w.terrainAt?.(p.x,p.y,p.z)||[];
  if(!tile?.walk||tile.solid||tile.safe||terrain.some(t=>['water','air','underwater'].includes(t))||w.occupiedNpc(p.x,p.y,p.z)||w.manualSpecial?.(p.x,p.y,p.z))return 'Hãy tìm ô đất trống ngoài khu bảo hộ, không chắn lối đi.';
  const cx=Math.floor(p.x/32),cy=Math.floor(p.y/32);
  for(let z=0;z<7;z++){
   const k=key(cx,cy,z);if(!Object.hasOwn(map.pack.chunks,k))continue;
   if(!map.loaded.has(k))return 'Chưa kiểm tra xong mái che.';
   if(map.tileAt(p.x,p.y,z))return 'Không thể dựng lều trong nhà hoặc dưới mái che.';
  }
  if(!dirs.some(([dx,dy])=>w.canWalk(p.x+dx,p.y+dy,p.z)&&!w.occupiedNpc(p.x+dx,p.y+dy,p.z)&&!w.manualSpecial?.(p.x+dx,p.y+dy,p.z)))return 'Cần ít nhất một lối rời lều an toàn.';
  if(w.target||w.autoAttack||w.pendingCast||w.path?.length||w._timedMoves?.some(e=>e.companion)||w.petOrder||w.ropeArmed||w.blinkArmed||w.fieldOrder||w.otherOrder||w.player.hp<=0||w.summoned&&Object.values(w.team[w.active]?.statuses||{}).some(s=>s.remaining>0))return 'Kết thúc chiến đấu, lệnh đang chạy và trạng thái bất lợi trước.';
  for(const a of w.wild||[]){
   if(a.z!==p.z)continue;const d=w.distance(p,a);
   if(a.alive&&(d<=8&&(!a.peaceful||a.shinyKey)||d<=14&&a.attackAt)||d<=8&&w.isCatchable(a))return 'Có Pokémon nguy hiểm hoặc mục tiêu bắt gần lều.';
  }
  return '';
 }
 async function prepareCamp(w){
  const p={...w.player},map=w.data.world;if(p.z!==7||!map?.pack?.chunks)return campReason(w);
  // Roof checks are the only geometry that can be absent at an otherwise
  // valid ground position. Load only these explicit campsite chunks.
  const cx=Math.floor(p.x/32),cy=Math.floor(p.y/32),jobs=[];
  for(let z=0;z<7;z++){const k=key(cx,cy,z);if(Object.hasOwn(map.pack.chunks,k)&&!map.loaded.has(k))jobs.push(map.load(k));}
  try{await Promise.all(jobs);}catch{return 'Không đọc được mái che. Hãy thử lại.';}
  if(w.player.x!==p.x||w.player.y!==p.y||w.player.z!==p.z)return 'Vị trí đã thay đổi. Hãy dựng lều lại.';
  return campReason(w);
 }
 // Temporary 2x2 source tent: bottom-right anchor, like ordinary DAT art.
 // Never put a visual over the player, pet, wild actors, stairs, or a roof.
 function tentCell(w,x,y,z){
  const p=w.player,map=w.data.world,t=w.tileAt(x,y,z),terrain=w.terrainAt?.(x,y,z)||[];
  if(z!==7||!t?.walk||t.safe||t.solid||!w.canWalk(x,y,z,p)||w.occupiedNpc(x,y,z)||w.manualSpecial?.(x,y,z)||terrain.some(s=>['water','air','underwater'].includes(s)))return false;
  if(p.x===x&&p.y===y&&p.z===z||w.summoned&&w.pet?.x===x&&w.pet.y===y&&w.pet.z===z)return false;
  if((w.wild||[]).some(a=>a.x===x&&a.y===y&&a.z===z&&(a.alive||w.isCatchable(a))))return false;
  const cx=Math.floor(x/32),cy=Math.floor(y/32);
  for(let floor=0;floor<7;floor++){const k=key(cx,cy,floor);if(Object.hasOwn(map.pack.chunks,k)&&(!map.loaded.has(k)||map.tileAt(x,y,floor)))return false;}
  return true;
 }
 function validTent(w,q){
  if(!q||q.z!==w.player.z||w.distance(w.player,q)>4)return false;
  for(let dy=-1;dy<=0;dy++)for(let dx=-1;dx<=0;dx++)if(!tentCell(w,q.x+dx,q.y+dy,q.z))return false;
  return true;
 }
 function tentPlacement(w){
  if(campReason(w))return null;
  // Prefer the left/right of the trainer to keep the sprite visible under
  // the narrow landscape rest dialog. Deterministic; never gameplay RNG.
  const {x,y,z}=w.player,candidates=[];
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)if(Math.max(Math.abs(dx),Math.abs(dy))>=2)candidates.push({x:x+dx,y:y+dy,z,dx,dy});
  candidates.sort((a,b)=>Math.max(Math.abs(a.dx),Math.abs(a.dy))-Math.max(Math.abs(b.dx),Math.abs(b.dy))||Math.abs(a.dy)-Math.abs(b.dy)||a.dx-b.dx||a.dy-b.dy);
  for(const q of candidates)if(validTent(w,q))return {x:q.x,y:q.y,z:q.z};
  return null;
 }
 async function prepareTent(w){
  const denied=await prepareCamp(w);if(denied)return {reason:denied,position:null};
  const p={...w.player},map=w.data.world,jobs=[];
  // Load only relevant roof chunks for the footprint, once on explicit
  // rest request; no extra map decode in a render or combat tick.
  for(let cy=Math.floor((p.y-5)/32);cy<=Math.floor((p.y+4)/32);cy++)for(let cx=Math.floor((p.x-5)/32);cx<=Math.floor((p.x+4)/32);cx++)for(let z=0;z<7;z++){
   const k=key(cx,cy,z);if(Object.hasOwn(map.pack.chunks,k)&&!map.loaded.has(k))jobs.push(map.load(k));
  }
  try{await Promise.all(jobs);}catch{return {reason:'Không đọc được khu đất dựng lều.',position:null};}
  if(w.player.x!==p.x||w.player.y!==p.y||w.player.z!==p.z)return {reason:'Vị trí đã thay đổi.',position:null};
  const reason=campReason(w),position=reason?null:tentPlacement(w);
  return {reason:reason||(position?'':'Cần khoảng đất trống 2×2 gần bạn để dựng lều.'),position};
 }
 // Runs are compiled from bounded source-floor masks, never inferred from
 // general safe-zone flags at runtime. Cache by world data, floor, service state.
 const roomCache=new WeakMap(),roomViewCache=new WeakMap();
 function roomRects(w,view,zoom){
  const pack=w.data.serviceRooms;if(!pack?.rooms?.length||!view||!Number.isFinite(zoom))return null;
  const z=w.player.z,day=daytime(w.gameCalendar().minute)||instance(w),id=z+':'+Number(day);
  // A stationary camera reuses both lit and unlit query results; cache only
  // the last view per world, rather than accumulating positions during travel.
  const last=roomViewCache.get(w);if(last&&last.pack===pack&&last.id===id&&last.x===view.x&&last.y===view.y&&last.zoom===zoom)return last.value;
  let state=roomCache.get(pack);if(!state){state=new Map();roomCache.set(pack,state);}
  let rows=state.get(id);
  if(!rows){
   const byY=new Map(),art=new Map();for(const room of pack.rooms){if(room.pos[2]!==z||!room.always&&!day)continue;
    for(const [x,y]of room.cells){let xs=byY.get(y);if(!xs){xs=new Set();byY.set(y,xs);}xs.add(x);}
    for(const [x,y,k]of room.wallArt||[])art.set([x,y,k].join(':'),[x,y,k]);
   }
   rows=[];for(const [y,xs]of byY){const sorted=[...xs].sort((a,b)=>a-b);let start=null,last=null;for(const x of sorted){if(start===null){start=last=x;continue;}if(x===last+1){last=x;continue;}rows.push([start,y,last-start+1]);start=last=x;}if(start!==null)rows.push([start,y,last-start+1]);}rows={runs:rows,wallArt:[...art.values()]};state.set(id,rows);
  }
  // Avoid room-mask work when no room intersects the visible area. Clip the
  // list using the exact frame width/height at the call site, not map decodes.
  const radius=64,near=rows.runs.filter(([x,y,n])=>y>=view.y-radius&&y<=view.y+radius&&x+n>=view.x-radius&&x<=view.x+radius),wallArt=rows.wallArt.filter(([x,y])=>Math.abs(x-view.x)<=radius+4&&Math.abs(y-view.y)<=radius+4);
  const value=near.length?Object.freeze({key:[id,view.x,view.y,zoom].join(':'),runs:Object.freeze(near.map(row=>Object.freeze(row.slice()))),wallArt:Object.freeze(wallArt.map(row=>Object.freeze(row.slice()))) }):null;
  roomViewCache.set(w,{pack,id,x:view.x,y:view.y,zoom,value});return value;
 }
 if(root.BBTKCore){const W=root.BBTKCore.World;
  W.prototype.npcAvailable=function(n){return available(this,n);};
  const talk=W.prototype.canTalkFrom;
  W.prototype.canTalkFrom=function(id,from){const n=this.npcs.find(n=>n.id===id);return this.npcAvailable(n)&&talk.call(this,id,from);};
  const resolve=W.prototype.resolveNpcInteraction;
  W.prototype.resolveNpcInteraction=function(id){const n=this.npcs.find(n=>n.id===id);if(!this.npcAvailable(n))return null;const result=resolve.call(this,id);return this.npcAvailable(result)?result:null;};
 }
 const api={OPEN,CLOSE,always,daytime,available,restDuration,campReason,prepareCamp,validTent,tentPlacement,prepareTent,roomRects};
 root.BBTKLivingWorld=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
