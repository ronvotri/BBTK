/* Original NPC Lua runs locally through Fengari. Only the APIs below are exposed.
   Failed/unsupported dialogue turns roll back their inventory and progress writes. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const shikoHunts=Object.freeze({
  3:Object.freeze({charizard:60,venusaur:45,blastoise:30}),
  6:Object.freeze({gyarados:100,magmar:85,electabuzz:70,lapras:55,scyther:40,kangaskhan:40})
 });
 W.prototype.shikoHuntGoals=function(){return shikoHunts[this.storageValue(50010)];};
 W.prototype.resolveTrainerSex=function(state){const raw=state?.sex,sex=raw===0||raw==='0'?0:raw===1||raw==='1'?1:null,look=Number(state?.outfit),pairs=[{male:159,female:160},...(this.data.content?.clothes||[])],male=look>0&&pairs.some(o=>Number(o.male)===look),female=look>0&&pairs.some(o=>Number(o.female)===look);if(state?.trainerGenderVersion===1&&sex!==null)return sex;if(male!==female)return male?1:0;return sex??1;};
 W.prototype.storyState=function(){
  if(!this.story)this.story={storage:{},inventory:{},counts:{},box:[],trainerXp:0,sex:1};
  for(const [k,v]of Object.entries({storage:{},inventory:{},counts:{},box:[],trainerXp:0}))if(this.story[k]===undefined)this.story[k]=v;
  if(this.story.trainerGenderVersion!==1||![0,1].includes(this.story.sex)){this.story.sex=this.resolveTrainerSex(this.story);this.story.trainerGenderVersion=1;}
  if(this.data.content&&this.story.walletCurrencyVersion!==1){
   // Old offline builds reused 2157 for two unrelated balances. Preserve every
   // unit in a separate, explicitly labelled stack instead of guessing its origin.
   for(const inv of [this.story.inventory,this.story.itemDepot?.inventory])if(inv&&Number.isSafeInteger(inv[2157])&&inv[2157]>0){inv[65003]=(Number(inv[65003])||0)+inv[2157];delete inv[2157];}
   this.story.walletCurrencyVersion=1;
  }
  return this.story;
 };
 W.prototype.storageValue=function(id){
  const storage=this.storyState().storage;if(Object.hasOwn(storage,id))return storage[id];
  const species=this.data.species.find(s=>61000+s.id===Number(id));if(species&&this.seen.has(species.key))return 1;
  return Number(id)===99999?2:Number(id)===60001?1:-1;
 };
 // All four values are verified against the original itemMetadata worth.
 const cashWorth=Object.freeze({2148:1,2152:100,2160:10000,2157:1000000}),walletLimit=99999999;
 root.BBTKCurrency=Object.freeze({worth:cashWorth,CASINO:65002,LEGACY:65003,limit:walletLimit});
 W.prototype.sourceMoneyWorth=function(id){const value=cashWorth[Number(id)];return value&&Number(this.data.content?.itemMetadata?.[id]?.worth)===value?value:0;};
 W.prototype.classifyLegacyCash=function(kind,count){
  const id=kind==='td'?2157:kind==='casino'?65002:0,owned=this.itemCount(65003);
  if(!id||!Number.isSafeInteger(count)||count<1||count>owned||this.itemCount(id)+count>999999)return false;
  if(count<owned&&!this.canReceiveBagStack(id)){this.message(this.bagFullMessage());return false;}
  if(!this.removeItem(65003,count))return false;this.addItem(id,count);return true;
 };
 W.prototype.walletMinor=function(){const remainder=this.storyState().walletCents;return this.coins*100+(Number.isInteger(remainder)&&remainder>=0&&remainder<100?remainder:0);};
 W.prototype.walletDisplay=function(){const cents=this.walletMinor(),whole=Math.floor(cents/100),left=cents%100;return whole.toLocaleString('vi-VN')+' dollars'+(left?' · '+left+' cents':'');};
 W.prototype.changeWalletMinor=function(delta){if(!Number.isSafeInteger(delta))return false;const next=this.walletMinor()+delta;if(!Number.isSafeInteger(next)||next<0||next>walletLimit)return false;this.coins=Math.floor(next/100);this.storyState().walletCents=next%100;return true;};
 W.prototype.redeemSourceMoney=function(id,count=this.itemCount(id)){
  id=Number(id);const worth=this.sourceMoneyWorth(id),owned=this.itemCount(id);
  if(!worth||!Number.isSafeInteger(count)||count<1||count>owned)return false;
  const n=Math.min(count,Math.floor((walletLimit-this.walletMinor())/worth));
  if(n<1){this.message('Ví đã đầy. Tiền gốc vẫn còn trong túi.');return false;}
  if(!this.removeItem(id,n))return false;
  if(!this.changeWalletMinor(n*worth)){this.addItem(id,n);return false;}
  this.message('Đã đổi '+n+' tiền gốc vào ví · '+this.walletDisplay()+'.');return true;
 };
 W.prototype.itemCount=function(id){return Number(id)===2147?this.balls:this.storyState().inventory[id]||0;};
 W.prototype.addItem=function(id,count=1){
  id=Number(id);count=Math.floor(Number(count));if(!Number.isInteger(id)||id<1||!Number.isFinite(count)||count<1||count>999999)throw Error('Số lượng vật phẩm không hợp lệ.');
  if(id===2147)this.balls=Math.min(9999,this.balls+count);else this.storyState().inventory[id]=Math.min(999999,this.itemCount(id)+count);return id;
 };
 W.prototype.removeItem=function(id,count=1){if(this.itemCount(id)<count||count<1)return false;if(Number(id)===2147)this.balls-=count;else this.storyState().inventory[id]-=count;return true;};
 W.prototype.givePokemon=function(name,level=5){
  const key=name.toLowerCase(),species=this.catalog[key];if(!species)throw Error('Dạng Pokémon chưa chuyển: '+name);
  const boxed=this.team.length>=6,t={key,level:clamp(Number(level)||5,1,100),xp:0,hp:100,...(this.data.natureRules===1?{nature:root.BBTKNature.roll(this.natureRandom||Math.random)}:{})};if(!boxed)this.team.push(t);else this.storyState().box.push(t);
  this.recordDexCapture?.(key);this.seen.add(key);this.message('Đã nhận '+species.name+(boxed?' · Đã gửi về PC trên lầu nhà Oak.':'.'));return true;
 };
 const save=W.prototype.save,damage=W.prototype.damage,tick=W.prototype.tick,safe=W.prototype.safe,catchTarget=W.prototype.catchTarget;
 W.prototype.save=function(){const s=save.call(this);s.story=clone(this.storyState());return s;};
 W.prototype.safe=function(actor){return this.gymBattle&&actor.z===this.gymBattle.z&&this.distance(actor,this.gymBattle.origin)<=12?false:safe.call(this,actor);};
 W.prototype.catchTarget=function(random,ballId){if(this.target?.gym){this.message('Không thể bắt Pokémon của huấn luyện viên.');return false;}return catchTarget.call(this,random,ballId);};
 W.prototype.startGym=function(npc,maxOpponents){
  if(this.gymBattle)throw Error('Trận đấu đang diễn ra.');
  const lineup=this.data.world?.pack.gymTeams[npc.name];if(!lineup)throw Error('Chưa có đội hình gốc cho '+npc.name+'.');
  if(!this.summoned)throw Error('Hãy gọi Pokémon ra sân trước.');
  this.gymBattle={npc:npc.id,name:npc.name,origin:{...this.player},z:this.player.z,team:clone(lineup.slice(0,maxOpponents)),index:0};
  this.nextGymOpponent();return true;
 };
 W.prototype.nextGymOpponent=function(){
  const battle=this.gymBattle;if(!battle)return;
  if(battle.index>=battle.team.length){
   const badge={Brock:13504,Koga:13505,'Lt. Surge':13506,Erika:13507}[battle.name];if(badge)this.addItem(badge);
   this.storyState().storage[40006]=-1;this.storyState().storage[60001]=Math.max(2,Number(this.storageValue(60001)));
   this.message('Chiến thắng '+battle.name+'!'+(badge?' Đã nhận huy hiệu.':''));this.gymBattle=null;this.cancelTarget();return;
  }
  const entry=battle.team[battle.index],p=this.player;let spot=null;
  for(let radius=2;radius<=5&&!spot;radius++)for(let dy=-radius;dy<=radius&&!spot;dy++)for(let dx=-radius;dx<=radius;dx++)if(this.canWalk(p.x+dx,p.y+dy,p.z)&&!this.occupiedNpc(p.x+dx,p.y+dy,p.z)&&!this.wild.some(w=>w.alive&&w.x===p.x+dx&&w.y===p.y+dy&&w.z===p.z)){spot={x:p.x+dx,y:p.y+dy,z:p.z};break;}
  if(!spot||!this.catalog[entry.name]){this.gymBattle=null;throw Error('Không có vị trí hợp lệ để bắt đầu trận đấu.');}
  const enemy={...spot,id:this.nextWildId(100000+this.wild.length),name:entry.name,level:entry.level,hp:100,alive:true,homeX:spot.x,homeY:spot.y,respawn:Infinity,attackAt:this.clock+1800,stepAt:0,dir:2,gym:true};
  this.wild.push(enemy);this.selectTarget(enemy.id);this.message(battle.name+' gọi '+this.catalog[enemy.name].name+' cấp '+entry.level+'.');
 };
 W.prototype.damage=function(target,amount,type){
  const alive=target.alive;damage.call(this,target,amount,type);if(!alive||target.alive)return;
  if(target.gym){target.respawn=Infinity;if(this.gymBattle){this.gymBattle.index++;this._nextGym=true;}return;}
  const state=this.storyState();state.counts[target.name]=(state.counts[target.name]||0)+1;
  const drops=this.data.world?.pack.loot[target.name]||[];
  for(const drop of drops)if(!this.data.itemCatalog?.[drop.id]?.unresolvedSourceLoot&&Math.random()*100000<Number(drop.chance||0)){
   const count=1+Math.floor(Math.random()*Math.max(1,Number(drop.countmax||target.level||5)));this.addItem(drop.id,count,'Nhặt được');
  }
  const stage=Number(this.storageValue(50010)),goals=this.shikoHuntGoals();
  if(goals&&Object.hasOwn(goals,target.name)){
   const counts=state.huntCounts||(state.huntCounts={}),goal=goals[target.name];
   counts[target.name]=Math.min(goal,Math.max(0,Number(counts[target.name])||0)+1);
   if(Object.entries(goals).every(([name,required])=>(counts[name]||0)>=required)){
    state.storage[50010]=stage+1;this.message('Đã hạ đủ Pokémon. Trở về gặp Shiko Erye.');
   }
  }
 };
 W.prototype.tick=function(ms){
  tick.call(this,ms);
  const battle=this.gymBattle;
  if(battle&&battle.index<battle.team.length&&this.distance(this.player,battle.origin)>12){
   for(const w of this.wild)if(w.gym){w.alive=false;w.respawn=Infinity;}
   this.gymBattle=null;
   this.storyState().storage[40006]=-1;
   if(this.target?.gym)this.cancelTarget();
   this.message('Trận đấu đã kết thúc vì rời đấu trường.');
  }
  if(this._nextGym){this._nextGym=false;this.nextGymOpponent();}
 };
 function fromLua(L,index,depth=0){
  const lua=root.fengari.lua,t=lua.lua_type(L,index);if(t===lua.LUA_TNIL)return null;
  if(t===lua.LUA_TBOOLEAN)return lua.lua_toboolean(L,index);if(t===lua.LUA_TNUMBER)return lua.lua_tonumber(L,index);
  if(t===lua.LUA_TSTRING)return root.fengari.to_jsstring(lua.lua_tolstring(L,index));
  if(t===lua.LUA_TFUNCTION){lua.lua_pushvalue(L,index);return {__luaCallback:root.fengari.lauxlib.luaL_ref(L,lua.LUA_REGISTRYINDEX)};}
  if(t!==lua.LUA_TTABLE||depth>5)return null;
  const at=lua.lua_absindex(L,index),obj={};lua.lua_pushnil(L);while(lua.lua_next(L,at)){obj[String(fromLua(L,-2,depth+1))]=fromLua(L,-1,depth+1);lua.lua_pop(L,1);}return obj;
 }
 function push(L,value){
  const {lua,to_luastring:ls}=root.fengari;
  // Fengari5.3 otherwise formats integer coordinates as1191.0, breaking source
  // position-string table keys. Preserve fractions and values outside its int32 range.
  if(value==null)lua.lua_pushnil(L);else if(typeof value==='boolean')lua.lua_pushboolean(L,value);else if(typeof value==='number'){if(Number.isInteger(value)&&value>=-2147483648&&value<=2147483647)lua.lua_pushinteger(L,value);else lua.lua_pushnumber(L,value);}else if(typeof value==='string')lua.lua_pushstring(L,ls(value));
  else{lua.lua_newtable(L);for(const [k,v]of Object.entries(value)){if(Array.isArray(value))lua.lua_pushinteger(L,Number(k)+1);else if(/^\d+$/.test(k))lua.lua_pushinteger(L,Number(k));else lua.lua_pushstring(L,ls(k));push(L,v);lua.lua_settable(L,-3);}}
 }
 // Owner Build30: substitute only the old Casino prize, without editing the archive.
 function npcDialogueSource(world,npc){
  const raw=world.data.originalScripts?.[npc.script];
  if(!world.data.content||npc.script!=='casino.lua'||!raw)return raw;
  if(!/\bdratini\b/i.test(raw)||!/\bporygon\b/i.test(raw)||!/\b30000\b/.test(raw))throw Error('Casino reward source changed; review Eevee substitution.');
  return raw.replace(/\bdratini\b/gi,word=>word===word.toUpperCase()?'EEVEE':word[0]===word[0].toUpperCase()?'Eevee':'eevee');
 }
 class Session{
  constructor(world,npc){
   this.world=world;this.npc=npc;this.messages=[];this.items={};this.nextUid=1000;this.pendingTravel=null;
   const F=root.fengari;if(!F)throw Error('Bộ chạy hội thoại chưa được nạp.');
   const {lua,lauxlib,lualib,to_luastring:ls,to_jsstring:js}=F;this.L=lauxlib.luaL_newstate();lualib.luaL_openlibs(this.L);
   const L=this.L;const register=(name,fn)=>{lua.lua_pushjsfunction(L,()=>{try{const args=[];for(let i=1;i<=lua.lua_gettop(L);i++)args.push(fromLua(L,i));const result=fn(...args);push(L,result);return 1;}catch(error){return lauxlib.luaL_error(L,ls(error.message));}});lua.lua_setglobal(L,ls(name));};
   const member=()=>world.team[world.active],item=uid=>this.items[uid]||{},storage=()=>world.storyState().storage;
   const money=n=>Math.round(Number(n)/100),say=text=>{if(text!=null)this.messages.push(String(text));return true;};
   const functions={
    selfSay:say,doPlayerSendTextMessage:(_,__,text)=>say(text),getPlayerStorageValue:(_,id)=>world.storageValue(id),setPlayerStorageValue:(_,id,v)=>{if(id===50010&&(v===3||v===6))world.storyState().huntCounts={};storage()[id]=v;return true;},
    getDistanceToCreature:()=>world.distance(world.player,npc),getNpcId:()=>2,getNpcName:()=>npc.name,getCreatureName:id=>id===2?npc.name:id===3?world.form().name:'Bạn',getPlayerName:()=>'Bạn',getPlayerLevel:()=>member().level,getPlayerSkillLevel:()=>member().level,
    getPlayerMoney:()=>world.walletMinor(),doPlayerRemoveMoney:(_,n)=>{const amount=Number(n);return Number.isSafeInteger(amount)&&amount>=0&&world.changeWalletMinor(-amount);},doPlayerAddMoney:(_,n)=>{const amount=Number(n);return Number.isSafeInteger(amount)&&amount>=0&&world.changeWalletMinor(amount);},
    getPlayerItemCount:(_,id)=>world.itemCount(id),doPlayerAddItem:(_,id,count)=>world.addItem(id,count||1),doPlayerRemoveItem:(_,id,count)=>world.removeItem(id,count||1),
    getCreatureSummons:()=>world.summoned?[3]:[],isCreature:id=>[1,2,3].includes(id),getThingPos:id=>({...id===2?npc:id===3?world.pet:world.player}),getTilePzInfo:p=>world.safe(p),
    getCreatureMaxHealth:()=>100,getCreatureHealth:id=>id===3?member().hp:world.player.hp,doCreatureAddHealth:(id,hp)=>{if(id===3)member().hp=clamp(member().hp+hp,0,100);else world.player.hp=clamp(world.player.hp+hp,0,100);return true;},getCreatureMana:()=>0,
    getPlayerSex:()=>world.storyState().sex,doPlayerSetSex:(_,sex)=>{world.storyState().sex=sex;return true;},getPlayerVocation:()=>Number(world.storageValue(60001)),doPlayerSetVocation:(_,rank)=>{storage()[60001]=rank;return true;},getPlayerVocationName:()=> 'Huấn luyện viên',
    doMakePokeBall:(_,name,stats)=>world.givePokemon(name,stats?.level||5),doPlayerAddExperience:(_,xp)=>{world.storyState().trainerXp+=Number(xp)||0;member().xp+=Number(xp)||0;while(member().level<100&&member().xp>=member().level*20){member().xp-=member().level*20;member().level++;}return true;},
    doCreateItemEx:id=>{const uid=this.nextUid++;this.items[uid]={itemid:id,uid,attributes:{}};return uid;},doItemSetAttribute:(uid,k,v)=>{const it=item(uid);if(!it.attributes)it.attributes={};it.attributes[k]=v;return true;},getItemAttribute:(uid,k)=>item(uid).attributes?.[k]??null,
    doPlayerAddItemEx:(_,uid)=>{const it=item(uid),pk=it.attributes?.pkname;if(pk)world.givePokemon(pk,it.attributes.level||5);else world.addItem(it.itemid);return true;},doTransformItem:(uid,id)=>{item(uid).itemid=id;return true;},
    getPlayerSlotItem:(_,slot)=>slot===8?{uid:900,itemid:2222}:slot===3?{uid:901,itemid:1988}:{uid:0,itemid:0},getItemsInContainerByName:()=>[],getItemName:uid=>uid===900?'poke ball':world.data.world.pack.itemNames[item(uid).itemid]||'emty ball',getItemNameById:id=>world.data.world.pack.itemNames[id]||String(id),
    getPokeName:()=>world.form().key,getPokeMoves:()=>world.form().moves,getBoostLevel:()=>0,getBallInfo:()=>({level:member().level,name:world.form().name}),getBallStatu:()=>'Pokémon đồng hành',doAddGender:()=>true,doAddStart:()=>true,doBallSetLevel:(uid,level)=>{item(uid).attributes.level=level;return true;},
    getTileItemById:(_,id)=>({uid:id,itemid:id}),doRemoveItem:uid=>world.removeItem(uid,1),doTeleportThing:(id,p)=>{if(id===1)this.pendingTravel={x:p.x,y:p.y,z:p.z};return true;},
    doBattleGym:()=>world.startGym(npc),doBattleGYM:()=>world.startGym(npc),getPlayerCoin:()=>world.itemCount(65002),doPlayerRemoveCoin:(_,n)=>world.removeItem(65002,n),doPlayerAddCoin:(_,n)=>world.addItem(65002,n),
    doNpcSetCreatureFocus:()=>true,selfTurn:()=>true,doSendMagicEffect:()=>true,doSetCreatureOutfit:()=>true,doPlayerSetTown:()=>true,doChangeItem:()=>true,addEvent:()=>true
   };
   functions.doPlayerSetStorageValue=functions.setPlayerStorageValue;functions.getPlayetName=functions.getPlayerName;
   Object.assign(functions,root.BBTKOriginalAPI?.(this,{member,item,storage,say,money})||{});
   // Ronny's paid service changes the trainer, never the active Pokémon.
   if(world.data.content&&npc.script==='ronny.lua')functions.doPlayerSetSex=(_,sex)=>{
    const state=world.storyState(),look=world.trainerOutfit(),entries=world.wardrobeEntries();
    const pair=entries.find(e=>world.ownsOutfit(e)&&(e.male===look||e.female===look))||
     entries.find(e=>e.free||e.id===0);
    if(![0,1].includes(sex)||sex===state.sex||!pair||!world.wearOutfit(pair.id,sex))throw Error('Không thể đổi giới tính lúc này.');
    return true;
   };
   for(const [name,fn]of Object.entries(functions))register(name,fn);
   const helpers=`CONST_SLOT_FEET=8; CONST_SLOT_BACKPACK=3; PLAYERSEX_FEMALE=0; PLAYERSEX_MALE=1; TRUE=true; FALSE=false; MESSAGE_INFO_DESCR=22; MESSAGE_STATUS_CONSOLE_BLUE=27; exhaustion={set=function() end}; function msgcontains(msg,part) return string.find(string.lower(msg),string.lower(part),1,true)~=nil end; function isInArray(t,v) for _,x in pairs(t) do if x==v then return true end end return false end; function isNumber(v) return tonumber(v)~=nil end; function removevn(s) return s end; string.removevn=stripVietnamese or removevn; function string.proper(s) return s:gsub('^%l',string.upper) end; if not isDropableItem then function isDropableItem() return true end end; if not isLockItem then function isLockItem() return false end end`;
   if(lauxlib.luaL_dostring(L,ls(helpers))!==lua.LUA_OK)throw Error(js(lua.lua_tostring(L,-1)));
   let source=npcDialogueSource(world,npc);if(world.data.content&&npc.script==='heal.lua')source=source?.replace('doPlayerSetTown(cid, townpos[strpos].town)','if not townpos[strpos] then townpos[strpos]={town=getPlayerTown(cid),pos=pos} end; doPlayerSetTown(cid, townpos[strpos].town)');if(world.data.content&&npc.script==='helix.lua')source=source?.replace('CONST_SLOT_FEET).itemid >= 0','CONST_SLOT_FEET).itemid <= 0').replace("{'pokeball',","{'poke ball',");if(!source)throw Error('NPC này không có script hội thoại trong dữ liệu gốc.');
   // City2's source heal table uses its temple instead of the actual NPC tile.
   // Alias only the source-proven healer to the original row; keep its machine data.
   const healerAlias=root.BBTKSourceMovements?.healRepair(world.data,npc);
   if(healerAlias){const marker='local machine =';if(!source.includes(marker))throw Error('Source heal table changed.');source=source.replace(marker,'townpos["'+healerAlias.actual.join('/')+'"] = townpos["'+healerAlias.sourceKey.join('/')+'"]\n'+marker);}
   // Original Time Maker show branch selects reward[1] and excludes stage 8.
   // Correct only the earned-title restoration; keep the source reward table and gates.
   if(world.data.content&&npc.script==='time maker.lua'){
    source=source.replace(/(elseif\s+talk_state\s*==\s*3\s+then\s+if\s+msgcontains\(msg,\s*['"]yes['"]\)\s+then\s+if\s+getPlayerStorageValue\(cid,\s*50014\)\s*>\s*0\s+and\s+getPlayerStorageValue\(cid,\s*50014\))\s*<\s*8\s+then(\s*doPlayerSetStorageValue\(cid,\s*60011,\s*)reward\[1\]\.type\)/,
     '$1 <= 8 then$2reward[getPlayerStorageValue(cid, 50014)].type)');
   }
   // Keep the packed source immutable; reject drift rather than silently applying half a fix.
   const patch=(pattern,replacement)=>{
    if(!pattern.test(source))throw Error('Lua NPC source changed: '+npc.script+' / '+pattern);
    source=source.replace(pattern,replacement);
   };
   if(world.data.content&&npc.script==='ronny.lua'){
    patch(/(function onCreatureSay\(cid, type, msg\)\s*)local msg_buy\s*=\s*''\s*/, "local msg_buy = ''\n$1");
    patch(/if tonumber\(msg\) > 0 and tonumber\(msg\) <= 100 then/, 'if tonumber(msg) and tonumber(msg) == math.floor(tonumber(msg)) and tonumber(msg) > 0 and tonumber(msg) <= 100 then');
    patch(/getPlayerItemCount\(cid, 2145\) > diamonds/, 'getPlayerItemCount(cid, 2145) >= diamonds');
    patch(/if getPlayerItemCount\(cid, 2145\) >= 5 then/, 'if getPlayerItemCount(cid, 2145) >= 5 and (getPlayerSex(cid) == 0 or getPlayerSex(cid) == 1) then\n doPlayerRemoveItem(cid, 2145, 5)');
   }
   if(world.data.content&&npc.script==='casino.lua'){
    patch(/getPlayerMoney\(cid\)\*100 >= tonumber\(msg\)/, 'getPlayerMoney(cid) >= tonumber(msg)*100');
    patch(/if isNumber\(msg\) then/g, 'if isNumber(msg) and tonumber(msg) == math.floor(tonumber(msg)) and tonumber(msg) > 0 then');
   }
   if(world.data.content&&npc.script==='bike.lua'){patch(/20\.000\$/, '2.000$');}
   if(world.data.content&&npc.script==='lock ball.lua'){
    patch(/if tonumber\(msg\) >= 1 and tonumber\(msg\) <= 30 then/, 'if tonumber(msg) and tonumber(msg) == math.floor(tonumber(msg)) and tonumber(msg) >= 1 and tonumber(msg) <= 30 then');
   }
   if(world.data.content&&npc.script==='hugh.lua'){
    patch(/if string.find\(msg, 'hi'\) then/, "if msg == 'hi' then");
    patch(/(\[12992\][^\n]*?name\s*=\s*)([^\n]+?)(\},)/, '$1{$2}$3');
   }
   if(world.data.content&&npc.script==='rikando.lua'){
    patch(/getPlayerItemCount\(cid, 2145\) > diamonds/, 'getPlayerItemCount(cid, 2145) >= diamonds');
    patch(/local item = msg:sub\(5 , #msg\)/, 'itemid = 0; talk_state = 0\n local item = msg:sub(5 , #msg)');
   }
   if(world.data.content&&npc.script==='champion booster.lua'){
    patch(/200,000 dollars/, '800,000 dollars');
    patch(/\{'pokeball',/, "{'pokeball','poke ball',");
   }
   if(world.data.content&&npc.script==='helix.lua'){
    patch(/'maste ball'/, "'maste ball','master ball'");
   }
   if(world.data.content&&npc.script==='color ball.lua'){
    // Retain the original numeric price; accept the exact advertised balance.
    patch(/getPlayerMoney\(cid\) > colorball\[msg\]\.cost\*100/, 'getPlayerMoney(cid) >= colorball[msg].cost*100');
   }
   if(lauxlib.luaL_dostring(L,ls(source))!==lua.LUA_OK)throw Error(js(lua.lua_tostring(L,-1)));
   lua.lua_sethook(L,()=>lauxlib.luaL_error(L,ls('Hội thoại vượt giới hạn xử lý.')),lua.LUA_MASKCOUNT,200000);
  }
  releaseCallback(ref){const {lua,lauxlib}=root.fengari;lauxlib.luaL_unref(this.L,lua.LUA_REGISTRYINDEX,ref);}
  invokeCallback(ref,args){const {lua,to_jsstring:js}=root.fengari,L=this.L;try{lua.lua_rawgeti(L,lua.LUA_REGISTRYINDEX,ref);for(const arg of args)push(L,arg);if(lua.lua_pcall(L,args.length,0,0)!==lua.LUA_OK){this.world.message('Sự kiện NPC bị hủy: '+js(lua.lua_tostring(L,-1)));lua.lua_pop(L,1);}}finally{this.releaseCallback(ref);}}
  reject(error){this.failed=true;this.pendingTravel=null;this.world.message('Giao dịch bị hủy; tiền, vật phẩm và tiến trình được giữ nguyên.');return {ok:false,messages:['Giao dịch không thành công. Tiền và vật phẩm được giữ nguyên. Hãy đóng và mở lại cửa sổ.'],error:error.message};}
  async say(text){
   if(this.failed)return {ok:false,messages:['Hãy đóng và mở lại hội thoại để tiếp tục.'],error:'Session invalidated after unsupported operation'};
   const world=this.world;
   const word=String(text).trim().toLowerCase(),ronny=this.npc.script==='ronny.lua',shirye=this.npc.script==='champion booster.lua',helix=this.npc.script==='helix.lua',conversion=shirye||helix;
   this.messages=[];this.pendingTravel=null;this.lastItemGrant=null;
   try{
    if(world.data.content){
     // Original onThink drops focus outside the NPC's range. No global NPC
     // onThink runs here, so revalidate each request before entering Lua.
     if(this.npc.z!==world.player.z||world.distance(world.player,this.npc)>=4)throw Error('Hãy đến gần NPC để giao dịch.');
    }
    if(world.data.content&&(ronny||conversion)){
     if((word.includes('yes')||ronny&&Number.isFinite(Number(word)))&&(world.gymBattle||world.travelling||world.travelState?.()))throw Error('Không thể giao dịch khi đang di chuyển hoặc chiến đấu đặc biệt.');
     if(conversion&&(word==='no'||word==='bye'||helix&&word==='battle'))this.championQuote=null;
     if(conversion&&word.includes('tell more'))this.championQuote={member:world.team[world.active],key:world.team[world.active]?.key};
     if(conversion&&word.includes('yes')&&this.championQuote&&(world.team[world.active]!==this.championQuote.member||world.team[world.active]?.key!==this.championQuote.key))throw Error('Pokémon đã thay đổi; hãy hỏi lại giá.');
    }
   }catch(error){return this.reject(error);}
   const eventCheckpoint=new Set(world.luaEvents||[]),fields=['story','team','coins','balls','player','active','summoned','transform','pet','path','_combatBanks'],snapshot=Object.fromEntries(fields.map(k=>[k,clone(k==='story'?world.storyState():world[k])])),seen=new Set(world.seen),wildLength=world.wild.length,previousTarget=world.target,previousGym=world.gymBattle;
   const {lua,to_luastring:ls,to_jsstring:js}=root.fengari,L=this.L;
   try{
    lua.lua_getglobal(L,ls('onCreatureSay'));lua.lua_pushinteger(L,1);lua.lua_pushinteger(L,1);lua.lua_pushstring(L,ls(text.slice(0,200)));
    if(lua.lua_pcall(L,3,0,0)!==lua.LUA_OK){const error=js(lua.lua_tostring(L,-1));lua.lua_pop(L,1);throw Error(error);}
    this.finishMutation?.();
    if(conversion&&word.includes('yes')&&this.championQuote){
     if(world.team[world.active]?.key!==this.championQuote.key)world.cancelTarget();
     this.championQuote=null;
    }
    if(this.pendingTravel){if(this.npc.script==='roa.lua'){if(world.coins<200)throw Error('Chưa đủ 200 xu đi thuyền.');world.coins-=200;}const p=this.pendingTravel;if(!await world.data.world.travel(p.x,p.y,p.z)||world.data.content&&!world.canWalk(p.x,p.y,p.z))throw Error('Điểm đến không hợp lệ trong map gốc.');Object.assign(world.player,p);world.cancelTarget();world.path=[];world.placePet();if(this.npc.script==='saffari.lua')world.beginSafariDittoSession?.();}
    return {ok:true,messages:this.messages};
   }catch(error){world.cancelLuaEvents?.(e=>e.session===this&&!eventCheckpoint.has(e));for(const k of fields)world[k]=snapshot[k];world.seen=seen;world.wild.length=wildLength;world.target=previousTarget;world.gymBattle=previousGym;return this.reject(error);}
  }
 }
 root.BBTKStory={Session,npcDialogueSource};if(typeof module!=='undefined')module.exports=root.BBTKStory;
})(typeof globalThis!=='undefined'?globalThis:this);
