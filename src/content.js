/* Original definitions are inputs to the local simulation, never server processes. */
(function(root){
 const key=root.BBTKCore.key;
 // Lua IDs are zero-based, as are content.effects keys. Capture-only sheets must never
 // be enqueued as generic magic effects. ID 21 is also quarantined: reported as a
 // ball-looking animation when opening a door. Keep original catch rendering intact.
 const captureCache=new WeakMap();
 function captureEffectIds(content){
  if(!content)return new Set();
  if(captureCache.has(content))return captureCache.get(content);
  const ids=new Set([3,4,9,10,12,13,15,16,21,195,196]);
  for(const rule of Object.values(content.ballRules||{}))for(const raw of [rule.oncatch,rule.onfail])if(raw!==null&&raw!==undefined&&raw!==''&&Number.isInteger(Number(raw))&&Number(raw)>=0)ids.add(Number(raw));
  const sheets=new Set([...ids].map(id=>content.effects?.[id]?.src).filter(Boolean));
  for(const [id,meta]of Object.entries(content.effects||{}))if(meta.src&&sheets.has(meta.src))ids.add(Number(id));
  captureCache.set(content,ids);return ids;
 }

 // Strict recognizer for straight-line source visuals. Never execute server Lua or
 // interpret unknown calls, branches, loops, arbitrary expressions or numeric args.
 const visualAuditCache=new WeakMap(),visualRuleCache=new WeakMap();
 function parseDirectVisualBlock(block,content){
  const reject=reason=>({plan:null,reason});
  if(/--\[\[|\[\[/.test(block))return reject('long-comment-or-string');
  const lines=block.split(/\r?\n/).map(l=>l.replace(/--.*$/,'').trim()).filter(Boolean);
  if(!/^function\s+onCastSpell\s*\(\s*cid\s*,\s*target\s*\)$/.test(lines[0]||'')||lines.at(-1)!=='end')return reject('non-standard-function');
  const events=[],projectiles=[],helpers=[];let targetDamage=0,targetInteraction=false;
  const pos=String.raw`getThingPos\(\s*(cid|target|getCreatureTarget\(\s*cid\s*\))\s*\)`;
  const entity=String.raw`(target|getCreatureTarget\(\s*cid\s*\))`;
  const number=String.raw`-?\d+(?:\.\d+)?`;
  const literal=String.raw`(?:-?\d+(?:\.\d+)?|'[a-zA-Z0-9 _-]+'|"[a-zA-Z0-9 _-]+"|true|false|nil)`;
  const magic=new RegExp('^doSendMagicEffect\\(\\s*'+pos+'\\s*,\\s*(\\d+)\\s*\\)\\s*;?
  const species=Object.fromEntries(data.species.map(s=>[s.key,s]));
  for(const s of data.species){s.dexBase=s.key;for(const move of s.moves)move.originalRule=content.moves[move.move.toLowerCase()]||null;}
  data.extraSpecies=[];
  for(const [key,form] of Object.entries(content.forms||{})){const base=species[form.base];if(!base)continue;data.extraSpecies.push({...base,key,name:form.name,sourceLook:form.look,dexBase:form.base,moves:base.moves.map(m=>({...m}))});}
  const lee=species.hitmonlee;if(lee)data.extraSpecies.push({...lee,key:'tyrogue',name:'Tyrogue',id:236,hp:35,atk:35,def:35,spatk:35,spdef:35,sourceLook:627,dexBase:'tyrogue',type1:'fighting',type2:'none',moves:lee.moves.slice(0,6).map((m,i)=>({...m,lvl:Math.min(m.lvl,1+i*5)})),dex:{hm:'Headbutt',info:'Pokémon phần thưởng của thử thách Athena.',evolve:'Luyện tập để phát triển thành một võ sĩ.'}});
  const add=(id,kind,name,extra={})=>{const art=content.images[id];if(!art)return;data.itemCatalog[id]={...data.itemCatalog[id],id:Number(id),kind,name:name||content.itemMetadata[id]?.name||String(id),src:art.src,...extra};};
  for(const [id,rule]of Object.entries(content.ballRules||{}))add(id,'ball',({2147:'Pokéball',2642:'Great Ball',2645:'Super Ball',2146:'Ultra Ball',2644:'Safari Ball',12645:'Mega Ball',12646:'Master Ball'})[id],{ballRate:rule.ballrate,master:Number(id)===12646,oncatch:rule.oncatch,onfail:rule.onfail});
  for(const [id,kind,name]of [[2269,'revive','Revive'],[2275,'medicine','Medicine'],[13097,'evolution','Sách tiến hóa'],[2361,'boost','Boost Stone'],[6569,'candy','Rare Candy'],[2331,'box','Hộp Pokémon'],[805,'bike','Xe đạp'],[803,'bike','Xe đạp'],[2120,'rope','Dây thừng'],[2148,'currency','Tiền lẻ'],[2152,'currency','Tiền xu'],[2160,'currency','Tiền trăm'],[13156,'evolution','Trade Item'],[13088,'rod','Old Rod'],[13089,'rod','Good Rod'],[13090,'rod','Super Rod'],[13091,'rod','Master Rod']])add(id,kind,name);
  const stones=new Set(Object.values(content.evolution.stone).flatMap(r=>[r.item1,r.item2]).filter(n=>n>0));for(const id of stones)add(id,'evolution');
  for(const id of [1994,1997,1999,2003])add(id,'bag',({1994:'Pokébag',1997:'Great Bag',1999:'Super Bag',2003:'Ultra Bag'})[id],{capacity:({1994:40,1997:60,1999:90,2003:120})[id]});
  for(const [id,meta]of Object.entries(content.images))if(!data.itemCatalog[id])add(id,'material');for(const id of content.furnitureIds||[])add(id,'furniture');for(const id of [3924,3925,3926])add(id,'package','Kiện nội thất');
  for(const [id,cost]of Object.entries(content.shopBuy||{}))if(data.itemCatalog[id])data.services.shop.buy[id]=cost;
  data.services.shop.buy[13156]=12000;data.services.shop.buy[2361]=25000;Object.assign(data.itemCatalog[2361],{unlockStorage:50005,unlockValue:5});for(const [id,price]of [[13088,1000],[13089,5000],[13090,12000],[13091,50000]])data.services.shop.buy[id]=price;
  for(const [k,items]of Object.entries(content.mapItems)){if(items.some(i=>i.sid>=2631&&i.sid<=2638||i.sid===12639||i.sid===12640)){const [x,y,z]=k.split(',').map(Number);if(!data.services.pcs.some(p=>p.x===x&&p.y===y&&p.z===z))data.services.pcs.push({id:'native-pc-'+k,name:'PC Pokémon',x,y,z});}}
  content.paletteTerrain={};for(const [kind,cids]of Object.entries(content.terrain))for(const cid of cids)(content.paletteTerrain[cid]||(content.paletteTerrain[cid]=[])).push(kind);
  return data;
 }
 const W=root.BBTKCore.World;
 W.prototype.terrainAt=function(x,y,z){const base=this.tileAt(x,y,z),cid=Number(base?.art?.find(a=>a.startsWith('0:'))?.split(':')[1]);const kinds=this.data.content?.paletteTerrain[cid]||[];return kinds.includes('water')&&base.art.some(a=>this.data.content.bridgeClients?.includes(Number(a.split(':')[1])))?kinds.filter(k=>k!=='water'&&k!=='fishingWater'):kinds;};
 const storageValue=W.prototype.storageValue;W.prototype.storageValue=function(id){if(this.data.content&&!Object.hasOwn(this.storyState().storage,id)){const s=this.data.species.find(s=>61000+s.id===Number(id));if(s)return this.dexUnlocked(s.key)?1:-1;}return storageValue.call(this,id);};
 W.prototype.sourceDefinition=function(actor){return this.data.content?.monsterDefinitions?.[(actor.sourceName||actor.name||'').toLowerCase()];};
 W.prototype.spawnLocal=function(name,level,position,options={}){
  const species=this.catalog[String(name).toLowerCase()];if(!species||!this.canWalk(position.x,position.y,position.z)||this.occupiedNpc(position.x,position.y,position.z)||this.wild.some(w=>w.alive&&this.distance(w,position)===0))return null;
  const l=Math.max(1,Math.min(100,Math.floor(level))),maxHp=Math.max(30,Math.min(280,Math.round((species.hp||45)*.72+(species.def||40)*.12+12)*(1+Math.max(0,l-10)*.012)));
  const w={...position,name:species.key,_sourceReady:true,id:this.wild.reduce((m,w)=>Math.max(m,w.id),0)+1,level:l,maxHp,hp:maxHp,alive:true,fainted:false,homeX:position.x,homeY:position.y,respawn:Infinity,attackAt:0,stepAt:0,wanderAt:this.clock+1500,dir:2,...options};this.wild.push(w);return w;
 };
 W.prototype.isCaptureEffect=function(id){return !!this.data.content&&captureEffectIds(this.data.content).has(Number(id));};
 W.prototype.nativeEffect=function(id,p=this.pet,duration=700,delay=0,caster=null){
  if(!this.data.content?.effects?.[id]||this.isCaptureEffect(id))return false;
  const born=this.clock+Math.max(0,Math.min(5000,Number(delay)||0));
  this.nativeEffects=this.nativeEffects||[];
  const e={id:Number(id),x:p.x,y:p.y,z:p.z,born,until:born+duration};
  // Delayed visuals are transient; cancel if the original caster vanishes before launch.
  if(caster&&born>this.clock){e.caster=caster;e.companion=caster===this.pet;}
  this.nativeEffects.push(e);if(this.nativeEffects.length>40)this.nativeEffects.shift();return true;
 };
 W.prototype.nativeEffectCasterValid=function(e){
  if(!e.caster)return true;
  return e.z===this.player.z&&(e.companion?this.summoned&&this.pet===e.caster&&this.team[this.active].hp>0:e.caster.alive&&this.wild.includes(e.caster))&&e.caster.z===e.z;
 };
 const tick=W.prototype.tick;
 W.prototype.tick=function(ms){
  if(this.data.content&&!this._sourceMonsters){
   this._sourceMonsters=true;const peace=new Set(this.data.content.peace);
   for(const w of this.wild){if(w._sourceReady)continue;w._sourceReady=true;const def=this.sourceDefinition(w),look=def?.look,low=Math.max(1,Number(look?.legs)||1),high=Math.max(low,Number(look?.feet)||low);w.level=w.level||low+((w.x*31+w.y*17+w.z)%Math.max(1,high-low+1));w.peaceful=peace.has(w.name);w.sourceLook=Number(look?.type)||null;w.maxHp=Math.max(30,Math.min(280,Math.round(w.maxHp*(1+Math.max(0,w.level-10)*.012))));w.hp=w.maxHp;}
  }
  tick.call(this,ms);if(this.nativeEffects)this.nativeEffects=this.nativeEffects.filter(e=>{
   if(e.until<=this.clock)return false;
   if(e.caster&&!this.nativeEffectCasterValid(e))return false;
   if(e.caster&&e.born<=this.clock){delete e.caster;delete e.companion;}
   return true;
  });
 };
 root.BBTKContent={install,captureEffectIds,compileSourceVisuals,parseDirectVisualBlock,sourceVisualForRule};if(typeof module!=='undefined')module.exports=root.BBTKContent;
})(typeof globalThis!=='undefined'?globalThis:this);
);
  const shoot=new RegExp('^doSendDistanceShoot\\(\\s*'+pos+'\\s*,\\s*'+pos+'\\s*,\\s*(\\d+)\\s*\\)\\s*;?
  const species=Object.fromEntries(data.species.map(s=>[s.key,s]));
  for(const s of data.species){s.dexBase=s.key;for(const move of s.moves)move.originalRule=content.moves[move.move.toLowerCase()]||null;}
  data.extraSpecies=[];
  for(const [key,form] of Object.entries(content.forms||{})){const base=species[form.base];if(!base)continue;data.extraSpecies.push({...base,key,name:form.name,sourceLook:form.look,dexBase:form.base,moves:base.moves.map(m=>({...m}))});}
  const lee=species.hitmonlee;if(lee)data.extraSpecies.push({...lee,key:'tyrogue',name:'Tyrogue',id:236,hp:35,atk:35,def:35,spatk:35,spdef:35,sourceLook:627,dexBase:'tyrogue',type1:'fighting',type2:'none',moves:lee.moves.slice(0,6).map((m,i)=>({...m,lvl:Math.min(m.lvl,1+i*5)})),dex:{hm:'Headbutt',info:'Pokémon phần thưởng của thử thách Athena.',evolve:'Luyện tập để phát triển thành một võ sĩ.'}});
  const add=(id,kind,name,extra={})=>{const art=content.images[id];if(!art)return;data.itemCatalog[id]={...data.itemCatalog[id],id:Number(id),kind,name:name||content.itemMetadata[id]?.name||String(id),src:art.src,...extra};};
  for(const [id,rule]of Object.entries(content.ballRules||{}))add(id,'ball',({2147:'Pokéball',2642:'Great Ball',2645:'Super Ball',2146:'Ultra Ball',2644:'Safari Ball',12645:'Mega Ball',12646:'Master Ball'})[id],{ballRate:rule.ballrate,master:Number(id)===12646,oncatch:rule.oncatch,onfail:rule.onfail});
  for(const [id,kind,name]of [[2269,'revive','Revive'],[2275,'medicine','Medicine'],[13097,'evolution','Sách tiến hóa'],[2361,'boost','Boost Stone'],[6569,'candy','Rare Candy'],[2331,'box','Hộp Pokémon'],[805,'bike','Xe đạp'],[803,'bike','Xe đạp'],[2120,'rope','Dây thừng'],[2148,'currency','Tiền lẻ'],[2152,'currency','Tiền xu'],[2160,'currency','Tiền trăm'],[13156,'evolution','Trade Item'],[13088,'rod','Old Rod'],[13089,'rod','Good Rod'],[13090,'rod','Super Rod'],[13091,'rod','Master Rod']])add(id,kind,name);
  const stones=new Set(Object.values(content.evolution.stone).flatMap(r=>[r.item1,r.item2]).filter(n=>n>0));for(const id of stones)add(id,'evolution');
  for(const id of [1994,1997,1999,2003])add(id,'bag',({1994:'Pokébag',1997:'Great Bag',1999:'Super Bag',2003:'Ultra Bag'})[id],{capacity:({1994:40,1997:60,1999:90,2003:120})[id]});
  for(const [id,meta]of Object.entries(content.images))if(!data.itemCatalog[id])add(id,'material');for(const id of content.furnitureIds||[])add(id,'furniture');for(const id of [3924,3925,3926])add(id,'package','Kiện nội thất');
  for(const [id,cost]of Object.entries(content.shopBuy||{}))if(data.itemCatalog[id])data.services.shop.buy[id]=cost;
  data.services.shop.buy[13156]=12000;data.services.shop.buy[2361]=25000;Object.assign(data.itemCatalog[2361],{unlockStorage:50005,unlockValue:5});for(const [id,price]of [[13088,1000],[13089,5000],[13090,12000],[13091,50000]])data.services.shop.buy[id]=price;
  for(const [k,items]of Object.entries(content.mapItems)){if(items.some(i=>i.sid>=2631&&i.sid<=2638||i.sid===12639||i.sid===12640)){const [x,y,z]=k.split(',').map(Number);if(!data.services.pcs.some(p=>p.x===x&&p.y===y&&p.z===z))data.services.pcs.push({id:'native-pc-'+k,name:'PC Pokémon',x,y,z});}}
  content.paletteTerrain={};for(const [kind,cids]of Object.entries(content.terrain))for(const cid of cids)(content.paletteTerrain[cid]||(content.paletteTerrain[cid]=[])).push(kind);
  return data;
 }
 const W=root.BBTKCore.World;
 W.prototype.terrainAt=function(x,y,z){const base=this.tileAt(x,y,z),cid=Number(base?.art?.find(a=>a.startsWith('0:'))?.split(':')[1]);const kinds=this.data.content?.paletteTerrain[cid]||[];return kinds.includes('water')&&base.art.some(a=>this.data.content.bridgeClients?.includes(Number(a.split(':')[1])))?kinds.filter(k=>k!=='water'&&k!=='fishingWater'):kinds;};
 const storageValue=W.prototype.storageValue;W.prototype.storageValue=function(id){if(this.data.content&&!Object.hasOwn(this.storyState().storage,id)){const s=this.data.species.find(s=>61000+s.id===Number(id));if(s)return this.dexUnlocked(s.key)?1:-1;}return storageValue.call(this,id);};
 W.prototype.sourceDefinition=function(actor){return this.data.content?.monsterDefinitions?.[(actor.sourceName||actor.name||'').toLowerCase()];};
 W.prototype.spawnLocal=function(name,level,position,options={}){
  const species=this.catalog[String(name).toLowerCase()];if(!species||!this.canWalk(position.x,position.y,position.z)||this.occupiedNpc(position.x,position.y,position.z)||this.wild.some(w=>w.alive&&this.distance(w,position)===0))return null;
  const l=Math.max(1,Math.min(100,Math.floor(level))),maxHp=Math.max(30,Math.min(280,Math.round((species.hp||45)*.72+(species.def||40)*.12+12)*(1+Math.max(0,l-10)*.012)));
  const w={...position,name:species.key,_sourceReady:true,id:this.wild.reduce((m,w)=>Math.max(m,w.id),0)+1,level:l,maxHp,hp:maxHp,alive:true,fainted:false,homeX:position.x,homeY:position.y,respawn:Infinity,attackAt:0,stepAt:0,wanderAt:this.clock+1500,dir:2,...options};this.wild.push(w);return w;
 };
 W.prototype.isCaptureEffect=function(id){return !!this.data.content&&captureEffectIds(this.data.content).has(Number(id));};
 W.prototype.nativeEffect=function(id,p=this.pet,duration=700,delay=0,caster=null){
  if(!this.data.content?.effects?.[id]||this.isCaptureEffect(id))return false;
  const born=this.clock+Math.max(0,Math.min(5000,Number(delay)||0));
  this.nativeEffects=this.nativeEffects||[];
  const e={id:Number(id),x:p.x,y:p.y,z:p.z,born,until:born+duration};
  // Delayed visuals are transient; cancel if the original caster vanishes before launch.
  if(caster&&born>this.clock){e.caster=caster;e.companion=caster===this.pet;}
  this.nativeEffects.push(e);if(this.nativeEffects.length>40)this.nativeEffects.shift();return true;
 };
 W.prototype.nativeEffectCasterValid=function(e){
  if(!e.caster)return true;
  return e.z===this.player.z&&(e.companion?this.summoned&&this.pet===e.caster&&this.team[this.active].hp>0:e.caster.alive&&this.wild.includes(e.caster))&&e.caster.z===e.z;
 };
 const tick=W.prototype.tick;
 W.prototype.tick=function(ms){
  if(this.data.content&&!this._sourceMonsters){
   this._sourceMonsters=true;const peace=new Set(this.data.content.peace);
   for(const w of this.wild){if(w._sourceReady)continue;w._sourceReady=true;const def=this.sourceDefinition(w),look=def?.look,low=Math.max(1,Number(look?.legs)||1),high=Math.max(low,Number(look?.feet)||low);w.level=w.level||low+((w.x*31+w.y*17+w.z)%Math.max(1,high-low+1));w.peaceful=peace.has(w.name);w.sourceLook=Number(look?.type)||null;w.maxHp=Math.max(30,Math.min(280,Math.round(w.maxHp*(1+Math.max(0,w.level-10)*.012))));w.hp=w.maxHp;}
  }
  tick.call(this,ms);if(this.nativeEffects)this.nativeEffects=this.nativeEffects.filter(e=>{
   if(e.until<=this.clock)return false;
   if(e.caster&&!this.nativeEffectCasterValid(e))return false;
   if(e.caster&&e.born<=this.clock){delete e.caster;delete e.companion;}
   return true;
  });
 };
 root.BBTKContent={install,captureEffectIds};if(typeof module!=='undefined')module.exports=root.BBTKContent;
})(typeof globalThis!=='undefined'?globalThis:this);
);
  const damage=new RegExp('^doDamageElementTarget\\(\\s*cid\\s*,\\s*'+entity+'\\s*,\\s*[\\x27"][a-zA-Z]+[\\x27"]\\s*,\\s*(\\d+|[\\x27"]none[\\x27"])\\s*,\\s*'+number+'(?:\\s*,\\s*'+number+')?\\s*\\)\\s*;?
  const species=Object.fromEntries(data.species.map(s=>[s.key,s]));
  for(const s of data.species){s.dexBase=s.key;for(const move of s.moves)move.originalRule=content.moves[move.move.toLowerCase()]||null;}
  data.extraSpecies=[];
  for(const [key,form] of Object.entries(content.forms||{})){const base=species[form.base];if(!base)continue;data.extraSpecies.push({...base,key,name:form.name,sourceLook:form.look,dexBase:form.base,moves:base.moves.map(m=>({...m}))});}
  const lee=species.hitmonlee;if(lee)data.extraSpecies.push({...lee,key:'tyrogue',name:'Tyrogue',id:236,hp:35,atk:35,def:35,spatk:35,spdef:35,sourceLook:627,dexBase:'tyrogue',type1:'fighting',type2:'none',moves:lee.moves.slice(0,6).map((m,i)=>({...m,lvl:Math.min(m.lvl,1+i*5)})),dex:{hm:'Headbutt',info:'Pokémon phần thưởng của thử thách Athena.',evolve:'Luyện tập để phát triển thành một võ sĩ.'}});
  const add=(id,kind,name,extra={})=>{const art=content.images[id];if(!art)return;data.itemCatalog[id]={...data.itemCatalog[id],id:Number(id),kind,name:name||content.itemMetadata[id]?.name||String(id),src:art.src,...extra};};
  for(const [id,rule]of Object.entries(content.ballRules||{}))add(id,'ball',({2147:'Pokéball',2642:'Great Ball',2645:'Super Ball',2146:'Ultra Ball',2644:'Safari Ball',12645:'Mega Ball',12646:'Master Ball'})[id],{ballRate:rule.ballrate,master:Number(id)===12646,oncatch:rule.oncatch,onfail:rule.onfail});
  for(const [id,kind,name]of [[2269,'revive','Revive'],[2275,'medicine','Medicine'],[13097,'evolution','Sách tiến hóa'],[2361,'boost','Boost Stone'],[6569,'candy','Rare Candy'],[2331,'box','Hộp Pokémon'],[805,'bike','Xe đạp'],[803,'bike','Xe đạp'],[2120,'rope','Dây thừng'],[2148,'currency','Tiền lẻ'],[2152,'currency','Tiền xu'],[2160,'currency','Tiền trăm'],[13156,'evolution','Trade Item'],[13088,'rod','Old Rod'],[13089,'rod','Good Rod'],[13090,'rod','Super Rod'],[13091,'rod','Master Rod']])add(id,kind,name);
  const stones=new Set(Object.values(content.evolution.stone).flatMap(r=>[r.item1,r.item2]).filter(n=>n>0));for(const id of stones)add(id,'evolution');
  for(const id of [1994,1997,1999,2003])add(id,'bag',({1994:'Pokébag',1997:'Great Bag',1999:'Super Bag',2003:'Ultra Bag'})[id],{capacity:({1994:40,1997:60,1999:90,2003:120})[id]});
  for(const [id,meta]of Object.entries(content.images))if(!data.itemCatalog[id])add(id,'material');for(const id of content.furnitureIds||[])add(id,'furniture');for(const id of [3924,3925,3926])add(id,'package','Kiện nội thất');
  for(const [id,cost]of Object.entries(content.shopBuy||{}))if(data.itemCatalog[id])data.services.shop.buy[id]=cost;
  data.services.shop.buy[13156]=12000;data.services.shop.buy[2361]=25000;Object.assign(data.itemCatalog[2361],{unlockStorage:50005,unlockValue:5});for(const [id,price]of [[13088,1000],[13089,5000],[13090,12000],[13091,50000]])data.services.shop.buy[id]=price;
  for(const [k,items]of Object.entries(content.mapItems)){if(items.some(i=>i.sid>=2631&&i.sid<=2638||i.sid===12639||i.sid===12640)){const [x,y,z]=k.split(',').map(Number);if(!data.services.pcs.some(p=>p.x===x&&p.y===y&&p.z===z))data.services.pcs.push({id:'native-pc-'+k,name:'PC Pokémon',x,y,z});}}
  content.paletteTerrain={};for(const [kind,cids]of Object.entries(content.terrain))for(const cid of cids)(content.paletteTerrain[cid]||(content.paletteTerrain[cid]=[])).push(kind);
  return data;
 }
 const W=root.BBTKCore.World;
 W.prototype.terrainAt=function(x,y,z){const base=this.tileAt(x,y,z),cid=Number(base?.art?.find(a=>a.startsWith('0:'))?.split(':')[1]);const kinds=this.data.content?.paletteTerrain[cid]||[];return kinds.includes('water')&&base.art.some(a=>this.data.content.bridgeClients?.includes(Number(a.split(':')[1])))?kinds.filter(k=>k!=='water'&&k!=='fishingWater'):kinds;};
 const storageValue=W.prototype.storageValue;W.prototype.storageValue=function(id){if(this.data.content&&!Object.hasOwn(this.storyState().storage,id)){const s=this.data.species.find(s=>61000+s.id===Number(id));if(s)return this.dexUnlocked(s.key)?1:-1;}return storageValue.call(this,id);};
 W.prototype.sourceDefinition=function(actor){return this.data.content?.monsterDefinitions?.[(actor.sourceName||actor.name||'').toLowerCase()];};
 W.prototype.spawnLocal=function(name,level,position,options={}){
  const species=this.catalog[String(name).toLowerCase()];if(!species||!this.canWalk(position.x,position.y,position.z)||this.occupiedNpc(position.x,position.y,position.z)||this.wild.some(w=>w.alive&&this.distance(w,position)===0))return null;
  const l=Math.max(1,Math.min(100,Math.floor(level))),maxHp=Math.max(30,Math.min(280,Math.round((species.hp||45)*.72+(species.def||40)*.12+12)*(1+Math.max(0,l-10)*.012)));
  const w={...position,name:species.key,_sourceReady:true,id:this.wild.reduce((m,w)=>Math.max(m,w.id),0)+1,level:l,maxHp,hp:maxHp,alive:true,fainted:false,homeX:position.x,homeY:position.y,respawn:Infinity,attackAt:0,stepAt:0,wanderAt:this.clock+1500,dir:2,...options};this.wild.push(w);return w;
 };
 W.prototype.isCaptureEffect=function(id){return !!this.data.content&&captureEffectIds(this.data.content).has(Number(id));};
 W.prototype.nativeEffect=function(id,p=this.pet,duration=700,delay=0,caster=null){
  if(!this.data.content?.effects?.[id]||this.isCaptureEffect(id))return false;
  const born=this.clock+Math.max(0,Math.min(5000,Number(delay)||0));
  this.nativeEffects=this.nativeEffects||[];
  const e={id:Number(id),x:p.x,y:p.y,z:p.z,born,until:born+duration};
  // Delayed visuals are transient; cancel if the original caster vanishes before launch.
  if(caster&&born>this.clock){e.caster=caster;e.companion=caster===this.pet;}
  this.nativeEffects.push(e);if(this.nativeEffects.length>40)this.nativeEffects.shift();return true;
 };
 W.prototype.nativeEffectCasterValid=function(e){
  if(!e.caster)return true;
  return e.z===this.player.z&&(e.companion?this.summoned&&this.pet===e.caster&&this.team[this.active].hp>0:e.caster.alive&&this.wild.includes(e.caster))&&e.caster.z===e.z;
 };
 const tick=W.prototype.tick;
 W.prototype.tick=function(ms){
  if(this.data.content&&!this._sourceMonsters){
   this._sourceMonsters=true;const peace=new Set(this.data.content.peace);
   for(const w of this.wild){if(w._sourceReady)continue;w._sourceReady=true;const def=this.sourceDefinition(w),look=def?.look,low=Math.max(1,Number(look?.legs)||1),high=Math.max(low,Number(look?.feet)||low);w.level=w.level||low+((w.x*31+w.y*17+w.z)%Math.max(1,high-low+1));w.peaceful=peace.has(w.name);w.sourceLook=Number(look?.type)||null;w.maxHp=Math.max(30,Math.min(280,Math.round(w.maxHp*(1+Math.max(0,w.level-10)*.012))));w.hp=w.maxHp;}
  }
  tick.call(this,ms);if(this.nativeEffects)this.nativeEffects=this.nativeEffects.filter(e=>{
   if(e.until<=this.clock)return false;
   if(e.caster&&!this.nativeEffectCasterValid(e))return false;
   if(e.caster&&e.born<=this.clock){delete e.caster;delete e.companion;}
   return true;
  });
 };
 root.BBTKContent={install,captureEffectIds};if(typeof module!=='undefined')module.exports=root.BBTKContent;
})(typeof globalThis!=='undefined'?globalThis:this);
);
  // Recognized direct status calls may contain internal behavior; record them as
  // unresolved helpers rather than pretending their internal FX/timing is known.
  const status=new RegExp('^(do(?:Sleep|Freeze|Poison|Fire|Slow|Confusion|Leech|Silence|Scare|Wrap|Stun|Paralyze))\\(\\s*(?:cid\\s*,\\s*)?'+entity+'(?:\\s*,\\s*'+literal+')*\\s*\\)\\s*;?
  const species=Object.fromEntries(data.species.map(s=>[s.key,s]));
  for(const s of data.species){s.dexBase=s.key;for(const move of s.moves)move.originalRule=content.moves[move.move.toLowerCase()]||null;}
  data.extraSpecies=[];
  for(const [key,form] of Object.entries(content.forms||{})){const base=species[form.base];if(!base)continue;data.extraSpecies.push({...base,key,name:form.name,sourceLook:form.look,dexBase:form.base,moves:base.moves.map(m=>({...m}))});}
  const lee=species.hitmonlee;if(lee)data.extraSpecies.push({...lee,key:'tyrogue',name:'Tyrogue',id:236,hp:35,atk:35,def:35,spatk:35,spdef:35,sourceLook:627,dexBase:'tyrogue',type1:'fighting',type2:'none',moves:lee.moves.slice(0,6).map((m,i)=>({...m,lvl:Math.min(m.lvl,1+i*5)})),dex:{hm:'Headbutt',info:'Pokémon phần thưởng của thử thách Athena.',evolve:'Luyện tập để phát triển thành một võ sĩ.'}});
  const add=(id,kind,name,extra={})=>{const art=content.images[id];if(!art)return;data.itemCatalog[id]={...data.itemCatalog[id],id:Number(id),kind,name:name||content.itemMetadata[id]?.name||String(id),src:art.src,...extra};};
  for(const [id,rule]of Object.entries(content.ballRules||{}))add(id,'ball',({2147:'Pokéball',2642:'Great Ball',2645:'Super Ball',2146:'Ultra Ball',2644:'Safari Ball',12645:'Mega Ball',12646:'Master Ball'})[id],{ballRate:rule.ballrate,master:Number(id)===12646,oncatch:rule.oncatch,onfail:rule.onfail});
  for(const [id,kind,name]of [[2269,'revive','Revive'],[2275,'medicine','Medicine'],[13097,'evolution','Sách tiến hóa'],[2361,'boost','Boost Stone'],[6569,'candy','Rare Candy'],[2331,'box','Hộp Pokémon'],[805,'bike','Xe đạp'],[803,'bike','Xe đạp'],[2120,'rope','Dây thừng'],[2148,'currency','Tiền lẻ'],[2152,'currency','Tiền xu'],[2160,'currency','Tiền trăm'],[13156,'evolution','Trade Item'],[13088,'rod','Old Rod'],[13089,'rod','Good Rod'],[13090,'rod','Super Rod'],[13091,'rod','Master Rod']])add(id,kind,name);
  const stones=new Set(Object.values(content.evolution.stone).flatMap(r=>[r.item1,r.item2]).filter(n=>n>0));for(const id of stones)add(id,'evolution');
  for(const id of [1994,1997,1999,2003])add(id,'bag',({1994:'Pokébag',1997:'Great Bag',1999:'Super Bag',2003:'Ultra Bag'})[id],{capacity:({1994:40,1997:60,1999:90,2003:120})[id]});
  for(const [id,meta]of Object.entries(content.images))if(!data.itemCatalog[id])add(id,'material');for(const id of content.furnitureIds||[])add(id,'furniture');for(const id of [3924,3925,3926])add(id,'package','Kiện nội thất');
  for(const [id,cost]of Object.entries(content.shopBuy||{}))if(data.itemCatalog[id])data.services.shop.buy[id]=cost;
  data.services.shop.buy[13156]=12000;data.services.shop.buy[2361]=25000;Object.assign(data.itemCatalog[2361],{unlockStorage:50005,unlockValue:5});for(const [id,price]of [[13088,1000],[13089,5000],[13090,12000],[13091,50000]])data.services.shop.buy[id]=price;
  for(const [k,items]of Object.entries(content.mapItems)){if(items.some(i=>i.sid>=2631&&i.sid<=2638||i.sid===12639||i.sid===12640)){const [x,y,z]=k.split(',').map(Number);if(!data.services.pcs.some(p=>p.x===x&&p.y===y&&p.z===z))data.services.pcs.push({id:'native-pc-'+k,name:'PC Pokémon',x,y,z});}}
  content.paletteTerrain={};for(const [kind,cids]of Object.entries(content.terrain))for(const cid of cids)(content.paletteTerrain[cid]||(content.paletteTerrain[cid]=[])).push(kind);
  return data;
 }
 const W=root.BBTKCore.World;
 W.prototype.terrainAt=function(x,y,z){const base=this.tileAt(x,y,z),cid=Number(base?.art?.find(a=>a.startsWith('0:'))?.split(':')[1]);const kinds=this.data.content?.paletteTerrain[cid]||[];return kinds.includes('water')&&base.art.some(a=>this.data.content.bridgeClients?.includes(Number(a.split(':')[1])))?kinds.filter(k=>k!=='water'&&k!=='fishingWater'):kinds;};
 const storageValue=W.prototype.storageValue;W.prototype.storageValue=function(id){if(this.data.content&&!Object.hasOwn(this.storyState().storage,id)){const s=this.data.species.find(s=>61000+s.id===Number(id));if(s)return this.dexUnlocked(s.key)?1:-1;}return storageValue.call(this,id);};
 W.prototype.sourceDefinition=function(actor){return this.data.content?.monsterDefinitions?.[(actor.sourceName||actor.name||'').toLowerCase()];};
 W.prototype.spawnLocal=function(name,level,position,options={}){
  const species=this.catalog[String(name).toLowerCase()];if(!species||!this.canWalk(position.x,position.y,position.z)||this.occupiedNpc(position.x,position.y,position.z)||this.wild.some(w=>w.alive&&this.distance(w,position)===0))return null;
  const l=Math.max(1,Math.min(100,Math.floor(level))),maxHp=Math.max(30,Math.min(280,Math.round((species.hp||45)*.72+(species.def||40)*.12+12)*(1+Math.max(0,l-10)*.012)));
  const w={...position,name:species.key,_sourceReady:true,id:this.wild.reduce((m,w)=>Math.max(m,w.id),0)+1,level:l,maxHp,hp:maxHp,alive:true,fainted:false,homeX:position.x,homeY:position.y,respawn:Infinity,attackAt:0,stepAt:0,wanderAt:this.clock+1500,dir:2,...options};this.wild.push(w);return w;
 };
 W.prototype.isCaptureEffect=function(id){return !!this.data.content&&captureEffectIds(this.data.content).has(Number(id));};
 W.prototype.nativeEffect=function(id,p=this.pet,duration=700,delay=0,caster=null){
  if(!this.data.content?.effects?.[id]||this.isCaptureEffect(id))return false;
  const born=this.clock+Math.max(0,Math.min(5000,Number(delay)||0));
  this.nativeEffects=this.nativeEffects||[];
  const e={id:Number(id),x:p.x,y:p.y,z:p.z,born,until:born+duration};
  // Delayed visuals are transient; cancel if the original caster vanishes before launch.
  if(caster&&born>this.clock){e.caster=caster;e.companion=caster===this.pet;}
  this.nativeEffects.push(e);if(this.nativeEffects.length>40)this.nativeEffects.shift();return true;
 };
 W.prototype.nativeEffectCasterValid=function(e){
  if(!e.caster)return true;
  return e.z===this.player.z&&(e.companion?this.summoned&&this.pet===e.caster&&this.team[this.active].hp>0:e.caster.alive&&this.wild.includes(e.caster))&&e.caster.z===e.z;
 };
 const tick=W.prototype.tick;
 W.prototype.tick=function(ms){
  if(this.data.content&&!this._sourceMonsters){
   this._sourceMonsters=true;const peace=new Set(this.data.content.peace);
   for(const w of this.wild){if(w._sourceReady)continue;w._sourceReady=true;const def=this.sourceDefinition(w),look=def?.look,low=Math.max(1,Number(look?.legs)||1),high=Math.max(low,Number(look?.feet)||low);w.level=w.level||low+((w.x*31+w.y*17+w.z)%Math.max(1,high-low+1));w.peaceful=peace.has(w.name);w.sourceLook=Number(look?.type)||null;w.maxHp=Math.max(30,Math.min(280,Math.round(w.maxHp*(1+Math.max(0,w.level-10)*.012))));w.hp=w.maxHp;}
  }
  tick.call(this,ms);if(this.nativeEffects)this.nativeEffects=this.nativeEffects.filter(e=>{
   if(e.until<=this.clock)return false;
   if(e.caster&&!this.nativeEffectCasterValid(e))return false;
   if(e.caster&&e.born<=this.clock){delete e.caster;delete e.companion;}
   return true;
  });
 };
 root.BBTKContent={install,captureEffectIds};if(typeof module!=='undefined')module.exports=root.BBTKContent;
})(typeof globalThis!=='undefined'?globalThis:this);
);
  const anchor=p=>p==='cid'?'caster':'target';
  const add=(id,where)=>{id=Number(id);if(!content.effects?.[id])return 'missing-magic-sheet';if(captureEffectIds(content).has(id))return 'reserved-magic-id';events.push({id,anchor:where});return null;};
  for(const line of lines.slice(1,-1)){
   let m;
   if((m=line.match(magic))){const why=add(m[2],anchor(m[1]));if(why)return reject(why);continue;}
   if((m=line.match(shoot))){projectiles.push({id:Number(m[3]),from:anchor(m[1]),to:anchor(m[2])});targetInteraction=true;continue;}
   if((m=line.match(damage))){if(++targetDamage>1)return reject('multiple-damage-calls');targetInteraction=true;if(/^\d+$/.test(m[2])){const why=add(m[2],'target');if(why)return reject(why);}continue;}
   if((m=line.match(status))){helpers.push(m[1]);targetInteraction=true;continue;}
   if(!line)return reject('empty-line');
   if(/addEvent\s*\(/.test(line))return reject('delayed-call');
   if(/Area\s*\(|getAreaForDir\s*\(/.test(line))return reject('area-geometry');
   if(/^(?:if|elseif|else|for|while|repeat|local|function|end)\b/.test(line))return reject('control-flow-or-local');
   return reject('unreviewed-call');
  }
  // A status helper alone does not prove there are no visuals inside it.
  if(!events.length&&!projectiles.length&&!targetDamage)return reject('helper-only-or-empty');
  if(events.length>8||projectiles.length>8)return reject('event-budget');
  return {plan:{events,projectiles,helpers,single:targetInteraction,explicitOnly:true},reason:'straight-line-explicit'};
 }
 function compileSourceVisuals(content){
  if(visualAuditCache.has(content))return visualAuditCache.get(content);
  const source=content.scripts?.['actions/scripts/moves.lua']||'';
  const starts=[...source.matchAll(/(?:if|elseif)\s+\w+\s*==\s*['"]([^'"]+)['"]\s+then/g)];
  const blocks=new Map();
  for(const [i,m]of starts.entries()){
   const name=m[1].toLowerCase(),end=starts[i+1]?.index??source.length;
   const info={name,line:source.slice(0,m.index).split('\n').length,body:source.slice(m.index+m[0].length,end)};
   if(!blocks.has(name))blocks.set(name,[]);blocks.get(name).push(info);
  }
  const rows=[];
  for(const [name,rule]of Object.entries(content.moves||{})){
   const candidates=blocks.get(name)||[];
   const result=candidates.length===1?parseDirectVisualBlock(candidates[0].body,content):{plan:null,reason:candidates.length?'duplicate-source-block':'missing-source-block'};
   if(result.plan)visualRuleCache.set(rule,result.plan);else visualRuleCache.delete(rule);
   rows.push({name,line:candidates[0]?.line??null,reason:result.reason,plan:result.plan});
  }
  const report={sourceBlocks:starts.length,rows};
  visualAuditCache.set(content,report);return report;
 }
 function sourceVisualForRule(rule){return rule&&visualRuleCache.get(rule)||null;}
 function install(data,content){
  data.content=content;captureEffectIds(content);compileSourceVisuals(content);
  const species=Object.fromEntries(data.species.map(s=>[s.key,s]));
  for(const s of data.species){s.dexBase=s.key;for(const move of s.moves)move.originalRule=content.moves[move.move.toLowerCase()]||null;}
  data.extraSpecies=[];
  for(const [key,form] of Object.entries(content.forms||{})){const base=species[form.base];if(!base)continue;data.extraSpecies.push({...base,key,name:form.name,sourceLook:form.look,dexBase:form.base,moves:base.moves.map(m=>({...m}))});}
  const lee=species.hitmonlee;if(lee)data.extraSpecies.push({...lee,key:'tyrogue',name:'Tyrogue',id:236,hp:35,atk:35,def:35,spatk:35,spdef:35,sourceLook:627,dexBase:'tyrogue',type1:'fighting',type2:'none',moves:lee.moves.slice(0,6).map((m,i)=>({...m,lvl:Math.min(m.lvl,1+i*5)})),dex:{hm:'Headbutt',info:'Pokémon phần thưởng của thử thách Athena.',evolve:'Luyện tập để phát triển thành một võ sĩ.'}});
  const add=(id,kind,name,extra={})=>{const art=content.images[id];if(!art)return;data.itemCatalog[id]={...data.itemCatalog[id],id:Number(id),kind,name:name||content.itemMetadata[id]?.name||String(id),src:art.src,...extra};};
  for(const [id,rule]of Object.entries(content.ballRules||{}))add(id,'ball',({2147:'Pokéball',2642:'Great Ball',2645:'Super Ball',2146:'Ultra Ball',2644:'Safari Ball',12645:'Mega Ball',12646:'Master Ball'})[id],{ballRate:rule.ballrate,master:Number(id)===12646,oncatch:rule.oncatch,onfail:rule.onfail});
  for(const [id,kind,name]of [[2269,'revive','Revive'],[2275,'medicine','Medicine'],[13097,'evolution','Sách tiến hóa'],[2361,'boost','Boost Stone'],[6569,'candy','Rare Candy'],[2331,'box','Hộp Pokémon'],[805,'bike','Xe đạp'],[803,'bike','Xe đạp'],[2120,'rope','Dây thừng'],[2148,'currency','Tiền lẻ'],[2152,'currency','Tiền xu'],[2160,'currency','Tiền trăm'],[13156,'evolution','Trade Item'],[13088,'rod','Old Rod'],[13089,'rod','Good Rod'],[13090,'rod','Super Rod'],[13091,'rod','Master Rod']])add(id,kind,name);
  const stones=new Set(Object.values(content.evolution.stone).flatMap(r=>[r.item1,r.item2]).filter(n=>n>0));for(const id of stones)add(id,'evolution');
  for(const id of [1994,1997,1999,2003])add(id,'bag',({1994:'Pokébag',1997:'Great Bag',1999:'Super Bag',2003:'Ultra Bag'})[id],{capacity:({1994:40,1997:60,1999:90,2003:120})[id]});
  for(const [id,meta]of Object.entries(content.images))if(!data.itemCatalog[id])add(id,'material');for(const id of content.furnitureIds||[])add(id,'furniture');for(const id of [3924,3925,3926])add(id,'package','Kiện nội thất');
  for(const [id,cost]of Object.entries(content.shopBuy||{}))if(data.itemCatalog[id])data.services.shop.buy[id]=cost;
  data.services.shop.buy[13156]=12000;data.services.shop.buy[2361]=25000;Object.assign(data.itemCatalog[2361],{unlockStorage:50005,unlockValue:5});for(const [id,price]of [[13088,1000],[13089,5000],[13090,12000],[13091,50000]])data.services.shop.buy[id]=price;
  for(const [k,items]of Object.entries(content.mapItems)){if(items.some(i=>i.sid>=2631&&i.sid<=2638||i.sid===12639||i.sid===12640)){const [x,y,z]=k.split(',').map(Number);if(!data.services.pcs.some(p=>p.x===x&&p.y===y&&p.z===z))data.services.pcs.push({id:'native-pc-'+k,name:'PC Pokémon',x,y,z});}}
  content.paletteTerrain={};for(const [kind,cids]of Object.entries(content.terrain))for(const cid of cids)(content.paletteTerrain[cid]||(content.paletteTerrain[cid]=[])).push(kind);
  return data;
 }
 const W=root.BBTKCore.World;
 W.prototype.terrainAt=function(x,y,z){const base=this.tileAt(x,y,z),cid=Number(base?.art?.find(a=>a.startsWith('0:'))?.split(':')[1]);const kinds=this.data.content?.paletteTerrain[cid]||[];return kinds.includes('water')&&base.art.some(a=>this.data.content.bridgeClients?.includes(Number(a.split(':')[1])))?kinds.filter(k=>k!=='water'&&k!=='fishingWater'):kinds;};
 const storageValue=W.prototype.storageValue;W.prototype.storageValue=function(id){if(this.data.content&&!Object.hasOwn(this.storyState().storage,id)){const s=this.data.species.find(s=>61000+s.id===Number(id));if(s)return this.dexUnlocked(s.key)?1:-1;}return storageValue.call(this,id);};
 W.prototype.sourceDefinition=function(actor){return this.data.content?.monsterDefinitions?.[(actor.sourceName||actor.name||'').toLowerCase()];};
 W.prototype.spawnLocal=function(name,level,position,options={}){
  const species=this.catalog[String(name).toLowerCase()];if(!species||!this.canWalk(position.x,position.y,position.z)||this.occupiedNpc(position.x,position.y,position.z)||this.wild.some(w=>w.alive&&this.distance(w,position)===0))return null;
  const l=Math.max(1,Math.min(100,Math.floor(level))),maxHp=Math.max(30,Math.min(280,Math.round((species.hp||45)*.72+(species.def||40)*.12+12)*(1+Math.max(0,l-10)*.012)));
  const w={...position,name:species.key,_sourceReady:true,id:this.wild.reduce((m,w)=>Math.max(m,w.id),0)+1,level:l,maxHp,hp:maxHp,alive:true,fainted:false,homeX:position.x,homeY:position.y,respawn:Infinity,attackAt:0,stepAt:0,wanderAt:this.clock+1500,dir:2,...options};this.wild.push(w);return w;
 };
 W.prototype.isCaptureEffect=function(id){return !!this.data.content&&captureEffectIds(this.data.content).has(Number(id));};
 W.prototype.nativeEffect=function(id,p=this.pet,duration=700,delay=0,caster=null){
  if(!this.data.content?.effects?.[id]||this.isCaptureEffect(id))return false;
  const born=this.clock+Math.max(0,Math.min(5000,Number(delay)||0));
  this.nativeEffects=this.nativeEffects||[];
  const e={id:Number(id),x:p.x,y:p.y,z:p.z,born,until:born+duration};
  // Delayed visuals are transient; cancel if the original caster vanishes before launch.
  if(caster&&born>this.clock){e.caster=caster;e.companion=caster===this.pet;}
  this.nativeEffects.push(e);if(this.nativeEffects.length>40)this.nativeEffects.shift();return true;
 };
 W.prototype.nativeEffectCasterValid=function(e){
  if(!e.caster)return true;
  return e.z===this.player.z&&(e.companion?this.summoned&&this.pet===e.caster&&this.team[this.active].hp>0:e.caster.alive&&this.wild.includes(e.caster))&&e.caster.z===e.z;
 };
 const tick=W.prototype.tick;
 W.prototype.tick=function(ms){
  if(this.data.content&&!this._sourceMonsters){
   this._sourceMonsters=true;const peace=new Set(this.data.content.peace);
   for(const w of this.wild){if(w._sourceReady)continue;w._sourceReady=true;const def=this.sourceDefinition(w),look=def?.look,low=Math.max(1,Number(look?.legs)||1),high=Math.max(low,Number(look?.feet)||low);w.level=w.level||low+((w.x*31+w.y*17+w.z)%Math.max(1,high-low+1));w.peaceful=peace.has(w.name);w.sourceLook=Number(look?.type)||null;w.maxHp=Math.max(30,Math.min(280,Math.round(w.maxHp*(1+Math.max(0,w.level-10)*.012))));w.hp=w.maxHp;}
  }
  tick.call(this,ms);if(this.nativeEffects)this.nativeEffects=this.nativeEffects.filter(e=>{
   if(e.until<=this.clock)return false;
   if(e.caster&&!this.nativeEffectCasterValid(e))return false;
   if(e.caster&&e.born<=this.clock){delete e.caster;delete e.companion;}
   return true;
  });
 };
 root.BBTKContent={install,captureEffectIds};if(typeof module!=='undefined')module.exports=root.BBTKContent;
})(typeof globalThis!=='undefined'?globalThis:this);
