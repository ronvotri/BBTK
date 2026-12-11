/* Reviewed original casino.lua: exact numeric stake, eight lines, simulation-time settlement. */
(function(root){
 'use strict';
 const cache=new WeakMap(),K=(x,y,z)=>x+','+y+','+z,validKey=k=>typeof k==='string'&&/^\d+,\d+,\d+$/.test(k)&&k.split(',').map(Number).every((n,i)=>n>=0&&n<=(i===2?15:4095));
 function rules(content){
  if(cache.has(content))return cache.get(content);
  const s=content.scripts?.['actions/scripts/casino.lua'];if(!s)throw Error('Thiếu Lua máy Casino gốc.');
  const symbols=[...s.match(/local c1\s*=\s*\{([^}]+)\}/)?.[1]?.matchAll(/\[\d+\]\s*=\s*'([^']+)'/g)||[]].map(m=>m[1].replace(/-+/g,'')),bet=Number(s.match(/local pay\s*=\s*(\d+)/)?.[1]),cells={ac1:0,ac2:1,ac3:2,bc1:3,bc2:4,bc3:5,cc1:6,cc2:7,cc3:8};
  const matches=[...s.matchAll(/if ([abc]c[123]) == ([abc]c[123]) and ([abc]c[123]) == ([abc]c[123]) then/g)],lines=matches.map(m=>{if(m[2]!==m[3])throw Error('Điều kiện Casino gốc đã đổi.');return [cells[m[1]],cells[m[2]],cells[m[4]]];});
  const times=['ran1','ran2','ran3','reward'].map(n=>Number(s.match(new RegExp('addEvent\\('+n+',\\s*(\\d+)\\)'))?.[1]));
  if(symbols.length!==8||bet!==10000||lines.length!==8||JSON.stringify(times)!=='[500,1000,1500,1700]'||[...s.matchAll(/if ([abc]c[123]) == 5 or \1 == 6 then/g)].length!==8||[...s.matchAll(/elseif [abc]c[123] >= 7 then/g)].length!==8||[...s.matchAll(/cash = cash \+ pay\*2\.5/g)].length!==8||[...s.matchAll(/cash = cash \+ pay\*5\s/g)].length!==8||[...s.matchAll(/cash = cash \+ pay\*10\s/g)].length!==8||!s.includes('doTransformItem(item.uid, 3718)')||!s.includes('doTransformItem(item.uid, 3719)'))throw Error('Luật Casino gốc đã thay đổi; không dùng luật thay thế.');
  const result={symbols,bet,lines,times};cache.set(content,result);return result;
 }
 function outcome(board,r){
  if(!Array.isArray(board)||board.length!==9||board.some(n=>!Number.isInteger(n)||n<1||n>8))throw Error('Bảng Casino không hợp lệ.');
  let payout=0,wins=0;for(const [a,b,c]of r.lines)if(board[a]===board[b]&&board[b]===board[c]){wins++;payout+=r.bet*(board[a]>=7?10:board[a]>=5?5:2.5);}return {payout,wins};
 }
 function clean(p,r){
  if(!p||p.version!==1||p.paid!==r.bet||!validKey(p.key)||!Number.isFinite(p.remaining)||p.remaining<0||p.remaining>r.times[3]||!Number.isInteger(p.stage)||p.stage<0||p.stage>3)return null;
  try{outcome(p.board,r);}catch{return null;}
  return {version:1,key:p.key,paid:r.bet,board:[...p.board],remaining:p.remaining,stage:Math.min(p.stage,Math.floor((r.times[3]-p.remaining)/500),3),waiting:!!p.waiting};
 }
 const W=root.BBTKCore?.World;
 if(W){
  W.prototype.casinoPending=function(){const s=this.storyState(),p=clean(s.casinoSpin,rules(this.data.content));if(p){s.casinoSpin=p;return p;}if(s.casinoSpin)delete s.casinoSpin;if(Number(s.storage[60005])>0)s.storage[60005]=0;return null;};
  W.prototype.casinoLever=function(ref){const value=this.story?.casinoLevers?.[ref.k];return [3718,3719].includes(value)?value:ref.item.sid;};
  W.prototype.useCasinoMachine=function(ref){
   const fail=text=>{this.message(text);return false;},live=ref&&this.mapActionAt(ref.x,ref.y,ref.z);
   if(!live||live.token!==ref.token||live.binding.value!=='casino.lua'||![3718,3719].includes(live.item.sid)||this.distance(this.player,live)>1||this.travelling||this.gymBattle||this.travelState?.())return false;
   const r=rules(this.data.content),s=this.storyState();if(!s.casinoLevers||typeof s.casinoLevers!=='object'||Array.isArray(s.casinoLevers))s.casinoLevers={};
   s.casinoLevers=Object.fromEntries(Object.entries(s.casinoLevers).filter(([k,v])=>validKey(k)&&[3718,3719].includes(v)).slice(0,64));
   const setLever=id=>{if(id===live.item.sid)delete s.casinoLevers[live.k];else s.casinoLevers[live.k]=id;};
   if(!Object.hasOwn(s.casinoLevers,live.k)&&Object.keys(s.casinoLevers).length>=64)return fail('Đã đạt giới hạn trạng thái máy Casino.');
   if(this.casinoLever(live)===3718){setLever(3719);this.message('Đã đẩy cần gạt Casino về vị trí ban đầu.');return true;}
   if(this.casinoPending())return fail('Lượt Casino trước chưa kết thúc hoặc còn phần thưởng chờ nhận.');
   if(this.itemCount(65002)<r.bet)return fail('Cần '+r.bet.toLocaleString('vi-VN')+' Casino Coin để quay theo giá trị gốc.');
   const board=Array.from({length:9},()=>1+Math.min(7,Math.max(0,Math.floor(this.random()*8))));outcome(board,r);
   if(!this.removeItem(65002,r.bet))return false;
   s.casinoSpin={version:1,key:live.k,paid:r.bet,board,remaining:r.times[3],stage:0,waiting:false};s.storage[60005]=1;setLever(3718);
   this.message('Đã cược '+r.bet.toLocaleString('vi-VN')+' Casino Coin. Máy đang quay.');return true;
  };
  W.prototype.tickCasino=function(delta){
   if(!this.story?.casinoSpin){if(Number(this.story?.storage?.[60005])>0)this.story.storage[60005]=0;return;}
   const p=this.casinoPending();if(!p)return;const r=rules(this.data.content),s=this.storyState();p.remaining=Math.max(0,p.remaining-Math.max(0,delta));
   while(p.stage<3&&r.times[3]-p.remaining>=r.times[p.stage]){const row=p.stage++;this.message('Casino · '+p.board.slice(row*3,row*3+3).map(n=>r.symbols[n-1]).join(' · '));}
   if(p.remaining>0)return;const result=outcome(p.board,r);
   if(this.itemCount(65002)+result.payout>999999){if(!p.waiting)this.message('Giải Casino đang chờ: hãy giải phóng chỗ cho '+result.payout.toLocaleString('vi-VN')+' Casino Coin.');p.waiting=true;return;}
   delete s.casinoSpin;s.storage[60005]=0;
   if(result.payout){this.addItem(65002,result.payout,'Trúng thưởng');this.nativeEffect(28,this.player);this.message('Casino · trúng '+result.wins+' đường, nhận '+result.payout.toLocaleString('vi-VN')+' Casino Coin.');}
   else this.message('Casino · chưa trúng thưởng.');
  };
  const use=W.prototype.useMapAction;W.prototype.useMapAction=function(ref){return this.data.content&&ref?.binding?.value==='casino.lua'?Promise.resolve(this.useCasinoMachine(ref)):use.call(this,ref);};
  const tile=W.prototype.tileAt;W.prototype.tileAt=function(x,y,z){const base=tile.call(this,x,y,z),key=K(x,y,z),id=this.story?.casinoLevers?.[key];if(!base||![3718,3719].includes(id))return base;const c=this.data.content,present=c?.mapItems?.[key]?.some(i=>[3718,3719].includes(i.sid))||[3718,3719].includes(this.furnitureAt?.(x,y,z)?.id);if(!present)return base;const clients=[3718,3719].map(sid=>c.images[sid]?.clientId);return {...base,art:[...base.art.filter(a=>a.startsWith('native:')?![3718,3719].includes(Number(a.split(':')[1])):!clients.includes(Number(a.split(':')[1]))),'native:'+id]};};
  const tick=W.prototype.tick;W.prototype.tick=function(ms){const before=this.clock,result=tick.call(this,ms);if(this.data.content)this.tickCasino(this.clock-before);return result;};
 }
 root.BBTKCasino={rules,outcome,clean};if(typeof module!=='undefined')module.exports=root.BBTKCasino;
})(typeof globalThis!=='undefined'?globalThis:this);
