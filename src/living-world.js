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
 // Runs are compiled from bounded source-floor masks, never inferred from
 // general safe-zone flags at runtime. Cache by world data, floor, service state.
 const roomCache=new WeakMap();
 function roomRects(w,view,zoom){
  const pack=w.data.serviceRooms;if(!pack?.rooms?.length||!view||!Number.isFinite(zoom))return null;
  let state=roomCache.get(w.data);if(!state){state=new Map();roomCache.set(w.data,state);}
  const z=w.player.z,day=daytime(w.gameCalendar().minute)||instance(w),id=z+':'+Number(day);
  let rows=state.get(id);
  if(!rows){
   const byY=new Map();for(const room of pack.rooms){if(room.pos[2]!==z||!room.always&&!day)continue;
    for(const [x,y]of room.cells){let xs=byY.get(y);if(!xs){xs=new Set();byY.set(y,xs);}xs.add(x);}
   }
   rows=[];for(const [y,xs]of byY){const sorted=[...xs].sort((a,b)=>a-b);let start=null,last=null;for(const x of sorted){if(start===null){start=last=x;continue;}if(x===last+1){last=x;continue;}rows.push([start,y,last-start+1]);start=last=x;}if(start!==null)rows.push([start,y,last-start+1]);}state.set(id,rows);
  }
  // Avoid room-mask work when no room intersects the visible area. Clip the
  // list using the exact frame width/height at the call site, not map decodes.
  const radius=64,near=rows.filter(([x,y,n])=>y>=view.y-radius&&y<=view.y+radius&&x+n>=view.x-radius&&x<=view.x+radius);
  return near.length?{key:[id,view.x,view.y,zoom].join(':'),runs:near}:null;
 }
 if(root.BBTKCore){const W=root.BBTKCore.World;
  W.prototype.npcAvailable=function(n){return available(this,n);};
  const talk=W.prototype.canTalkFrom;
  W.prototype.canTalkFrom=function(id,from){const n=this.npcs.find(n=>n.id===id);return this.npcAvailable(n)&&talk.call(this,id,from);};
  const resolve=W.prototype.resolveNpcInteraction;
  W.prototype.resolveNpcInteraction=function(id){const n=this.npcs.find(n=>n.id===id);if(!this.npcAvailable(n))return null;const result=resolve.call(this,id);return this.npcAvailable(result)?result:null;};
 }
 const api={OPEN,CLOSE,always,daytime,available,restDuration,campReason,prepareCamp,roomRects};
 root.BBTKLivingWorld=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
