/* Original shop buildings; offline upper-floor service and bounded nearest-route planner. */
(function(root){
 const W=root.BBTKCore.World,K=root.BBTKCore.key;
 const markUniforms={
  '1006,1029':83,'989,810':101,'1170,727':78,'1208,846':88,'1114,930':92,'1261,689':96
 };
 async function prepare(data){
  if(!data.content||data._townServicesPrepared)return;data._townServicesPrepared=true;
  const buyer=data.npcs.find(n=>n.script==='buy pkm.lua');if(!buyer||buyer.name!=='Heather')throw Error('Thiếu NPC Heather gốc');
  // Map Studio placements named Heather are the original Pokémon buyer service.
  // Restore only the service binding; do not move NPCs or change owner art.
  for(const n of data.npcs)if(String(n.name).trim().toLowerCase()==='heather'||n.script==='buy pkm.lua'){n.role='pokemonBuyer';n.script='buy pkm.lua';}
  data.serviceTiles={};data.serviceBuildings=[];const groups=new Map();for(const n of data.npcs.filter(n=>n.name==='Mark')){const k=n.x+','+n.y;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(n);}
  for(const [position,group]of groups){
   group.sort((a,b)=>b.z-a.z);const lower=group[0],z=lower.z-1;lower.role='shop';for(const upper of group.slice(1))upper.role='pokemonBuyer';
   lower.markUniform=markUniforms[position];
   await data.world.around(lower.x,lower.y,z);const walk=(x,y,floor)=>{const t=data.tiles[K(x,y,floor)];return !!t?.walk&&!t.solid&&!data.npcs.some(n=>n.x===x&&n.y===y&&n.z===floor)&&!data.world.pack.transitions[K(x,y,floor)];};
   let upper=group.find(n=>n.z===z);if(!upper){let spot=null;for(let r=0;r<=5&&!spot;r++)for(let dy=-r;dy<=r&&!spot;dy++)for(let dx=-r;dx<=r;dx++)if(walk(lower.x+dx,lower.y+dy,z)){spot={x:lower.x+dx,y:lower.y+dy};break;}if(!spot)throw Error('Chưa có tầng trên shop '+lower.id);upper={...lower,...spot,z,id:'pokemon-'+lower.id,role:'pokemonBuyer'};data.npcs.push(upper);}
   const connected=Object.entries(data.world.pack.transitions).some(([k,d])=>{const [x,y,f]=k.split(',').map(Number);return f===lower.z&&d[2]===z&&Math.abs(x-lower.x)<=10&&Math.abs(y-lower.y)<=10;});
   let addedStair=null;if(!connected){
    let spot=null;for(let r=2;r<=6&&!spot;r++)for(let dy=-r;dy<=r&&!spot;dy++)for(let dx=-r;dx<=r;dx++){const x=lower.x+dx,y=lower.y+dy;if([z,lower.z].every(f=>walk(x,y,f)&&walk(x,y+1,f))){spot={x,y};break;}}
    if(!spot||!data.content.images[1386]||!data.content.images[1385])throw Error('Không đặt được cầu thang shop '+lower.id);
    const {x,y}=spot;data.fieldActions.stairs[K(x,y,lower.z)]={destination:[x,y+1,z],serverId:1386};data.fieldActions.stairs[K(x,y,z)]={destination:[x,y+1,lower.z],serverId:1385};data.serviceTiles[K(x,y,lower.z)]=1386;data.serviceTiles[K(x,y,z)]=1385;addedStair=[x,y];
   }
   Object.assign(upper,{...buyer,id:upper.id,x:upper.x,y:upper.y,z:upper.z,role:'pokemonBuyer',markUniform:undefined});
   data.serviceBuildings.push({itemNpc:lower.id,pokemonNpc:upper.id,lower:lower.z,upper:z,addedStair});
  }
 }
 const tile=W.prototype.tileAt;W.prototype.tileAt=function(x,y,z){const base=tile.call(this,x,y,z),id=this.data.serviceTiles?.[K(x,y,z)];return base&&id?{...base,art:[...base.art,'native:'+id]}:base;};
 W.prototype.npcTalkRange=function(n){return n?.script==='heal.lua'?4:n?.script==='gym.lua'?3:n&&(n.role==='shop'||n.role==='pokemonBuyer'||n.script==='buy pkm.lua'||n.name==='Mark')?3:2;};
 W.prototype.resolveNpcInteraction=function(id){
  const n=this.npcs.find(n=>n.id===id);if(!n)return null;
  // The source clinic assistants have no dialogue script. A tap is a shortcut
  // to the one actual healer in that room, never a new healing NPC/placement.
  if(!n.script&&/^Nurse (Chansey|Blissey)$/.test(n.name)){
   const healers=this.npcs.filter(h=>h.script==='heal.lua'&&h.z===n.z&&this.distance(h,n)<=8&&this.lineOfSight(n,h));
   return healers.length===1?healers[0]:null;
  }return n;
 };
 W.prototype.canTalkFrom=function(id,from){const n=this.npcs.find(n=>n.id===id);return !!n&&!(!n.script&&/^Nurse (Chansey|Blissey)$/.test(n.name))&&this.distance(from,n)<=this.npcTalkRange(n)&&this.lineOfSight(from,n);};
 W.prototype.canTalk=function(id){return this.canTalkFrom(id,this.player);};
 const canShop=W.prototype.canShop;W.prototype.canShop=function(id='mark'){return !this.isPokemonBuyer(id)&&canShop.call(this,id);};
 W.prototype.isPokemonBuyer=function(id){const n=this.npcs.find(n=>n.id===id);return !!n&&(n.role==='pokemonBuyer'||n.script==='buy pkm.lua'||String(n.name).trim().toLowerCase()==='heather');};
 W.prototype.canPokemonShop=function(id){return this.isPokemonBuyer(id)&&this.canTalk(id)&&!this.gymBattle&&!this.travelling&&!this.travelState?.();};
 // Use the source quote (765/catchRate * level² dollars), converted to local xu.
 // Source confirmation incorrectly looks up the catch rate of "yes" and pays a different amount.
 W.prototype.pokemonSalePrice=function(member){const rate=Number(this.data.content?.catchRates?.[member?.key]),level=member?.level;return this.catalog[member?.key]&&Number.isFinite(rate)&&rate>0&&Number.isInteger(level)&&level>=1&&level<=100?Math.max(1,Math.round(765/rate*level*level)):null;};
 W.prototype.canSellPokemon=function(member,id,source){
  const party=this.team.includes(member);
  const location=party?'party':this.storyState().box.includes(member)?'box':null;
  const price=this.pokemonSalePrice(member);
  return !!location&&(!source||source===location)&&(!party||this.team.length>1)&&this.canPokemonShop(id)
   &&!(member.locked&&(!member.lockUntil||member.lockUntil>Date.now()/1000))&&price!==null&&Number.isSafeInteger(this.coins)&&this.coins+price<=999999;
 };
 W.prototype.sellShopPokemon=function(member,id,quotedPrice,source){
  const price=this.pokemonSalePrice(member);
  if(!this.canSellPokemon(member,id,source)||price!==quotedPrice){this.message('Chưa thể bán: kiểm tra Pokémon đã chọn, khóa, số xu và giữ ít nhất một Pokémon trong đội.');return false;}
  const index=this.team.indexOf(member),active=this.active;
  if(index===-1){
   const box=this.storyState().box;
   box.splice(box.indexOf(member),1);
  }else{
   this.team.splice(index,1);
   this.refreshPcParty(index<active?active-1:index===active?0:active);
  }
  this.coins+=price;
  this.message('Đã bán '+this.catalog[member.key].name+' cho Heather · +'+price.toLocaleString('vi-VN')+' xu.');return true;
 };
 class Heap{constructor(){this.q=[];}push(n){const q=this.q;q.push(n);let i=q.length-1;while(i){const p=(i-1)>>1;if(q[p].cost<=n.cost)break;q[i]=q[p];i=p;}q[i]=n;}pop(){const q=this.q,first=q[0],last=q.pop();if(q.length){let i=0;while(i*2+1<q.length){let j=i*2+1;if(j+1<q.length&&q[j+1].cost<q[j].cost)j++;if(q[j].cost>=last.cost)break;q[i]=q[j];i=j;}q[i]=last;}return first;}}
 W.prototype.serviceRouteGround=function(x,y,z){const tile=this._landTile?.(x,y,z)||(!this.travelState?.()?this.tileAt(x,y,z):null);return !!tile?.walk&&!tile.solid&&!tile.air&&!this.terrainAt(x,y,z).some(t=>['air','water','underwater'].includes(t))&&this.canWalk(x,y,z,this.player);};
 W.prototype.canStartServiceRoute=function(){const t=this.travelState?.();return !this.travelling&&!this.gymBattle&&!this.story?.arena?.active&&!this.story?.underwater&&(!t||(['fly','ride','bike'].includes(t.mode)&&this.serviceRouteGround(this.player.x,this.player.y,this.player.z)));};
 W.prototype.planNearestService=async function(kind,{limit=50000,cancelled=()=>false,npcId=null}={}){
  if(!['heal','shop'].includes(kind)||!this.canStartServiceRoute())return null;
  const mounted=!!this.travelState?.();
  const npcs=this.npcs.filter(n=>(!this.npcAvailable||this.npcAvailable(n))&&(npcId?n.id===npcId:kind==='heal'?n.role==='heal'||n.script==='heal.lua':n.role==='shop'||n.name==='Mark'&&n.role!=='pokemonBuyer'));if(!npcs.length)return null;
  const start={...this.player},heap=new Heap(),costs=new Map([[K(start.x,start.y,start.z),0]]),parents=new Map(),chunks=new Set(),occupied=new Set(this.npcs.map(n=>K(n.x,n.y,n.z)));
  for(const a of this.wild||[])if(a.alive)occupied.add(K(a.x,a.y,a.z));
  const load=async(x,y,z)=>{const ck=K(Math.floor(x/32),Math.floor(y/32),z);if(!chunks.has(ck)){chunks.add(ck);await this.data.world.load(ck);}};
  const clear=async(x,y,z)=>{await load(x,y,z);return !occupied.has(K(x,y,z))&&(mounted?this.serviceRouteGround(x,y,z):this.canWalk(x,y,z,this.player));};
  heap.push({...start,cost:0});let visited=0;
  while(heap.q.length&&visited<limit){
   if(cancelled())return null;const p=heap.pop(),key=K(p.x,p.y,p.z);if(p.cost!==costs.get(key))continue;visited++;
   let npc=null;const candidates=npcs.filter(n=>n.z===p.z&&Math.max(Math.abs(n.x-p.x),Math.abs(n.y-p.y))<=this.npcTalkRange(n)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
   for(const n of candidates){for(let cy=Math.floor(Math.min(p.y,n.y)/32);cy<=Math.floor(Math.max(p.y,n.y)/32);cy++)for(let cx=Math.floor(Math.min(p.x,n.x)/32);cx<=Math.floor(Math.max(p.x,n.x)/32);cx++)await load(cx*32,cy*32,p.z);if(this.lineOfSight(p,n)){npc=n;break;}}
   if(npc){const steps=[];let at=key;while(parents.has(at)){const e=parents.get(at);steps.push(e.step);at=e.from;}return {npcId:npc.id,distance:p.cost,steps:steps.reverse(),visited};}
   if(visited%512===0)await new Promise(resolve=>setTimeout(resolve,0));
   for(const [dx,dy]of [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]]){
    const x=p.x+dx,y=p.y+dy,z=p.z;if(x<1||y<1||x>=4096||y>=4096)continue;await load(x,y,z);
    const destination=this.data.fieldActions?.stairs?.[K(x,y,z)]?.destination||this.data.world.pack.transitions[K(x,y,z)],portal=destination&&(!dx||!dy);
    if(dx&&dy){await load(p.x+dx,p.y,z);await load(p.x,p.y+dy,z);if(destination||!this.diagonalClear(p,dx,dy,this.player,occupied)||mounted&&(!this.serviceRouteGround(p.x+dx,p.y,z)||!this.serviceRouteGround(p.x,p.y+dy,z)))continue;}
    let end={x,y,z};if(portal){if(occupied.has(K(x,y,z))||!await clear(...destination))continue;end={x:destination[0],y:destination[1],z:destination[2]};}else if(!await clear(x,y,z))continue;
    const next=K(end.x,end.y,end.z),cost=p.cost+Math.hypot(dx,dy);if(cost>=(costs.get(next)??Infinity))continue;costs.set(next,cost);parents.set(next,{from:key,step:{x,y,z,...(portal?{destination:[...destination]}:{})}});heap.push({...end,cost});
   }
  }
  return null;
 };
 root.BBTKTownServices={prepare};
})(typeof globalThis!=='undefined'?globalThis:this);
