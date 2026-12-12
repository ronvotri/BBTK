const {test}=require('node:test'),assert=require('node:assert/strict');
const {World,key}=require('../src/core.js');
const M=require('../src/map-import.js');
require('../src/story.js');require('../src/items.js');require('../src/custom-quests.js');
require('../src/automation.js');require('../src/practice.js');
const Boss=require('../src/custom-quest-boss.js');
const Q=require('../src/custom-quest-world.js');
const H=c=>c.repeat(64),K='bbtk.custom.field-test';
const clone=v=>JSON.parse(JSON.stringify(v));
function bundle(){
 return {schema:'bbtk-custom-quests-runtime-v1',activation:'REVIEWED_CANDIDATE',quests:[{
  key:K,title:'Field test',referenceId:null,minimumPartnerLevel:10,prerequisites:[],repeatPolicy:'once',
  start:{npcName:'Mark',position:[100,200,5]},turnIn:{npcName:'Nurse Joy',position:[101,200,5]},
  dialogue:{offer:'Start',progress:'Continue',complete:'Finish'},objectives:[
   {key:'hunt',type:'hunt',species:'pikachu',count:2,minimumWildLevel:5,region:{rect:[100,200,110,210],floor:5}},
   {key:'catch',type:'catch',species:'onix',count:1,minimumWildLevel:5,region:null},
   {key:'collect',type:'collect',itemId:1294,count:5}],
  reward:{trainerXp:1000,coins:100,items:[{itemId:2147,count:5},{itemId:2270,count:1}]}
 }]};
}
function fixture(saved,verified=true){
 const tiles={};for(let x=96;x<112;x++)for(let y=195;y<212;y++)tiles[key(x,y,5)]={walk:true,solid:false,safe:false,art:[]};
 const npcs=[{id:'mark',name:'Mark',x:100,y:200,z:5,role:'shop'},{id:'joy',name:'Nurse Joy',x:101,y:200,z:5,role:'heal'}];
 const spawns=[
  {name:'pikachu',x:102,y:201,z:5,level:10,sourceName:'Pikachu 10'},
  {name:'pikachu',x:103,y:201,z:5,level:10,sourceName:'Pikachu 10'},
  {name:'onix',x:104,y:201,z:5,level:10,sourceName:'Onix 10'},
  {name:'onix',x:105,y:201,z:5,level:10,sourceName:'Onix 10'}];
 const adapters=Object.fromEntries(['src/world.js','src/campaign.js','src/town-services.js'].map(n=>[n,H('d')]));
 const pack={report:{tiles:1,source_sha256:{'data/world/poke.otbm':H('b'),'data/world/spawn.xml':H('c')}},studioActors:true,sourceVariants:{},spawns,npcs,loot:{},
  studioWorld:{schema:1,tileCount:1,mapItems:{},blocked:{},stairs:{},fieldTargets:{},changedTiles:[],containers:[],pcs:[],depots:[]}};
 const cert={schema:1,policy:'studio-world-v3',worldSha256:H('e'),baselineSource:{map:H('a'),spawn:H('c')},candidateSource:{map:H('b'),spawn:H('c')},
  checkedObjects:1,checkedAnchors:1,checkedSourceProofs:1,proofFiles:{'assets/source-rules.json':H('f')},adapterProofs:adapters,checkedMonsterPlacements:4,mapAuthoredActors:true,
  checkedNpcPlacements:2,checkedSourceVariants:0,mapAuthoredTerrain:true,baselineTiles:1,checkedTiles:1,addedTiles:0,removedTiles:0,modifiedTiles:0,checkedTerrainImages:0,checkedWorldBindings:0,changedTiles:0};
 if(verified)M.validate(cert,pack,H('e'),{'assets/source-rules.json':H('f'),...adapters});
 const data={species:[{key:'pikachu',name:'Pikachu',id:25,hp:45,def:40,moves:[]},{key:'onix',name:'Onix',id:95,hp:45,def:40,moves:[]}],
  start:[100,201,5],tiles,spawns,npcs,images:{},world:{pack,around:async()=>{}},mapImport:cert,itemCatalog:{1294:{kind:'material'},2147:{kind:'ball'},2270:{kind:'potion'}}};
 const w=new World(data,saved);w.team[w.active].level=20;w.storyState();
 if(!saved){w.story.storage[55000]=1;w.story.clan={rank:2};w.story.inventory[1294]=5;w.story.trainerXp=200;w.story.bagCapacity=10;}
 return w;
}
function knock(w,t){w.damage(t,10000);assert.equal(t.alive,false);}
test('candidate requires actual validated world identity, exact NPCs and inert drafts cannot attach',()=>{
 const unverified=fixture(undefined,false);assert.throws(()=>Q.attach(unverified,bundle(),H('e')),/Verified Studio World/);
 const w=fixture();assert.throws(()=>Q.attach(w,bundle(),H('a')),/Verified Studio World/);
 const changed=bundle();changed.quests[0].start.position=[100,201,5];
 assert.throws(()=>Q.attach(w,changed,H('e')),/NPC anchor/);
 const draft=bundle();draft.schema='bbtk-quest-drafts-v1';draft.activation='NONE';
 assert.throws(()=>Q.attach(w,draft,H('e')),/Reviewed runtime candidate/);
 assert.deepEqual(Q.attach(w,bundle(),H('e')),{quests:1,authoredWild:4,worldSha256:H('e')});
 assert.throws(()=>Q.attach(w,bundle(),H('e')),/already attached/);
 assert.equal(Q.accept(w,K,'joy').code,'START_NPC_REQUIRED');
 w.player.x=110;assert.equal(Q.accept(w,K,'mark').code,'START_NPC_REQUIRED');
 w.player.x=100;assert(Q.accept(w,K,'mark').ok);
 w.data.mapImport.modifiedTiles=3;assert.equal(Q.inspect(w,K).reason,'NO_VERIFIED_CANDIDATE');
});
test('ordinary World remains unchanged when candidate is not attached',()=>{
 const w=fixture();knock(w,w.wild[0]);w.target=w.wild[0];assert(w.catchTarget(()=>0));
 assert.equal(w.wins,1);assert.equal(w.captures,1);assert(!Object.hasOwn(w.story,'customQuests'));
});
test('real damage/catch, exact fallback catch target, collection and save round trip',()=>{
 let w=fixture();Q.attach(w,bundle(),H('e'));assert(Q.accept(w,K,'mark').ok);
 knock(w,w.wild[0]);assert.equal(Q.inspect(w,K).progress,1);
 // Core cannot credit a second KO on the same fainted actor.
 w.damage(w.wild[0],10000);assert.equal(Q.inspect(w,K).progress,1);
 Q.recordDefeat(w,w.wild[0],w.wins-1);assert.equal(Q.inspect(w,K).progress,1);
 knock(w,w.wild[1]);assert.equal(Q.inspect(w,K).step,1);
 // An unsuccessful actual catch must not credit the objective.
 knock(w,w.wild[2]);w.target=w.wild[2];assert(!w.catchTarget(()=>1));
 assert.equal(Q.inspect(w,K).step,1);
 knock(w,w.wild[3]);w.target=w.wild[3];assert(w.catchTarget(()=>0));
 assert.equal(Q.inspect(w,K).step,2);
 assert(Q.advanceCollection(w,K).ok);assert.equal(w.story.inventory[1294],5);
 const previous=w.save();
 w=fixture(previous);Q.attach(w,bundle(),H('e'));
 assert(Q.inspect(w,K).readyToClaim);
 w.story.inventory[1294]=4;
 const before=clone(w.save());
 assert.equal(Q.claim(w,K,'joy').code,'COLLECTION_REQUIRED');
 assert.deepEqual(w.save(),before);
 w.story.inventory[1294]=5;w.story.bagCapacity=1;
 const full=clone(w.save());
 assert.equal(Q.claim(w,K,'joy').code,'BAG_FULL');assert.deepEqual(w.save(),full);
 w.story.bagCapacity=10;const coins=w.coins,balls=w.balls,storage=clone(w.story.storage),clan=clone(w.story.clan);
 const story=w.story;assert(Q.claim(w,K,'joy').ok);
 assert.equal(w.story,story);assert.equal(w.story.inventory[1294],0);assert.equal(w.story.inventory[2270],1);
 assert.equal(w.coins,coins+100);assert.equal(w.balls,balls+5);assert.equal(w.story.trainerXp,1200);
 assert.deepEqual(w.story.storage,storage);assert.deepEqual(w.story.clan,clan);
 w=fixture(w.save());Q.attach(w,bundle(),H('e'));
 assert.equal(Q.inspect(w,K).status,'claimed');assert(!Q.claim(w,K,'joy').ok);
});
test('excludes dynamic/replacement actors, practice, arena, control and special modes',()=>{
 const w=fixture();Q.attach(w,bundle(),H('e'));assert(Q.accept(w,K,'mark').ok);
 const fake={...w.wild[0],id:1000,gmSpawn:true};w.wild.push(fake);knock(w,fake);
 assert.equal(Q.inspect(w,K).progress,0);
 const replaced={...w.wild[0]};w.wild[0]=replaced;knock(w,replaced);
 assert.equal(Q.inspect(w,K).progress,0);
 const t=w.wild[1];
 for(const flag of ['_practice','gymBattle','controlledWild','_healthCostActor','travelling']){
  t.alive=true;t.hp=t.maxHp;w[flag]={};knock(w,t);delete w[flag];
  assert.equal(Q.inspect(w,K).progress,0,flag);
 }
 for(const field of ['arena','safariOrigin','digitalRealmOrigin','underwater']){
  t.alive=true;t.hp=t.maxHp;w.story[field]=field==='arena'?{active:true}:true;knock(w,t);delete w.story[field];
  assert.equal(Q.inspect(w,K).progress,0,field);
 }
 t.alive=true;t.hp=t.maxHp;knock(w,t);assert.equal(Q.inspect(w,K).progress,1);
});
test('actual nearestFainted fallback counts only the captured base species',()=>{
 const w=fixture(),b=bundle();b.quests[0].objectives=[{key:'catch',type:'catch',species:'pikachu',count:1,minimumWildLevel:5,region:null}];
 Q.attach(w,b,H('e'));assert(Q.accept(w,K,'mark').ok);
 knock(w,w.wild[0]);w.target=null;assert(w.catchTarget(()=>0));assert.equal(Q.inspect(w,K).step,1);
});
test('malformed quest ledger stops candidate credit without breaking old combat',()=>{
 const w=fixture();Q.attach(w,bundle(),H('e'));assert(Q.accept(w,K,'mark').ok);
 w.story.customQuests.schema=99;
 knock(w,w.wild[0]);assert.equal(w.wins,1);assert.equal(w.story.customQuests.schema,99);
 assert.equal(Q.inspect(w,K).reason,'INVALID_CUSTOM_QUEST_LEDGER');
});

test('read-only quest view: locked offers, region, stock and return marker',()=>{
 const w=fixture();Q.attach(w,bundle(),H('e'));
 w.team[0].level=9;const locked=Q.views(w)[0];
 assert.equal(locked.status,'locked');assert.equal(locked.offerBlocker,'PARTNER_LEVEL_REQUIRED');assert(!locked.givers);
 w.team[0].level=20;const before=clone(w.save()),offer=Q.views(w)[0];
 assert.equal(offer.status,'new');assert.equal(offer.givers[0],w.npcs[0]);assert(offer.canAccept);assert.deepEqual(w.save(),before);
 assert(Q.accept(w,K,'mark').ok);
 const hunt=Q.views(w)[0];assert.equal(hunt.status,'active');assert.deepEqual(hunt.point,{x:105,y:205,z:5,name:'Vùng nhiệm vụ: Field test'});
 knock(w,w.wild[0]);knock(w,w.wild[1]);knock(w,w.wild[2]);w.target=w.wild[2];assert(w.catchTarget(()=>0));
 assert(Q.views(w)[0].canAdvanceCollection);
 w.story.inventory[1294]=4;assert(!Q.views(w)[0].canAdvanceCollection);
 w.story.inventory[1294]=5;assert(Q.advanceCollection(w,K).ok);
 let row=Q.views(w)[0];assert(row.readyToClaim&&row.canClaim);assert.equal(row.givers[0],w.npcs[1]);
 w.story.inventory[1294]=4;row=Q.views(w)[0];assert(row.readyToClaim&&!row.canClaim&&!row.givers);assert.match(row.text,/4\/5/);
 w.story.inventory[1294]=5;w.npcs[1].x++;assert(!Q.views(w)[0].canClaim);w.npcs[1].x--;
 w._practice={};assert.deepEqual(Q.views(w),[]);delete w._practice;
 assert(Q.claim(w,K,'joy').ok);assert.equal(Q.views(w)[0].status,'done');assert(!Q.views(w)[0].givers);
});
test('explicit candidate UI routes dialogue, original service, tracker and reward',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),w=fixture();Q.attach(w,bundle(),H('e'));
 class El{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.open=false;this.disabled=false;this.hidden=false;this.textContent='';}
  append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}removeAttribute(k){delete this[k];}
  showModal(){this.open=true;}close(){this.open=false;}querySelector(k){return this.fields?.[k];}
 }
 const ids=new Map(),$=id=>{if(!ids.has(id))ids.set(id,new El('div'));return ids.get(id);};
 let saved=0,original=0,map=null;
 const ctx={world:w,document:{createElement:t=>new El(t)},$,keys:new Set(),paused:false,activeNpc:null,pendingTalk:null,
  BBTKCustomQuestWorld:Q,BBTKCampaign:{objectives:()=>[{key:'oak',status:'new',giver:{id:'oak'}}]},
  openNpc:()=>{original++;return true;},closeNpc:()=>{$('npcDialog').close();ctx.activeNpc=null;},closeOwnedWindows(){},closeMobileMenu(){},resetTouch(){},syncOverlayPause(){},
  save(){saved++;},renderUI(){},openWorldMap:p=>{map=p;},renderQuestDetail:(entry,stage)=>{entry.querySelector('.questNavigate').hidden=!stage.point&&!stage.npc;}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../src/custom-quest-ui.js'),'utf8'),ctx);
 assert(ctx.BBTKCustomQuestUI.install());assert(!ctx.BBTKCustomQuestUI.install());
 const nodes=e=>[e,...e.children.flatMap(nodes)],find=label=>nodes($('npcText')).concat(nodes($('npcActions'))).find(e=>e.tagName==='button'&&e.textContent===label);
 assert.equal(ctx.BBTKCampaign.objectives(w).length,2);
 assert(ctx.openNpc('mark'));find('Hội thoại / dịch vụ gốc').onclick();assert.equal(original,1);
 assert(ctx.openNpc('mark'));assert(!find('Nhận nhiệm vụ').disabled);find('Nhận nhiệm vụ').onclick();assert.equal(saved,1);
 const entry=new El('details'),nav=new El('button');entry.fields={'.questNavigate':nav};
 ctx.renderQuestDetail(entry,Q.views(w)[0]);assert.equal(nav.textContent,'Xem vùng nhiệm vụ');nav.onclick();assert.deepEqual(JSON.parse(JSON.stringify(map)),{x:105,y:205,z:5,name:'Vùng nhiệm vụ: Field test'});
 knock(w,w.wild[0]);knock(w,w.wild[1]);knock(w,w.wild[2]);w.target=w.wild[2];assert(w.catchTarget(()=>0));
 w.story.inventory[1294]=4;ctx.renderQuestDetail(entry,Q.views(w)[0]);assert(nav.disabled);
 ctx.renderQuestDetail(entry,{key:'oak',point:{x:1,y:1,z:5}});assert(!nav.disabled);
 w.story.inventory[1294]=5;ctx.renderQuestDetail(entry,Q.views(w)[0]);nav.onclick();assert.equal(saved,2);
 assert(ctx.openNpc('joy'));assert(!find('Nhận phần thưởng').disabled);find('Nhận phần thưởng').onclick();assert.equal(saved,3);
 assert.equal(Q.inspect(w,K).status,'claimed');assert(!find('Nhận phần thưởng'));assert(ctx.openNpc('joy'));assert.equal(original,2);
 assert.equal(ctx.BBTKCampaign.objectives(fixture()).length,1);
});

function bossBundle(two=false){
 const b=bundle(),q=b.quests[0];
 const o={key:'room-1',type:'boss',team:[{species:'onix',level:30},{species:'pikachu',level:40}],
  arena:{rect:[98,198,108,208],floor:5},entry:[100,201,5],durationSeconds:60};
 q.objectives=[o];if(two)q.objectives.push({...clone(o),key:'room-2'});
 return b;
}
function enterBoss(w,b=bossBundle()){
 Q.attach(w,b,H('e'));assert(Q.accept(w,K,'mark').ok);return Boss.begin(w,K);
}
function winBoss(p){
 while(p.gymBattle){
  const target=p.wild.find(a=>a.gym&&a.alive);assert(target);
  p.damage(target,100000);
  // Use actual story tick and practice nextGymOpponent. No manual win flag.
  p.tick(1);
 }
 assert.equal(p._practice.outcome,'win');
}
test('boss quest requires real ordered victories and successful isolated return',async()=>{
 const w=fixture();const p=await enterBoss(w,bossBundle(true));assert(p);
 const before=clone(w.save());assert.deepEqual(p.save(),before);
 assert.equal(p.gymBattle.team.length,2);assert(!p.canWalk(97,201,5));assert(!p.canWalk(100,201,6));assert(p.canWalk(103,202,5));
 assert.equal(await Boss.begin(w,K),null);
 assert.equal(Q.completeBoss(w,K,'room-1',p).code,'BOSS_VICTORY_PROOF_REQUIRED');
 winBoss(p);assert.deepEqual(w.save(),before);assert.deepEqual(p.save(),before);
 assert.equal(Boss.finish(w,p).code,'RETURN_NOT_READY');
 assert.equal(await p.returnFromPractice(),w);
 assert(Boss.finish(w,p).ok);assert.equal(Q.inspect(w,K).step,1);
 assert.equal(Boss.finish(w,p),null);assert(!Q.completeBoss(w,K,'room-2',p).ok);
 assert.equal(w.coins,before.coins);assert.equal(w.wins,before.wins);assert.deepEqual(w.team,before.team);
 const p2=await Boss.begin(w,K);assert(p2);winBoss(p2);assert.equal(await p2.returnFromPractice(),w);assert(Boss.finish(w,p2).ok);
 assert(Q.inspect(w,K).readyToClaim);assert(Q.claim(w,K,'joy').ok);assert(!Q.claim(w,K,'joy').ok);
 const restored=fixture(w.save());Q.attach(restored,bossBundle(true),H('e'));assert.equal(Q.inspect(restored,K).status,'claimed');
});
test('boss abort, timeout, fake win, changed original and return load failure never grant progress',async()=>{
 const w=fixture(),b=bossBundle();let p=await enterBoss(w,b);assert(p);
 assert.equal(await p.returnFromPractice(),w);assert.equal(Boss.finish(w,p).code,'BOSS_CANCELLED');assert.equal(Q.inspect(w,K).step,0);
 p=await Boss.begin(w,K);p.clock=60000;p.tick(1);assert.equal(p._practice.outcome,'timeout');await p.returnFromPractice();assert.equal(Boss.finish(w,p).code,'BOSS_TIMEOUT');
 p=await Boss.begin(w,K);p._practice.outcome='win';await p.returnFromPractice();assert(!Boss.finish(w,p).ok);assert.equal(Q.inspect(w,K).step,0);
 p=await Boss.begin(w,K);winBoss(p);const around=w.data.world.around;w.data.world.around=async()=>{throw Error('offline');};
 assert.equal(await p.returnFromPractice(),null);assert.equal(Boss.finish(w,p).code,'RETURN_NOT_READY');
 w.data.world.around=around;w.coins++;await p.returnFromPractice();assert(!Boss.finish(w,p).ok);assert.equal(Q.inspect(w,K).step,0);
 p=await Boss.begin(w,K);assert(p);await p.blackout();await p.returnFromPractice();assert.equal(Boss.finish(w,p).code,'BOSS_LOST');assert.equal(Q.inspect(w,K).step,0);
});
test('boss arena review rejects oversize, wrong entry and disconnected maps',async()=>{
 const w=fixture(),bad=bossBundle();bad.quests[0].objectives[0].arena.rect=[0,0,108,208];
 assert.throws(()=>Q.attach(w,bad,H('e')),/10 tiles/);
 const b=bossBundle();Q.attach(w,b,H('e'));assert(Q.accept(w,K,'mark').ok);
 w.player.x++;assert(!Boss.canStart(w,K));assert.equal(await Boss.begin(w,K),null);w.player.x--;
 assert(Q.views(w)[0].canStartBoss);
 for(let y=198;y<=208;y++)for(let x=98;x<=108;x++)if(x!==100||y!==201)w.data.tiles[key(x,y,5)].walk=false;
 assert.equal(await Boss.begin(w,K),null);assert.equal(Q.inspect(w,K).step,0);
});
