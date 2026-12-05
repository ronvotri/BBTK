/* Original Coliseum rules; personal offline sessions replace the online calendar. */
(function(root){
 'use strict';const W=root.BBTKCore.World,MODE='source-coliseum-036',finite=(n,f)=>Number.isFinite(n)?n:f;
 const active=w=>w.data.sourceColiseum?.schema===1&&w.storyState().arena?.mode===MODE;
 // doCreatePokemon uses the registered wild XML pool. Opt in this session only;
 // historical arenas/Gym/campaign opponents keep their existing scripts.
 const natural=W.prototype.isNaturalWild;W.prototype.isNaturalWild=function(w){return natural.call(this,w)||!!(w?.sourceColiseum&&active(this)&&this.storyState().arena.active&&w.coliseumSession===this.storyState().arena.session);};
 W.prototype.coliseumInfo=function(){const a=this.storyState().arena,r=this.data.sourceColiseum;return{supported:r?.schema===1,active:!!a?.active,source:a?.mode===MODE,round:a?.round||0,rounds:a?.mode===MODE?r.rounds:10,remainingMs:Math.max(0,a?.remainingMs||0),remainingEnemies:this.wild.filter(w=>w.arena&&w.alive).length,points:Math.max(0,Number(this.storageValue(60010))||0),skill:Math.max(0,Number(this.storyState().coliseumLevel)||0),pendingReturn:!!a?.pendingReturn};};
 const enter=W.prototype.enterColiseum;
 W.prototype.enterColiseum=async function(){
  const r=this.data.sourceColiseum;if(r?.schema!==1)return enter.call(this);
  if(Number(this.storageValue(60002))===1||this._coliseumEntryPending||this.storyState().arena?.active||this.storyState().arena?.pendingReturn||this.gymBattle||this.travelState()||!this.summoned||this.team[this.active].hp<=0||this.team[this.active].level<r.minimumLevel){this.message('Cần Pokémon cấp 30 khỏe mạnh và kết thúc trận hiện tại.');return false;}
  const member=this.team[this.active],pet=this.pet,origin={...this.player};this._coliseumEntryPending=true;
  try{const [x,y,z]=r.center;await Promise.all([[0,0],[-16,-16],[-16,16],[16,-16],[16,16]].map(([dx,dy])=>this.data.world?.around(x+dx,y+dy,z)));
   if(member!==this.team[this.active]||pet!==this.pet||!this.summoned||member.hp<=0||this.gymBattle||this.travelState()||this.player.x!==origin.x||this.player.y!==origin.y||this.player.z!==origin.z)return false;
   if(!await enter.call(this))return false;const a=this.storyState().arena;a.mode=MODE;a.session=String(this.clock)+':'+String(this._coliseumSession=(this._coliseumSession||0)+1);a.remainingMs=r.durationMs;a.claimedKills=0;a.outcome=null;this._sourceColiseumRestored=true;this.storyState().storage[60009]=a.session;this.storyState().storage[60003]=0;this.storyState().safariOrigin=null;this.safariExitAt=0;if(Number(this.storageValue(60008))>=0)this.storyState().storage[60008]=-1;
   this.message('Đấu trường thời gian · 15 đợt trong 25 phút chơi. Đi vào khu trung tâm để bắt đầu.');return true;
  }catch{this.message('Chưa tải được đấu trường. Vị trí và tiến trình được giữ nguyên.');return false;}finally{this._coliseumEntryPending=false;}
 };
 W.prototype.finishSourceColiseum=function(outcome){
  const a=this.storyState().arena;if(!active(this)||!a.active)return false;a.active=false;a.outcome=outcome;a.remainingMs=Math.max(0,finite(a.remainingMs,0));a.enemies=[];this.storyState().storage[60009]=-1;
  for(const w of this.wild)if(w.coliseumSession===a.session){w.alive=false;w.fainted=false;w.faintUntil=0;w.respawn=Infinity;}this.setAutoAttack(false);if(this.target?.arena)this.cancelTarget();this.pendingCast=null;
  const home=this.storyState().home||{x:this.data.start[0],y:this.data.start[1],z:this.data.start[2]};a.pendingReturn=[home.x,home.y,home.z];this.message(outcome==='complete'?'Đã vượt đủ 15 đợt! Điểm và phần thưởng đã được ghi theo từng Pokémon.':outcome==='timeout'?'Đấu trường đã hết 25 phút. Điểm đã kiếm được được giữ nguyên.':'Đã rời đấu trường. Điểm đã kiếm được được giữ nguyên.');this.returnFromColiseum();return true;
 };
 W.prototype.returnFromColiseum=async function(){const a=this.storyState().arena;if(!active(this)||!a.pendingReturn||this._coliseumReturning)return false;this._coliseumReturning=true;try{const destination=a.pendingReturn;if(await this.relocate(destination)){a.pendingReturn=null;return true;}this.message('Lối trở về đang bị chặn. Mở Đấu trường để thử trở về lại.');return false;}catch{this.message('Chưa tải được lối trở về. Có thể thử lại trong Đấu trường.');return false;}finally{this._coliseumReturning=false;}};
 const leave=W.prototype.leaveColiseum;W.prototype.leaveColiseum=async function(){if(!active(this))return leave.call(this);const a=this.storyState().arena;if(a.pendingReturn)return this.returnFromColiseum();return this.finishSourceColiseum('left');};
 const blackout=W.prototype.blackout;W.prototype.blackout=async function(){
  const a=this.storyState().arena,isSource=active(this)&&a.active;
  if(isSource){a.outcome='defeat';a.enemies=[];this.storyState().storage[60009]=-1;const home=this.storyState().home||{x:this.data.start[0],y:this.data.start[1],z:this.data.start[2]};a.pendingReturn=[home.x,home.y,home.z];}
  const ok=await blackout.call(this);if(isSource&&ok)a.pendingReturn=null;return ok;
 };
 const wave=W.prototype.arenaWave;W.prototype.arenaWave=function(){
  if(!active(this))return wave.call(this);const a=this.storyState().arena,r=this.data.sourceColiseum;if(!a.active)return;
  if(a.remainingMs<=0){this.finishSourceColiseum('timeout');return;}
  const [cx,cy,z]=r.center;if(this.player.z!==z||Math.abs(this.player.x-cx)>18||Math.abs(this.player.y-cy)>20)return;
  if(this.wild.some(w=>w.coliseumSession===a.session&&w.alive))return;
  if(a.started){a.cleared=Math.max(a.cleared||0,a.round);if(a.round>=r.rounds){this.finishSourceColiseum('complete');return;}a.round++;a.started=false;}
  const pool=this.data.species.filter(s=>Number.isInteger(s.id)&&s.id>=1&&s.id<=151&&!r.excludedDex.includes(s.id));if(!pool.length)return;
  const roll=n=>Math.min(n-1,Math.max(0,Math.floor(this.random()*n)));let count=0;
  for(let n=0;n<r.spawnAttempts;n++){const p={x:cx+roll(r.radius[0]*2+1)-r.radius[0],y:cy+roll(r.radius[1]*2+1)-r.radius[1],z};if(this.safe(p)||this.occupiedNpc(p.x,p.y,z)||[this.player,this.pet].some(c=>c.x===p.x&&c.y===p.y&&c.z===z)||this.data.world?.pack?.transitions?.[p.x+','+p.y+','+z])continue;
   const species=pool[roll(pool.length)],level=a.round*r.waveLevelStep+roll(r.waveLevelSpread*2+1)-r.waveLevelSpread,w=this.spawnLocal(species.key,level,p,{arena:true,sourceColiseum:true,coliseumSession:a.session,level,peaceful:false});if(w){w.attackAt=this.clock+1500;count++;}}
  if(count){a.started=true;this.message('Đợt '+a.round+'/15 · '+count+' Pokémon.');}else this.message('Đang chờ ô trống hợp lệ trong đấu trường.');
 };
 const damage=W.prototype.damage;W.prototype.damage=function(target,...args){const alive=!!target?.alive,isEvent=active(this)&&this.storyState().arena.active&&target?.sourceColiseum&&target.coliseumSession===this.storyState().arena.session;const previous=this._coliseumDamage;if(isEvent)this._coliseumDamage=target;let result;try{result=damage.call(this,target,...args);}finally{this._coliseumDamage=previous;}
  if(!isEvent||!alive||target.alive||target.coliseumScored)return result;target.coliseumScored=true;target.respawn=Infinity;target.faintUntil=this.clock+2000;const a=this.storyState().arena,r=this.data.sourceColiseum,level=Math.max(1,Math.floor(target.level||1)),roll=n=>1+Math.min(n-1,Math.max(0,Math.floor(this.random()*n)));
  a.claimedKills=(a.claimedKills||0)+1;this.storyState().storage[60010]=Math.min(999999999,Math.max(0,Number(this.storageValue(60010))||0)+level);
  for(const reward of r.loot)if(roll(reward.outOf)<=reward.chance){const id=reward.id||reward.ids[roll(reward.ids.length)-1];this.addItem(id,1,'Đấu trường');}
  if((this.storyState().coliseumLevel||0)<r.skillCap&&roll(r.skillRoll)<=level){this.storyState().coliseumLevel=(this.storyState().coliseumLevel||0)+1;this.message('Đấu trường · tăng 1 cấp thành tích.');}
  this.message('Đấu trường · +'+level+' điểm.');return result;
 };
 const message=W.prototype.message;W.prototype.message=function(text){if(this._coliseumDamage&&typeof text==='string')text=text.replace('đã xỉu · dùng Pokéball trong 45 giây.','đã bị hạ trong đấu trường.');return message.call(this,text);};
 // Source global event removes exactly the five1547 barriers during the event.
 const tile=W.prototype.tileAt;W.prototype.tileAt=function(x,y,z){const base=tile.call(this,x,y,z),c=this.data.content,cid=this.data.sourceColiseum?.gate?.clientId;if(!base||!active(this)||!this.storyState().arena.active||z!==13||y!==309||x<1166||x>1170||!cid)return base;const art=base.art.filter(a=>a!=='native:1547'&&!(a.startsWith('0:')&&Number(a.split(':')[1])===cid));if(art.length===base.art.length)return base;const traits=art.map(a=>a.startsWith('native:')?c.images[a.split(':')[1]]:c.itemTraits?.[a.split(':')[1]]).filter(Boolean);return{...base,art,sourceBlocked:false,walk:traits.some(t=>t.ground)&&!traits.some(t=>t.solid),solid:traits.some(t=>t.solid)};};
 const catchable=W.prototype.isCatchable;W.prototype.isCatchable=function(w){return w?.sourceColiseum?false:catchable.call(this,w);};
 const save=W.prototype.save;W.prototype.save=function(){const s=save.call(this),a=s.story?.arena;if(a?.mode===MODE&&a.active){a.remainingMs=Math.max(0,Math.min(this.data.sourceColiseum.durationMs,finite(a.remainingMs,0)));a.enemies=this.wild.filter(w=>w.sourceColiseum&&w.alive&&w.coliseumSession===a.session).map(w=>({name:w.name,x:w.x,y:w.y,z:w.z,level:w.level,hp:w.hp,maxHp:w.maxHp,sizeScale:this.pokemonSize?.(w)||1}));}return s;};
 const tick=W.prototype.tick;W.prototype.tick=function(ms){const a=this.storyState().arena;if(active(this)&&a.active){a.remainingMs=Math.max(0,Math.min(this.data.sourceColiseum.durationMs,finite(a.remainingMs,this.data.sourceColiseum.durationMs)));if(!this._sourceColiseumRestored){this._sourceColiseumRestored=true;this._arenaRestored=true;for(const e of (a.enemies||[]).slice(0,this.data.sourceColiseum.spawnAttempts)){if(!this.catalog[e.name]||!Number.isInteger(e.x)||!Number.isInteger(e.y)||e.z!==13||Math.abs(e.x-1168)>17||Math.abs(e.y-292)>19)continue;const w=this.spawnLocal(e.name,e.level,e,{arena:true,sourceColiseum:true,coliseumSession:a.session,level:Math.max(1,Math.min(155,Math.floor(e.level||1))),sizeScale:root.BBTKSize?.clean(e.sizeScale)||1,peaceful:false});if(w){w.hp=Math.max(1,Math.min(w.maxHp,finite(e.hp,w.maxHp)));w.attackAt=this.clock+1500;}}}
   a.remainingMs=Math.max(0,a.remainingMs-Math.max(0,Math.min(250,finite(ms,0))));if(a.remainingMs<=0)this.finishSourceColiseum('timeout');}
  return tick.call(this,ms);
 };
})(typeof globalThis!=='undefined'?globalThis:this);
