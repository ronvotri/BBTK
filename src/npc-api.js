/* Local equivalents for original NPC services; mutations participate in turn rollback. */
(function(root){
 const W=root.BBTKCore.World,cap=(n,a,b)=>Math.max(a,Math.min(b,n)),copy=v=>JSON.parse(JSON.stringify(v)),genderRules=new WeakMap();
 function sourceGiftGender(c,name,helper,random){
   let rules=genderRules.get(c);if(!rules){rules={};genderRules.set(c,rules);}
   if(!rules[helper]){
    const source=helper==='make'?c.scripts['lib/bbtk function.lua']?.split('function getSexByName(name)')[1]?.split('function ')[0]:c.scripts['lib/game rate.lua'];
    if(!source)throw Error('Thiếu nguồn giới tính Pokémon.');
    const table={};for(const [group,value]of [['male','male'],['female','female'],['genderless','none']]){
     const body=source.match(new RegExp('local\\s+'+group+'\\s*=\\s*\\{([^}]+)\\}'))?.[1];if(!body)throw Error('Bảng giới tính gốc đã thay đổi.');
     for(const match of body.matchAll(/['"]([^'"]+)['"]/g))table[match[1]]=value;
    }rules[helper]=table;
   }
   return rules[helper][String(name).toLowerCase()]||(random()<.5?'male':'female');
   }
 const masteryTypes={2:'rock',3:'water',4:'electric',5:'ghost',6:'grass',7:'poison',8:'psychic',9:'fighting',10:'fire',11:'ground',12:'normal',13:'dragon',14:'bug',15:'ice',16:'flying',17:'steel',18:'dark'},masteryNames={rock:'đá',water:'nước',electric:'điện',ghost:'ma',grass:'cỏ',poison:'độc',psychic:'siêu linh',fighting:'giác đấu',fire:'lửa',ground:'đất',normal:'thường',dragon:'rồng',bug:'bọ',ice:'băng',flying:'bay',steel:'thép',dark:'bóng tối'};
 W.prototype.masteryType=function(){return masteryTypes[Number(this.storyState().vocation)]||null;};
 W.prototype.masteryName=function(){const type=this.masteryType();return type?'Bậc thầy '+masteryNames[type]:'Huấn luyện viên';};
 root.BBTKOriginalAPI=function(session,helpers){
  const world=session.world,c=world.data.content;if(!c)return {};const {item,say}=helpers,member=()=>world.team[world.active],resolve=uid=>uid===900?member():uid>=10000&&uid<10006?world.team[uid-10000]:null;
  // Distinct source helpers: doMakePokeBall uses getSexByName, while
  // doAddGender without an explicit value uses the game-rate tables.
  const genderForBall=(name,helper)=>sourceGiftGender(c,name,helper,()=>world.random());
  const locked=m=>!!(m?.locked&&(!(Number(m.lockUntil)>0)||Number(m.lockUntil)>Date.now()/1000));
  const fullName=m=>world.catalog[m?.key]?.name||'',charged=m=>m?.ballStyle||c.ballRules[m?.caughtBall||2147]?.ball||2222;
  const attributes=uid=>{
   const m=resolve(uid);if(!m){const bound=world.boundBall?.(uid);return {...item(uid).attributes,...(bound?{unique:bound.owner}:{})};}
   return {...m,...(m.sourceTraits||{}),...(root.BBTKOwnership.unique(m)!==null?{unique:root.BBTKOwnership.unique(m)}:{}),pkname:fullName(m),petname:m.nickname||'none',hp:m.hp+'/100',boost:m.boost||0,gender:m.gender||'none',level:m.level,description:'[ '+fullName(m)+' ] '+(m.gender==='female'?'[F]':'[M]')+' Stats:level='+(m.level||1)+',boost='+(m.boost||0),lock:locked(m)?(Number.isFinite(Number(m.lockUntil))&&Number(m.lockUntil)>0?'Time: '+Math.floor(Number(m.lockUntil)):'Legacy lock'):null};
  };
  const setAttribute=(uid,k,v)=>{const m=resolve(uid);if(!m){if(k==='unique'&&session.lastItemGrant?.id===Number(uid)){world.bindSourceBalls(Number(uid),session.lastItemGrant.count,String(v));session.lastItemGrant=null;}const it=item(uid);it.attributes=it.attributes||{};it.attributes[k]=v;return true;}
   if(k==='unique'){m.unique=root.BBTKOwnership.clean(v);return true;}
   if(k==='pkname'){const key=String(v).toLowerCase();if(!world.catalog[key])throw Error('Dạng Pokémon chưa có dữ liệu: '+v);m.key=key;}
   else if(k==='boost')m.boost=cap(Number(v)||0,0,50);else if(k==='level')m.level=cap(Math.floor(Number(v)||1),1,100);else if(k==='petname')m.nickname=String(v).slice(0,32);else if(k==='gender')m.gender=String(v);else if(k==='lock'){m.lockUntil=Number(String(v).match(/Time:\s*(\d+)/)?.[1])||0;m.locked=!!v&&(!m.lockUntil||m.lockUntil>Date.now()/1000);}
   else if(root.BBTKSourceTraits&&[...root.BBTKSourceTraits.keys,'restype','respoint'].includes(k)){m.sourceTraits=root.BBTKSourceTraits.clean({...Object.fromEntries(root.BBTKSourceTraits.keys.map(key=>[key,0])),restype:'none',respoint:0,...m.sourceTraits,[k]:v});}
   else if(k==='hp'){const [hp,max]=String(v).split('/').map(Number);if(Number.isFinite(hp)&&max>0)m.hp=cap(hp/max*100,0,100);}
   else if(/^m\d+$/.test(k)){const index=Number(k.slice(1))-1;m.recharge=m.recharge||{};m.recharge[m.key]=m.recharge[m.key]||{};m.recharge[m.key][index]=Math.max(0,Number(v)||0)*1000;world._combatBanks=undefined;}
   else if(/^m\d+name$/.test(k)){m.moveNames=m.moveNames||{};m.moveNames[k.match(/\d+/)[0]]=String(v).slice(0,32);}else if(/^n\d+$/.test(k)){m.moveNames=m.moveNames||{};m.moveNames[k.slice(1)]=String(v).slice(0,32);}else if(!['name','description'].includes(k)){m.attributes=m.attributes||{};m.attributes[k]=v;}return true;
  };
  const transform=(uid,id)=>{const m=resolve(uid);if(m)m.ballStyle=Number(id);else item(uid).itemid=Number(id);return true;};
  const give=(name,stats,sex)=>{
   const key=String(name).toLowerCase();if(!world.catalog[key])throw Error('Dạng Pokémon chưa có: '+name);
   if(session.removingMember!==undefined){const index=session.removingMember,old=world.team[index];world.team[index]={...old,key};session.removingMember=undefined;world.seen.add(key);world._combatBanks=undefined;world.cooldowns=world.combatBank();world.transform=null;world.placePet();return true;}
   const level=typeof stats==='number'?stats:stats&&typeof stats==='object'?stats.level:Number(String(stats??'').match(/level[=: ]+(\d+)/i)?.[1])||5;
   const gender=stats&&typeof stats==='object'&&['male','female','none'].includes(stats.gender)?stats.gender:sex==null?genderForBall(key,'make'):sex===4?'male':sex===5?'female':'none';
   const boxed=world.team.length>=6,result=world.givePokemon(key,level??5,stats&&typeof stats==='object'?root.BBTKSourceTraits?.clean(stats):null),gift=boxed?world.storyState().box.at(-1):world.team.at(-1);
   gift.gender=gender;gift.genderAssigned=true;const ownership=root.BBTKOwnership.unique(stats);if(ownership!==null)gift.unique=ownership;return result;
  };
  session.finishMutation=()=>{if(session.removingMember!==undefined){if(world.team.length<=1)throw Error('Không bán Pokémon cuối cùng trong đội.');world.team.splice(session.removingMember,1);session.removingMember=undefined;world.refreshPcParty(Math.min(world.active,world.team.length-1));}};
  const remove=(uid,n=1)=>{const m=resolve(uid);if(m){if(locked(m))throw Error('Pokémon đang khóa.');session.removingMember=world.team.indexOf(m);return true;}return world.removeItem(item(uid).itemid||uid,n);};
  const nameToId=name=>{const key=String(name).toLowerCase();return Number(Object.keys(c.itemMetadata).find(id=>c.itemMetadata[id].name.toLowerCase()===key))||0;};
  const moves=name=>{const s=world.catalog[String(name).toLowerCase()]||world.form(),profile=world.activeMoves(),result={Max:Math.min(10,s.moves.length)};s.moves.slice(0,10).forEach((m,i)=>result['m'+(i+1)]={...m});return result;};
  const functions={
   getPlayerSlotItem:(_,slot)=>slot===8?{uid:900,itemid:charged(member())}:slot===3||slot===5?{uid:901,itemid:1988}:{uid:0,itemid:0},
   getItemAttribute:(uid,k)=>attributes(uid)[k]??null,doItemSetAttribute:setAttribute,doTransformItem:transform,
   getItemName:uid=>{const m=resolve(uid);return m?c.itemMetadata[charged(m)]?.name||'poke ball':c.itemMetadata[item(uid).itemid||uid]?.name||'item';},getItemNameById:id=>c.itemMetadata[id]?.name||String(id),getItemIdByName:nameToId,
   getItemsInContainerByName:(_,name)=>world.team.map((m,i)=>({m,uid:i===world.active?900:10000+i})).filter(({m})=>(c.itemMetadata[charged(m)]?.name||'poke ball')===name).map(x=>x.uid),
   getBoostLevel:()=>member().boost||0,getBallInfo:uid=>({...attributes(uid),name:fullName(resolve(uid)||member())}),getBallStatu:uid=>attributes(uid).description||'Pokémon',
   getPokeName:()=>fullName(member()),getPokeMoves:moves,getCatchRate:name=>c.catchRates?.[String(name).toLowerCase()]||c.catchRates?.[member().key]||45,
   doMakePokeBall:(_,name,stats,sex)=>give(name,stats,sex),doRemoveItem:remove,isDropableItem:uid=>!locked(resolve(uid))&&attributes(uid).unique==null,isUniqueItem:uid=>attributes(uid).unique!=null,isLockItem:uid=>locked(resolve(uid)),
   doPlayerAddItemEx:(_,uid)=>{const it=item(uid),a=it.attributes||{};if(a.pkname)return give(a.pkname,a);if(a.item_id){const packages=world.storyState().packages||(world.storyState().packages={});(packages[it.itemid]||(packages[it.itemid]=[])).push({itemId:Number(a.item_id)});}if(it.itemid===2331){const s=world.storyState();s.proBoxes=s.proBoxes||[];s.proBoxes.push(session.npc.script==='bill.lua'&&a.type==='leaf'?'grass':a.type||'normal');}functions.doPlayerAddItem(1,it.itemid,1);return true;},
   doPlayerRemoveItem:(_,id,n=1)=>{if(!Number.isSafeInteger(Number(n))||Number(n)<1||world.itemCount(id)<Number(n))throw Error('Không đủ vật phẩm.');return world.removeItem(id,Number(n));},
   doPlayerAddItem:(_,id,n=1)=>{
    if(!Number.isSafeInteger(Number(n))||Number(n)<1||world.itemCount(id)+Number(n)>(Number(id)===2147?9999:999999))throw Error('Túi đã đạt giới hạn.');
    // These reviewed NPCs grant purchased items, not mandatory quest rewards.
    // Check after payment so a fully consumed payment stack can free a slot.
    // Session.say rolls back currency, inventory and progress on rejection.
    if(['ronny.lua','casino.lua','rikando.lua'].includes(session.npc.script)&&!world.canReceiveBagStack(id,{allowUpgrade:session.npc.script==='rikando.lua'&&Number(n)===1}))throw Error(world.bagFullMessage());
    // The original Rikando Lua charges diamonds before granting a bag. This
    // ledger is part of Session.say's story snapshot, so any failure rolls back both.
    if(session.npc.script==='rikando.lua'){
     if(Number(n)!==1||!world.isRikandoBag(id))throw Error('Giao dịch túi không hợp lệ.');
     world.recordRikandoBagPurchase(id);
    }
    const result=world.addItem(Number(id),Number(n));session.lastItemGrant={id:Number(id),count:Number(n)};return result;
   },
   doPlayerRemoveMoney:(_,raw)=>{const amount=Math.round(Number(raw)/100);if(!Number.isSafeInteger(amount)||amount<0||world.coins<amount)throw Error('Không đủ tiền.');world.coins-=amount;return true;},
   doPlayerAddMoney:(_,raw)=>{const n=Math.round(Number(raw)/100);if(!Number.isFinite(n)||n<0||world.coins+n>999999)throw Error('Ví đã đạt giới hạn hoặc tiền thưởng không hợp lệ.');world.coins+=n;return true;},
   doSetCreatureOutfit:(id,outfit,duration)=>{if(id===2){const npc=world.npcs.find(n=>n.id===session.npc.id);if(!world.setNpcOutfit(npc,Number(outfit?.lookType),Number(duration)))throw Error('Tư thế NPC chưa có dữ liệu gốc.');return true;}if(id!==1)return true;if(Number(duration)>0)world.previewOutfit={id:Number(outfit?.lookType)||159,until:Date.now()+Number(duration)};else world.storyState().outfit=Number(outfit?.lookType)||null;return true;},getCreatureOutfit:()=>({lookType:world.trainerOutfit()||159}),
   doPlayerSetTown:(_,id)=>world.registerSourceTown(id),getPlayerTown:()=>world.storyState().town||1,getTownTemplePosition:id=>world.sourceTemple(id??world.storyState().town??1),
   getPlayerVocation:()=>world.storyState().vocation||1,doPlayerSetVocation:(_,rank)=>{const type=masteryTypes[Number(rank)];if(session.npc.script==='bill.lua'&&!world.data.sourceProBox?.order?.some(row=>row.type===type))throw Error('Hệ này chưa có hộp Pokémon phù hợp. Tiến trình được giữ nguyên.');world.storyState().vocation=Number(rank);world.storyState().masterType=Number(rank);return true;},getPlayerVocationName:()=>world.masteryName(),
   getPlayerSkillLevel:(_,id)=>id===6?(world.storyState().coliseumLevel||0):member().level,getPokeLevel:()=>member().level,
   doPlayerAddSkillTry:(_,__,n)=>{world.storyState().coliseumLevel=cap((world.storyState().coliseumLevel||0)+Number(n),0,250);return true;},
   doPlayerAddExperience:(_,xp)=>{world.storyState().trainerXp+=Math.max(0,Number(xp)||0);return true;},
   getCreatureMaxHealth:()=>100,getCreatureHealth:id=>id===3?member().hp:world.player.hp,doCreatureAddHealth:(id,n)=>{if(id===3){member().hp=cap(member().hp+Number(n),0,100);world.clearMemberStatuses(member());}else world.player.hp=cap(world.player.hp+Number(n),0,100);return true;},
   doSendMagicEffect:(p,id)=>{world.nativeEffect(id,p);return true;},doChangeBall:()=>true,doRemoveMoves:()=>true,
   doChangeItem:()=>true,getConfigInfo:name=>name==='maximumDoorLevel'?50000:null,getCreatureCondition:()=>false,
   getPlayerGroupId:()=>1,getPlayerGUID:()=>1,isPlayer:id=>id===1,isMonster:id=>id===3,isNpc:id=>id===2,isPremium:()=>true,
   addEvent:(fn,delay,...args)=>{if(!fn?.__luaCallback)return false;world.luaEvents=world.luaEvents||[];if(world.luaEvents.length>=100){session.releaseCallback(fn.__luaCallback);throw Error('Quá nhiều sự kiện hội thoại.');}const battle=['gym.lua','helix.lua','shiko.lua'].includes(session.npc.script)?world.gymBattle:null;world.luaEvents.push({session,ref:fn.__luaCallback,args,at:world.clock+cap(Number(delay)||0,0,120000),battle});return true;},
   doPlayerPopupFYI:(_,text)=>say(text),doPlayerSendCancel:(_,text)=>say(text),doPlayerSendDefaultCancel:(_,text)=>say(text),
   getNpcName:()=>session.npc.name,getNpcId:()=>2,getCreatureName:id=>id===2?session.npc.name:id===3?fullName(member()):'Bạn',
   stripVietnamese:text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D'),
   getPokeInfo:name=>world.catalog[String(name).toLowerCase()]||world.form(),getDexInfo:name=>(world.catalog[String(name).toLowerCase()]||world.form()).dex,
   doAddGender:(uid,gender)=>{const target=resolve(uid)||session.items[uid];if(!target)throw Error('Không tìm thấy bóng Pokémon.');return setAttribute(uid,'gender',gender??genderForBall(attributes(uid).pkname,'rate'));},doAddStart:uid=>{if(!root.BBTKSourceTraits)throw Error('Thiếu helper chỉ số gốc.');const value=root.BBTKSourceTraits.roll(c,attributes(uid).pkname,()=>world.random());for(const [key,v]of Object.entries(value))setAttribute(uid,key,v);setAttribute(uid,'exp',0);setAttribute(uid,'hp','100/100');return 0;}
  };
  functions.setPlayerStorageValue=(_,id,v)=>{if(Number(id)===60003&&Number(v)>0)world.storyState().safariOrigin={x:world.player.x,y:world.player.y,z:world.player.z};if(Number(id)===50010&&(Number(v)===3||Number(v)===6))world.storyState().huntCounts={};if(Number(id)===60001&&Number(world.storageValue(id))>=19&&Number(v)<=18)return true;world.storyState().storage[id]=v;return true;};functions.doPlayerSetStorageValue=functions.setPlayerStorageValue;functions.doPlayerAddCoin=(_,n)=>functions.doPlayerAddItem(1,2157,n);functions.doPlayerRemoveCoin=(_,n)=>functions.doPlayerRemoveItem(1,2157,n);
  functions.doPlayerAddExp=functions.doPlayerAddExperience;return functions;
 };
 root.BBTKOriginalAPI.sourceGiftGender=sourceGiftGender;
 W.prototype.cancelLuaEvents=function(predicate){let removed=0;this.luaEvents=(this.luaEvents||[]).filter(e=>{if(!predicate(e))return true;e.session.releaseCallback(e.ref);removed++;return false;});return removed;};
 const tick=W.prototype.tick;W.prototype.tick=function(ms){
  tick.call(this,ms);if(!this.luaEvents?.length)return;
  // Retain excess due work: the old filter removed it before slice(0,10).
  this.cancelLuaEvents(e=>e.battle&&e.battle!==this.gymBattle);
  const watched=this.gymBattle&&this.luaEvents.some(e=>e.battle===this.gymBattle);
  const ready=this.luaEvents.filter(e=>e.at<=this.clock).sort((a,b)=>a.at-b.at).slice(0,10),selected=new Set(ready);this.luaEvents=this.luaEvents.filter(e=>!selected.has(e));
  for(const e of ready){if(e.battle&&e.battle!==this.gymBattle)e.session.releaseCallback(e.ref);else e.session.invokeCallback(e.ref,e.args);}
  // Original AFK callbacks revoke storage40006; end the corresponding local bout.
  if(watched&&this.gymBattle&&Number(this.storageValue(40006))<0){for(const w of this.wild)if(w.gym){w.alive=false;w.respawn=Infinity;}this.gymBattle=null;this._nextGym=false;if(this.target?.gym)this.cancelTarget();this.message('Trận đấu kết thúc vì quá thời gian gọi Pokémon.');}
  this.cancelLuaEvents(e=>e.battle&&e.battle!==this.gymBattle);
 };
})(typeof globalThis!=='undefined'?globalThis:this);
