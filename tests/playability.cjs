const fs=require('fs'),path=require('path'),zlib=require('zlib'),vm=require('vm'),assert=require('assert');
const {World,key}=require('../src/core.js');for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing','playability'])require('../src/'+f+'.js');
require('../src/source-parity.js');
const content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.resolve(__dirname,'../assets/content.json.gz.b64'),'utf8'),'base64'))),scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/data.js'),'utf8')+';this.data=GAME_DATA',scope);const species=scope.data.species;
function fixture(keyName='pikachu',saved){const tiles={};for(let x=0;x<24;x++)for(let y=0;y<24;y++)tiles[key(x,y,7)]={walk:true,art:['0:106:0:0']};const D={tiles,species:JSON.parse(JSON.stringify(species)),start:[10,10,7],spawns:[{x:13,y:10,z:7,name:'pidgey',sourceName:'Pidgey 5-10'}],itemCatalog:JSON.parse(JSON.stringify(require('../assets/items.json'))),services:JSON.parse(JSON.stringify(require('../assets/services.json'))),fieldActions:require('../assets/field-actions.json'),images:{},world:{pack:{loot:{},transitions:{},gymTeams:{}},around:async()=>{}},npcs:[]};BBTKContent.install(D,content);const w=new World(D,saved);w.team[0].key=keyName;return w;}

let w=fixture();w.initializeGenders();assert(['male','female'].includes(w.team[0].gender));assert.equal(w.genderFor('nidoqueen'), 'female');assert.equal(w.genderFor('nidoking'),'male');assert.equal(w.genderFor('magnemite'),'none');assert.equal(w.genderFor('ditto'),'none');
const bird=w.wild[0];w.pet={x:12,y:10,z:7};w.team[0].level=30;w.tick(1);w.damage(bird,999);w.selectTarget(bird.id);
const passive=w.spawnLocal('pidgey',10,{x:11,y:10,z:7},{peaceful:true}),attacker=w.spawnLocal('rattata',10,{x:13,y:11,z:7},{peaceful:false,attackAt:1000});assert(passive&&attacker);assert.equal(w.farmTargets()[0],attacker);const hp=attacker.hp;assert(w.cast(0));assert.equal(w.target,attacker);assert(attacker.hp<hp,'Skill after KO must cast on the attacking creature');assert(w.cycleTarget());assert.equal(w.target,passive);w.cooldowns=w.combatBank();const cooldown=w.cooldownLeft(0);assert(cooldown>0);assert(!w.cast(0));assert.equal(w.target,passive,'A cooling skill must not switch target');
// Stable forward/reverse cycle, limited viewport and no fallback to the old 12-tile scan.
assert(w.cycleTarget());assert.equal(w.target,attacker);assert(w.cycleTarget(-1));assert.equal(w.target,passive);const far=w.spawnLocal('rattata',5,{x:18,y:10,z:7},{attackAt:1000});assert(far);assert(!w.farmTargets().includes(far));const newNear=w.spawnLocal('rattata',5,{x:10,y:12,z:7},{attackAt:1000});assert(newNear);assert(w.cycleTarget(-1));assert.equal(w.target,attacker,'New attacker must not reorder existing cycle');assert(w.cycleTarget());assert.equal(w.target,passive);w.farmViewportContains=a=>a===passive;assert.deepEqual(w.farmTargets(),[passive]);w.farmViewportContains=()=>false;w.cancelTarget();assert.equal(w.selectNearest(),null);w.farmViewportContains=null;
const shiny=w.spawnLocal('pidgey',10,{x:14,y:10,z:7},{shiny:true});assert(!w.farmTargets().includes(shiny));w.setAutoAttack(true);assert(!w.autoAttack);assert.equal(w.target,null);
// Retention deliberately survives the acquisition filter changing.
w=fixture();w.wild=[];w.team[0].level=30;w.nextBasic=w.nextPetStep=Infinity;
const locked=w.spawnLocal('rattata',10,{x:11,y:10,z:7},{peaceful:true});assert.equal(w.manualTargets().length,1);assert(w.cycleTarget());assert.equal(w.target,locked);
const pending={index:0,targetId:locked.id};w.pendingCast=pending;assert(w.selectTarget(locked.id));assert.equal(w.pendingCast,pending);w.pendingCast=null;
locked.x=16;w.farmViewportContains=()=>false;w.manualViewportContains=()=>false;
const originalSight=w.lineOfSight;w.lineOfSight=()=>false;w.tickPet();assert.equal(w.target,locked,'Temporary obstruction/offscreen/6-tile lock survives');w.lineOfSight=originalSight;
locked.x=23;w.tickPet();assert.equal(w.target,null,'Existing 12-tile combat boundary still clears');
locked.x=11;w.selectTarget(locked.id);w.wild=[];w.tickPet();assert.equal(w.target,null,'Removed actor cannot remain selected');
w=fixture();w.wild=[];w.nextBasic=w.nextPetStep=Infinity;w.cast=()=>false;
const auto=w.spawnLocal('rattata',10,{x:11,y:10,z:7},{peaceful:true}),alternate=w.spawnLocal('pidgey',10,{x:12,y:10,z:7},{peaceful:true});
for(const a of [auto,alternate]){a.wanderAt=Infinity;a.stepAt=Infinity;}
w.setAutoAttack(true);w.tick(1);assert.equal(w.target,auto);auto.x=16;w.farmViewportContains=a=>a===alternate;w.tick(1);assert.equal(w.target,auto,'Automatic selection retains the existing near target');auto.x=18;w.tick(1);assert.equal(w.target,alternate,'Auto releases beyond its 7-tile retention limit');
w.setAutoAttack(false);assert.equal(w.target,null);
// Real source profile: queued melee never stops at raw ranged distance.
w=fixture('pikachu');w.wild=[];w.team[0].level=100;w.nextBasic=Infinity;
const meleeOwner=species.find(s=>BBTKCombat.profile(s).active.some(m=>m.move==='Lick'));
assert(meleeOwner);w.team[0].key=meleeOwner.key;w.pet={x:10,y:11,z:7};const slot=w.activeMoves().findIndex(m=>m.move==='Lick');
const meleeTarget=w.spawnLocal('rattata',20,{x:14,y:11,z:7},{peaceful:true});meleeTarget.hp=meleeTarget.maxHp=1000;meleeTarget.wanderAt=Infinity;
w.selectTarget(meleeTarget.id);assert.equal(w.combatMoveRange(w.activeMoves()[slot]),1);assert(!w.cast(slot)&&w.pendingCast);
for(let i=0;i<40&&w.pendingCast;i++){w.clock+=100;w.tickPet();}
assert(w.cooldownLeft(slot)>0&&!w.pendingCast&&w.distance(w.pet,meleeTarget)===1,'Real source melee uses legal contact goal');
w=fixture();w.initializeGenders();const gender=w.team[0].gender;const restored=fixture('pikachu',JSON.parse(JSON.stringify(w.save())));restored.initializeGenders();assert.equal(restored.team[0].gender,gender);restored.givePokemon('chansey',10);assert.equal(restored.team.at(-1).gender,'female');restored.givePokemon('ditto',10);assert.equal(restored.team.at(-1).gender,'none');
w=fixture();w.npcs.push({id:'clothes',x:11,y:10,z:7,script:'clothes.lua',role:'original'});w.coins=1500;assert(w.wardrobeEntries().some(o=>o.id===0));assert(!w.wearOutfit(100,1));assert(w.buyOutfit(100));assert.equal(w.coins,0);assert(!w.buyOutfit(100));assert(w.wearOutfit(100,1));assert.equal(w.trainerOutfit(),163);assert(w.wearOutfit(100,0));assert.equal(w.trainerOutfit(),162);const dressed=fixture('pikachu',JSON.parse(JSON.stringify(w.save())));assert.equal(dressed.trainerOutfit(),162);assert(dressed.wearOutfit(0,1));assert.equal(dressed.trainerOutfit(),159);
w=fixture();while(w.team.length<5)w.givePokemon('pikachu',10);w.storyState().box.push({key:'pidgey',level:5,hp:100,xp:0,gender:'male'});let caughtBird=w.wild[0];caughtBird.gender='female';w.damage(caughtBird,999);w.selectTarget(caughtBird.id);assert(w.catchTarget(()=>0));assert.equal(w.team.length,6);assert.equal(w.team[5].gender,'female');assert.equal(w.story.box[0].gender,'male');caughtBird=w.spawnLocal('pidgey',5,{x:14,y:10,z:7});caughtBird.gender='female';w.damage(caughtBird,999);w.selectTarget(caughtBird.id);assert(w.catchTarget(()=>0));assert.equal(w.story.box.length,2);assert.equal(w.story.box[1].gender,'female');
assert.equal(w.resolveTrainerSex({sex:0,outfit:159}),1);assert.equal(w.resolveTrainerSex({sex:1,outfit:160}),0);
 assert.equal(w.resolveTrainerSex({sex:0}),0);assert.equal(w.resolveTrainerSex({}),1);
 const oldMale=w.save();oldMale.story.sex=0;oldMale.story.outfit=159;delete oldMale.story.trainerGenderVersion;const migrated=fixture('pikachu',oldMale);assert.equal(migrated.storyState().sex,1);assert.equal(migrated.trainerOutfit(),159);
 console.log('PASS skill retarget after KO, retaliation priority, manual cycling without cooldown reset, shiny safety, source gender migration/persistence and owned wardrobe purchase/equip/save');

// A cycling target is a preview, not permission to attack. Two Down presses
// stop combat then clear the selection, and a real skill commits the preview.
w=fixture();w.wild=[];w.summoned=true;w.team[0].level=100;w.pet={x:11,y:10,z:7};w.nextPetStep=Infinity;w.nextBasic=0;const preview=w.spawnLocal('rattata',15,{x:12,y:10,z:7},{peaceful:true});preview.hp=preview.maxHp=1000;assert(w.cycleTarget());assert(w.manualTargetHeld());const previewHp=preview.hp;w.tickPet();assert.equal(preview.hp,previewHp,'D-pad preview cannot basic attack');assert(w.startManualAttack());w.tickPet();assert(preview.hp<previewHp,'explicit attack starts basic hits');assert(w.stopOrClearManualAttack());assert(w.manualTargetHeld()&&w.target===preview);const stoppedHp=preview.hp;w.clock+=2000;w.tickPet();assert.equal(preview.hp,stoppedHp,'Down stops basic attack without clearing target');assert(w.stopOrClearManualAttack()&&!w.target);assert(w.cycleTarget()&&w.manualTargetHeld());assert(w.cast(0));assert(!w.manualTargetHeld(),'accepted offensive cast commits selected target');console.log('PASS selection-only combat intent and two-stage cancel');

// Legacy physical cash is distinct from the save's existing whole-dollar wallet.
{
 const cash=fixture();cash.coins=4632;cash.storyState().inventory[2148]=75;cash.storyState().inventory[2152]=30;cash.storyState().inventory[2160]=7;cash.storyState().inventory[2157]=9;
 assert.equal(cash.walletMinor(),463200);
 for(const id of [2148,2152,2160])assert(cash.redeemSourceMoney(id));
 assert.equal(cash.walletMinor(),536275);assert.equal(cash.coins,5362);assert.equal(cash.storyState().walletCents,75);
 assert.equal(cash.itemCount(2157),9);assert.equal(cash.sourceMoneyWorth(2157),1000000);assert(!cash.redeemSourceMoney(2152));
 const loaded=fixture('pikachu',cash.save());assert.equal(loaded.walletMinor(),536275);assert(!loaded.redeemSourceMoney(2148));
 assert(loaded.changeWalletMinor(-50));assert.equal(loaded.walletMinor(),536225);
 assert(loaded.changeWalletMinor(75));assert.equal(loaded.walletMinor(),536300);
 assert(!loaded.changeWalletMinor(-536301));assert.equal(loaded.walletMinor(),536300);
 loaded.coins=999998;loaded.storyState().walletCents=99;loaded.addItem(2152,4);assert(loaded.redeemSourceMoney(2152));assert.equal(loaded.walletMinor(),99999999);assert.equal(loaded.itemCount(2152),3);assert(!loaded.redeemSourceMoney(2152));assert.equal(loaded.itemCount(2152),3);
 const notes=fixture();notes.coins=4632;notes.addItem(2152,30);notes.addItem(2157,7);notes.addItem(65002,11);
 assert(notes.redeemSourceMoney(2152));assert(notes.redeemSourceMoney(2157));assert.equal(notes.coins,74662);assert.equal(notes.itemCount(65002),11);assert(!notes.redeemSourceMoney(65002));
 const legacy=notes.save();delete legacy.story.walletCurrencyVersion;legacy.story.inventory[2157]=9;legacy.story.itemDepot={inventory:{2157:4},boundBalls:{}};const migrated=fixture('pikachu',legacy);
 assert.equal(migrated.itemCount(2157),0);assert.equal(migrated.itemCount(65003),9);assert.equal(migrated.storyState().itemDepot.inventory[65003],4);
 assert(!migrated.redeemSourceMoney(65003));assert(migrated.classifyLegacyCash('td',7));assert(migrated.classifyLegacyCash('casino',2));assert.equal(migrated.itemCount(2157),7);assert.equal(migrated.itemCount(65002),13);assert.equal(migrated.itemCount(65003),0);
 const restored=fixture('pikachu',migrated.save());assert.equal(restored.itemCount(2157),7);assert.equal(restored.itemCount(65002),13);assert.equal(restored.itemCount(65003),0);
 console.log('PASS original four denominations, exact cents, old wallet, explicit legacy 2157 classification, independent Casino balance and save/reload');
}
