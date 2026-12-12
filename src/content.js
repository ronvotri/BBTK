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
  const magic=/^doSendMagicEffect\(\s*getThingPos\(\s*(cid|target|getCreatureTarget\(\s*cid\s*\))\s*\)\s*,\s*(\d+)\s*\)\s*;?$/;
  const shoot=/^doSendDistanceShoot\(\s*getThingPos\(\s*(cid|target|getCreatureTarget\(\s*cid\s*\))\s*\)\s*,\s*getThingPos\(\s*(cid|target|getCreatureTarget\(\s*cid\s*\))\s*\)\s*,\s*(\d+)\s*\)\s*;?$/;
  const damage=/^doDamageElementTarget\(\s*cid\s*,\s*(target|getCreatureTarget\(\s*cid\s*\))\s*,\s*['"][a-zA-Z]+['"]\s*,\s*(\d+|['"]none['"])\s*,\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)?\s*\)\s*;?$/;
  const status=/^(do(?:Sleep|Freeze|Poison|Fire|Slow|Confusion|Leech|Silence|Scare|Wrap|Stun|Paralyze))\(\s*(?:cid\s*,\s*)?(target|getCreatureTarget\(\s*cid\s*\))(?:\s*,\s*(?:-?\d+(?:\.\d+)?|'[a-zA-Z0-9 _-]+'|"[a-zA-Z0-9 _-]+"|true|false|nil))*\s*\)\s*;?$/;
  const anchor=p=>p==='cid'?'caster':'target';
  const add=(id,where)=>{id=Number(id);if(!content.effects?.[id])return 'missing-magic-sheet';if(captureEffectIds(content).has(id))return 'reserved-magic-id';events.push({id,anchor:where});return null;};
  for(const line of lines.slice(1,-1)){
   let m;
   if((m=line.match(magic))){const why=add(m[2],anchor(m[1]));if(why)return reject(why);continue;}
   if((m=line.match(shoot))){projectiles.push({id:Number(m[3]),from:anchor(m[1]),to:anchor(m[2])});targetInteraction=true;continue;}
   if((m=line.match(damage))){if(++targetDamage>1)return reject('multiple-damage-calls');targetInteraction=true;if(/^\d+$/.test(m[2])){const why=add(m[2],'target');if(why)return reject(why);}continue;}
   if((m=line.match(status))){helpers.push(m[1]);targetInteraction=true;continue;}
   if(/addEvent\s*\(/.test(line))return reject('delayed-call');
   if(/Area\s*\(|getAreaForDir\s*\(/.test(line))return reject('area-geometry');
   if(/^(?:if|elseif|else|for|while|repeat|local|function|end)\b/.test(line))return reject('control-flow-or-local');
   return reject('unreviewed-call');
  }
  if(!events.length&&!projectiles.length&&!targetDamage)return reject('helper-only-or-empty');
  if(events.length>8||projectiles.length>8)return reject('event-budget');
  return {plan:{events,projectiles,helpers,single:targetInteraction,explicitOnly:true},reason:'straight-line-explicit'};
 }

 // Literal matrices from the source preamble. No Lua evaluation. Cell 2 marks
 // the origin without an impact; cell 3 marks the origin WITH an impact.
 function validArea(matrix,maxCells=40){
  return Array.isArray(matrix)&&matrix.length>=1&&matrix.length<=15&&matrix.every(row=>Array.isArray(row)&&row.length>=1&&row.length<=15&&row.every(n=>Number.isInteger(n)&&n>=0&&n<=3))&&matrix.flat().filter(n=>n===2||n===3).length===1&&matrix.flat().filter(n=>n===1||n===3).length<=maxCells&&matrix.flat().some(n=>n===1||n===3);
 }
 function readAreaLiteral(value){
  if(!/^\s*\{[\s{},0-3]+\}\s*$/.test(value))return null;
  try{const matrix=JSON.parse(value.replaceAll('{','[').replaceAll('}',']').replace(/,\s*]/g,']'));return validArea(matrix)?matrix:null;}catch{return null;}
 }
 function sourceAreaMatrices(source){
  const preamble=source.split(/(?:if|elseif)\s+\w+\s*==\s*['"][^'"]+['"]\s+then/)[0],result=Object.create(null),dupes=new Set();
  for(const m of preamble.matchAll(/\b(area_\w+)\s*=\s*(\{(?:\s*\{[\s0-3,]+\}\s*,?)+\s*\})/g)){
   if(Object.hasOwn(result,m[1]))dupes.add(m[1]);const matrix=readAreaLiteral(m[2]);if(matrix)result[m[1]]=matrix;
  }
  for(const name of dupes)delete result[name];return result;
 }
 const areaOffsetCache=new WeakMap();
 function areaOffsets(matrix,directional=false,dir=0,maxCells=40){
  if(!Array.isArray(matrix))return [];
  const cacheKey=maxCells+':'+(directional?dir:4),cached=areaOffsetCache.get(matrix);
  if(cached?.has(cacheKey))return cached.get(cacheKey);
  if(!validArea(matrix,maxCells))return [];
  let cx=0,cy=0;matrix.forEach((row,y)=>row.forEach((n,x)=>{if(n===2||n===3){cx=x;cy=y;}}));
  const offsets=[];matrix.forEach((row,y)=>row.forEach((n,x)=>{if(n!==1&&n!==3)return;let dx=x-cx,dy=y-cy;
   // Match lib/area function.lua getAreaForDir, including its reflections.
   if(directional){if(dir===1)[dx,dy]=[-dy,dx];else if(dir===2)dy=-dy;else if(dir===3)[dx,dy]=[dy,dx];}
   offsets.push([dx,dy]);
  }));const cache=cached||new Map();cache.set(cacheKey,offsets);areaOffsetCache.set(matrix,cache);return offsets;
 }
 function parseAreaVisualBlock(block,content,matrices){
  const reject=reason=>({plan:null,reason});
  if(/--\[\[|\[\[/.test(block))return reject('long-comment-or-string');
  const lines=block.split(/\r?\n/).map(l=>l.replace(/--.*$/,'').trim()).filter(Boolean);
  if(!/^function\s+onCastSpell\s*\(\s*cid\s*,\s*target\s*\)$/.test(lines[0]||'')||lines.at(-1)!=='end')return reject('non-standard-function');
  // The comma inside getAreaForDir is captured as part of the exact area expression.
  const damage=/^doDamageElementArea\(\s*cid\s*,\s*(.+?)\s*,\s*getThingPos\(\s*cid\s*\)\s*,\s*['"]([a-zA-Z]+)['"]\s*,\s*(\d+|['"]none['"])\s*,\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)?\s*\)\s*;?$/;
  const status=/^(do(?:Slow|Confusion|Sleep|Freeze|Poison|Fire|Scare|Silence|Paralyze)Area)\(\s*cid\s*,\s*getThingPos\(\s*cid\s*\)\s*,\s*(.+?)(?:\s*,\s*(?:-?\d+(?:\.\d+)?|['"][a-zA-Z0-9 _-]+['"]))*\s*\)\s*;?$/;
  const read=expression=>{
   let name=expression.trim(),directional=false;const rotated=name.match(/^getAreaForDir\(\s*(.+?)\s*,\s*getCreatureLookDir\(\s*cid\s*\)\s*\)$/);
   if(rotated){name=rotated[1].trim();directional=true;}
   const matrix=/^area_\w+$/.test(name)?matrices[name]:readAreaLiteral(name);
   if(!validArea(matrix))return null;
   const offsets=areaOffsets(matrix,directional,0);if(!offsets.some(([x,y])=>Math.abs(x)+Math.abs(y)===1))return null;
   return {matrix,directional};
  };
  let area=null;const helpers=[];
  for(const line of lines.slice(1,-1)){
   let m;if((m=line.match(damage))){
    if(area)return reject('multiple-area-damage-calls');
    const geometry=read(m[1]);if(!geometry)return reject('unsupported-area-matrix');
    const effect=/^\d+$/.test(m[3])?Number(m[3]):null;
    if(effect!==null&&(!content.effects?.[effect]||captureEffectIds(content).has(effect)))return reject('missing-or-reserved-area-effect');
    // Original doDamageElementArea invokes a separate elemental impact for each enemy.
    const impact=({rock:172,water:174,electric:125,grass:175,poison:143,ice:169})[m[2]]??null;
    if(impact!==null&&(!content.effects?.[impact]||captureEffectIds(content).has(impact)))return reject('missing-or-reserved-impact');
    area={...geometry,effect,impact,element:m[2]};continue;
   }
   if((m=line.match(status))){
    if(!area)return reject('status-before-area-damage');
    const geometry=read(m[2]);if(!geometry||JSON.stringify(geometry)!==JSON.stringify({matrix:area.matrix,directional:area.directional}))return reject('different-status-area');
    helpers.push(m[1]);continue;
   }
   return reject('complex-area-body');
  }
  return area?{plan:{area,helpers,projectiles:[],single:false,explicitOnly:true},reason:'literal-area-damage'}:reject('no-area-damage');
 }

 // Exact straight-line multi-hit target blocks, no arbitrary Lua or delayed inference.
 // Each positive source weight shares ONE offline damage budget.
 function parseMultiTargetVisualBlock(block,content){
  const reject=reason=>({plan:null,reason});
  if(/--\[\[|\[\[/.test(block))return reject('long-comment-or-string');
  const lines=block.split(/\r?\n/).map(l=>l.replace(/--.*$/,'').trim()).filter(Boolean);
  if(!/^function\s+onCastSpell\s*\(\s*cid\s*,\s*target\s*\)$/.test(lines[0]||'')||lines.at(-1)!=='end')return reject('non-standard-function');
  const body=lines.slice(1,-1);
  if(body.length<2||body.length>8)return reject('multi-hit-budget');
  const damage=/^doDamageElementTarget\(\s*cid\s*,\s*target\s*,\s*['"]([a-zA-Z]+)['"]\s*,\s*(\d+|['"]none['"])\s*,\s*(\d+(?:\.\d+)?)\s*\)\s*;?$/;
  const sequence=[];let element=null;
  for(const line of body){
   const m=line.match(damage);if(!m)return reject('complex-multi-hit-body');
   if(element!==null&&element!==m[1])return reject('mixed-multi-hit-element');element=m[1];
   const weight=Number(m[3]);if(!Number.isFinite(weight)||weight<=0||weight>1000)return reject('invalid-hit-weight');
   const effect=/^\d+$/.test(m[2])?Number(m[2]):null;
   if(effect!==null&&(!content.effects?.[effect]||captureEffectIds(content).has(effect)))return reject('missing-or-reserved-hit-effect');
   sequence.push({kind:'hit',delay:0,effect,weight});
  }
  return {plan:{single:true,sequence,projectiles:[],helpers:[],explicitOnly:true},reason:'literal-multi-target-hit'};
 }
 // A pure status-area spell is NOT a damage spell. Accept only one known
 // status helper and one unconditional native magic call with identical geometry.
 function parseStatusAreaVisualBlock(block,content,matrices){
  const reject=reason=>({plan:null,reason});
  if(/--\[\[|\[\[/.test(block))return reject('long-comment-or-string');
  const lines=block.split(/\r?\n/).map(l=>l.replace(/--.*$/,'').trim()).filter(Boolean);
  if(!/^function\s+onCastSpell\s*\(\s*cid\s*,\s*target\s*\)$/.test(lines[0]||'')||lines.at(-1)!=='end'||lines.length!==4)return reject('complex-status-area-body');
  const status=/^do(Sleep|Slow|Confusion)Area\(\s*cid\s*,\s*getThingPos\(\s*cid\s*\)\s*,\s*(.+?)\s*,\s*(?:(['"]stun['"])\s*,\s*)?(\d+)\s*\)\s*;?$/;
  const magic=/^doSendMagicEffectArea\(\s*getThingPos\(\s*cid\s*\)\s*,\s*(.+?)\s*,\s*(\d+)\s*\)\s*;?$/;
  const read=expression=>{
   let name=expression.trim(),directional=false;
   const rotated=name.match(/^getAreaForDir\(\s*(.+?)\s*,\s*getCreatureLookDir\(\s*cid\s*\)\s*\)$/);
   if(rotated){name=rotated[1].trim();directional=true;}
   const matrix=/^area_\w+$/.test(name)?matrices[name]:readAreaLiteral(name);
   if(!validArea(matrix)||!areaOffsets(matrix,directional,0).some(([x,y])=>Math.abs(x)+Math.abs(y)===1))return null;
   return {matrix,directional};
  };
  let geometry=null,visual=null,helper=null,statusOnly=null,effect=null;
  for(const line of lines.slice(1,-1)){
   let m;
   if((m=line.match(status))){
    if(helper||(m[1]==='Slow')!==Boolean(m[3])||Number(m[4])<=0||Number(m[4])>120)return reject('unsupported-status-helper');
    geometry=read(m[2]);if(!geometry)return reject('unsupported-status-matrix');
    helper='do'+m[1]+'Area';statusOnly=({Sleep:'sleep',Slow:'paralyze',Confusion:'confusion'})[m[1]];
   }else if((m=line.match(magic))){
    if(visual)return reject('multiple-status-visuals');
    visual=read(m[1]);effect=Number(m[2]);
    if(!visual||!content.effects?.[effect]||captureEffectIds(content).has(effect))return reject('missing-or-reserved-status-effect');
   }else return reject('complex-status-area-body');
  }
  if(!geometry||!visual||JSON.stringify(geometry)!==JSON.stringify(visual))return reject('different-status-area');
  return {plan:{area:{...geometry,effect,impact:null},statusOnly,helpers:[helper],projectiles:[],single:false,explicitOnly:true},reason:'literal-status-only-area'};
 }
 function compileSourceVisuals(content){
  if(visualAuditCache.has(content))return visualAuditCache.get(content);
  const source=content.scripts?.['actions/scripts/moves.lua']||'';
  const starts=[...source.matchAll(/(?:if|elseif)\s+moves\s*==\s*(['"])(.*?)\1\s+then/g)];
  const blocks=new Map(),matrices=sourceAreaMatrices(source);
  for(const [i,m]of starts.entries()){
   const name=m[2].toLowerCase(),end=starts[i+1]?.index??source.length;
   const info={name,line:source.slice(0,m.index).split('\n').length,body:source.slice(m.index+m[0].length,end)};
   if(!blocks.has(name))blocks.set(name,[]);blocks.get(name).push(info);
  }
  const rows=[];
  for(const [name,rule]of Object.entries(content.moves||{})){
   const candidates=blocks.get(name)||[];
   let result=candidates.length===1?parseDirectVisualBlock(candidates[0].body,content):{plan:null,reason:candidates.length?'duplicate-source-block':'missing-source-block'};
   if(!result.plan&&candidates.length===1&&/doDamageElementArea\s*\(/.test(candidates[0].body)){const area=parseAreaVisualBlock(candidates[0].body,content,matrices);if(area.plan)result=area;}
   if(!result.plan&&candidates.length===1&&/doSendMagicEffectArea\s*\(/.test(candidates[0].body)){const status=parseStatusAreaVisualBlock(candidates[0].body,content,matrices);if(status.plan)result=status;}
   if(!result.plan&&candidates.length===1&&result.reason==='multiple-damage-calls'){const multi=parseMultiTargetVisualBlock(candidates[0].body,content);if(multi.plan)result=multi;}
   if(result.plan)visualRuleCache.set(rule,result.plan);else visualRuleCache.delete(rule);
   rows.push({name,line:candidates[0]?.line??null,reason:result.reason,plan:result.plan});
  }
  const report={sourceBlocks:starts.length,rows,matrices};
  visualAuditCache.set(content,report);return report;
 }
 function sourceVisualForRule(rule){return rule&&visualRuleCache.get(rule)||null;}
 // Pokemon names never contain a comma; use complete comma-delimited
 // literals rather than stopping at an internal apostrophe (Farfetch'd).
 function sourcePeaceNames(lua){
  const body=String(lua||'').match(/local\s+peace\s*=\s*\{([^}]+)\}/)?.[1];if(!body)return [];
  return [...new Set(body.split(',').map(token=>token.trim()).filter(Boolean).map(token=>{
   const q=token[0];if((q!=="'"&&q!=='"')||token.at(-1)!==q)return '';
   const name=token.slice(1,-1).replace(/\\(['"\\])/g,'$1').trim().toLowerCase();
   return /^[a-z0-9][a-z0-9 .'-]*$/.test(name)?name:'';
  }).filter(Boolean))];
 }
 const peaceSets=new WeakMap();
 function sourceWildDisposition(data,name,sourceName){
  const content=data.content;if(!content)return null;
  const key=String(name||'').toLowerCase(),sourceKey=String(sourceName||name||'').toLowerCase(),def=content.monsterDefinitions?.[sourceKey],base=content.monsterDefinitions?.[key];
  const registered=def&&/^level\//i.test(def.source)&&base&&def.look?.type===base.look?.type?base:def;
  let set=peaceSets.get(content);if(!set||set.list!==content.peace){set={list:content.peace,names:new Set(content.peace||[])};peaceSets.set(content,set);}
  const identity=registered?.name?.trim().toLowerCase()||key;
  // Explicit source identity takes priority; level templates use the base
  // identity. Keep the apostrophe alias from older exports for Farfetch'd.
  const aliases=[identity,sourceKey===key||registered===base||!registered?key:null].filter(Boolean);
  if(aliases.includes("farfetch'd"))aliases.push('farfetch');
  const listed=aliases.some(n=>set.names.has(n)),hostile=registered?.flags?.hostile;
  return {peaceful:listed||hostile==='0'||hostile===0||hostile===false,reason:listed?'source-peace':hostile==='0'||hostile===0||hostile===false?'xml-nonhostile':registered?'xml-hostile':'unregistered-fallback',identity,source:registered?.source??null,hostile:hostile??null};
 }
 function install(data,content){
  Object.assign(data.itemCatalog,data.coliseumItems||{});
  // Original addoption.lua lists 13143, but the imported source has neither
  // item metadata nor inventory art for it. Quarantine this one unresolved
  // loot ID without rewriting source tables or removing existing save stock.
  if(data.itemCatalog[13143]&&!content.itemMetadata?.[13143]&&!content.images?.[13143])data.itemCatalog[13143].unresolvedSourceLoot=true;
  for(const [id,image]of Object.entries(data.sourceNpcRewards?.images||{}))if(!content.images[id])content.images[id]=image;
  const parsed=sourcePeaceNames(content.scripts['creaturescripts/scripts/mspawn.lua']);
  if(parsed.length)content.peace=parsed;
  else content.peace=[...new Set((content.peace||[]).map(name=>String(name).trim().toLowerCase()).filter(name=>/^[a-z0-9][a-z0-9 .'-]*$/.test(name)))];
  data.content=content;if(data._studioSourceVariants)root.BBTKWorld.installSourceVariants(data,data._studioSourceVariants);captureEffectIds(content);compileSourceVisuals(content);
  const species=Object.fromEntries(data.species.map(s=>[s.key,s]));
  for(const s of data.species){s.dexBase=s.key;for(const move of s.moves)move.originalRule=content.moves[move.move.toLowerCase()==='sleep powder'?'sleep power':move.move.toLowerCase()]||data.sourceSpells?.[move.move.toLowerCase()]?.rule||null;}
  data.extraSpecies=[];
  for(const [key,form] of Object.entries(content.forms||{})){const base=species[form.base];if(!base)continue;data.extraSpecies.push({...base,key,name:form.name,sourceLook:form.look,dexBase:form.base,moves:base.moves.map(m=>({...m}))});}
  const lee=species.hitmonlee;if(lee)data.extraSpecies.push({...lee,key:'tyrogue',name:'Tyrogue',id:236,hp:35,atk:35,def:35,spatk:35,spdef:35,sourceLook:627,dexBase:'tyrogue',type1:'fighting',type2:'none',moves:lee.moves.slice(0,6).map((m,i)=>({...m,lvl:Math.min(m.lvl,1+i*5)})),dex:{hm:'Headbutt',info:'Pokémon phần thưởng của thử thách Athena.',evolve:'Luyện tập để phát triển thành một võ sĩ.'}});
  const add=(id,kind,name,extra={})=>{const art=content.images[id];if(!art)return;data.itemCatalog[id]={...data.itemCatalog[id],id:Number(id),kind,name:name||content.itemMetadata[id]?.name||String(id),src:art.src,...extra};};
  for(const [id,rule]of Object.entries(content.ballRules||{}))add(id,'ball',({2147:'Pokéball',2642:'Great Ball',2645:'Super Ball',2146:'Ultra Ball',2644:'Safari Ball',12645:'Mega Ball',12646:'Master Ball'})[id],{ballRate:rule.ballrate,master:Number(id)===12646,oncatch:rule.oncatch,onfail:rule.onfail});
  for(const [id,kind,name]of [[2269,'revive','Revive'],[2275,'medicine','Medicine'],[13097,'evolution','Sách tiến hóa'],[2361,'boost','Boost Stone'],[6569,'candy','Rare Candy'],[2331,'box','Hộp Pokémon'],[805,'bike','Xe đạp'],[803,'bike','Xe đạp'],[2120,'rope','Dây thừng'],[2148,'currency','Cent'],[2152,'currency','Dollar'],[2160,'currency','Hundred Dollar (HD)'],[2157,'currency','Ten Thousand Dollar (TD)'],[13156,'evolution','Trade Item'],[13088,'rod','Old Rod'],[13089,'rod','Good Rod'],[13090,'rod','Super Rod'],[13091,'rod','Master Rod']])add(id,kind,name);
  const stones=new Set(Object.values(content.evolution.stone).flatMap(r=>[r.item1,r.item2]).filter(n=>n>0));for(const id of stones)add(id,'evolution');
  for(const id of [1994,1997,1999,2003])add(id,'bag',({1994:'Pokébag',1997:'Great Bag',1999:'Super Bag',2003:'Ultra Bag'})[id],{capacity:({1994:40,1997:60,1999:90,2003:120})[id]});
  for(const [id,bag]of Object.entries(data.sourceNpcRewards?.bags||{}))add(id,'bag','Túi '+String(content.itemMetadata[id]?.name||id).split(/\s+/).slice(1).join(' '),{capacity:bag.capacity});
  for(const [id,meta]of Object.entries(content.images))if(!data.itemCatalog[id])add(id,'material');for(const id of content.furnitureIds||[])add(id,'furniture');for(const id of [3924,3925,3926])add(id,'package','Kiện nội thất');
  for(const [id,cost]of Object.entries(content.shopBuy||{}))if(data.itemCatalog[id])data.services.shop.buy[id]=cost;
  data.services.shop.buy[13156]=12000;data.services.shop.buy[2361]=25000;Object.assign(data.itemCatalog[2361],{unlockStorage:50005,unlockValue:5});// Quest-only field tools. Local bait namespace must not collide with source.
  for(const id of [2120,13088,13089,13090,13091])delete data.services.shop.buy[id];
  for(const [id,name,kind] of [[65002,'Casino Coin','casinoCoin'],[65003,'Tiền cũ chưa phân loại (2157)','legacyCash']]){if(content.itemMetadata?.[id]||data.itemCatalog[id]&&!data.itemCatalog[id].offlineCurrency)throw Error('Reserved offline currency ID collision '+id);data.itemCatalog[id]={id,name,kind,offlineCurrency:true};}
  const bait=65001;if(data.itemCatalog[bait]&&!data.itemCatalog[bait].offlineFieldTool||content.itemMetadata?.[bait])throw Error('Reserved offline bait ID conflicts with source');
  data.itemCatalog[bait]={id:bait,kind:'material',name:'Mồi câu',price:5,offlineFieldTool:true};data.services.shop.buy[bait]=5;
  for(const [k,items]of Object.entries(content.mapItems)){if(items.some(i=>i.sid>=2631&&i.sid<=2638||i.sid===12639||i.sid===12640)){const [x,y,z]=k.split(',').map(Number);if(!data.services.pcs.some(p=>p.x===x&&p.y===y&&p.z===z))data.services.pcs.push({id:'native-pc-'+k,name:'PC Pokémon',x,y,z});}}
  content.paletteTerrain={};for(const [kind,cids]of Object.entries(content.terrain))for(const cid of cids)(content.paletteTerrain[cid]||(content.paletteTerrain[cid]=[])).push(kind);
  // Fishing-water ground includes the six legacy sea variants (client629–634).
  // DAT marks them walkable; movement Lua alone supplies the Surf restriction.
  for(const cid of content.terrain.fishingWater||[]){const traits=content.itemTraits?.[cid],kinds=content.paletteTerrain[cid];if(traits?.ground&&!kinds.includes('water'))kinds.push('water');}
  root.BBTKShiny?.install(data,content);
  root.BBTKShinyUpgrade?.install(data,content);
  root.BBTKCombat?.installSourceSelfBuffSlots?.(data);
  if(data.world?.pack?.studioWorld)root.BBTKMapImport.installWorld(data,data.world.pack);
  return data;
 }
 const W=root.BBTKCore.World;
 W.prototype.terrainAt=function(x,y,z){
  const base=this.tileAt(x,y,z),content=this.data.content;if(!base||!content)return [];
  const clients=base.art.map(a=>a.startsWith('native:')?content.images[a.split(':')[1]]?.clientId:a.startsWith('0:')?Number(a.split(':')[1]):undefined).filter(Number.isFinite);
  // Read actual ground, including edited/native ground; decoration order must not
  // turn water into land. The source bridge overlay remains an explicit exception.
  const ground=clients.filter(cid=>content.itemTraits?.[cid]?.ground),cid=ground.at(-1)??clients[0],kinds=content.paletteTerrain[cid]||[];
  return kinds.includes('water')&&clients.some(cid=>content.bridgeClients?.includes(cid))?kinds.filter(k=>k!=='water'&&k!=='fishingWater'):kinds;
 };
 const storageValue=W.prototype.storageValue;W.prototype.storageValue=function(id){if(this.data.content&&!Object.hasOwn(this.storyState().storage,id)){const s=this.data.species.find(s=>61000+s.id===Number(id));if(s)return this.dexUnlocked(s.key)?1:-1;}return storageValue.call(this,id);};
 W.prototype.sourceDefinition=function(actor){return this.data.content?.monsterDefinitions?.[(actor.sourceName||actor.name||'').toLowerCase()];};
 W.prototype.spawnLocal=function(name,level,position,options={}){
  const species=this.catalog[String(name).toLowerCase()];if(!species||!this.canWalk(position.x,position.y,position.z)||this.occupiedNpc(position.x,position.y,position.z)||this.wild.some(w=>w.alive&&this.distance(w,position)===0))return null;
  const l=Math.max(1,Math.min(100,Math.floor(level))),maxHp=Math.max(30,Math.min(280,Math.round((species.hp||45)*.72+(species.def||40)*.12+12)*(1+Math.max(0,l-10)*.012)));
  const w={...position,name:species.key,peaceful:sourceWildDisposition(this.data,species.key,options.sourceName)?.peaceful??false,_sourceReady:true,id:this.nextWildId(),level:l,maxHp,hp:maxHp,alive:true,fainted:false,homeX:position.x,homeY:position.y,respawn:Infinity,attackAt:0,stepAt:0,wanderAt:this.clock+1500,dir:2,...options};this.initializeWildNature?.(w);this.wild.push(w);return w;
 };
 // Archived data/actions/scripts/goback.lua, SHA256
 // 40a1442aeca014af08c03173575450f905dc5b5e10c5f589a3e9ad5625292e6d
 // Source uses the named ball's same magic effect at recall and release.
 const ballVisualByStyle=Object.freeze({2222:5,2655:8,2651:17,2653:11,2220:14,11624:21,11621:19,11618:18,11627:20,12647:2,12650:2});
 const ballVisualByCapture=Object.freeze({2147:5,2644:8,2642:17,2645:11,2146:14,12645:2,12646:2});
 W.prototype.ballVisualId=function(member=this.team[this.active]){
  if(!member)return 5;
  return ballVisualByStyle[member.ballStyle]??ballVisualByCapture[member.caughtBall]??5;
 };
 W.prototype.playBallVisual=function(member,pos,mode){
  if(!this.data.content||!pos||pos.z!==this.player.z||!['recall','release'].includes(mode))return false;
  const id=this.ballVisualId(member),meta=this.data.content?.effects?.[id];if(!meta)return false;
  const born=this.clock,until=born+Math.max(150,Math.min(4000,meta.frames*75));
  // Dedicated ephemeral queue: do not allow release art to leak into
  // combat/catch dispatch, save data or the capped combat effect timeline.
  this.ballVisuals=(this.ballVisuals||[]).filter(e=>e.until>born);
  this.ballVisuals.push({id,x:pos.x,y:pos.y,z:pos.z,born,until,mode});
  if(this.ballVisuals.length>8)this.ballVisuals.splice(0,this.ballVisuals.length-8);
  return true;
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
   this._sourceMonsters=true;
   for(const w of this.wild){if(w._sourceReady)continue;w._sourceReady=true;const def=this.sourceDefinition(w),look=def?.look,low=Math.max(1,Number(look?.legs)||1),high=Math.max(low,Number(look?.feet)||low);w.level=w.level||this.rollSourceWildLevel?.(w)||low+((w.x*31+w.y*17+w.z)%Math.max(1,high-low+1));if(!w.gym&&!w.arena&&!w.campaign)w.peaceful=sourceWildDisposition(this.data,w.name,w.sourceName)?.peaceful??false;w.sourceLook=Number(look?.type)||null;w.maxHp=Math.max(30,Math.min(280,Math.round((w._shinyBaseHp??w.maxHp)*(1+Math.max(0,w.level-10)*.012))));w.hp=w.maxHp;this.refreshWildShinyHp?.(w,w.maxHp);}
  }
  tick.call(this,ms);if(this.ballVisuals?.length)this.ballVisuals=this.ballVisuals.filter(e=>e.until>this.clock);if(this.nativeEffects)this.nativeEffects=this.nativeEffects.filter(e=>{
   if(e.until<=this.clock)return false;
   if(e.caster&&!this.nativeEffectCasterValid(e))return false;
   if(e.caster&&e.born<=this.clock){delete e.caster;delete e.companion;}
   return true;
  });
 };
 root.BBTKContent={install,sourcePeaceNames,sourceWildDisposition,captureEffectIds,compileSourceVisuals,parseDirectVisualBlock,sourceVisualForRule,parseAreaVisualBlock,parseStatusAreaVisualBlock,parseMultiTargetVisualBlock,sourceAreaMatrices,areaOffsets};if(typeof module!=='undefined')module.exports=root.BBTKContent;
})(typeof globalThis!=='undefined'?globalThis:this);
