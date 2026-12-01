/* Original shop buildings; offline upper-floor service and bounded nearest-route planner. */
(function(root){
 const W=root.BBTKCore.World,K=root.BBTKCore.key;
 async function prepare(data){
  if(!data.content||data._townServicesPrepared)return;data._townServicesPrepared=true;
  data.pokemonShopStock=['magikarp','eevee'].map(key=>{const script=data.content.scripts['npc/scripts/sell '+key+'.lua'],raw=Number(script?.match(/doPlayerRemoveMoney\(cid,\s*(\d+)\)/)?.[1]);if(!Number.isSafeInteger(raw)||raw<=0||raw%100)throw Error('Thiếu giá Pokémon gốc: '+key);return {key,price:raw/100,level:5};});
  data.serviceTiles={};data.serviceBuildings=[];const groups=new Map();for(const n of data.npcs.filter(n=>n.name==='Mark')){const k=n.x+','+n.y;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(n);}
  for(const group of groups.values()){
   group.sort((a,b)=>b.z-a.z);const lower=group[0],z=lower.z-1;lower.role='shop';for(const upper of group.slice(1))upper.role='pokemonShop';
   await data.world.around(lower.x,lower.y,z);const walk=(x,y,floor)=>{const t=data.tiles[K(x,y,floor)];return !!t?.walk&&!t.solid&&!data.npcs.some(n=>n.x===x&&n.y===y&&n.z===floor)&&!data.world.pack.transitions[K(x,y,floor)];};
   let upper=group.find(n=>n.z===z);if(!upper){let spot=null;for(let r=0;r<=5&&!spot;r++)for(let dy=-r;dy<=r&&!spot;dy++)for(let dx=-r;dx<=r;dx++)if(walk(lower.x+dx,lower.y+dy,z)){spot={x:lower.x+dx,y:lower.y+dy};break;}if(!spot)throw Error('Chưa có tầng trên shop '+lower.id);upper={...lower,...spot,z,id:'pokemon-'+lower.id,role:'pokemonShop'};data.npcs.push(upper);}
   const connected=Object.entries(data.world.pack.transitions).some(([k,d])=>{const [x,y,f]=k.split(',').map(Number);return f===lower.z&&d[2]===z&&Math.abs(x-lower.x)<=10&&Math.abs(y-lower.y)<=10;});
   let addedStair=null;if(!connected){
    let spot=null;for(let r=2;r<=6&&!spot;r++)for(let dy=-r;dy<=r&&!spot;dy++)for(let dx=-r;dx<=r;dx++){const x=lower.x+dx,y=lower.y+dy;if([z,lower.z].every(f=>walk(x,y,f)&&walk(x,y+1,f))){spot={x,y};break;}}
    if(!spot||!data.content.images[1386]||!data.content.images[1385])throw Error('Không đặt được cầu thang shop '+lower.id);
    const {x,y}=spot;data.fieldActions.stairs[K(x,y,lower.z)]={destination:[x,y+1,z],serverId:1386};data.fieldActions.stairs[K(x,y,z)]={destination:[x,y+1,lower.z],serverId:1385};data.serviceTiles[K(x,y,lower.z)]=1386;data.serviceTiles[K(x,y,z)]=1385;addedStair=[x,y];
   }
   data.serviceBuildings.push({itemNpc:lower.id,pokemonNpc:upper.id,lower:lower.z,upper:z,addedStair});
  }
 }
 const tile=W.prototype.tileAt;W.prototype.tileAt=function(x,y,z){const base=tile.call(this,x,y,z),id=this.data.serviceTiles?.[K(x,y,z)];return base&&id?{...base,art:[...base.art,'native:'+id]}:base;};
 const canTalk=W.prototype.canTalk;W.prototype.canTalk=function(id){const n=this.npcs.find(n=>n.id===id);return n&&(n.role==='shop'||n.role==='pokemonShop'||n.name==='Mark')?this.distance(this.player,n)<=3&&this.lineOfSight(this.player,n):canTalk.call(this,id);};
 const canShop=W.prototype.canShop;W.prototype.canShop=function(id='mark'){return this.npcs.find(n=>n.id===id)?.role!=='pokemonShop'&&canShop.call(this,id);};
 W.prototype.canPokemonShop=function(id){return this.npcs.find(n=>n.id===id)?.role==='pokemonShop'&&this.canTalk(id)&&!this.gymBattle&&!this.travelling;};
 W.prototype.buyShopPokemon=function(key,id){
  const offer=this.data.pokemonShopStock?.find(o=>o.key===key);if(!this.canPokemonShop(id)||!offer||!this.catalog[key]||this.coins<offer.price){this.message('Đến quầy Pokémon tầng trên và kiểm tra số xu.');return false;}
  const coins=this.coins,team=this.team.length,box=this.storyState().box.length,seen=new Set(this.seen);
  try{if(!this.givePokemon(key,offer.level))throw Error('Giao dịch không hoàn tất');this.coins-=offer.price;this.message('Đã mua '+this.catalog[key].name+' · '+offer.price.toLocaleString('vi-VN')+' xu'+(this.team.length===team?' · Đã gửi về PC.':'.'));return true;}
  catch{this.coins=coins;this.team.splice(team);this.storyState().box.splice(box);this.seen=seen;this.message('Chưa thể hoàn tất giao dịch Pokémon.');return false;}
 };
 class Heap{constructor(){this.q=[];}push(n){const q=this.q;q.push(n);let i=q.length-1;while(i){const p=(i-1)>>1;if(q[p].cost<=n.cost)break;q[i]=q[p];i=p;}q[i]=n;}pop(){const q=this.q,first=q[0],last=q.pop();if(q.length){let i=0;while(i*2+1<q.length){let j=i*2+1;if(j+1<q.length&&q[j+1].cost<q[j].cost)j++;if(q[j].cost>=last.cost)break;q[i]=q[j];i=j;}q[i]=last;}return first;}}
 W.prototype.planNearestService=async function(kind,{limit=50000,cancelled=()=>false,npcId=null}={}){
  if(!['heal','shop'].includes(kind)||this.travelState?.()||this.gymBattle)return null;
  const npcs=this.npcs.filter(n=>npcId?n.id===npcId:kind==='heal'?n.role==='heal'||n.script==='heal.lua':n.role==='shop'||n.name==='Mark'&&n.role!=='pokemonShop');if(!npcs.length)return null;
  const start={...this.player},heap=new Heap(),costs=new Map([[K(start.x,start.y,start.z),0]]),parents=new Map(),chunks=new Set(),occupied=new Set(this.npcs.map(n=>K(n.x,n.y,n.z)));
  for(const a of this.wild||[])if(a.alive)occupied.add(K(a.x,a.y,a.z));
  const load=async(x,y,z)=>{const ck=K(Math.floor(x/32),Math.floor(y/32),z);if(!chunks.has(ck)){chunks.add(ck);await this.data.world.load(ck);}};
  const clear=async(x,y,z)=>{await load(x,y,z);return !occupied.has(K(x,y,z))&&this.canWalk(x,y,z,this.player);};
  heap.push({...start,cost:0});let visited=0;
  while(heap.q.length&&visited<limit){
   if(cancelled())return null;const p=heap.pop(),key=K(p.x,p.y,p.z);if(p.cost!==costs.get(key))continue;visited++;
   let npc=null;const candidates=npcs.filter(n=>n.z===p.z&&Math.max(Math.abs(n.x-p.x),Math.abs(n.y-p.y))<=(n.name==='Mark'||['shop','pokemonShop'].includes(n.role)?3:2)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
   for(const n of candidates){for(let cy=Math.floor(Math.min(p.y,n.y)/32);cy<=Math.floor(Math.max(p.y,n.y)/32);cy++)for(let cx=Math.floor(Math.min(p.x,n.x)/32);cx<=Math.floor(Math.max(p.x,n.x)/32);cx++)await load(cx*32,cy*32,p.z);if(this.lineOfSight(p,n)){npc=n;break;}}
   if(npc){const steps=[];let at=key;while(parents.has(at)){const e=parents.get(at);steps.push(e.step);at=e.from;}return {npcId:npc.id,distance:p.cost,steps:steps.reverse(),visited};}
   if(visited%512===0)await new Promise(resolve=>setTimeout(resolve,0));
   for(const [dx,dy]of [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]]){
    const x=p.x+dx,y=p.y+dy,z=p.z;if(x<1||y<1||x>=4096||y>=4096)continue;await load(x,y,z);
    const destination=this.data.fieldActions?.stairs?.[K(x,y,z)]?.destination||this.data.world.pack.transitions[K(x,y,z)],portal=destination&&(!dx||!dy);
    if(dx&&dy&&(destination||!await clear(p.x+dx,p.y,z)||!await clear(p.x,p.y+dy,z)))continue;
    let end={x,y,z};if(portal){if(occupied.has(K(x,y,z))||!await clear(...destination))continue;end={x:destination[0],y:destination[1],z:destination[2]};}else if(!await clear(x,y,z))continue;
    const next=K(end.x,end.y,end.z),cost=p.cost+Math.hypot(dx,dy);if(cost>=(costs.get(next)??Infinity))continue;costs.set(next,cost);parents.set(next,{from:key,step:{x,y,z,...(portal?{destination:[...destination]}:{})}});heap.push({...end,cost});
   }
  }
  return null;
 };
 root.BBTKTownServices={prepare};
})(typeof globalThis!=='undefined'?globalThis:this);
