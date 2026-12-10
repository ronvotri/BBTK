const fs=require('fs'),path=require('path'),zlib=require('zlib'),vm=require('vm'),assert=require('assert');
const {World,key}=require('../src/core.js');for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing'])require('../src/'+f+'.js');
const content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.resolve(__dirname,'../assets/content.json.gz.b64'),'utf8'),'base64'))),scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/data.js'),'utf8')+';this.data=GAME_DATA',scope);const species=scope.data.species;
const movementRules=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.resolve(__dirname,'../assets/source-movements-036/movement.json.gz.b64'),'utf8'),'base64'))).rules;
function fixture(keyName='pikachu',saved){const tiles={};for(let x=0;x<24;x++)for(let y=0;y<24;y++)tiles[key(x,y,7)]={walk:true,art:['0:106:0:0']};const D={sourceMovements:movementRules,tiles,species:JSON.parse(JSON.stringify(species)),start:[10,10,7],spawns:[{x:13,y:10,z:7,name:'pidgey',sourceName:'Pidgey 5-10'}],itemCatalog:JSON.parse(JSON.stringify(require('../assets/items.json'))),services:JSON.parse(JSON.stringify(require('../assets/services.json'))),fieldActions:require('../assets/field-actions.json'),images:{},world:{pack:{loot:{},transitions:{},gymTeams:{}},around:async()=>{}},npcs:[]};BBTKContent.install(D,content);const w=new World(D,saved);w.team[0].key=keyName;return w;}
assert.equal(Object.keys(content.monsterDefinitions).length,378);assert.equal(Object.keys(content.effects).length,203);assert.equal(Object.keys(content.monsterArchive).length,564);assert(content.outfits[627]);assert(content.moves['thunder shock'].effects.includes(125));
for(const s of fixture().data.species){const p=BBTKCombat.profile(s);assert(p.active.length<=6&&p.reserve.length===0);if((s.dexBase||s.key)!=='ditto')assert.equal(p.active.length+p.passive.length,s.moves.length);for(const m of p.active){assert(Number.isFinite(m.cd)&&m.cd>=5&&m.cd<=28,m.move);if(m.balance){assert(m.balance.power>=4&&m.balance.power<=18);assert(Number.isFinite(m.balance.chance));}}}
// Owner-reported Poison cave placeholder: source loot remains intact, but
// the missing item definition must never generate new phantom stock.
{
 const id=13143,sourceLoot=require('../assets/story-rules.json').loot;
 assert(!content.itemMetadata[id]&&!content.images[id],'Re-audit quarantine if source item metadata/art is restored');
 for(const species of ['arbok','zubat','golbat']){
  const loot=sourceLoot[species],row=loot.find(r=>r.id===id);
  assert.equal(row.chance,species==='zubat'?50000:60000);
  const w=fixture(),enemy=w.wild[0];
  assert(w.data.itemCatalog[id].unresolvedSourceLoot);
  w.addItem(id,4);const count=w.itemCount(8856);
  assert(!w.isInventoryGridItem(id)&&!w.bagEntries().some(i=>i.id===id));
  // Use the exact original loot row with the ordinary KO pipeline fixture.
  w.data.world.pack.loot[enemy.name]=loot;
  const random=Math.random;try{Math.random=()=>0;w.damage(enemy,99999);}finally{Math.random=random;}
  assert(!enemy.alive,'KO fixture must reach source loot');
  assert(w.itemCount(8856)>count,'Legitimate loot must still be granted');
  assert.equal(w.itemCount(id),4,'Do not add unresolved loot or delete old save stock');
  const restored=fixture('pikachu',JSON.parse(JSON.stringify(w.save())));
  assert.equal(restored.itemCount(id),4);assert(!restored.bagEntries().some(i=>i.id===id));
  assert.equal(restored.save().version,1);
 }
 console.log('PASS source loot quarantine 13143: 3 real source drop tables, legitimate drops, existing stock and save1 preserved');
}
let w=fixture();w.addItem(2279,1);assert(w.evolveMember(2279));assert.equal(w.team[0].key,'raichu');assert.equal(w.itemCount(2279),0);assert(!w.evolveMember(2279));w=fixture('bulbasaur');w.addItem(13097,1);assert(!w.evolveMember(13097));w.team[0].level=16;assert(w.evolveMember(13097));assert.equal(w.team[0].key,'ivysaur');assert.equal(w.itemCount(13097),1);
{
 const guard=fixture('pikachu');guard.team.push({...JSON.parse(JSON.stringify(guard.team[0])),key:'eevee',level:20,hp:100});guard.addItem(2277,1);
 assert(!guard.evolveMember(2277,1),'Reserve cannot evolve');assert(!guard.useBagItem(2277,1),'Item path must also reject reserve');assert.equal(guard.itemCount(2277),1);assert.equal(guard.team[1].key,'eevee');
 guard.active=1;guard.summoned=false;guard.placePet();assert(!guard.evolveMember(2277,1),'Recalled active cannot evolve');assert.equal(guard.itemCount(2277),1);assert.equal(guard.team[1].key,'eevee');
 guard.summoned=true;guard.placePet();assert(guard.evolveMember(2277,1),'Summoned active can evolve');assert.equal(guard.team[1].key,'vaporeon');assert.equal(guard.itemCount(2277),0);assert.equal(guard.team[0].key,'pikachu');
 console.log('PASS summoned-only evolution: reserve, recall, item path and atomic stone cost');
}
w=fixture('eevee');w.addItem(2277,1);assert(w.evolveMember(2277));assert.equal(w.team[0].key,'vaporeon');w.team[0].hp=0;w.addItem(2269,1);assert(w.useBagItem(2269));assert.equal(w.team[0].hp,100);w.addItem(2275,1);w.team[0].statuses={poison:{remaining:3000,tick:500}};assert(w.useBagItem(2275));assert.deepEqual(w.team[0].statuses,{});w.storyState().storage[50005]=5;w.addItem(2361,2);assert(w.boostMember());assert.equal(w.team[0].boost,1);w.team[0].boost=50;assert(!w.boostMember());w.addItem(6569,1);const level=w.team[0].level;assert(w.useBagItem(6569));assert.equal(w.team[0].level,level+1);const save=JSON.parse(JSON.stringify(w.save()));const restored=fixture('vaporeon',save);assert.equal(restored.team[0].boost,50);
w=fixture('charizard');assert(w.beginTravel('fly'));assert(!w.summoned);assert(!w.choose(0));assert(w.canWalk(50,50,6));assert(!w.canWalk(50,50,6,w.pet));const airborne=new World(w.data,JSON.parse(JSON.stringify(w.save())));assert.equal(airborne.travelState().mode,'fly');assert(airborne.endTravel());
w=fixture('squirtle');const waterCid=content.terrain.water[0];w.data.tiles['11,10,7']={walk:false,solid:false,art:['0:'+waterCid+':0:0']};assert(w.move(1,0));assert.equal(w.travelState().mode,'surf');assert(!w.endTravel());assert(w.move(-1,0));assert(!w.travelState());assert(w.summoned);
w=fixture();const bird=w.wild[0];w.tick(1);assert(bird.level>=5&&bird.level<=10);w.pet={x:12,y:10,z:7};w.selectTarget(bird.id);assert(w.cast(0));assert.equal(w.pet.actionBorn,w.clock);assert.equal(w.pet.dir,1);assert(w.nativeEffects?.some(e=>e.id===125),JSON.stringify({fx:w.nativeEffects,events:w.events,move:w.activeMoves()[0]}));const bank=w.cooldownLeft(0);assert(bank>0&&bank<=8000);assert(!w.cast(0));w.applyStatus(bird,'sleep',3000);assert(w.statusBlocked(bird));const before={...bird};assert(!w.stepActor(bird,[[12,10]]));assert.equal(bird.x,before.x);for(let i=0;i<13;i++)w.tick(250);assert(!w.actorStatuses(bird).sleep);
// Capture assets are isolated from all ordinary native FX (including Lua callbacks).
const captureIds=BBTKContent.captureEffectIds(content);
for(const id of [3,4,9,10,12,13,15,16,21,195,196])assert(captureIds.has(id));
for(const rule of Object.values(content.ballRules))for(const id of [rule.oncatch,rule.onfail])if(id!==undefined&&id!==null&&id!=='')assert(captureIds.has(Number(id)));
let fxWorld=fixture('oddish');fxWorld.nativeEffects=[];
for(const id of captureIds)assert.strictEqual(fxWorld.nativeEffect(id,fxWorld.pet),false);
assert.equal(fxWorld.nativeEffects.length,0);
assert.strictEqual(fxWorld.playMoveEffect({originalRule:{effects:[12,21,125]}},fxWorld.pet),125);
assert.strictEqual(fxWorld.playMoveEffect({originalRule:{effects:[12,21]}},fxWorld.pet),null);
assert.strictEqual(fxWorld.playMoveEffect({},fxWorld.pet),null);
for(const rule of Object.values(content.moves)){const picked=fxWorld.playMoveEffect({originalRule:rule},fxWorld.pet);if(picked!==null)assert(!captureIds.has(picked));}
fxWorld=fixture('oddish');fxWorld.team[0].level=30;fxWorld.tick(1);fxWorld.pet={x:12,y:10,z:7};fxWorld.selectTarget(fxWorld.wild[0].id);const absorb=fxWorld.activeMoves().findIndex(m=>m.move.toLowerCase()==='absorb');assert(absorb>=0,'Oddish active Absorb missing');assert(fxWorld.cast(absorb),'Oddish Absorb cast');assert(fxWorld.nativeEffects?.some(e=>e.id===139&&e.x===fxWorld.pet.x&&e.y===fxWorld.pet.y&&e.z===fxWorld.pet.z),'Absorb must emit 139 on caster, not target');assert(!fxWorld.nativeEffects.some(e=>e.id===139&&e.x===fxWorld.wild[0].x&&e.y===fxWorld.wild[0].y));assert((fxWorld.nativeEffects||[]).every(e=>!captureIds.has(e.id)));assert(!(fxWorld.captureEffects||[]).length);
// Reviewed visual plans are checked against the packed Lua, not guessed candidate IDs.
const source=content.scripts['actions/scripts/moves.lua'];
const block=name=>{const tag="moves == '"+name+"' then",i=source.indexOf(tag);assert(i>=0,name);const end=source.indexOf("elseif moves ==",i+tag.length);return source.slice(i,end<0?source.length:end);};
const reviewedNames={'Thunder Shock':125,'Quick Attack':153,'Tackle':153,'Iron Tail':118,'Ember':145,'Acid':167,'Poison Sting':167};
const sampleMove=name=>({move:name,originalRule:content.moves[name.toLowerCase()]});
const caster={x:12,y:10,z:7,dir:1},victim={x:13,y:10,z:7};
for(const [name,id] of Object.entries(reviewedNames)){assert(block(name).includes(', '+id+','),name+' source ID');assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove(name),caster,victim),[{id,...victim,delay:0}]);assert(content.effects[id]&&!captureIds.has(id));}
assert(block('Absorb').includes('doSendMagicEffect(getThingPos(cid), 139)'));
assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove('Absorb'),caster,victim),[{id:139,x:12,y:10,z:7,delay:0}]);
for(const [name,expected] of [['Vine Whip',[[79,1,-1],[80,2,1],[81,1,2],[82,-1,1]]],['Water Gun',[[71,0,-1],[72,6,0],[71,0,6],[72,-1,0]]]]){
 for(const [dir,[id,dx,dy]]of expected.entries()){assert(block(name).includes(', '+id+')'));const p=BBTKBalance.sourceVisualPlan(sampleMove(name),{...caster,dir},victim);assert.deepEqual(p,[{id,x:12+dx,y:10+dy,z:7,delay:0}]);assert(content.effects[id]&&!captureIds.has(id));}
}
assert(block('Gust').includes('i*200-200')&&block('Gust').includes('isOddNumber(i)')&&block('Gust').includes('for i = 1, 7'));
for(const [dir,[dx,dy]] of [[0,-1],[1,0],[0,1],[-1,0]].entries())assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove('Gust'),{...caster,dir},victim),[1,3,5,7].map(i=>({id:171,x:12+dx*i,y:10+dy*i,z:7,delay:(i-1)*200})));
assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove('String Shot'),caster,victim),[]);assert(block('String Shot').includes('getThingPos(target), 24)'));
const gustWorld=fixture('butterfree');gustWorld.pet={...caster};gustWorld.nativeEffects=[];const t=gustWorld.clock;assert.equal(gustWorld.playMoveEffect(sampleMove('Gust'),victim),171);assert.deepEqual(gustWorld.nativeEffects.map(e=>[e.x,e.y,e.born-t]),[[13,10,0],[15,10,400],[17,10,800],[19,10,1200]]);gustWorld.placePet();assert(gustWorld.nativeEffects.filter(e=>e.born>t).every(e=>!gustWorld.nativeEffectCasterValid(e)));assert(!JSON.stringify(gustWorld.save()).includes('nativeEffects'));
const enemyWorld=fixture('pikachu');const enemy=enemyWorld.wild[0];enemy.dir=3;enemyWorld.pet={...caster};enemyWorld.nativeEffects=[];enemyWorld.playMoveEffect(sampleMove('Absorb'),enemyWorld.pet,enemy);assert(enemyWorld.nativeEffects.some(e=>e.id===139&&e.x===enemy.x&&e.y===enemy.y));assert(!enemyWorld.nativeEffects.some(e=>captureIds.has(e.id)));
assert.deepEqual(enemyWorld.moveEffectIds(sampleMove('Vine Whip')).sort((a,b)=>a-b),[79,80,81,82,175]);
console.log('PASS 12 source-reviewed visual plans, caster/target placement, four directions, Gust delay and capture guard; projectile art pending');
// Compile all rules from exact straight-line blocks. Manual reviewed plans take precedence.
const coverage=BBTKContent.compileSourceVisuals(content),parse=BBTKContent.parseDirectVisualBlock;
const areaParse=BBTKContent.parseAreaVisualBlock,offsets=BBTKContent.areaOffsets;
const directBody=lines=>['function onCastSpell(cid, target)',...lines,'end'].join('\n');
assert.deepEqual(parse(directBody(["doSendDistanceShoot(getThingPos(cid), getThingPos(target), 12)","doDamageElementTarget(cid, target, 'poison', 167, 4)"]),content).plan.events,[{id:167,anchor:'target'}]);
assert.deepEqual(parse(directBody(["doDamageElementTarget(cid, target, 'grass', 'none', 1, 5)"]),content).plan.events,[]);
assert.equal(parse(directBody(["doDamageElementTarget(cid, target, 'grass', 12, 5)"]),content).reason,'reserved-magic-id');
assert.equal(parse(directBody(["if x then","doSendMagicEffect(getThingPos(cid), 125)","end"]),content).plan,null);
assert.equal(parse(directBody(["doDamageElementArea(cid, area_3x3, getThingPos(cid), 'electric', 125, 3)"]),content).plan,null);
assert.equal(parse(directBody(["doSendMagicEffect(getThingPos(target), 125)","addEvent(other, 500)"]),content).plan,null);
assert.equal(parse(directBody(["doDamageElementTarget(cid, target, 'normal', 153, 5)","unknownHelper(cid)"]),content).plan,null);
assert.deepEqual(parse(directBody(["doSendMagicEffect(getThingPos(cid), 139)","doSendMagicEffect(getThingPos(target), 153)"]),content).plan.events,[{id:139,anchor:'caster'},{id:153,anchor:'target'}]);
assert.equal(coverage.rows.length,Object.keys(content.moves).length);
const byNorm=new Set(Object.keys(BBTKBalance.reviewedFX)),compiledRows=coverage.rows.filter(r=>r.plan&&!byNorm.has(BBTKCombat.norm(r.name)));
const areaRows=compiledRows.filter(r=>r.plan.area);
assert(areaRows.length>0,'Expected at least one source area plan');
assert.deepEqual(coverage.matrices.area_3_dir,[[1,1,1],[1,1,1],[1,1,1],[0,2,0]]);
assert.deepEqual(offsets([[1],[1],[2]],true,1),[[2,0],[1,0]]);
assert.deepEqual(offsets([[1],[1],[2]],true,3),[[-2,0],[-1,0]]);
assert.deepEqual(offsets([[3]],false,0),[[0,0]]);
for(const name of ['Thunder Wave','Thunder','Confusion'])assert(BBTKBalance.sourceSpec(sampleMove(name))?.area,name+' area not recognized');
assert.equal(BBTKBalance.sourceAreaCells(sampleMove('Water Gun'),caster).length,6);
assert.deepEqual(BBTKBalance.sourceAreaCells(sampleMove('Water Gun'),caster).map(p=>[p.x,p.y]),[[18,10],[17,10],[16,10],[15,10],[14,10],[13,10]]);
assert(!enemyWorld.sourceCastPosition(sampleMove('Water Gun'),caster,{x:13,y:11,z:7}));
assert(enemyWorld.sourceCastPosition(sampleMove('Water Gun'),caster,victim));
assert(!enemyWorld.sourceCastPosition(sampleMove('Water Gun'),caster,{...victim,z:6}));
assert.equal(areaParse(directBody(["doDamageElementArea(cid, area_wave, getThingPos(cid), 'electric', 12, 3)"]),content,coverage.matrices).plan,null);
assert.equal(areaParse(directBody(["doDamageElementArea(cid, area_wave, getThingPos(cid), 'electric', 125, 3)","doSlowArea(cid, getThingPos(cid), area_3x3, 'electric', 10)"]),content,coverage.matrices).plan,null);
// Actual cast: Water Gun should hit enemies along its line, not off-axis or shiny.
{const w=fixture('squirtle');w.team[0].level=40;w.tick(1);w.pet={...caster};w.wild[0].hp=100;w.wild[0].maxHp=100;const primary=w.wild[0];primary.x=13;primary.y=10;
 const inside=w.spawnLocal('rattata',20,{x:14,y:10,z:7},{peaceful:true}),outside=w.spawnLocal('rattata',20,{x:13,y:11,z:7},{peaceful:true}),shiny=w.spawnLocal('rattata',20,{x:15,y:10,z:7},{peaceful:true,shiny:true});assert(inside&&outside&&shiny);
 const slot=w.activeMoves().findIndex(m=>m.move.toLowerCase()==='water gun');assert(slot>=0);w.selectTarget(primary.id);assert(w.cast(slot));assert(primary.hp<100&&inside.hp<inside.maxHp);assert.equal(outside.hp,outside.maxHp);assert.equal(shiny.hp,shiny.maxHp);
 assert(w.nativeEffects.some(e=>e.id===174&&e.x===inside.x&&e.y===inside.y));
}

// Strict status-only geometry and homogeneous direct multi-hit source parsing.
{
 const statusParse=BBTKContent.parseStatusAreaVisualBlock,multiParse=BBTKContent.parseMultiTargetVisualBlock;
 const slow="doSlowArea(cid, getThingPos(cid), area_2x2, 'stun', 10)";
 const magic="doSendMagicEffectArea(getThingPos(cid), area_2x2, 27)";
 const spec=statusParse(directBody([slow,magic]),content,coverage.matrices).plan;
 assert(spec&&spec.statusOnly==='paralyze'&&spec.area.effect===27&&spec.area.impact===null);
 assert.equal(offsets(spec.area.matrix).length,20);
 assert(block('Stun Spore').includes(slow)&&block('Stun Spore').includes(magic));
 const real=BBTKBalance.sourceSpec(sampleMove('Stun Spore'));
 assert(real&&real.statusOnly==='slow'&&real.sourceStatusSeconds===10,'actual Stun Spore uses source doSlowArea 10 seconds');
 assert.equal(BBTKBalance.sourceVisualPlan(sampleMove('Stun Spore'),caster,victim).length,20);
 assert.equal(statusParse(directBody([slow,magic.replace('area_2x2','area_3x3')]),content,coverage.matrices).plan,null);
 assert.equal(statusParse(directBody([slow,magic.replace('27','12')]),content,coverage.matrices).plan,null);
 assert.equal(statusParse(directBody([slow,magic.replace('27)','27, 2)')]),content,coverage.matrices).plan,null);
 assert.equal(statusParse(directBody([slow.replace("'stun'","'string'"),magic]),content,coverage.matrices).plan,null);
 const a="doDamageElementTarget(cid, target, 'normal', 153, 4)",b="doDamageElementTarget(cid, target, 'normal', 'none', 2)";
 const multi=multiParse(directBody([a,b]),content).plan;
 assert.deepEqual(multi.sequence,[{kind:'hit',delay:0,effect:153,weight:4},{kind:'hit',delay:0,effect:null,weight:2}]);
 assert.deepEqual(BBTKBalance.splitDamageBudget(30,multi.sequence.map(p=>p.weight)),[20,10]);
 for(const bad of [b.replace("'normal'","'fire'"),b.replace('target,','cid,'),b.replace(', 2)',', 0)'),b.replace("'none'","12"),"unknownHelper(cid)"])assert.equal(multiParse(directBody([a,bad]),content).plan,null);
 const owner=enemyWorld.data.species.find(s=>BBTKCombat.profile(s).active.some(m=>m.move.toLowerCase()==='stun spore'));
 const w=fixture(owner?.key||'oddish');w.team[0].level=100;w.tick(1);w.pet={...caster};w.nextBasic=w.nextPetStep=Infinity;
 if(!owner){const m={...sampleMove('Stun Spore'),type:'grass',kind:'control',target:false,index:0,lvl:1,cd:12,distance:1};w.activeMoves=()=>[m];}
 const primary=w.wild[0];Object.assign(primary,{x:13,y:10,z:7,hp:1000,maxHp:1000,alive:true,peaceful:true});
 const inside=w.spawnLocal('rattata',20,{x:14,y:10,z:7},{peaceful:true}),outside=w.spawnLocal('rattata',20,{x:15,y:10,z:7},{peaceful:true}),shiny=w.spawnLocal('rattata',20,{x:12,y:11,z:7},{peaceful:true,shiny:true});
 assert(inside&&outside&&shiny);w.random=()=>0;const slot=w.activeMoves().findIndex(m=>m.move.toLowerCase()==='stun spore');
 w.selectTarget(primary.id);const hp=[primary,inside,outside,shiny].map(a=>a.hp);
 assert(w.cast(slot));assert.deepEqual([primary,inside,outside,shiny].map(a=>a.hp),hp,'pure control must not inflict damage');
 assert.equal(w.actorStatuses(primary).slow?.remaining,10000);assert.equal(w.actorStatuses(inside).slow?.remaining,10000);assert(!w.actorStatuses(primary).paralyze&&!w.actorStatuses(inside).paralyze,'source slow is not paralysis');
 assert(!w.actorStatuses(outside).slow&&!w.actorStatuses(shiny).slow&&!w.actorStatuses(outside).paralyze&&!w.actorStatuses(shiny).paralyze,'outside and unselected Shiny protected');
 assert.strictEqual(w.target,primary);assert(w.cooldownLeft(slot)>0);
}
console.log('PASS pure status area, zero damage, exact source geometry, shiny guard and bounded literal multi-hit recognizer');

assert(compiledRows.length>0,'Expected additional direct visual plans beyond 12 manual moves');
const allProfileMoves=new Map(),allLearnset=new Set();
for(const species of enemyWorld.data.species){for(const move of species.moves)allLearnset.add(move.move.toLowerCase());for(const move of BBTKCombat.profile(species).active)allProfileMoves.set(move.move.toLowerCase()==='sleep powder'?'sleep power':move.move.toLowerCase(),move);}
const inventory=coverage.rows.map(r=>{
 const m=sampleMove(r.name),manual=byNorm.has(BBTKCombat.norm(r.name)),spec=BBTKBalance.sourceSpec(m);
 const kind=manual?'manual-reviewed':r.plan?.area?'strict-area':r.plan?'strict-direct':'pending';
 if(spec){
  const plan=BBTKBalance.sourceVisualPlan(m,caster,victim);assert(Array.isArray(plan),r.name);
  for(const e of plan)assert(content.effects[e.id]&&!captureIds.has(e.id),r.name+' unsafe FX');
  if(!manual){enemyWorld.nativeEffects=[];enemyWorld.playMoveEffect(m,victim,caster);assert.deepEqual(enemyWorld.nativeEffects.map(e=>({id:e.id,x:e.x,y:e.y,z:e.z})),plan.map(({delay,...e})=>e),r.name);}
 }
 return {...r,kind,active:allProfileMoves.has(r.name),learnset:allLearnset.has(r.name),reviewedHelpers:spec?.reviewedHelpers||[],projectileRendered:!!spec?.projectileReviewed,projectilePending:(spec?.projectile!==undefined||!!spec?.projectiles?.length)&&!spec?.projectileReviewed,helperPending:!!spec?.helpers?.length,timedDamage:!!(spec?.timed||spec?.sequence?.some(p=>p.kind==='hit'&&p.delay>0)),timedArea:!!spec?.timed,movingArea:spec?.timed?.pattern==='moving',speciesConditional:!!(spec?.timed?.hydro||spec?.timed?.bigOnix||spec?.variantNames),timedVisual:!!spec?.sequence?.some(p=>p.kind==='flash'&&p.delay>0),multiHit:(spec?.sequence?.filter(p=>p.kind==='hit').length||0)>1,statusOnly:!!spec?.statusOnly,storm:spec?.timed?.pattern==='storm',shootArea:spec?.timed?.pattern==='shoot',typedSequence:!!spec?.typedSequence,supportReviewed:!!(spec?.supportBuffs||spec?.heal||spec?.sourceCleanse||spec?.sourceFollow),targetCentered:spec?.area?.anchor==='target',composite:spec?.timed?.pattern==='composite'};
});
const counts={sourceBlocks:coverage.sourceBlocks,rules:inventory.length,manual:inventory.filter(r=>r.kind==='manual-reviewed').length,direct:compiledRows.filter(r=>!r.plan.area).length,area:areaRows.length,geometry:inventory.filter(r=>BBTKBalance.sourceSpec(sampleMove(r.name))?.area).length,timedDamage:inventory.filter(r=>r.timedDamage).length,timedArea:inventory.filter(r=>r.timedArea).length,movingArea:inventory.filter(r=>r.movingArea).length,speciesConditional:inventory.filter(r=>r.speciesConditional).length,timedVisual:inventory.filter(r=>r.timedVisual).length,multiHit:inventory.filter(r=>r.multiHit).length,statusOnly:inventory.filter(r=>r.statusOnly).length,storm:inventory.filter(r=>r.storm).length,shootArea:inventory.filter(r=>r.shootArea).length,typedSequence:inventory.filter(r=>r.typedSequence).length,supportReviewed:inventory.filter(r=>r.supportReviewed).length,targetCentered:inventory.filter(r=>r.targetCentered).length,composite:inventory.filter(r=>r.composite).length,pending:inventory.filter(r=>r.kind==='pending').length,activeNames:allProfileMoves.size,learnsetNames:allLearnset.size,activeCovered:inventory.filter(r=>r.active&&r.kind!=='pending').length,projectileRendered:inventory.filter(r=>r.projectileRendered).length,projectilePending:inventory.filter(r=>r.projectilePending).length,helperPending:inventory.filter(r=>r.helperPending).length};
const reasons={};for(const r of inventory)if(r.kind==='pending')reasons[r.reason]=(reasons[r.reason]||0)+1;
const reportDir=path.resolve(__dirname,'../test-results');fs.mkdirSync(reportDir,{recursive:true});fs.writeFileSync(path.join(reportDir,'move-visual-coverage.json'),JSON.stringify({counts,reasons,rows:inventory},null,2));
fs.writeFileSync(path.resolve(__dirname,'../docs/generated/source-parity-coverage.json'),JSON.stringify({checkpoint:'0.1.33',scope:'Bindings for named actions/scripts/moves.lua branches; not whole-server equivalence',sourceSha256:require('crypto').createHash('sha256').update(source).digest('hex'),counts,activeNotInMovesLua:[...allProfileMoves.keys()].filter(name=>!inventory.some(r=>r.name===name)),rows:inventory.map(r=>({name:r.name,line:r.line,kind:r.kind,active:r.active,reviewedHelpers:r.reviewedHelpers,projectileRendered:r.projectileRendered,projectilePending:r.projectilePending,helperPending:r.helperPending,adapter:BBTKBalance.sourceSpec(sampleMove(r.name))?.sourceAdapter||null}))},null,2)+'\n');
console.log('MOVE_VISUAL_COVERAGE '+JSON.stringify({counts,reasons,additional:compiledRows.filter(r=>!r.plan.area).map(r=>r.name),areaNames:areaRows.map(r=>r.name),statusOnlyNames:inventory.filter(r=>r.statusOnly).map(r=>r.name),multiHitNames:inventory.filter(r=>r.multiHit).map(r=>r.name)}));

// Emit a bounded, active-first batch of remaining literal Lua for the next
// cloud session. The coverage inventory decides what is actually pending.
const sourceStarts=[...source.matchAll(/(?:if|elseif)\s+\w+\s*==\s*['"]([^'"]+)['"]\s+then/g)];
const sourceBodies=new Map(sourceStarts.map((m,i)=>[m[1].toLowerCase(),source.slice(m.index,sourceStarts[i+1]?.index??source.length)]));
const pendingEvidence=inventory.filter(r=>r.kind==='pending'&&sourceBodies.has(r.name)).sort((a,b)=>Number(b.active)-Number(a.active)||sourceBodies.get(a.name).length-sourceBodies.get(b.name).length).slice(0,32);
for(const r of pendingEvidence)console.log('SOURCE_PENDING_BLOCK '+r.name+'\n'+sourceBodies.get(r.name));
const neededMatrices=new Set(['twister']);
for(const r of pendingEvidence)for(const m of sourceBodies.get(r.name).matchAll(/\barea_\w+\b/g))neededMatrices.add(m[0]);
for(const m of source.slice(0,sourceStarts[0]?.index??0).matchAll(/\b([a-zA-Z_]\w*)\s*=\s*(\{(?:\s*\{[\s0-3,]+\}\s*,?)+\s*\})/g))if(neededMatrices.has(m[1]))console.log('SOURCE_PENDING_MATRIX '+m[1]+' = '+m[2]);

console.log('PASS strict source visual compiler on all original rule names; unknown calls and geometry stay pending');
// Actual timed Gust: source 7 cells, 200 ms per cell, odd-cell art only.
// Freeze unrelated AI/basic movement so assertions measure the spell, not other attacks.
function timedFixture(){
 const gustSpecies=enemyWorld.data.species.find(s=>BBTKCombat.profile(s).active.some(m=>m.move.toLowerCase()==='gust'));
 assert(gustSpecies,'No species has Gust in its actual active profile');
 const w=fixture(gustSpecies.key);w.team[0].level=100;w.tick(1);w.pet={...caster};w.nextBasic=w.nextPetStep=Infinity;
 const primary=w.wild[0];Object.assign(primary,{x:13,y:10,z:7,hp:1000,maxHp:1000,alive:true,peaceful:true});
 const add=(x,y,extra={})=>{const a=w.spawnLocal('rattata',20,{x,y,z:7},{peaceful:true,...extra});assert(a);Object.assign(a,{hp:1000,maxHp:1000});return a;};
 const second=add(14,10),third=add(15,10),off=add(13,11),shiny=add(16,10,{shiny:true}),blocked=add(18,10);
 w.data.tiles[key(17,10,7)]={walk:false,solid:true,art:['0:106:0:0']};
 for(const actor of w.wild){actor.wanderAt=actor.nextSkillAt=actor.stepAt=Infinity;actor.attackAt=0;}
 w.random=()=>.5;const slot=w.activeMoves().findIndex(m=>m.move.toLowerCase()==='gust');
 assert(slot>=0,'Gust missing from actual active profile');w.selectTarget(primary.id);
 return {w,primary,second,third,off,shiny,blocked,slot};
}
for(const [dir,[dx,dy]] of [[0,-1],[1,0],[0,1],[-1,0]].entries())assert.deepEqual(BBTKBalance.sourceTimedPlan(sampleMove('Gust'),{...caster,dir}),Array.from({length:7},(_,i)=>({x:12+dx*(i+1),y:10+dy*(i+1),z:7,delay:i*200,effect:i%2===0?171:null})));
{
 const {w,primary,second,third,off,shiny,blocked,slot}=timedFixture();const start=w.clock;
 assert(w.cast(slot));assert(primary.hp<1000);assert.equal(second.hp,1000);assert.equal(third.hp,1000);assert.equal(w._timedMoves.length,1);
 const cooldown=w.cooldownLeft(slot),firstHP=primary.hp;assert(cooldown>0);
 w.tick(199);assert.equal(second.hp,1000);w.tick(1);assert(second.hp<1000);assert.equal(third.hp,1000);
 // Previously hit creatures moving ahead cannot be hit again by the same wave.
 primary.x=16;primary.shiny=false;w.tick(200);assert(third.hp<1000);assert(w.nativeEffects.some(e=>e.id===171&&e.x===15&&e.born===start+400));
 // A creature that leaves a cell before the wave arrives dodges it.
 off.x=17;off.y=11;for(let i=0;i<4;i++)w.tick(200);
 assert.equal(primary.hp,firstHP);assert.equal(off.hp,1000);assert.equal(shiny.hp,1000);assert.equal(blocked.hp,1000);assert.equal(w._timedMoves.length,0);
 assert.equal(w.cooldownLeft(slot),cooldown-1200);assert(!JSON.stringify(w.save()).includes('_timedMoves'));
}
for(const cancel of ['recall','replace','floor','ko','auto-stop','shiny-detected']){
 const {w,second,slot,shiny}=timedFixture();
 if(cancel==='auto-stop'||cancel==='shiny-detected'){shiny.shiny=false;w.autoAttack=true;}
 assert(w.cast(slot));assert.equal(second.hp,1000);
 if(cancel==='recall')w.toggleSummon();else if(cancel==='replace')w.placePet();else if(cancel==='floor')w.player.z=6;else if(cancel==='ko')w.team[0].hp=0;else if(cancel==='auto-stop')w.setAutoAttack(false);else shiny.shiny=true;
 w.tick(250);assert.equal(second.hp,1000,cancel);assert.equal(w._timedMoves.length,0,cancel);
}
// Wild caster uses the same timeline; moving the companion away dodges its cell.
{
 const {w,primary}=timedFixture();w.pet={x:11,y:10,z:7,dir:1};primary.x=13;primary.y=10;primary.dir=3;
 const move={...sampleMove('Gust'),distance:1,type:'flying',kind:'damage'};const hp=w.team[0].hp;
 assert(w.startTimedMove(move,primary,w.pet));assert.equal(w.team[0].hp,hp);
 w.tick(199);assert.equal(w.team[0].hp,hp);w.tick(1);assert(w.team[0].hp<hp);
 const after=w.team[0].hp;w.pet.x=10;w.tick(200);assert.equal(w.team[0].hp,after);
}
{
 const {w,primary}=timedFixture();w.pet={x:11,y:10,z:7,dir:1};primary.x=13;primary.dir=3;
 const move={...sampleMove('Gust'),distance:1,type:'flying',kind:'damage'};const hp=w.team[0].hp;
 assert(w.startTimedMove(move,primary,w.pet));w.pet.y=11;w.tick(200);assert.equal(w.team[0].hp,hp);
 w.damage(primary,9999,'normal');assert(!primary.alive&&primary.respawn>w.clock);w.tick(200);assert(!primary.alive);assert.equal(w._timedMoves.length,0);
}
console.log('PASS timed Gust damage on live cell occupancy, four directions, 200ms cadence, one-hit cap, dodge, LOS, shiny and cancellation');
// Verify the 15 reviewed source sequences against actual Lua call arguments.
const sequenceCases=[
 ['Shadow Punch','ghost',[[0,127,9]],[[200,152]]],['Shadow Claw','ghost',[[0,127,7.5]],[[200,122]]],
 ['Doubleslap','normal',[[0,120,3],[200,null,3]],[]],
 ['Ice Fang','ice',[[0,169,7]],[[200,131]]],['Fire Fang','fire',[[0,145,7]],[[200,131]]],
 ['Fire Punch','fire',[[0,145,8]],[[200,152]]],['Ice Punch','ice',[[0,169,8]],[[200,152]]],
 ['Thunder Fang','electric',[[0,125,7]],[[200,131]]],['Thunder Punch','electric',[[0,125,8]],[[200,152]]],
 ['Meteor Mash','steel',[[100,152,12]],[[0,27]]],['Volt Tackle','electric',[[0,125,12]],[[0,114],[200,153]]],
 ['Super Fang','normal',[[300,131,15]],[[0,129]]],['Triple Kick','fighting',[[0,121,4],[150,null,3],[300,null,2]],[]],
 ['Triple Punch','fighting',[[0,121,3],[150,null,3],[300,null,3]],[]],['Fury Swipes','normal',[[0,122,6],[500,122,6]],[]]
];
for(const [name,type,hits,flashes]of sequenceCases){
 const lua=block(name),move=sampleMove(name),plan=BBTKBalance.sourceTargetPlan(move,caster,victim);
 assert(plan,name+' plan missing');assert.deepEqual(plan.filter(e=>e.kind==='hit').map(e=>[e.delay,e.effect,e.weight]),hits,name);
 assert.deepEqual(plan.filter(e=>e.kind==='flash').map(e=>[e.delay,e.effect]),flashes,name);
 for(const [delay,id,weight]of hits){assert(lua.includes("'"+type+"', "+(id===null?"'none'":id)+", "+weight),name+' source base/FX');if(delay>0)assert(lua.includes('addEvent(')&&lua.includes(', '+delay+', '),name+' source delay');}
 for(const [delay,id]of flashes){assert(lua.includes(', '+id+')'),name+' flash ID');if(delay>0)assert(lua.includes('addEvent(doSendMagicEffect, '+delay+','),name+' flash delay');}
 assert(plan.filter(e=>e.effect!==null).every(e=>content.effects[e.effect]&&!captureIds.has(e.effect)),name+' unsafe effect');
}
assert.deepEqual(BBTKBalance.sourceTargetPlan(sampleMove('Super Fang'),caster,victim).find(p=>p.kind==='flash'),{delay:0,effect:129,anchor:'caster',dx:0,dy:1,kind:'flash',x:12,y:11,z:7});
assert.deepEqual(BBTKBalance.splitDamageBudget(37,[4,3,2]),[16,13,8]);for(let n=0;n<=100;n++)assert.equal(BBTKBalance.splitDamageBudget(n,[4,3,2]).reduce((a,b)=>a+b,0),n);
function sequenceFixture(name,type){
 const keyName=BBTKCombat.norm(name),actual=enemyWorld.data.species.find(s=>BBTKCombat.profile(s).active.some(m=>BBTKCombat.norm(m.move)===keyName));
 const w=fixture(actual?.key||'pikachu');w.team[0].level=100;w.tick(1);w.pet={...caster};w.nextBasic=w.nextPetStep=Infinity;
 const primary=w.wild[0];Object.assign(primary,{name:'rattata',x:13,y:10,z:7,hp:1000,maxHp:1000,alive:true,peaceful:true,wanderAt:Infinity,nextSkillAt:Infinity,stepAt:Infinity,attackAt:0});
 const nearby=w.spawnLocal('rattata',20,{x:14,y:10,z:7},{peaceful:true});assert(nearby);Object.assign(nearby,{hp:1000,maxHp:1000,wanderAt:Infinity,nextSkillAt:Infinity,stepAt:Infinity,attackAt:0});
 w.random=()=>.99;w.selectTarget(primary.id);
 const slot=w.activeMoves().findIndex(m=>BBTKCombat.norm(m.move)===keyName),move=slot>=0?w.activeMoves()[slot]:{...sampleMove(name),type,distance:1,kind:'damage',cd:10,lvl:1};
 return {w,primary,nearby,move,slot};
}
let activeSequenceTests=0;
for(const [name,type,hits,flashes]of sequenceCases){
 const {w,primary,nearby,move,slot}=sequenceFixture(name,type);const start=w.clock,budget=w.balancedMoveAmount(move,primary),parts=BBTKBalance.splitDamageBudget(budget,hits.map(h=>h[2])),passive=w.passiveStats().damage;
 const expected=parts.map(p=>Math.round(p*(1+passive))),base=1000;
 if(slot>=0){assert(w.cast(slot),name+' real cast');activeSequenceTests++;assert(w.cooldownLeft(slot)>0);}else assert(w.startTimedMove(move,w.pet,primary),name+' direct runtime');
 let previous=0;const times=[...new Set([...hits,...flashes].map(p=>p[0]))].sort((a,b)=>a-b);
 for(const t of times){
  if(t>previous){let left=t-previous-1;while(left>0){const step=Math.min(200,left);w.tick(step);left-=step;}assert.equal(primary.hp,base-hits.reduce((sum,p,i)=>sum+(p[0]<=previous?expected[i]:0),0),name+' before pulse '+t);w.tick(1);}
  assert.equal(primary.hp,base-hits.reduce((sum,p,i)=>sum+(p[0]<=t?expected[i]:0),0),name+' HP at '+t);
  for(const [delay,id] of [...hits,...flashes])if(delay===t&&id!==null)assert(w.nativeEffects.some(e=>e.id===id&&e.born===start+t),name+' FX '+id+' at '+t);
  previous=t;
 }
 assert.equal(nearby.hp,1000,name+' collateral');assert.equal(w._timedMoves.length,0,name+' completed');
 assert(!JSON.stringify(w.save()).includes('_timedMoves'));
 if(slot>=0)assert.equal(w.cooldownLeft(slot),move.cd*1000-previous,name+' single cooldown');
}
assert(activeSequenceTests>=3,'Expected real active-slot coverage');
{const {w,primary,move}=sequenceFixture('Fury Swipes','normal');assert(w.startTimedMove(move,w.pet,primary));const hp=primary.hp;primary.y=12;w.tick(250);w.tick(250);assert.equal(primary.hp,hp,'target moved out of range');}
{const {w,primary,nearby,move}=sequenceFixture('Triple Kick','fighting');assert(w.startTimedMove(move,w.pet,primary));const hp=primary.hp;w.selectTarget(nearby.id);w.tick(150);assert(primary.hp<hp);assert.equal(nearby.hp,1000,'no retarget of pending hits');w.damage(primary,99999,'normal');const wins=w.wins;w.tick(150);assert.equal(w.wins,wins,'KO cannot award twice');}
{const {w,primary,move}=sequenceFixture('Shadow Punch','ghost');assert(w.startTimedMove(move,w.pet,primary));primary.y=11;w.tick(200);assert(w.nativeEffects.some(e=>e.id===152&&e.x===13&&e.y===10),'delayed magic stays at source snapshot');}
for(const cancel of ['recall','replace','floor','auto-stop','shiny']){
 const {w,primary,nearby,move}=sequenceFixture('Doubleslap','normal');
 if(cancel==='auto-stop'||cancel==='shiny')w.autoAttack=true;
 assert(w.startTimedMove(move,w.pet,primary));const hp=primary.hp;
 if(cancel==='recall')w.toggleSummon();else if(cancel==='replace')w.placePet();else if(cancel==='floor')w.player.z=6;else if(cancel==='auto-stop')w.setAutoAttack(false);else nearby.shiny=true;
 w.tick(200);assert.equal(primary.hp,hp,cancel);assert.equal(w._timedMoves.length,0,cancel);
}
{const {w,primary,move}=sequenceFixture('Doubleslap','normal');primary.dir=3;const hp=w.team[0].hp,budget=w.incomingDamage(4+primary.level*.065,false,'normal'),parts=BBTKBalance.splitDamageBudget(budget,[3,3]);assert(w.startTimedMove(move,primary,w.pet));assert.equal(w.team[0].hp,hp-parts[0]);w.tick(200);assert.equal(w.team[0].hp,hp-budget);}
console.log('PASS 15 reviewed target timelines; '+activeSequenceTests+' real active-slot casts; weighted damage budget, delayed FX, target identity, cancellation, wild damage and one cooldown');

// 0.1.18: packed callback schedules, variable hit counts and offset area wave.
{
 const batch=[
  ['Thunder Bolt','electric',125,5,[0,300],33],
  ['Magical Leaf','grass',175,3,[0,200,400],23],
  ['Bonemerang','ground',155,7,[100,600],5],
  ['Icicle Spear','ice',null,5,[0,300],8],
  ['Swift','normal',null,4,[0,300],28],
  ['Psy Pulse','psychic',136,4,[100,300],2],
  ['Psychic Cut','psychic',124,3,[100,250,400],2],
  ['Rock Slide','rock',172,5,[0,300],7]
 ];
 for(const [name,type,id,weight,delays,shot]of batch){
  const lua=block(name),spec=BBTKBalance.sourceSpec(sampleMove(name));
  assert(spec.projectile===shot&&lua.includes('doSendDistanceShoot'),name+' projectile metadata');
  for(const delay of delays.filter(n=>n>0))assert(lua.includes('addEvent(doDamage, '+delay+','),name+' source cadence');
  assert.deepEqual(BBTKBalance.sourceTargetPlan(sampleMove(name),caster,victim).map(p=>[p.delay,p.effect,p.weight]),delays.map(d=>[d,id,weight]));
  const {w,primary,nearby,move}=sequenceFixture(name,type);
  const budget=w.balancedMoveAmount(move,primary),shares=BBTKBalance.splitDamageBudget(budget,delays.map(()=>weight)),bonus=w.passiveStats().damage;
  assert(w.startTimedMove(move,w.pet,primary),name+' runtime starts');
  let previous=0;
  for(const d of delays){
   let left=d-previous;while(left>0){const dt=Math.min(200,left);w.tick(dt);left-=dt;}
   assert.equal(primary.hp,1000-delays.reduce((n,t,i)=>n+(t<=d?Math.round(shares[i]*(1+bonus)):0),0),name+' runtime hit '+d);
   assert.equal(nearby.hp,1000);previous=d;
  }
  assert.equal(w._timedMoves.length,0);
 }
 for(const [name,type,max,interval]of [['Bone Slash','ground',5,300],['Hi Jump Kick','fighting',4,300],['Fury Attack','normal',5,150]]){
  const lua=block(name);assert(lua.includes('math.random('));
  for(let count=2;count<=max;count++){
   const {w,primary,nearby,move}=sequenceFixture(name,type);
   w.random=()=>((count-2)+.5)/(max-1);
   const plan=BBTKBalance.sourceTargetPlan(move,caster,victim,count),hits=plan.filter(p=>p.kind==='hit');
   assert.deepEqual(hits.map(p=>p.delay),Array.from({length:count},(_,i)=>i*interval));
   if(name==='Fury Attack'){assert.equal(hits[0].effect,count%2===0?120:121);assert.deepEqual(plan.filter(p=>p.kind==='flash').map(p=>p.delay),count===4?[200]:[]);}
   const budget=w.balancedMoveAmount(move,primary),shares=BBTKBalance.splitDamageBudget(budget,hits.map(p=>p.weight)),bonus=w.passiveStats().damage;
   assert(w.startTimedMove(move,w.pet,primary));assert.equal(w._timedMoves[0].pulses.filter(p=>p.kind==='hit').length,count);
   for(let time=0;time<(count-1)*interval;time+=50)w.tick(50);
   assert.equal(primary.hp,1000-shares.reduce((n,a)=>n+Math.round(a*(1+bonus)),0));assert.equal(nearby.hp,1000);assert.equal(w._timedMoves.length,0);
  }
 }
 {
  const {w,primary,move}=sequenceFixture('Focus Punch','fighting');move.distance=4;
  assert(block('Focus Punch').includes('addEvent(doPunch, 300, cid, target)'));
  assert(w.startTimedMove(move,w.pet,primary));const hp=primary.hp;
  w.tick(200);assert.equal(primary.hp,hp);primary.y=11;w.tick(100);assert(primary.hp<hp);
  primary.y=12;w.tick(200);
  assert(w.nativeEffects.some(e=>e.id===152&&e.x===13&&e.y===11),'Focus Punch flash captures callback position');
 }
 {
  const {w,primary,move}=sequenceFixture('Psystrike','psychic');
  assert(w.startTimedMove(move,w.pet,primary));const hp=primary.hp;
  w.tick(250);w.tick(250);w.tick(199);assert.equal(primary.hp,hp);w.tick(1);assert(primary.hp<hp);
  assert(w.nativeEffects.some(e=>e.id===128));
  assert(block('Psystrike').includes('addEvent(doDamage, 700, cid, target)'));
 }
 {
  assert(block('Sludge').includes("doDamageElementTarget(cid, target, 'poison', 144, 6)"));
  assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove('Sludge'),caster,victim),[{id:144,...victim,delay:0}]);
  assert(block('Power Gem').includes('{{0, 1, 1, 1, 1, 1, 0},{1, 0, 0, 3, 0, 0, 1}}'));
  const raw=[[-2,-1],[-1,-1],[0,-1],[1,-1],[2,-1],[-3,0],[0,0],[3,0]];
  for(const [dir,[dx,dy]]of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
   const plan=BBTKBalance.sourceTimedPlan(sampleMove('Power Gem'),{...caster,dir});
   assert.equal(plan.length,48);
   const [lx,ly]=dx===0?[1,0]:[0,1];
   for(let i=1;i<=6;i++){
    const expected=raw.map(([x,y])=>{if(dir===1)[x,y]=[-y,x];else if(dir===2)y=-y;else if(dir===3)[x,y]=[y,x];return [caster.x+dx*i+lx+x,caster.y+dy*i+ly+y,115,172];});
    assert.deepEqual(plan.filter(p=>p.delay===(i-1)*250).map(p=>[p.x,p.y,p.effect,p.impact]),expected);
   }
  }
 }
 for(const [name,type]of [['Hurricane','flying'],['Rollout','rock']]){
  const spec=BBTKBalance.sourceSpec(sampleMove(name)),lua=block(name);
  assert(lua.includes('math.random(9, 11)')&&lua.includes('addEvent(doDamage, 800, cid, i+1)'));
  for(const count of [10,11,12])assert.deepEqual(BBTKBalance.movingPhases(spec,'',count).map(p=>p.delay),Array.from({length:count},(_,i)=>i*800));
  const {w,primary,move}=sequenceFixture(name,type);w.random=()=>0;
  assert(w.startTimedMove(move,w.pet,primary));assert.equal(w._timedMoves[0].pulses.length,10);
  const hp=primary.hp;w.tick(250);w.tick(250);w.tick(250);w.tick(50);assert(primary.hp<=hp);
  w.applyStatus(w.pet,'sleep',3000);const stopped=primary.hp;for(let i=0;i<4;i++)w.tick(250);
  assert.equal(w._timedMoves.length,0);assert.equal(primary.hp,stopped);
 }
}
console.log('PASS source target callback batch, bounded random hits, Focus Punch callback snapshot, Power Gem four facings and interruptible Hurricane/Rollout');


// 0.1.19: random rain artwork, live acquisition, identity-bound delayed hits,
// and independent typed Tri-Attack branches under one balanced budget.
{
 const batch=[['Electric Storm','electric',125,125,33],['Shadow Storm','ghost',127,127,14],['Blizzard','ice',170,169,8],['Egg Rain','ghost',165,165,9],['Rock Tomb','rock',172,172,7]];
 const matrix=source.match(/\barea_4x4\s*=\s*(\{(?:\s*\{[\s0-3,]+\}\s*,?)+\s*\})/);
 assert(matrix,'source area_4x4 matrix');
 assert.deepEqual(BBTKBalance.stormArea,JSON.parse(matrix[1].replaceAll('{','[').replaceAll('}',']').replace(/,\s*]/g,']')));
 assert.equal(BBTKContent.areaOffsets(BBTKBalance.stormArea,false,0,72).length,68);
 assert.equal(BBTKContent.areaOffsets(BBTKBalance.stormArea,false,0,64).length,0);
 for(const [name,type,art,impact,shot]of batch){
  const lua=block(name),spec=BBTKBalance.sourceSpec(sampleMove(name));
  assert(lua.includes("area_4x4, '"+type+"', 'none', 'none', "+impact+", 5,")&&lua.includes('addEvent(doDamage, 400, cid)'));
  assert(lua.includes('200+time, pos, '+art)&&lua.includes('500+time, pos, '+art)&&spec.projectile===shot);
  const geo=BBTKBalance.sourceTimedPlan(sampleMove(name),caster,victim);
  assert.equal(geo.length,68);assert(geo.every(p=>p.delay===400&&p.effect===null&&p.impact===impact));
  assert(!geo.some(p=>p.x===caster.x&&p.y===caster.y));
  const flashes=BBTKBalance.stormArtPlan(caster,spec,()=>0);
  assert.equal(flashes.length,136);assert(flashes.every(p=>p.kind==='stormFlash'&&p.effect===art&&[200,500].includes(p.delay)));
  assert.equal(BBTKBalance.stormArtPlan(caster,spec,()=>.999).length,0);
  const {w,primary,nearby,move}=sequenceFixture(name,type);
  w.random=()=>.999;const typed={...move,type};
  const budget=w.balancedMoveAmount(typed,primary),secondary=w.balancedMoveAmount(typed,nearby,false),bonus=w.passiveStats().damage;
  assert(w.startTimedMove(move,w.pet,primary));w.tick(250);w.tick(149);
  assert.equal(primary.hp,1000);assert.equal(nearby.hp,1000);
  w.tick(1);assert.equal(primary.hp,1000);assert.equal(nearby.hp,1000);
  assert.equal(w._timedMoves[0].pulses.filter(p=>p.kind==='stormHit').length,2);
  w.tick(149);assert.equal(primary.hp,1000);
  w.tick(1);assert.equal(primary.hp,1000-Math.round(budget*(1+bonus)));
  w.tick(13);assert.equal(nearby.hp,1000-Math.round(secondary*(1+bonus)));
  assert.equal(w._timedMoves.length,0);
 }
 // Snapshot uses current caster position at 400ms. No late entrants or
 // unselected shiny targets; hits track the selected actor, not old tile.
 {
  const {w,primary,nearby,move}=sequenceFixture('Blizzard','ice');
  Object.assign(nearby,{x:17,y:10});
  const shiny=w.spawnLocal('rattata',20,{x:14,y:11,z:7},{peaceful:true,shiny:true});
  const late=w.spawnLocal('rattata',20,{x:18,y:10,z:7},{peaceful:true});
  assert(shiny&&late);for(const a of [shiny,late])Object.assign(a,{hp:1000,maxHp:1000,wanderAt:Infinity,nextSkillAt:Infinity,stepAt:Infinity,attackAt:0});
  w.random=()=>.999;assert(w.startTimedMove(move,w.pet,primary));
  w.tick(200);w.pet.x=13;w.pet.y=9;w.tick(200);
  const e=w._timedMoves[0],hits=e.pulses.filter(p=>p.kind==='stormHit');
  assert(hits.some(p=>p.target===nearby),'moved caster acquires new cell');
  assert(hits.some(p=>p.target===primary)&&!hits.some(p=>p.target===shiny||p.target===late));
  late.x=15;late.y=10;primary.x=14;primary.y=10;
  w.tick(250);assert(primary.hp<1000&&nearby.hp<1000);
  assert.equal(shiny.hp,1000);assert.equal(late.hp,1000);
 }
 // Both optional helper hits share a budget. Art-only events never damage,
 // and the queued schedule is bounded even with all 136 visual events.
 {
  const {w,primary,move}=sequenceFixture('Rock Tomb','rock');w.random=()=>0;
  const budget=w.balancedMoveAmount({...move,type:'rock'},primary),bonus=w.passiveStats().damage;
  assert(w.startTimedMove(move,w.pet,primary));assert.equal(w._timedMoves[0].pulses.length,137);
  w.tick(200);assert.equal(primary.hp,1000);w.tick(200);assert.equal(primary.hp,1000);
  const hits=w._timedMoves[0].pulses.filter(p=>p.kind==='stormHit'&&p.target===primary);
  assert.deepEqual(hits.map(p=>p.delay),[403,505]);
  const parts=BBTKBalance.splitDamageBudget(budget,[1,1]);assert.deepEqual(hits.map(p=>p.amount),parts);
  assert(w._timedMoves[0].pulses.length<=153);
  w.tick(3);assert.equal(primary.hp,1000-Math.round(parts[0]*(1+bonus)));
  w.tick(102);assert.equal(primary.hp,1000-parts.reduce((n,a)=>n+Math.round(a*(1+bonus)),0));
  assert.equal(w._timedMoves.length,0,'completed storm queue is removed');
 }
 {
  const {w,primary,move}=sequenceFixture('Rock Tomb','rock');w.random=()=>.999;
  const hp=w.team[0].hp,budget=w.incomingDamage(4+primary.level*.065,(move.distance||1)>1,'rock');
  assert(w.startTimedMove(move,primary,w.pet));w.tick(250);w.tick(150);assert.equal(w.team[0].hp,hp);
  w.tick(250);assert.equal(w.team[0].hp,hp-budget);
 }
 // A removed actor and auto/shiny cancellation cannot be bypassed by rain.
 {
  const {w,primary,move}=sequenceFixture('Blizzard','ice');w.random=()=>.999;
  assert(w.startTimedMove(move,w.pet,primary));w.tick(250);w.tick(150);
  w.damage(primary,99999,'normal');const wins=w.wins;w.tick(250);assert.equal(w.wins,wins);
 }
 for(const [value,type,status,weight]of [[0,'fire','burn',5],[.25,'electric','paralyze',6],[.45,'ice','freeze',6],[.65,'normal',null,8],[.99,'normal',null,10]]){
  const roll=BBTKBalance.triAttackRoll(()=>value);assert.equal(roll.type,type);assert.equal(roll.status,status);assert.equal(roll.weight,weight);
 }
 {
  const lua=block('Tri-Attack');assert(lua.includes('math.random(1, 5)')&&lua.includes("target, 'normal', 184, math.random(5,10)"));
  const {w,primary,nearby,move}=sequenceFixture('Tri-Attack','normal');
  const draws=[0,0,.25,0,.45,0];w.random=()=>draws.length?draws.shift():.999;
  const weights=[5,5,5],types=['fire','electric','ice'];
  const parts=types.map((type,i)=>BBTKBalance.splitDamageBudget(w.balancedMoveAmount({...move,type},primary),weights)[i]),bonus=w.passiveStats().damage;
  assert(w.startTimedMove(move,w.pet,primary));const pulses=w._timedMoves[0].pulses;
  assert.deepEqual(pulses.map(p=>[p.delay,p.type,p.amount]),types.map((type,i)=>[(i+1)*400,type,parts[i]]));
  let hp=1000;for(const amount of parts){w.tick(200);w.tick(199);assert.equal(primary.hp,hp);w.tick(1);hp-=Math.round(amount*(1+bonus));assert.equal(primary.hp,hp);}
  assert.equal(nearby.hp,1000);assert.equal(w._timedMoves.length,0);
 }
}
console.log('PASS storm 68-cell geometry, 400ms live snapshot, randomized bounded art and damage, target identity, wild cast, shiny/KO guards, and typed Tri-Attack');


// 0.1.20: source immediate projectile-area helper, directional masks, Twister.
{
 const readMask=name=>{const m=source.match(new RegExp('\\b'+name+'\\s*=\\s*(\\{(?:\\s*\\{[\\s0-3,]+\\}\\s*,?)+\\s*\\})'));assert(m,name);return JSON.parse(m[1].replaceAll('{','[').replaceAll('}',']').replace(/,\s*]/g,']'));};
 assert.deepEqual(BBTKBalance.shootArea,readMask('area_shoot'));
 assert.deepEqual(BBTKBalance.twisterArt,readMask('twister'));
 const batch=[['Leaf Storm','grass',175,175,6,8,false],['Aeroblast','flying',171,null,30,10,false],['Epicenter','ground',185,null,null,10,false],['Brine','water',174,null,1,8,true],['Thrash','normal',186,null,36,5,true],['Mega Horn','bug',null,null,26,8,true],['Multi-Kick','fighting',151,153,21,8,true]];
 for(const [name,type,art,impact,shot,speed,directional]of batch){
  const spec=BBTKBalance.sourceSpec(sampleMove(name)),lua=block(name);
  const token=n=>n===null?"'none'":String(n);
  assert(lua.includes("'"+type+"', "+token(shot)+", "+token(art)+", "+token(impact)+", "+speed+","),name+' source helper');
  assert.equal(spec.timed.directional,directional);assert.equal(spec.timed.speed,speed);
  for(let dir=0;dir<4;dir++){
   const mask=BBTKContent.areaOffsets(directional?BBTKBalance.shootArea:BBTKBalance.stormArea,directional,dir,72);
   const plan=BBTKBalance.sourceTimedPlan(sampleMove(name),{...caster,dir});
   assert.deepEqual(plan.map(p=>[p.x-caster.x,p.y-caster.y,p.delay,p.impact]),mask.map(([x,y])=>[x,y,0,impact]),name+' geometry');
  }
  const {w,primary,nearby,move}=sequenceFixture(name,type);
  const allowed=BBTKBalance.sourceTimedPlan(move,w.pet,primary).some(p=>p.x===nearby.x&&p.y===nearby.y);
  w.random=()=>.999;const budget=w.balancedMoveAmount({...move,type},primary),bonus=w.passiveStats().damage;
  assert(w.startTimedMove(move,w.pet,primary));assert.equal(primary.hp,1000);
  const seq=w._timedMoves[0],hits=seq.pulses.filter(p=>p.kind==='stormHit');
  assert(hits.some(p=>p.target===primary),name+' immediate target snapshot');
  assert.equal(hits.some(p=>p.target===nearby),allowed);
  assert(hits.every(p=>p.delay>0&&p.delay<=500));
  const first=hits.find(p=>p.target===primary).delay;
  let ms=first-1;while(ms>0){const step=Math.min(200,ms);w.tick(step);ms-=step;}
  assert.equal(primary.hp,1000);w.tick(1);assert.equal(primary.hp,1000-Math.round(budget*(1+bonus)));
  for(let i=0;i<4;i++)w.tick(250);assert.equal(w._timedMoves.length,0);
 }
 {
  const {w,primary,nearby,move}=sequenceFixture('Leaf Storm','grass');
  nearby.x=18;nearby.y=10;w.random=()=>0;
  assert(w.startTimedMove(move,w.pet,primary));const pulses=w._timedMoves[0].pulses;
  assert(pulses.length<=153);assert.equal(pulses.filter(p=>p.kind==='stormFlash').length,136);
  const hits=pulses.filter(p=>p.kind==='stormHit');assert.deepEqual(hits.map(p=>p.delay),[4,108]);
  const budget=w.balancedMoveAmount({...move,type:'grass'},primary);assert.equal(hits.reduce((n,p)=>n+p.amount,0),budget);
  nearby.x=14;nearby.y=10;w.tick(4);w.tick(104);assert.equal(nearby.hp,1000);
 }
 for(let dir=0;dir<4;dir++){
  const plan=BBTKBalance.sourceTimedPlan(sampleMove('Twister'),{...caster,dir});
  assert.deepEqual(plan.filter(p=>p.kind!=='flash').map(p=>[p.x-caster.x,p.y-caster.y,p.delay,p.type]),BBTKContent.areaOffsets(BBTKBalance.shootArea,true,dir).map(([x,y])=>[x,y,0,'dragon']));
  const flashes=plan.filter(p=>p.kind==='flash');assert.equal(flashes.length,14);
  assert.equal(flashes.filter(p=>p.delay===200&&p.effect===171).length,7);assert.equal(flashes.filter(p=>p.delay===300&&p.effect===172).length,7);
 }
 {
  const {w,primary,nearby,move}=sequenceFixture('Twister','dragon');
  assert(w.startTimedMove(move,w.pet,primary));assert(primary.hp<1000);assert.equal(nearby.hp,1000);
  const hp=primary.hp;w.tick(200);w.tick(100);assert.equal(primary.hp,hp);assert.equal(w._timedMoves.length,0);
 }
 const stomp=BBTKBalance.sourceSpec(sampleMove('Stomp'));assert.deepEqual(stomp.area.matrix,readMask('area_X_2'));assert.equal(stomp.area.effect,154);
 assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove('Dizzy Punch'),caster,victim),[{id:152,...victim,delay:0}]);
}
console.log('PASS immediate projectile-area source helper, seven moves, exact rotated masks, target snapshot, bounded optional repeats, Twister art-only phases, Stomp and Dizzy Punch');


// 0.1.21: actual source support mechanics, source durations and pure status.
{
 const batch=[
  ['Rage',10,24,'attack',.20,'doIncreasesATK'],['Agility',10,25,'defense',.20,'doIncreasesSpeed'],
  ['Strafe',10,23,'defense',.20,'doIncreasesDEF'],['Harden',10,179,'defense',.20,'doIncreasesDEF'],
  ['Calm Mind',7,136,'attack',.35,'doIncreasesATK'],['Defense Curl',7,180,'defense',.20,'doIncreasesDEF'],
  ['Focus',7,139,'focus',.35,'doFocus'],['War Dog',7,30,'attack',.20,'doIncreasesATK'],
  ['Protect',6,179,'protect',.50,'doProtect'],['Reflect',6,137,'reflect',.20,'setReflect'],
  ['Magic Coat',6,126,'reflect',.20,'setReflect'],['Iron Defenses',5,180,'defense',.35,'doIncreasesDEF'],
  ['Furious Legs',7,24,'attack',.30,'doIncreasesATK'],['Ultimate Champion',7,23,'defense',.30,'doIncreasesDEF'],
  ['Invisible',2.9,128,'invisible',1,'doInvisible']
 ];
 const equip=(w,name,kind='support')=>{const m={...sampleMove(name),kind,type:'normal',index:0,lvl:1,cd:15,distance:4};w.activeMoves=()=>[m];return m;};
 for(const [name,seconds,id,kind,value,helper]of batch){
  const spec=BBTKBalance.sourceSpec(sampleMove(name));assert(block(name).includes(helper));assert.equal(spec.supportSeconds,seconds);assert.equal(spec.supportBuffs[kind],value);
  const {w,primary}=sequenceFixture(name,'normal');equip(w,name);
  assert(w.cast(0),name+' support cast');assert.equal(w.sourceBuffValue(kind),value);
  assert.equal(w.target,primary);assert(w.cooldownLeft(0)>0);
  if(id!==null)assert(w.nativeEffects.some(e=>e.id===id),name+' native art');
  assert(!JSON.stringify(w.save()).includes('_sourceBuffs'));
  if(spec.supportRepeat){for(let t=0;t<1000;t+=250)w.tick(250);assert(w.nativeEffects.some(e=>e.id===id&&e.born===w.clock),name+' repeats magic');}
  for(let t=spec.supportRepeat?1000:0;t<seconds*1000;t+=250)w.tick(250);
  assert.equal(w.sourceBuffValue(kind),0,name+' expiration');assert.equal(primary.hp,1000,name+' no fake damage');
 }
 {
  const {w,primary}=sequenceFixture('Rage','normal'),attack={...sampleMove('Quick Attack'),type:'normal',kind:'damage',distance:1,cd:10};
  const base=w.balancedMoveAmount(attack,primary);equip(w,'Rage');assert(w.cast(0));assert(w.balancedMoveAmount(attack,primary)>=base);
  const snap=w.sourceBuffBank();w.setSourceBuffs(BBTKBalance.sourceSpec(sampleMove('Rage')));assert.equal(w.sourceBuffValue('attack'),.20,'no duplicate stacking');assert.equal(w.sourceBuffBank(),snap);
  w.placePet();assert.equal(w.sourceBuffValue('attack'),0,'replacement clears buff');
 }
 {
  const {w,primary,nearby}=sequenceFixture('Reflect','normal');equip(w,'Reflect');assert(w.cast(0));
  const hp=w.team[0].hp;assert.equal(w.receiveSourceHit(20,nearby),20);assert.equal(w.team[0].hp,hp-20);assert(nearby.hp<1000);assert.equal(primary.hp,1000,'reflect cannot damage selected bystander');
  nearby.shiny=true;const old=nearby.hp;w.receiveSourceHit(10,nearby);assert.equal(nearby.hp,old,'no reflection onto unselected shiny');
 }
 {
  const {w,primary}=sequenceFixture('Protect','normal');equip(w,'Protect');assert(w.cast(0));assert.equal(w.receiveSourceHit(20,primary),10);
  const {w:q,primary:t}=sequenceFixture('Invisible','normal');equip(q,'Invisible');assert(q.cast(0));const hp=q.team[0].hp;assert.equal(q.receiveSourceHit(20,t),0);assert.equal(q.team[0].hp,hp);assert(!q.applyStatus(q.pet,'poison',3000));
 }
 {
  const {w,primary}=sequenceFixture('Harden','normal'),before=w.incomingDamage(20,false,'normal');equip(w,'Harden');assert(w.cast(0));assert(w.incomingDamage(20,false,'normal')<=before);
 }
 {
  // The legacy manual moves.lua branch names doIncreasesSpeed; the reviewed passive Lua
  // calls doIncreasesDEF and checks Protect. The shared offline adapter follows the latter.
  const {w}=sequenceFixture('Agility','normal');const old={...w.pet};assert(w.stepActor(w.pet,[[old.x,old.y+1]]));const base=w.pet.stepDuration;
  const before=w.incomingDamage(20,false,'normal');equip(w,'Agility');w.setSourceBuffs(BBTKBalance.sourceSpec(sampleMove('Protect')));
  const recharge=w.combatBank()[0]||0;assert(!w.cast(0),'Agility cannot cast during Protect');assert.equal(w.combatBank()[0]||0,recharge);assert.equal(w.sourceBuffValue('defense'),0);
  delete w.sourceBuffBank().values.protect;assert(w.cast(0));assert.equal(w.sourceBuffValue('defense'),.20);assert.equal(w.sourceBuffValue('speed'),0);assert(w.incomingDamage(20,false,'normal')<=before);
  assert(w.stepActor(w.pet,[[old.x,old.y]]));assert.equal(w.pet.stepDuration,base,'Agility must not change traversal speed');
 }
 {
  const {w,primary}=sequenceFixture('Focus','normal');equip(w,'Focus');assert(w.cast(0));
  const m={...sampleMove('Quick Attack'),type:'normal',kind:'damage',distance:1};
  const a=w.balancedMoveAmount(m,primary),boosted=w.takeSourceFocus(m);
  assert.equal(boosted.sourceFocus,.35);assert.equal(w.sourceBuffValue('focus'),0);assert(w.balancedMoveAmount(boosted,primary)>=a);assert.equal(w.takeSourceFocus(m),m);
 }
 for(const [name,status,secs]of [['Mean Look','fear',7],['Poison Powder','poison',15],['Taunt','silence',10],['Sunny Day','silence',10]]){
  const {w,primary,nearby}=sequenceFixture(name,'normal');const m=equip(w,name,name==='Sunny Day'?'support':'control');
  const spec=BBTKBalance.sourceSpec(m);assert.equal(spec.statusOnly,status);assert.equal(spec.sourceStatusSeconds,secs);
  const outside=w.spawnLocal('rattata',20,{x:17,y:10,z:7},{peaceful:true});assert(outside);
  const shiny=w.spawnLocal('rattata',20,{x:13,y:11,z:7},{peaceful:true,shiny:true});assert(shiny);
  assert(w.cast(0),name+' cast');assert.equal(primary.hp,1000);assert.equal(nearby.hp,1000);
  assert.equal(w.actorStatuses(primary)[status]?.remaining,secs*1000);assert.equal(w.actorStatuses(nearby)[status]?.remaining,secs*1000);
  assert(!w.actorStatuses(outside)[status]);assert(!w.actorStatuses(shiny)[status]);assert.equal(w.target,primary);
 }
}
console.log('PASS reviewed support durations/effects, no fake damage, expiration, member identity, Agility defense/Protect guard, focus, attacker-bound reflect/protect/invisible, and four pure status areas');


// 0.1.22: target-centered bombs, immediate shoot helpers, focused control.
{
 const mask=name=>{const m=source.match(new RegExp('\\b'+name+'\\s*=\\s*(\\{(?:\\s*\\{[\\s0-3,]+\\}\\s*,?)+\\s*\\})'));assert(m,name);return JSON.parse(m[1].replaceAll('{','[').replaceAll('}',']').replace(/,\s*]/g,']'));};
 const equip=(w,name,type,kind='damage')=>{
  const real=w.activeMoves().find(m=>BBTKCombat.norm(m.move)===BBTKCombat.norm(name));
  const m={...(real||sampleMove(name)),type,kind,index:real?.index??0,lvl:1,cd:15,distance:4,target:true};
  w.activeMoves=()=>[m];return m;
 };
 const bombBatch=[['Egg Bomb','normal','area_1x1_',165,9],['Waterball','water','area_2x2_',174,1],['Fireball','fire','area_2x2_',164,2],['Sacred Fire','fire','area_sacred',182,2],['Mud Bomb','ground','area_1x1_',144,4],['Sludge Bomb','poison','area_1x1_',143,4]];
 for(const [name,type,matrix,art,shot]of bombBatch){
  const spec=BBTKBalance.sourceSpec(sampleMove(name)),lua=block(name);assert(lua.includes("doDamageElementArea(cid, "+matrix+", getThingPos(target), '"+type+"', "+art+","));
  assert.deepEqual(spec.area.matrix,mask(matrix));assert.equal(spec.projectile,shot);assert.equal(spec.area.anchor,'target');
  const origin={x:12,y:10,z:7,dir:1},target={x:15,y:10,z:7};
  const cells=BBTKBalance.sourceAreaCells(sampleMove(name),origin,target);
  assert.deepEqual(cells,BBTKContent.areaOffsets(mask(matrix)).map(([x,y])=>({x:15+x,y:10+y,z:7})));
  assert.equal(BBTKBalance.sourceAreaCells(sampleMove(name),origin).length,0);
  assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove(name),origin,target),cells.map(p=>({id:art,...p,delay:0})));
  const {w,primary,nearby}=sequenceFixture(name,type),m=equip(w,name,type);
  primary.x=15;nearby.x=16;
  if(name==='Sacred Fire')nearby.y=10;
  const excluded=w.spawnLocal('rattata',20,{x:12,y:11,z:7},{peaceful:true});assert(excluded);
  const shiny=w.spawnLocal('rattata',20,{x:15,y:9,z:7},{peaceful:true,shiny:true});assert(shiny);
  for(const a of [excluded,shiny])Object.assign(a,{hp:1000,maxHp:1000});
  const base=w.balancedMoveAmount(m,primary),secondary=w.balancedMoveAmount(m,nearby,false),bonus=w.passiveStats().damage;
  assert(w.performCast(m.index,primary),name+' direct runtime');
  assert.equal(primary.hp,1000-Math.round(base*(1+bonus)));
  assert.equal(nearby.hp,1000-Math.round(secondary*(1+bonus)));
  assert.equal(excluded.hp,1000);assert.equal(shiny.hp,1000);assert.equal(w.target,primary);
  assert(w.nativeEffects.some(e=>e.id===art&&e.x===15&&e.y===10));
 }
 const shootBatch=[['Bullet Seed','grass',176,null,0,8,true],['Rock Blast','rock',null,186,36,15,true],['Multi-Punch','fighting',152,153,31,8,true],['Vital Throw','fighting',153,null,27,10,true],['Inferno','fire',159,null,null,25,false],['Great Love','normal',150,null,13,5,false],['Mortal Gas','poison',161,143,11,7,false],['Flame Burst','fire',164,null,2,8,true]];
 for(const [name,type,art,impact,shot,speed,dir]of shootBatch){
  const spec=BBTKBalance.sourceSpec(sampleMove(name)),lua=block(name),token=n=>n===null?"'none'":String(n);
  assert(lua.includes("'"+type+"', "+token(shot)+", "+token(art)+", "+token(impact)+", "+speed+","));assert.equal(spec.timed.speed,speed);assert.equal(spec.timed.directional,dir);
  const {w,primary,nearby}=sequenceFixture(name,type),m=equip(w,name,type);
  w.random=()=>.999;assert(w.startTimedMove(m,w.pet,primary));assert.equal(primary.hp,1000);
  const hits=w._timedMoves[0].pulses.filter(p=>p.kind==='stormHit');assert(hits.some(p=>p.target===primary));
  const last=Math.max(...w._timedMoves[0].pulses.map(p=>p.delay));for(let time=0;time<last;){const dt=Math.min(250,last-time);w.tick(dt);time+=dt;}
  assert(primary.hp<1000,name+' damage');assert.equal(w._timedMoves.length,0);
 }
 assert(enemyWorld.data.species.flatMap(s=>BBTKCombat.profile(s).active).filter(m=>BBTKCombat.norm(m.move)==='greatlove').every(m=>m.kind==='damage'));
 for(const [name,type,mat,id]of [['Icy Wind','ice','area_icy',169],['Hyper Voice','normal','area_wave',147]]){
  const spec=BBTKBalance.sourceSpec(sampleMove(name));assert.deepEqual(spec.area.matrix,mask(mat));assert.equal(spec.area.effect,id);
  for(let dir=0;dir<4;dir++)assert.deepEqual(BBTKBalance.sourceAreaCells(sampleMove(name),{...caster,dir}),BBTKContent.areaOffsets(mask(mat),true,dir).map(([x,y])=>({x:caster.x+x,y:caster.y+y,z:caster.z})));
 }
 assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove('Earth Power'),caster,victim),[{id:185,x:caster.x+1,y:caster.y+1,z:caster.z,delay:0}]);
 {
  const {w,primary}=sequenceFixture('Wake-Up Slap','fighting'),m=equip(w,'Wake-Up Slap','fighting');w.applyStatus(primary,'sleep',5000);
  const base=w.balancedMoveAmount({...m,balance:{...BBTKBalance.recipe(m),power:16}},primary),bonus=w.passiveStats().damage;
  assert(w.performCast(m.index,primary));assert.equal(primary.hp,1000-Math.round(base*(1+bonus)));assert(!w.actorStatuses(primary).sleep);
 }
 for(const [name,status]of [['Super Sonic','confusion'],['Lovely Kiss','confusion'],['Hypnosis','sleep'],['Sing','sleep']]){
  const {w,primary,nearby}=sequenceFixture(name,'normal'),m=equip(w,name,'normal','control');
  w.setSourceBuffs(BBTKBalance.sourceSpec(sampleMove('Focus')));assert.equal(w.sourceBuffValue('focus'),.35);
  assert(w.performCast(m.index,primary),name+' focused cast');
  assert.equal(primary.hp,1000);assert.equal(nearby.hp,1000);
  assert.equal(w.actorStatuses(primary)[status]?.remaining,4500);
  assert.equal(w.actorStatuses(nearby)[status]?.remaining,name==='Sing'?4500:undefined);
  assert.equal(w.sourceBuffValue('focus'),0);assert.equal(w.target,primary);
 }
}
console.log('PASS six target-centered bomb areas, eight source shoot callbacks, three aimed/caster areas, Wake-Up Slap and four Focus-aware pure control moves');


// 0.1.23: safe displacement, source species art, multi-hit roots, live smoke,
// fixed launch geometry, and weighted multi-mask areas.
{
 const equip=(w,name,type,kind='damage')=>{const real=w.activeMoves().find(m=>BBTKCombat.norm(m.move)===BBTKCombat.norm(name));const m={...(real||sampleMove(name)),type,kind,index:real?.index??0,lvl:1,cd:15,distance:6,target:true};w.activeMoves=()=>[m];return m;};
 for(const [name,type,delay]of [['Body Slam','normal',0],['Jump Kick','fighting',200]]){
  const {w,primary,nearby}=sequenceFixture(name,type),m=equip(w,name,type);
  primary.x=16;nearby.x=17;
  assert(w.performCast(m.index,primary));assert(primary.hp<1000);assert.equal(nearby.hp,1000);assert.equal(w.target,primary);
  if(delay){assert.equal(w.pet.x,12);w.tick(199);assert.equal(w.pet.x,12);w.tick(1);}
  assert.equal(w.distance(w.pet,primary),1);assert(w.distance(w.pet,nearby)>0);assert(w.distance(w.pet,w.player)>0);
 }
 {
  const {w,primary}=sequenceFixture('Jump Kick','fighting'),m=equip(w,'Jump Kick','fighting');primary.x=16;
  assert(w.performCast(m.index,primary));for(let y=9;y<=11;y++)for(let x=15;x<=17;x++)if(x!==16||y!==10)w.data.tiles[key(x,y,7)].walk=false;
  w.tick(200);assert.equal(w.pet.x,12,'no legal landing tile');assert.equal(w.target,primary);
 }
 for(const name of ['Scizor','Krabby','Shiny Krabby','Kingler','Shiny Kingler','Magnemite']){
  const expected=name==='Magnemite'?123:156;
  assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove('Metal Claw'),caster,victim,name),[{id:expected,...victim,delay:0}]);
 }
 for(const [name,min,max]of [['Wrap',4,8],['Bind',3,6]])for(const [value,count]of [[0,min],[.999,max]]){
  const {w,primary,nearby}=sequenceFixture(name,'normal'),m=equip(w,name,'normal');
  w.random=()=>value;const budget=w.balancedMoveAmount(m,primary),bonus=w.passiveStats().damage;
  assert(w.performCast(m.index,primary));assert.equal(primary.hp,1000);
  const hits=w._timedMoves[0].pulses;assert.deepEqual(hits.map(p=>p.delay),Array.from({length:count},(_,i)=>(i+1)*800));assert.equal(hits.reduce((n,p)=>n+p.amount,0),budget);
  w.tick(200);w.tick(200);w.tick(200);w.tick(199);assert.equal(primary.hp,1000);w.tick(1);
  assert.equal(w.actorStatuses(primary).root?.remaining,1000);
  for(let time=800;time<count*800;time+=200)w.tick(200);
  assert.equal(primary.hp,1000-hits.reduce((n,p)=>n+Math.round(p.amount*(1+bonus)),0));assert.equal(nearby.hp,1000);
 }
 for(const [value,count]of [[0,4],[.999,6]]){
  const {w,primary,nearby}=sequenceFixture('Smoke Screen','normal'),m=equip(w,'Smoke Screen','normal','control');
  w.random=()=>value;assert(w.performCast(m.index,primary));assert.equal(w._timedMoves[0].pulses.length,count);
  assert.equal(primary.hp,1000);assert.equal(w.actorStatuses(primary).slow?.remaining,2500);
  primary.x=17;nearby.x=16;w.pet.x=15;w.tick(200);w.tick(200);w.tick(200);w.tick(200);
  assert.equal(w.actorStatuses(nearby).slow?.remaining,2500);assert.equal(primary.hp,1000);assert.equal(nearby.hp,1000);
 }
 const mask=name=>{const m=source.match(new RegExp('\\b'+name+'\\s*=\\s*(\\{(?:\\s*\\{[\\s0-3,]+\\}\\s*,?)+\\s*\\})'));assert(m,name);return JSON.parse(m[1].replaceAll('{','[').replaceAll('}',']').replace(/,\s*]/g,']'));};
 for(const [name,mat,dir,delay,element]of [['Blaze Kick','area_X',true,200,'fire'],['Crusher Stomp','area_BB',false,0,'ground'],['Air Slash','area_2x2',false,0,'flying'],['X-Scissor','area_X',true,0,'bug'],['Wing Attack','area_1_dir',true,0,'flying']]){
  for(let facing=0;facing<4;facing++){
   const plan=BBTKBalance.sourceTimedPlan(sampleMove(name),{...caster,dir:facing}),cells=plan.filter(p=>p.kind!=='flash');
   assert.deepEqual(cells.map(p=>[p.x-caster.x,p.y-caster.y,p.delay,p.type]),BBTKContent.areaOffsets(mask(mat),dir,facing,64).map(([x,y])=>[x,y,delay,element]));
  }
 }
 assert.deepEqual(BBTKBalance.sourceVisualPlan(sampleMove('Air Slash'),caster,victim),[[103,1,0],[104,2,1],[105,1,2],[106,0,1]].map(([id,x,y])=>({id,x:caster.x+x,y:caster.y+y,z:7,delay:0})));
 for(const [name,type]of [['Sky Storm','dragon'],['Drill Run','ground'],['Fire Tornado','fire']]){
  const {w,primary,nearby}=sequenceFixture(name,type),m=equip(w,name,type);
  w.random=()=>0;assert(w.startTimedMove(m,w.pet,primary));
  const seq=w._timedMoves[0],pulses=seq.pulses.filter(p=>p.kind==='stormHit'&&p.target===primary);
  assert(pulses.length>=1);assert(seq.pulses.length<=180);
  const types=[...new Set(pulses.map(p=>p.element))],upper=Math.max(...types.map(type=>w.balancedMoveAmount({...m,type},primary)));
  assert(pulses.reduce((n,p)=>n+p.amount,0)<=upper+2);
  const last=Math.max(...seq.pulses.map(p=>p.delay));for(let t=0;t<last;){const dt=Math.min(250,last-t);w.tick(dt);t+=dt;}
  assert(primary.hp<1000);assert.equal(w._timedMoves.length,0);
 }
}
console.log('PASS displacement without overlap, species-conditioned Metal Claw, bounded Wrap/Bind, live slow-only Smoke Screen, five fixed source masks, and three weighted composite moves');

// Fixed launch-position timed area plans, checked against packed source loops.
const areaCases=[
 ['Dark Pulse',7,200,1,null,178,2],['Stickmerang',7,200,1,null,157,2],['Energy Ball',7,150,1,null,189,2],
 ['Skull Bash',7,200,1,null,154,2],['Psyshock',7,150,1,198,null,1],['Toxic',5,175,1,161,null,1],
 ['Water Pulse',7,200,1,166,174,2],
 ['Fury',7,150,3,null,[105,106,103,104],2,true],['Fire Blast',6,200,3,163,[37,38,39,40],1],
 ['Air Cutter',6,250,3,null,[91,92,93,94],1,true],['Bulldoze',6,250,3,null,[45,46,47,48],1,true],
 ['Ancient Power',6,200,3,134,32,1],['Sludge Wave',6,200,3,161,null,1],
 ['Muddy Water',6,200,3,144,[33,34,35,36],1,false,true]
];
for(const [name,count,interval,width,areaFX,flashFX,every,offset=false,each=false]of areaCases){
 const lua=block(name),move=sampleMove(name);
 assert(lua.includes('for i = 1, '+count+' do')&&lua.includes('i*'+interval+'-'+interval),name+' source loop');
 assert(lua.includes(width===3?'{{1, 3, 1}}':'{{3}}'),name+' source geometry');
 if(areaFX!==null)assert(lua.includes(', '+areaFX+', '),name+' area magic');
 for(const id of Array.isArray(flashFX)?flashFX:flashFX===null?[]:[flashFX])assert(lua.includes(', '+id+')')||lua.includes(', '+id+', '),name+' flash ID');
 if(every===2)assert(lua.includes('isOddNumber(i)'),name+' odd-only source flash');
 for(const [dir,[dx,dy]]of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
  const plan=BBTKBalance.sourceTimedPlan(move,{...caster,dir}),damage=plan.filter(e=>e.kind!=='flash'),flashes=plan.filter(e=>e.kind==='flash'),[lx,ly]=dx===0?[1,0]:[0,1];
  assert.equal(damage.length,count*width,name+' cells');
  assert.equal(flashes.length,flashFX===null?0:Math.ceil(count/every)*(each?width:1),name+' flashes');
  for(let i=1;i<=count;i++){
   const time=(i-1)*interval,x=12+dx*i,y=10+dy*i;
   assert.deepEqual(damage.filter(e=>e.delay===time).map(e=>[e.x,e.y,e.effect]),(width===3?[-1,0,1]:[0]).map(k=>[x+lx*k,y+ly*k,areaFX]),name+' direction '+dir);
   const art=Array.isArray(flashFX)?flashFX[dir]:flashFX;
   const expected=art!==null&&(i-1)%every===0?(each?[-1,0,1].map(k=>[x+lx*k,y+ly*k,art]):[[x+(offset?lx:0),y+(offset?ly:0),art]]):[];
   assert.deepEqual(flashes.filter(e=>e.delay===time).map(e=>[e.x,e.y,e.effect]),expected,name+' flash anchor');
  }
 }
}
for(const [name,interval,id]of [['Dark Wheel',80,113],['Flame Wheel',100,164]]){
 const lua=block(name),plan=BBTKBalance.sourceTimedPlan(sampleMove(name),caster);
 const expected=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
 assert.deepEqual(plan.map(p=>[p.x-12,p.y-10,p.delay,p.effect]),expected.map(([x,y],i)=>[x,y,i*interval,id]));
 assert(lua.includes(', '+id+', ')&&lua.includes('addEvent(doDamage, '+7*interval+','));
}
for(const [name,count,diagonals,id]of [['Crunch',3,2,132],['Venom Gale',6,5,131]]){
 const lua=block(name),plan=BBTKBalance.sourceTimedPlan(sampleMove(name),caster);
 assert(lua.includes('for i = 1, '+count+' do')&&lua.includes('for z = 1, '+diagonals+' do')&&lua.includes('i*250-250')&&lua.includes('z*250'));
 assert.equal(plan.length,4*(count+diagonals));assert(plan.every(p=>p.effect===id));
 for(const p of plan){const x=Math.abs(p.x-12),y=Math.abs(p.y-10);assert(x===0||y===0||x===y);assert.equal(p.delay,(Math.max(x,y)-(x&&y?0:1))*250);}
}
for(const name of [...areaCases.map(c=>c[0]),'Dark Wheel','Flame Wheel','Crunch','Venom Gale']){
 const move=sampleMove(name);for(let dir=0;dir<4;dir++)for(const p of BBTKBalance.sourceTimedPlan(move,{...caster,dir})){
  for(const id of [p.effect,p.impact])if(id!==null&&id!==undefined)assert(content.effects[id]&&!captureIds.has(id),name+' safe FX '+id);
 }
}
// Actual runtime: a three-wide wave hits side cells at the source cadence;
// visual-only anchors cannot add damage or double-hit. Freeze unrelated AI.
{
 const {w,primary,nearby}=sequenceFixture('Fire Blast','fire'),move={...sampleMove('Fire Blast'),type:'fire',kind:'damage',distance:4,target:false};
 nearby.x=14;nearby.y=11;const extra=w.spawnLocal('rattata',20,{x:14,y:12,z:7},{peaceful:true});assert(extra);Object.assign(extra,{hp:1000,maxHp:1000,stepAt:Infinity,wanderAt:Infinity,nextSkillAt:Infinity,attackAt:0});
 assert(w.sourceCastPosition(move,w.pet,primary));assert(!w.sourceCastPosition(move,w.pet,extra));
 assert(w.startTimedMove(move,w.pet,primary));assert(primary.hp<1000);const hp=primary.hp;
 assert.equal(nearby.hp,1000);w.tick(199);assert.equal(nearby.hp,1000);w.tick(1);assert(nearby.hp<1000);assert.equal(extra.hp,1000);
 assert(w.nativeEffects.some(e=>e.id===38&&e.x===14&&e.y===10));
 primary.x=15;w.tick(200);assert.equal(primary.hp,hp,'one hit per sweep even if running ahead');
 assert(!w.nativeEffects.some(e=>captureIds.has(e.id)));
}
{
 const {w,primary,nearby}=sequenceFixture('Dark Wheel','dark'),move={...sampleMove('Dark Wheel'),type:'dark',kind:'damage',distance:1};
 nearby.x=13;nearby.y=11;assert(w.startTimedMove(move,w.pet,primary));assert(primary.hp<1000);assert.equal(nearby.hp,1000);
 w.tick(79);assert.equal(nearby.hp,1000);w.tick(1);assert(nearby.hp<1000);
}
{
 const {w,primary}=sequenceFixture('Water Pulse','water'),move={...sampleMove('Water Pulse'),type:'water',kind:'damage',distance:4};
 assert(w.startTimedMove(move,w.pet,primary));assert(w.nativeEffects.some(e=>e.id===174&&e.x===13&&e.y===10));assert(w.nativeEffects.some(e=>e.id===166&&e.x===13&&e.y===10));
}
// Directional sprite offset is a flash only, even if an enemy is on that
// position. Check the actual pulse handler on an otherwise valid victim.
{
 const {w,primary}=sequenceFixture('Air Cutter','flying'),move={...sampleMove('Air Cutter'),type:'flying',kind:'damage',distance:4};
 const old=primary.hp;w.runTimedPulse({move,origin:{...caster},companion:true,primary,hit:new Set(),targetGym:false,targetArena:false,targetCampaign:false},{kind:'flash',effect:92,x:primary.x,y:primary.y,z:7,delay:0});
 assert.equal(primary.hp,old);assert(w.nativeEffects.some(e=>e.id===92));
}
// Exercise every newly reviewed area rule which is actually assigned to an active slot.
const areaBatch=[...areaCases.map(c=>c[0]),'Dark Wheel','Flame Wheel','Crunch','Venom Gale'];let realAreaCasts=0;
for(const name of areaBatch){
 const {w,primary,move,slot}=sequenceFixture(name,'normal');if(slot<0)continue;
 const plan=BBTKBalance.sourceTimedPlan(move,w.pet,primary),last=Math.max(...plan.map(p=>p.delay));
 assert(w.cast(slot),name+' active cast');realAreaCasts++;assert(w.cooldownLeft(slot)>0);
 for(let t=0;t<last;){const dt=Math.min(200,last-t);w.tick(dt);t+=dt;}
 assert(primary.hp<1000,name+' real damage');assert.equal(w._timedMoves.length,0,name+' completed');assert.equal(w.cooldownLeft(slot),move.cd*1000-last,name+' single cooldown');
}
assert.equal(realAreaCasts,8,'active profile count from coverage report');
// Wild Fire Blast: the pet starts outside the first band and receives its
// actual hit at the next source pulse; no extra hits while moving with wave.
{
 const {w,primary}=sequenceFixture('Fire Blast','fire'),move={...sampleMove('Fire Blast'),type:'fire',kind:'damage',distance:4};
 primary.dir=3;w.pet={x:11,y:11,z:7,dir:1};const hp=w.team[0].hp;
 assert(w.startTimedMove(move,primary,w.pet));assert.equal(w.team[0].hp,hp);
 w.tick(199);assert.equal(w.team[0].hp,hp);w.tick(1);assert(w.team[0].hp<hp);const after=w.team[0].hp;
 w.pet.x=10;w.tick(200);assert.equal(w.team[0].hp,after);
}
console.log('PASS 18 additional fixed-origin source timed areas, '+realAreaCasts+' real active-slot casts, four directions, cell/flash separation, ring/ray timing, safe FX and wild damage');
// Verify every named matrix against literal source bytes, including the
// 48/44-cell reviewed masks that the automatic parser deliberately rejects.
for(const [name,matrix]of Object.entries(BBTKBalance.movingMatrices)){
 const literal=source.match(new RegExp('\\blocal '+name+'\\s*=\\s*(\\{(?:\\s*\\{[\\s0-3,]+\\}\\s*,?)+\\s*\\})'));
 assert(literal,name+' source matrix');assert.deepEqual(matrix,JSON.parse(literal[1].replaceAll('{','[').replaceAll('}',']').replace(/,\s*]/g,']')),name);
}
assert.equal(BBTKContent.areaOffsets(BBTKBalance.movingMatrices.area_MM,false,0).length,0);
assert.equal(BBTKContent.areaOffsets(BBTKBalance.movingMatrices.area_MM,false,0,64).length,48);
assert.equal(BBTKContent.areaOffsets(BBTKBalance.movingMatrices.area_MM,false,0).length,0,'reviewed cache cannot relax ordinary parser budget');
const movingCases=[
 ['Whirlwind',[100,300,500,700],[1,3,3,3],171],
 ['Squishy Licking',[100,400,700,1000],[1,3,3,3],181],
 ['Fury Cutter',[100,400],[3,3],null],
 ['Red Fury',[100,400],[3,3],null],
 ['Night Slash',[0,900],[8,8],115],
 ['Magma Storm',[0,350,700,1200,1550,1900],[8,16,48,8,16,48],null],
 ['Psyusion',[100,600,1100,1600],[40,36,44,40],null],
 ['Synchronoise',[100,300,500,700,900,1100,1300,1500],[8,12,16,20,8,12,16,20],null]
];
for(const [name,delays,counts,id]of movingCases){
 const move=sampleMove(name),lua=block(name),spec=BBTKBalance.sourceSpec(move);
 assert(spec?.timed?.pattern==='moving',name);assert(lua.includes('getThingPos(cid)'),name+' live origin');
 for(const delay of delays)if(delay>0)assert(lua.includes('addEvent(doDamage, '+delay+','),name+' source delay '+delay);
 for(let dir=0;dir<4;dir++){
  const plan=BBTKBalance.sourceTimedPlan(move,{...caster,dir});
  assert.deepEqual([...new Set(plan.map(p=>p.delay))],delays,name);
  assert.deepEqual(delays.map(delay=>plan.filter(p=>p.delay===delay&&p.kind!=='flash').length),counts,name);
  if(id!==null)assert(plan.filter(p=>p.kind!=='flash').every(p=>p.effect===id),name);
  for(const p of plan)for(const fx of [p.effect,p.impact])if(fx!==null&&fx!==undefined)assert(content.effects[fx]&&!captureIds.has(fx),name+' unsafe effect '+fx);
 }
}
assert.deepEqual(BBTKBalance.sourceTimedPlan(sampleMove('Synchronoise'),caster).filter(p=>p.kind!=='flash').reduce((a,p)=>(a[p.delay]=p.type,a),{}),{100:'ghost',300:'psychic',500:'ghost',700:'psychic',900:'ghost',1100:'psychic',1300:'ghost',1500:'psychic'});
for(const name of ['Fury Cutter','Red Fury'])assert(block(name).includes('getAreaForDir(area_1_dir, getCreatureLookDir(cid))'));
for(const name of ['Earthquake','Poison Gas']){
 const lua=block(name),move=sampleMove(name);assert(lua.includes('i > math.random(16, 18)')&&lua.includes('addEvent(doDamage, 500, cid, i+1)')&&lua.includes('isWrap(cid)'));
 const spec=BBTKBalance.sourceSpec(move);for(const count of [17,18,19])assert.deepEqual(BBTKBalance.movingPhases(spec,'',count).map(p=>p.delay),Array.from({length:count},(_,i)=>i*500));
 const normal=BBTKBalance.sourceTimedPlan(move,caster),big=BBTKBalance.sourceTimedPlan(move,{...caster,name:'Big Onix'});
 assert.equal(normal.length,19*20);assert.equal(big.length,19*(name==='Earthquake'?36:20));
}
assert(block('Earthquake').includes("getPokeName(cid, 1) == 'Big Onix'"));
const hydro=sampleMove('Hydro Cannon');
assert(block('Hydro Cannon').includes("{'blastoise', 'shiny blastoise'}")&&block('Hydro Cannon').includes('{{1, 1, 3, 1, 1}}'));
for(const [dir,[dx,dy]]of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
 for(const name of ['Blastoise','Shiny Blastoise','Vaporeon']){
  const twin=name!=='Vaporeon',plan=BBTKBalance.sourceTimedPlan(hydro,{...caster,dir,name}),[lx,ly]=dx===0?[1,0]:[0,1];
  assert.equal(plan.filter(p=>p.kind!=='flash').length,6*(twin?5:3));assert.equal(plan.filter(p=>p.kind==='flash').length,6*(twin?2:1));
  for(let i=1;i<=6;i++){
   const d=(i-1)*200,x=caster.x+dx*i,y=caster.y+dy*i,step=plan.filter(p=>p.delay===d);
   assert.deepEqual(step.filter(p=>p.kind==='flash').map(p=>[p.x,p.y,p.effect]),(twin?[1,-1]:[0]).map(k=>[x+k*lx,y+k*ly,41+dir]));
   assert.deepEqual(step.filter(p=>p.kind!=='flash').map(p=>[p.x,p.y,p.effect]),(twin?[-2,-1,0,1,2]:[-1,0,1]).map(k=>[x+k*lx,y+k*ly,174]));
  }
 }
}
const overheat=sampleMove('Overheat');assert(block('Overheat').includes('i*200-200')&&block('Overheat').includes("{{3}}, pos, 'fire', 163, 12")&&block('Overheat').includes('doSendMagicEffect(pos, 165)'));
assert.deepEqual(BBTKBalance.sourceTimedPlan(overheat,caster).filter(p=>p.kind==='flash').map(p=>[p.delay,p.effect]),[[0,165],[400,165],[800,165],[1200,165]]);
function advanceBy(w,ms){for(let t=0;t<ms;){const dt=Math.min(200,ms-t);w.tick(dt);t+=dt;}}
function movingMove(name,type,extra={}){return {...sampleMove(name),type,kind:'damage',distance:4,...extra};}
// Whirlwind follows the caster, but its launch direction stays fixed.
{
 const {w,primary,nearby}=sequenceFixture('Whirlwind','flying'),move=movingMove('Whirlwind','flying');
 w.pet.dir=1;nearby.x=13;nearby.y=10;primary.x=13;primary.y=11;
 assert(w.startTimedMove(move,w.pet,primary));w.pet.y=11;w.pet.dir=0;
 advanceBy(w,99);assert.equal(primary.hp,1000);advanceBy(w,1);assert(primary.hp<1000);assert.equal(nearby.hp,1000);
 assert(w.nativeEffects.some(e=>e.id===171&&e.x===13&&e.y===11));
}
// Fury Cutter evaluates live direction on both 100ms and 400ms phases.
// Repeated hits divide one budget (pre-passive rounding).
{
 const {w,primary,nearby}=sequenceFixture('Fury Cutter','bug'),move=movingMove('Fury Cutter','bug');
 primary.x=12;primary.y=9;nearby.x=13;nearby.y=10;w.pet.dir=1;
 const budget=w.balancedMoveAmount(move,primary),passive=w.passiveStats().damage,parts=BBTKBalance.splitDamageBudget(budget,[1,1]).map(n=>Math.round(n*(1+passive)));
 assert(w.startTimedMove(move,w.pet,primary));w.pet.dir=0;advanceBy(w,100);assert.equal(primary.hp,1000-parts[0]);assert.equal(nearby.hp,1000);
 assert(w.nativeEffects.some(e=>e.id===91&&e.x===13&&e.y===9));
 w.pet.x=11;primary.x=12;primary.y=10;w.pet.dir=1;advanceBy(w,300);assert.equal(primary.hp,1000-parts[0]-parts[1]);assert.equal(w._timedMoves.length,0);
 assert(w.nativeEffects.some(e=>e.id===92&&e.x===13&&e.y===11));
}
// Repeated multi-area phases use one full budget across the same two hits.
{
 const {w,primary}=sequenceFixture('Night Slash','dark'),move=movingMove('Night Slash','dark');
 const amount=w.balancedMoveAmount(move,primary),passive=w.passiveStats().damage,parts=BBTKBalance.splitDamageBudget(amount,[1,1]).map(n=>Math.round(n*(1+passive)));
 assert(w.startTimedMove(move,w.pet,primary));assert.equal(primary.hp,1000-parts[0]);advanceBy(w,899);assert.equal(primary.hp,1000-parts[0]);advanceBy(w,1);assert.equal(primary.hp,1000-parts[0]-parts[1]);
}
// Actual species lookup, not name guessed from the move, selects twin barrels.
for(const [own,expected]of [['blastoise',true],['shiny blastoise',true],['squirtle',false]]){
 const {w,primary,nearby}=sequenceFixture('Hydro Cannon','water'),move=movingMove('Hydro Cannon','water');
 w.team[0].key=own;w.pet.dir=1;nearby.x=13;nearby.y=12;
 assert.equal(w.sourceCastPosition(move,w.pet,{x:14,y:12,z:7}),expected,own+' targeting width');
 assert(w.startTimedMove(move,w.pet,primary));assert(primary.hp<1000);assert.equal(nearby.hp<1000,expected,own+' twin collateral');
 assert.equal(w.nativeEffects.filter(e=>e.id===42).length,expected?2:1);
}
// Big Onix uses its larger source matrix; repeated area is interrupted by
// the same blocking statuses as the source recursion, never saved.
for(const [own,expected]of [['onix',false],['big onix',true]]){
 const {w,primary,nearby}=sequenceFixture('Earthquake','ground'),move=movingMove('Earthquake','ground');
 w.team[0].key=own;w.random=()=>.99;nearby.x=15;nearby.y=10;
 assert.equal(w.sourceCastPosition(move,w.pet,nearby),expected);
 assert(w.startTimedMove(move,w.pet,primary));assert.equal(w._timedMoves[0].pulses.length,19);
 assert.equal(nearby.hp<1000,expected);const hp=primary.hp;advanceBy(w,500);assert(primary.hp<hp);
 const before=primary.hp;w.applyStatus(w.pet,'sleep',3000);advanceBy(w,500);assert.equal(w._timedMoves.length,0);assert.equal(primary.hp,before);
 assert(!JSON.stringify(w.save()).includes('_timedMoves'));
}
for(const value of [0,.5,.99]){
 const {w,primary}=sequenceFixture('Poison Gas','poison');w.random=()=>value;
 assert(w.startTimedMove(movingMove('Poison Gas','poison'),w.pet,primary));
 assert.equal(w._timedMoves[0].pulses.length,value===0?17:value===.5?18:19);
}
// A moving area from a wild caster follows its new tile instead of its
// obsolete launch origin, and the target is still the current companion.
{
 const {w,primary}=sequenceFixture('Whirlwind','flying'),move=movingMove('Whirlwind','flying');
 primary.dir=3;w.pet={x:12,y:11,z:7,dir:1};const hp=w.team[0].hp;
 assert(w.startTimedMove(move,primary,w.pet));primary.y=11;advanceBy(w,100);assert(w.team[0].hp<hp);
}
// Check real active-profile casts where available, without changing the
// player's six-slot selection. Freeze other AI as in the earlier fixture.
let movingActive=0;
for(const [name,type]of [...movingCases.map(c=>[c[0],'normal']),['Earthquake','ground'],['Poison Gas','poison'],['Hydro Cannon','water'],['Overheat','fire']]){
 const {w,primary,move,slot}=sequenceFixture(name,type);if(slot<0)continue;
 assert(w.cast(slot),name+' real cast');movingActive++;
 assert(w.cooldownLeft(slot)>0);
 const seq=w._timedMoves[0];assert(seq,name+' scheduled sequence');
 const last=seq.pulses.at(-1).delay;
 advanceBy(w,last);
 assert.equal(w._timedMoves.length,0,name+' finished');
 assert(primary.hp<1000,name+' active damage');
 assert.equal(w.cooldownLeft(slot),Math.max(0,move.cd*1000-last),name+' cooldown once');
}
assert(movingActive>0);
console.log('PASS 12 additional reviewed moving/conditional area rules, '+movingActive+' real active-slot casts, live position, frozen/live facing, twin Blastoise, Big Onix, finite repeated damage and cancellation');
// Native Other commands also preserve a live selected target; Blink holds
// at its new tile, then the next combat slot resumes the same target.
{
 const {w,primary}=sequenceFixture('Thunder Shock','electric');w.team[0].key='alakazam';w.storyState().blinkCooldown=0;
 assert(w.hasHM('Blink'));assert(w.blink({x:11,y:11,z:7}));assert.strictEqual(w.target,primary);assert(w.petOrder);assert.equal(w.pet.x,11);assert.equal(w.pet.y,11);
 w.tick(200);assert.strictEqual(w.target,primary);
}
{
 const {w,primary,move,slot}=sequenceFixture('Thunder Shock','electric');assert(slot>=0);w.pet.dir=1;
 assert(w.orderPet(12,11));assert.strictEqual(w.target,primary);assert(w.petOrder);
 assert(w.cast(slot));assert.strictEqual(w.target,primary);assert.equal(w.petOrder,null);assert(primary.hp<1000);
}
const reservedCandidates=Object.entries(content.moves).filter(([,rule])=>rule.effects.some(id=>captureIds.has(Number(id)))).map(([name,rule])=>({name,excluded:rule.effects.filter(id=>captureIds.has(Number(id)))}));
console.log('Capture-only FX IDs: '+JSON.stringify([...captureIds].sort((a,b)=>a-b))+'; source Absorb IDs: '+JSON.stringify(content.moves.absorb?.effects||[])+'; moves with excluded candidates: '+reservedCandidates.length);
for(const id of [2147,2642,2645,2146,2644,12645,12646])for(const success of (id===12646?[true]:[true,false])){const c=fixture();const target=c.wild[0];c.addItem(id,1);const count=c.itemCount(id);c.damage(target,999);c.selectTarget(target.id);assert.strictEqual(c.catchTarget(()=>success?0:1,id),success);assert.equal(c.itemCount(id),count-1);assert.equal(c.captureEffects.length,1);assert.equal(c.captureEffects[0].ballId,id);assert.equal(c.captureEffects[0].success,success);assert((c.nativeEffects||[]).every(e=>!captureIds.has(e.id)));}
assert.equal(BBTKBalance.effectiveness('electric',{type1:'ground',type2:'none'}),0);assert.equal(BBTKBalance.effectiveness('fire',{type1:'grass',type2:'none'}),2);
const out=path.resolve(__dirname,'../dist'),ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(out,fs.readdirSync(out).find(f=>/^data\./.test(f))),'utf8')+';this.data=GAME_DATA',ctx);const D=ctx.data,encoded=JSON.parse(fs.readFileSync(path.join(out,fs.readdirSync(out).find(f=>/^world\./.test(f))),'utf8').replace(/^const WORLD_PACK_GZIP=/,'').replace(/;$/,''));
(async()=>{
 // A real source door binding and its open/closed sprites must toggle without any capture or magic effect.
 const doorWorld=fixture(),doorBinding=content.actions.find(a=>a.value==='door/doors.lua'),pair=Object.entries(content.doors).find(([sid,to])=>Number(to)>Number(sid)&&doorBinding?.itemid.includes(Number(sid))&&content.images[sid]&&content.images[to]);assert(pair,'Source door pair missing');
 const [closed,opened]=pair.map(Number),reclosed=Number(content.doors[opened]||opened-1);assert(reclosed<opened&&content.images[reclosed],'Source close transition');const doorKey=key(11,10,7),oldDoor=content.mapItems[doorKey];content.mapItems[doorKey]=[{sid:closed}];doorWorld.data.tiles[doorKey]={walk:false,art:['0:106:0:0','0:'+content.images[closed].clientId+':0:0']};doorWorld.summoned=false;
 try{const door=doorWorld.mapActionAt(11,10,7),balls=doorWorld.itemCount(2147);assert(door);assert(await doorWorld.useMapAction(door));assert.equal(doorWorld.storyState().mapEdits[doorKey].to,opened);assert(await doorWorld.useMapAction(door));assert.equal(doorWorld.storyState().mapEdits[doorKey].to,reclosed);assert(await doorWorld.useMapAction(door));assert.equal(doorWorld.storyState().mapEdits[doorKey].to,opened);assert.equal(doorWorld.itemCount(2147),balls);assert(!(doorWorld.nativeEffects||[]).length);assert(!(doorWorld.captureEffects||[]).length);}finally{if(oldDoor)content.mapItems[doorKey]=oldDoor;else delete content.mapItems[doorKey];}
 console.log('PASS isolated capture FX for all seven balls, Oddish Absorb and ordinary door open/close');
 let gated=fixture();const gateKey=key(10,10,7),oldObjects=content.mapItems[gateKey];content.mapItems[gateKey]=[{sid:416,aid:1030}];const gatedSave=gated.save();gatedSave.team[0].level=40;const gateReload=new World(gated.data,gatedSave);assert.equal(gateReload.player.x,10);assert.equal(gateReload.team[0].level,40);if(oldObjects)content.mapItems[gateKey]=oldObjects;else delete content.mapItems[gateKey];
 const setupDive=()=>{
  const w=fixture('squirtle');
  for(const x of [10,11]){
   w.data.tiles[key(x,10,7)]={walk:false,art:['0:'+content.terrain.water[0]+':0:0']};
   w.data.tiles[key(x,10,8)]={walk:true,art:['0:'+content.terrain.underwater[0]+':0:0']};
  }
  assert(w.beginTravel('surf'));return w;
 };
 let travel=setupDive();
 assert(!await travel.dive(1));assert.equal(travel.player.z,7);
 travel.storyState().storage[50013]=4;
 let releaseDive,loads=0;
 travel.data.world.around=async()=>{loads++;await new Promise(resolve=>{releaseDive=resolve;});};
 const pendingDive=travel.dive(1),secondDive=travel.dive(1);
 assert.equal(loads,1,'Concurrent dive requests must use one destination load');
 assert(!travel.move(1,0),'Movement cannot shift the pending dive column');
 assert(!await secondDive);
 releaseDive();
 assert(await pendingDive);
 assert.equal(travel.player.x,10);assert.equal(travel.player.z,8);assert(travel.storyState().underwater);
 const diveSave=new World(travel.data,JSON.parse(JSON.stringify(travel.save())));
 assert.equal(diveSave.player.z,8);assert(diveSave.storyState().underwater);
 travel.data.world.around=async()=>{throw Error('missing dive chunk');};
 assert(!await travel.dive(-1),'A failed surface load leaves the trainer underwater');
 assert.equal(travel.player.z,8);assert(travel.storyState().underwater);assert.equal(travel.travelState(),null);
 travel.data.world.around=async()=>{};
 travel.data.tiles[key(10,10,7)].solid=true;
 assert(!await travel.dive(-1),'Blocked surface does not switch the saved travel mode');
 assert.equal(travel.player.z,8);assert(travel.storyState().underwater);assert.equal(travel.travelState(),null);
 travel.data.tiles[key(10,10,7)].solid=false;
 assert(await travel.dive(-1));assert.equal(travel.player.z,7);assert.equal(travel.travelState().mode,'surf');
 travel=fixture('alakazam');travel.team[0].level=80;assert(travel.blink({x:15,y:10,z:7}));assert.equal(travel.player.x,10);assert.equal(travel.pet.x,15);assert(!travel.blink({x:14,y:10,z:7}));const controlled=travel.wild[0];travel.storyState().blinkCooldown=0;controlled.level=5;assert(travel.controlMind(controlled));assert.equal(travel.storyState().controlCooldown,80000);assert(!controlled.alive);travel.releaseControl();assert(controlled.alive&&!travel.transform);
 travel=fixture();travel.addItem(13088,1);travel.data.tiles[key(11,10,7)]={walk:false,art:['0:'+content.terrain.fishingWater[0]+':0:0']};travel.fishingRod=13088;assert(travel.fishAt(11,10,7));assert(!travel.fishAt(11,10,7));assert(travel.nativeEffects.some(e=>e.id===166));
 BBTKContent.install(D,content);await BBTKWorld.prepare(D,encoded);await BBTKCampaign.prepare(D);assert.equal(D.npcs.filter(n=>n.role==='campaign').length,12);assert(D.extraSpecies.some(s=>s.key==='crystal onix'));assert(D.extraSpecies.some(s=>s.key==='tyrogue'));await D.world.around(...D.start);w=new World(D);w.team[0].level=80;
 const go=async name=>{const npc=w.npcs.find(n=>n.name===name);await D.world.around(npc.x,npc.y,npc.z);const p=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z})).find(p=>w.canWalk(p.x,p.y,p.z)&&!w.occupiedNpc(p.x,p.y,p.z));assert(p,'NPC approach '+name+' '+JSON.stringify({npc,tiles:[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,tile:D.tiles[key(npc.x+dx,npc.y+dy,npc.z)],walk:w.canWalk(npc.x+dx,npc.y+dy,npc.z),terrain:w.terrainAt(npc.x+dx,npc.y+dy,npc.z)}))}));Object.assign(w.player,p);w.placePet();return npc;};
 let npc=await go('Lance');
 assert(!w.campaignAction(npc.id,'lance-start'));
 assert.equal(w.storageValue(51000),-1,'Refused entry preserves campaign completion storage');
 w.storyState().defeated={dragonite:true};
 assert(w.campaignAction(npc.id,'lance-start'));
 const chest={x:907,y:589,z:5};
 await D.world.around(chest.x,chest.y,chest.z);Object.assign(w.player,{x:907,y:590,z:5});
 const ref=w.mapActionAt(907,589,5);
 assert(ref&&ref.item.uid===50004);assert(w.questChest(ref));assert(!w.questChest(ref));
 npc=await go('Lance');
 const lanceXp=w.storyState().trainerXp;
 w.addItem(2285,999999);
 assert(!w.campaignAction(npc.id,'lance-reward'),'Full bag must leave the Crystal Stone claim available');
 assert.equal(w.storageValue(50004),2);assert.equal(w.itemCount(2353),1);assert.equal(w.storyState().trainerXp,lanceXp);
 w=new World(D,JSON.parse(JSON.stringify(w.save())));npc=await go('Lance');
 assert(w.removeItem(2285,1));assert(w.campaignAction(npc.id,'lance-reward'));
 assert.equal(w.itemCount(2353),0);assert.equal(w.itemCount(2285),999999);
 assert.equal(w.storageValue(50004),3);assert.equal(w.storyState().trainerXp,lanceXp+100000);
 assert(!w.campaignAction(npc.id,'lance-reward'));assert.equal(w.storyState().trainerXp,lanceXp+100000);
 npc=await go('Bruno');
 const brunoGuide=()=>BBTKCampaign.objectives(w).find(quest=>quest.key==='bruno');
 assert.equal(brunoGuide().npc,null);
 assert(!w.campaignAction(npc.id,'bruno-start'));
 w.storyState().box.push({key:'onix',level:30,hp:100,xp:0});
 assert.equal(brunoGuide().npc.id,npc.id,'The guide and battle gate both accept an Onix in PC');
 assert(w.campaignAction(npc.id,'bruno-start'));
 assert(w.campaignAction(npc.id,'bruno-battle'));
 w.damage(w.target,999);w.tick(1);
 assert.equal(w.storageValue(50007),2);assert(!w.gymBattle);
 const brunoXp=w.storyState().trainerXp;
 w.addItem(2142,999999);
 assert(!w.campaignAction(npc.id,'bruno-reward'),'Full bag must leave Crystal Onix reward claimable');
 assert.equal(w.storageValue(50007),2);assert.equal(w.storyState().trainerXp,brunoXp);
 assert(w.removeItem(2142,999999));
 assert(w.campaignAction(npc.id,'bruno-reward'));assert.equal(w.itemCount(2142),1);
 assert.equal(w.storyState().trainerXp,brunoXp+50000);
 assert(!w.campaignAction(npc.id,'bruno-reward'));
 npc=await go('Lorelei');
 assert(w.campaignAction(npc.id,'lorelei-start'));assert.equal(w.storageValue(50013),0);
 npc=await go('Captain Jimmy');
 assert(w.campaignAction(npc.id,'jimmy-start'));
 assert.match(w.campaignOffer(npc.id).text,/rương trên tàu đắm/);
 assert(!w.campaignAction(npc.id,'jimmy-report'));
 await D.world.around(1316,911,10);
 Object.assign(w.player,{x:1316,y:912,z:10});
 const ship=w.mapActionAt(1316,911,10);
 assert(await w.useMapAction(ship));
 assert(!await w.useMapAction(ship));assert.match(w.events.at(-1),/Đã kiểm tra rương/);
 w=new World(D,JSON.parse(JSON.stringify(w.save())));
 assert.equal(w.storageValue(50013),2);
 npc=await go('Captain Jimmy');assert(w.campaignAction(npc.id,'jimmy-report'));
 assert.match(w.campaignOffer(npc.id).text,/về gặp Lorelei để nhận đồ lặn/);
 npc=await go('Lorelei');
 const loreleiXp=w.storyState().trainerXp;
 assert(w.campaignAction(npc.id,'lorelei-reward'));assert.equal(w.storageValue(50013),4);
 assert.equal(w.storyState().trainerXp,loreleiXp+80000);
 assert(!w.campaignAction(npc.id,'lorelei-reward'));
 assert.equal(w.storyState().trainerXp,loreleiXp+80000);
 npc=await go('Athena');
 assert(w.campaignAction(npc.id,'athena-start'));
 npc=await go('Aaron');
 assert(!w.campaignAction(npc.id,'tower-battle'),'Cannot skip Nicholas');
 npc=await go('Nicholas');
 assert(w.campaignAction(npc.id,'tower-battle'));
 w.damage(w.target,999);
 const partial=JSON.parse(JSON.stringify(w.save()));
 const enemiesBeforeExit=w.wild.length;
 w.player.z++;
 w.tick(1);
 assert(!w.gymBattle&&!w.target?.gym);
 assert(!w.wild.slice(enemiesBeforeExit).some(enemy=>enemy.gym),'Leaving between opponents must not spawn the next wave on another floor');
 assert.equal(w.storageValue(50012),1);
 w=new World(D,partial);
 assert.equal(w.storageValue(50012),1,'Reloading a partial fight keeps Nicholas as the opponent');
 for(const [index,[name,team]]of BBTKCampaign.tower.entries()){
  npc=await go(name);
  assert(w.campaignAction(npc.id,'tower-battle'));
  for(let i=0;i<team.length;i++){
   w.damage(w.target,999);
   if(i<team.length-1)w.tick(1);
  }
  assert.equal(w.storageValue(50012),index+2,'The last KO records tower progress before the next tick');
  if(index===0){
   w.tick(1);
   assert(!w.events.some(message=>message.includes('Đã nhận huy hiệu')),'Tower victory gives no gym badge notice');
  }
  w=new World(D,JSON.parse(JSON.stringify(w.save())));
  assert.equal(w.storageValue(50012),index+2,'Completed tower fight survives save and reload');
 }
 while(w.team.length<6)assert(w.givePokemon('rattata',5));
 const beforeParty=JSON.stringify(w.team),beforeBox=w.storyState().box.length;
 npc=await go('Athena');
 assert(w.campaignAction(npc.id,'athena-reward'));
 assert.equal(JSON.stringify(w.team),beforeParty,'The full party stays intact');
 assert.equal(w.storyState().box.length,beforeBox+1);
 assert.equal(w.storyState().box.at(-1).key,'tyrogue');assert.equal(w.storyState().box.at(-1).level,20);
 assert.match(w.events.at(-1),/Tyrogue.*PC/);
 assert.equal(w.storageValue(50012),8);assert(!w.campaignAction(npc.id,'athena-reward'));
 assert.equal(w.storyState().box.length,beforeBox+1,'Athena grants Tyrogue once');

 npc=await go('Agatha');assert(w.campaignAction(npc.id,'agatha-start'));
 for(let i=0;i<33;i++){assert(w.campaignAction(npc.id,'agatha-battle'));while(w.gymBattle){w.damage(w.target,999);w.tick(1);}}
 assert.equal(w.storageValue(50009),99);
 w=new World(D,JSON.parse(JSON.stringify(w.save())));npc=await go('Agatha');
 w.summoned=false;
 assert(!w.campaignAction(npc.id,'agatha-battle'));assert(!w.gymBattle);
 w.summoned=true;w.placePet();
 assert(w.campaignAction(npc.id,'agatha-battle'));
 assert.equal(w.gymBattle.team.length,1,'The final wave contains only the remaining Dark Abra');
 assert.equal(D.world.pack.gymTeams.Agatha.length,3,'The shared lineup remains available for other saves');
 w.damage(w.target,999);w.tick(1);
 assert(!w.gymBattle);assert.equal(w.storageValue(50009),100);assert.equal(w.storageValue(50008),2);
 const agathaXp=w.storyState().trainerXp,stones=w.itemCount(2361);
 w.addItem(2361,999999);
 assert(!w.campaignAction(npc.id,'agatha-reward'),'Full bag must leave Dark Abra reward claimable');
 assert.equal(w.storageValue(50008),2);assert.equal(w.storyState().trainerXp,agathaXp);
 assert(w.removeItem(2361,999999-stones));
 assert(w.campaignAction(npc.id,'agatha-reward'));assert.equal(w.itemCount(2361),stones+1);
 assert.equal(w.storyState().trainerXp,agathaXp+250000);
 assert.equal(w.storageValue(51000),1);assert(!w.campaignAction(npc.id,'agatha-reward'));
 const hunt=fixture();
 hunt.storyState().storage[50010]=3;
 hunt.storyState().huntCounts={charizard:60,venusaur:44,blastoise:30};
 for(const name of ['rattata','charizard','venusaur']){
  const enemy=hunt.spawnLocal(name,20,{x:12,y:11,z:7},{peaceful:true});
  assert(enemy);
  hunt.damage(enemy,999);
  if(name!=='venusaur')assert.equal(hunt.storageValue(50010),3);
 }
 assert.deepEqual(hunt.storyState().huntCounts,{charizard:60,venusaur:45,blastoise:30});
 assert.equal(hunt.storageValue(50010),4);
 // Reversible furniture, metadata/save and home restrictions.
 await D.world.around(1004,1015,7);let placement=null;
 for(let y=1010;y<=1020&&!placement;y++)for(let x=999;x<=1009&&!placement;x++){const p={x,y,z:7};if(!w.canWalk(x,y,7)||w.occupiedNpc(x,y,7)||D.world.pack.transitions[key(x,y,7)]||content.mapItems[key(x,y,7)])continue;const standing=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:x+dx,y:y+dy,z:7})).find(q=>w.canWalk(q.x,q.y,7)&&!w.occupiedNpc(q.x,q.y,7));if(standing)placement={p,standing};}
 assert(placement);Object.assign(w.player,placement.standing);w.summoned=false;const furnitureId=Object.keys(D.itemCatalog).find(id=>D.itemCatalog[id].kind==='furniture'&&content.images[id]);assert(furnitureId);w.addItem(furnitureId,1);const stock=w.itemCount(furnitureId);assert(w.placeFurniture(furnitureId,placement.p));assert.equal(w.itemCount(furnitureId),stock-1);assert(w.furnitureAt(placement.p.x,placement.p.y,7));assert(!w.placeFurniture(furnitureId,placement.p));const housed=new World(D,JSON.parse(JSON.stringify(w.save())));assert(housed.furnitureAt(placement.p.x,placement.p.y,7));assert(w.pickFurniture(w.furnitureAt(placement.p.x,placement.p.y,7)));assert.equal(w.itemCount(furnitureId),stock);assert(!w.placeFurniture(furnitureId,{x:900,y:900,z:7}));
 // Ten arena waves survive reload without duplicate wave rewards.
 w.summoned=true;w.team[w.active].hp=100;w.team[w.active].level=80;assert(await w.enterColiseum());Object.assign(w.player,{x:1168,y:292,z:13});w.placePet();w.arenaWave();assert(w.wild.some(a=>a.arena&&a.alive));const arenaSave=JSON.parse(JSON.stringify(w.save())),arenaWorld=new World(D,arenaSave);arenaWorld.tick(1);assert(arenaWorld.wild.some(a=>a.arena&&a.alive));const candy=arenaWorld.itemCount(6569);for(let i=0;i<10;i++){for(const a of arenaWorld.wild.filter(a=>a.arena&&a.alive))arenaWorld.damage(a,999);arenaWorld.arenaWave();}assert.equal(arenaWorld.storyState().arena.cleared,10);assert(!arenaWorld.storyState().arena.active);assert.equal(arenaWorld.itemCount(6569),candy+1);arenaWorld.arenaWave();assert.equal(arenaWorld.itemCount(6569),candy+1);
 console.log('PASS native content registry/assets, all bounded profiles, evolution/medicine/revive/boost/candy/save, Surf/Fly restore, source levels/status/effects, real-map quest objects and restored Lance/Bruno/Lorelei/Athena chains without duplicate rewards');
})().catch(e=>{console.error(e);process.exitCode=1});

 // Ranged source batch: geometry and timing are independent of damage budget.
 {
  const plan=(name,dir=1)=>BBTKBalance.sourceTimedPlan(sampleMove(name),{...caster,dir});
  for(let dir=0;dir<4;dir++){
   const solar=plan('Solar Beam',dir),hits=solar.filter(e=>e.kind!=='flash');
   assert.equal(hits.length,18);
   assert(hits.every(e=>e.delay===1000&&e.impact===175));
   assert.equal(solar.filter(e=>e.delay===0).length,1);
   assert.equal(solar.find(e=>e.delay===0).effect,189);
   assert(solar.some(e=>e.effect===55+2*dir&&e.delay===1000&&e.kind==='flash'));
   const focus=plan('Focus Blast',dir);
   assert.deepEqual(focus.filter(e=>e.kind==='flash').map(e=>e.delay),[150,450,750]);
   assert.equal(focus.filter(e=>e.kind!=='flash').length,21);
   assert(focus.filter(e=>e.kind!=='flash').every(e=>e.effect===null));
   const pump=plan('Hydropump',dir);
   assert.equal(pump.filter(e=>e.kind==='flash').length,20);
   assert.equal(pump.filter(e=>e.effect===174).length,24);
   assert.equal(pump.filter(e=>e.effect===173).length,40);
   assert.equal(Math.max(...pump.map(e=>e.delay)),800);
   for(const name of ['Ice Beam','Hyper Beam','Charge Beam']){
    const actor={...caster,dir};
    assert.equal(BBTKBalance.sourceVisualPlan(sampleMove(name),actor,victim).length,1);
   }
   assert.equal(BBTKBalance.sourceVisualPlan(sampleMove('Psybeam'),{...caster,dir},victim).length,5);
  }
  for(const [name,type,delay,id]of [['Razor Leaf','grass',200,175],['Bubblebeam','water',300,null]]){
   const {w,primary,nearby,move}=sequenceFixture(name,type);
   const events=BBTKBalance.sourceTargetPlan(move,w.pet,primary);
   assert.deepEqual(events.map(e=>[e.delay,e.effect,e.weight]),[[0,id,5],[delay,id,5]]);
   const before=primary.hp;
   assert(w.startTimedMove(move,w.pet,primary),name+' starts');
   const first=primary.hp;
   assert(first<before,name+' first hit');
   w.tick(delay-100);assert.equal(primary.hp,first);
   w.tick(100);assert(primary.hp<first,name+' second hit');
   assert.equal(nearby.hp,1000,name+' stays single target');
  }
  console.log('PASS ranged batch: source Solar Beam, Hydropump, Focus Blast, beam geometry and two-hit projectile logic');
 }
// All source Kanto level/stone boundaries, not only the starter examples.
{
 let levelCount=0,stoneCount=0;
 for(const [key,rule] of Object.entries(content.evolution.level)){
  const w=fixture(key);assert(w.catalog[key]&&w.catalog[key].id<=151);assert(w.catalog[rule.evolution]&&w.catalog[rule.evolution].id<=151);w.team[0].level=rule.level-1;w.addItem(13097,1);assert(!w.evolveMember(13097),key+' below source level');assert.equal(w.team[0].key,key);assert.equal(w.itemCount(13097),1);w.team[0].level=rule.level;assert(w.evolveMember(13097),key+' at exact source level');assert.equal(w.team[0].key,rule.evolution);assert.equal(w.itemCount(13097),1,'Source evolution book is reusable');const restored=fixture(rule.evolution,JSON.parse(JSON.stringify(w.save())));assert.equal(restored.team[0].key,rule.evolution);levelCount++;
 }
 for(const [key,rule] of Object.entries(content.evolution.stone)){
  const w=fixture(key);assert(w.catalog[key]&&w.catalog[key].id<=151);assert(w.catalog[rule.evolution]&&w.catalog[rule.evolution].id<=151);assert(!w.evolveMember(rule.item1),key+' missing source stone');assert.equal(w.team[0].key,key);const items=[[rule.item1,rule.count],[rule.item2,rule.count2]].filter(([id,n])=>id>0&&n>0);for(const [id,n] of items)w.addItem(id,n);assert(w.evolveMember(rule.item1),key+' exact source stone count');assert.equal(w.team[0].key,rule.evolution);for(const [id] of items)assert.equal(w.itemCount(id),0,'Consume exact source cost');stoneCount++;
 }
 console.log('PASS exhaustive source Kanto evolution level/stone gates, unchanged costs and level-save reload '+JSON.stringify({levelCount,stoneCount}));
}

{
 const original=fixture();original.player={x:12,y:12,z:7,dir:1,hp:77};original.coins=7654;original.addItem(2147,7);
 original.storyState().box.push({...original.team[0],key:'abra',level:21,nickname:'Keep PC'});
 original.storyState().storage[123456]=5;original.storyState().customMapQuest={step:3,claimed:false};
 const oldSave=JSON.parse(JSON.stringify(original.save())),expected=fixture('pikachu',oldSave).save();
 const d=fixture().data;d.mapImport={schema:1};d.tiles[key(12,12,7)]={walk:false,solid:true,art:[]};
 d.npcs.push({id:'standing-near-old-save',x:11,y:11,z:7});
 const recovered=new World(d,oldSave),actual=recovered.save();
 assert.deepEqual([recovered.player.x,recovered.player.y,recovered.player.z],[12,11,7]);
 const expectedPlayer=expected.player;delete expected.player;delete actual.player;
 assert.deepEqual(actual,expected,'Map landing must preserve the full content save: team, PC, bag, money, quests and wardrobe');
 assert.equal(recovered.player.hp,expectedPlayer.hp);assert.equal(oldSave.player.x,12);assert.equal(oldSave.player.y,12);
 console.log('PASS imported-map landing with full content/save1 adapters preserves PC, inventory, quests and progression');
}
