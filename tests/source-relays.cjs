/* Source-backed catalog, deterministic natural wildlife fixtures. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {World,key}=require('../src/core.js');
for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing','playability','source-parity','source-relays'])require('../src/'+f+'.js');
const content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.resolve(__dirname,'../assets/content.json.gz.b64'),'utf8'),'base64'))),scope={};
vm.createContext(scope);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/data.js'),'utf8')+';this.D=GAME_DATA',scope);
function fixture(){
 const tiles={};for(let x=0;x<32;x++)for(let y=0;y<32;y++)tiles[key(x,y,7)]={walk:true,solid:false,safe:false,art:['0:106:0:0']};
 const D={tiles,species:JSON.parse(JSON.stringify(scope.D.species)),start:[12,12,7],spawns:[],npcs:[],images:{},itemCatalog:require('../assets/items.json'),services:require('../assets/services.json'),world:{pack:{transitions:{},loot:{},gymTeams:{}},around:async()=>{}}};
 D.sourceRelays=require('../assets/source-relays.json');BBTKContent.install(D,content);
 const w=new World(D);w.team[0].level=100;w.pet={x:13,y:12,z:7,dir:1};w.nextBasic=w.nextPetStep=Infinity;w.random=()=>.99;return w;
}

const relayTable=require('../assets/source-relays.json'),relayLedger=require('../docs/generated/source-relays-036.json'),spellManifest=require('../assets/source-spells/manifest.json');
const spellPack=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync('assets/source-spells/'+spellManifest.pack.file,'utf8'),'base64'))),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
assert.equal(relayLedger.rules.length,265);assert.equal(Object.keys(relayTable.rules).length,265);
for(const row of relayLedger.rules){const original=spellPack.files[row.source];assert(original,row.source);const bytes=Buffer.from(original.rawBase64,'base64');assert.equal(sha(bytes),row.sha256,row.source+' original archive checksum');const text=bytes.toString('utf8').replace(/\r\n/g,'\n').replace(/\r/g,'\n');assert.equal(text.split('\n')[row.line-1].trim(),row.call);assert.equal(relayTable.rules[row.name],row.call.startsWith('doReflectTarget')?'target':'area');}
assert.equal(relayTable.engineReference.minimumTimerMs,50);assert.equal(relayTable.engineReference.defaultSpellIntervalMs,2000);assert.equal(relayTable.engineReference.binaryEquivalence,false);

function rule(w,name){for(const s of w.data.species){const p=BBTKCombat.profile(s),m=[...p.active,...p.passive,...p.reserve].find(m=>m.move===name);if(m)return m;}throw Error('No real rule '+name);}
function actor(w,name='pidgey',x=14,y=12){const a=w.spawnLocal(name,100,{x,y,z:7});Object.assign(a,{hp:1000,maxHp:1000,attackAt:Infinity,stepAt:Infinity,nextSkillAt:Infinity,wanderAt:Infinity});return a;}
{
 const w=fixture(),events=[];w.sourceJob(w.pet,100,()=>events.push('100'));w.sourceJob(w.pet,50,()=>events.push('50a'));w.sourceJob(w.pet,50,()=>events.push('50b'));w.clock=100;w.tick(0);assert.deepEqual(events,['50a','50b','100'],'Native callback deadlines then insertion order');
 assert(!w.sourceJob(w.pet,NaN,()=>{}));assert(!w.sourceJob(w.pet,-1,()=>{}));assert(!w.sourceJob(w.pet,Infinity,()=>{}));
 w.sourceJob(w.pet,0,()=>{events.push('parent');w.sourceJob(w.pet,0,()=>events.push('child'));});w.clock+=49;w.tick(0);assert.equal(events.at(-1),'100');w.clock++;w.tick(0);assert.equal(events.at(-1),'parent');w.clock+=50;w.tick(0);assert.equal(events.at(-1),'child','Native Lua timers have a minimum50ms and nested deadlines stay bounded');
 w.sourceJob(w.pet,0,()=>events.push('wrong-floor'));w.pet.z=8;w.tick(0);assert(!events.includes('wrong-floor'));
}
{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);assert(w._sourceMirrors.has(a));const before=w.team[0].hp;w.damage(a,10);assert.equal(w.team[0].hp,before,'Native Reflect does not counter a plain HP debit');assert(w._sourceMirrors.has(a));
 const bite=rule(w,'Bite');w.beginActorAction(w.pet,bite,650,a);w.tick(0);assert(w.team[0].hp<before);assert(!w._sourceMirrors.has(a));const after=w.team[0].hp;w.tick(0);assert.equal(w.team[0].hp,after,'One spell callback, no reflected recursion');
 assert(!JSON.stringify(w.save()).includes('_sourceJobs'));assert(!JSON.stringify(w.save()).includes('_sourceMirrors'));
}
{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);const harden=rule(w,'Harden'),health=w.team[0].hp,otherCd=w.combatBank()[3]=30000;w.beginActorAction(w.pet,harden,650,w.pet);w.tick(0);assert(w.wildBuffValue(a,'defense')>0,'Area relay copies the helper, not a damage-shaped proxy');assert.equal(w.team[0].hp,health);assert.equal(a.hp,1000);assert.equal(w.combatBank()[3],otherCd);
}
{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.sourceFollowMe(BBTKBalance.reviewedFX.followme);w.beginActorAction(w.pet,rule(w,'Harden'),650,w.pet);w.tick(0);assert(w.wildBuffValue(a,'defense')>0,'Follow Me link receives area helper callback even while silenced');
 const hp=w.team[0].hp;w.beginActorAction(w.pet,rule(w,'Bite'),650,a);w.tick(0);assert.equal(w.team[0].hp,hp,'doReflectTarget does not include Follow Me branch');
 w.clock=6000;w.beginActorAction(w.pet,rule(w,'Rage'),650,w.pet);w.tick(0);assert.equal(w.wildBuffValue(a,'attack'),0,'Expired link cannot receive callbacks');
}
{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.sourceFollowMe(BBTKBalance.reviewedFX.followme);w.beginActorAction(w.pet,rule(w,'Harden'),650,w.pet);w.pet={...w.pet};w.tick(0);assert.equal(w.wildBuffValue(a,'defense'),0,'Recall identity invalidates queued relay');
}
{
 const w=fixture();w.team[0].key='scyther';const m={move:'Shredder Team',kind:'support',originalRule:content.moves['shredder team']};assert(w.performSourceSpecial(m,w.pet,null));assert(w._sourceClones.clones.length===2);w.beginActorAction(w.pet,rule(w,'Harden'),650,w.pet);w.tick(0);const c=w._sourceClones.clones[0];assert.equal(c.relayBuffs.defense.value,.2);assert.equal(c.maxHp,100);c.hp=40;const pos=[[1,0],[-1,0],[0,1],[0,-1],[2,0]].map(([dx,dy])=>({x:c.x+dx,y:c.y+dy,z:7})).find(p=>w.canWalk(p.x,p.y,p.z)&&w.distance(p,w.pet)>0&&w.distance(p,w.player)>0);assert(pos);const a=actor(w,'pidgey',pos.x,pos.y);const before=w.team[0].hp;w.receiveSourceHit(20,a);assert.equal(c.hp,24);assert.equal(w.team[0].hp,before,'Clone helper defense affects actual decoy HP only');
 w.beginActorAction(w.pet,rule(w,'Rest'),650,w.pet);w.tick(0);assert.equal(c.hp,100,'Clone receives source healing callback once');
}
{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);a.shiny=true;w.cancelTarget();w.beginActorAction(w.pet,rule(w,'Bite'),650,a);w.tick(0);assert(w._sourceMirrors.has(a),'Unselected shiny never becomes an implicit relay target');
}
assert.deepEqual(require('../assets/source-relays.json').unsupportedIndependentReplay,[]);assert.deepEqual(require('../assets/source-relays.json').beforeSelf,['followme','shredderteam']);
console.log('PASS literal native target/area routing, one-shot reflect/helper types, Follow Me scope/expiry, clone support/HP, chronological bounded jobs and identity/Shiny/save guards');

{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);for(const [x,y]of [[15,12],[14,13],[15,13],[14,11],[15,11],[16,12],[16,13]])actor(w,'pidgey',x,y);for(const e of w.wild)w.setWildBuffs(e,BBTKBalance.reviewedFX.reflect);const before=w.team[0].hp;w.beginActorAction(w.pet,rule(w,'Earthquake'),650,a);for(let i=0;i<60;i++)w.tick(100);assert(w.team[0].hp<before,'Area reflected spell actually lands');assert(before-w.team[0].hp<=20,'Eight relay casters share one finite incoming budget across all delayed hits');assert((w._timedMoves||[]).length<=64);
}

{
 const w=fixture(),a=actor(w,'abra',16,12),before={x:a.x,y:a.y,z:a.z};w.random=()=>.99;w.nativeWildDance(a,w.pet,w.sourceWildProfile(a));assert.equal(w.distance(a,w.pet),3);assert.equal(w.distance(a,before),1);assert(w.canWalk(a.x,a.y,a.z));const at={...a};w.nativeWildDance(a,w.pet,w.sourceWildProfile(a));assert.equal(a.x,at.x);assert.equal(a.y,at.y,'Dance cannot repeat each animation frame');
 const sn=actor(w,'snorlax',15,15);sn.attackAt=Infinity;sn.hp=20;w.random=()=>0;w.tickWildDefenses(sn);const bank=w.wildBuffBank(sn);assert.equal(bank.defenseAt.snore,w.clock+2000,'Unspecified native defense interval follows verified0.3.6 parser default');
}

{
 const w=fixture(),a=actor(w,'snorlax');w.actorStatuses(a).sleep={remaining:10000};w.random=()=>0;w.tickWildDefenses(a);const before=w.team[0].hp;for(const time of [2000,4000,6000]){w.clock=time;w.tickWildDefenses(a);}assert(before-w.team[0].hp<=20,'Native defense polling retains the offline per-window damage ceiling');
}

{
 const w=fixture(),a=actor(w,'hitmonchan');w.random=()=>0;w.tickNativeWildPassives(a);const before=w.team[0].hp;w.clock=999;w.tickNativeWildPassives(a);assert.equal(w.team[0].hp,before);w.clock=1000;w.tickNativeWildPassives(a);assert(w.team[0].hp<before,'XML-only Demon Puncher uses its explicit1000ms interval');assert(w._sourceJobs.some(j=>j.at===1100));assert(!BBTKCombat.profile(w.catalog.hitmonchan).active.some(m=>m.move==='Demon Puncher'),'Native passive does not become an extra owned active');w.actorStatuses(a).sleep={remaining:10000};const after=w.team[0].hp;w.clock=2000;w.tickNativeWildPassives(a);assert.equal(w.team[0].hp,after,'Source none-element chance still rejects sleep');
}
{
 const w=fixture(),a=actor(w,'hitmonlee');w.random=()=>0;w.tickNativeWildPassives(a);const bank=w.wildBuffBank(a);bank.nativeAt.evasion=bank.nativeAt.foresight=Infinity;const before=w.team[0].hp;w.clock=2000;w.tickNativeWildPassives(a);assert.equal(w.team[0].hp,before,'Native addEvent0 cannot hit before50ms');w.clock=2050;w.tick(0);assert(w.team[0].hp<before);w.clock=2300;w.tick(0);assert(before-w.team[0].hp<=w.incomingDamage(4+100*.065,false,'fighting',a),'Demon Kicker splits one damage budget across source random2..4 hits');
}
{
 const w=fixture(),a=actor(w,'hitmonlee');w.selectTarget(a.id);w.random=()=>0;w.tickNativeWildPassives(a);const bank=w.wildBuffBank(a);bank.nativeAt.demonkicker=bank.nativeAt.foresight=Infinity;const before={...a};w.clock=2000;w.tickNativeWildPassives(a);assert(w.distance(a,before)>0);assert(w.canWalk(a.x,a.y,a.z));assert(w.distance(a,w.pet)>0&&w.distance(a,w.player)>0);assert.equal(w.target,a,'Source Evasion moves the same actor without losing manual target');
}

{
 const w=fixture(),a=actor(w,'gastly');w.selectTarget(a.id);w.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);const before=w.team[0].hp;w.beginActorAction(w.pet,rule(w,'Hypnosis'),650,a);w.tick(0);assert.equal(w.team[0].hp,before,'Reflected control-only skill must not become generic damage');assert(w.actorStatuses(w.pet).sleep?.remaining>0);
}

{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);w.sourceFollowMe(BBTKBalance.reviewedFX.followme);w.beginActorAction(w.pet,rule(w,'Follow Me'),650,w.pet);w.tick(0);assert(!w._sourceMirrors.has(a),'Native before-self callback consumes Reflect exactly once');assert(w._sourceFollowGroups.has(a));assert.equal(w.sourceFollowOwner(w.pet),a,'Reflected Follow Me owns its independent network before primary cast');
}

{
 const w=fixture(),a=actor(w,'hitmonlee');w.team[0].key='gastly';w.random=()=>0;w.tickNativeWildPassives(a);const bank=w.wildBuffBank(a);bank.nativeAt.demonkicker=bank.nativeAt.evasion=Infinity;w.clock=2000;w.tickNativeWildPassives(a);assert(w.team[0].hp<100,'Foresight uses the Lua real-amount override after elemental immunity');w.team[0].key='pikachu';w.team[0].hp=100;w.clock=4000;w.tickNativeWildPassives(a);assert.equal(w.team[0].hp,100,'Foresight ghost condition is mandatory');
}

{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.sourceFollowMe(BBTKBalance.reviewedFX.followme);
 w.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);const hp=w.team[0].hp;w.beginActorAction(w.pet,rule(w,'Bite'),650,a);w.tick(0);
 assert.equal(w.team[0].hp,hp,'Linked reflector uses owner faction and cannot bite its owner');assert(!w._sourceMirrors.has(a),'Blocked allied reflection still consumes its one-shot marker');
 const victim=actor(w,'rattata',15,12),before=victim.hp;w.replaySourceRelay({...rule(w,'Earthquake'),_sourceRelayBudget:{remaining:20}},a,w.pet,'area');
 for(let i=0;i<15;i++)w.tick(100);assert.equal(w.team[0].hp,hp,'Follower-centred area cannot hit its owning pet');assert(victim.hp<before,'Follower area can hit a legal wild enemy');assert(before-victim.hp<=20,'Relayed ally damage keeps finite shared budget');
 const jobs=(w._timedMoves||[]).filter(e=>e.caster===a);assert(jobs.length>0,'Delayed follower sequence remains scheduled');assert(jobs.every(e=>e.origin.x===a.x),'Area remains centred on actual follower');a.alive=false;assert(jobs.every(e=>!w.timedMoveValid(e)),'Owned-faction relay still requires original wild caster alive');
}
{
 const w=fixture(),a=actor(w),other=actor(w,'rattata',15,12);w.selectTarget(a.id);w.sourceFollowMe(BBTKBalance.reviewedFX.followme);
 w.replaySourceRelay(rule(w,'Protection'),a,w.pet,'area');assert(w.sourceBuffValue('defense')>0);assert.equal(w.wildBuffValue(other,'defense'),0,'Linked ally-area helper never buffs enemy faction');assert.equal(w.wildBuffValue(a,'defense'),0);
 w.team[0].hp=20;a.hp=100;w.replaySourceRelay(rule(w,'Healarea'),a,w.pet,'area');assert(w.team[0].hp>20);assert.equal(a.hp,100,'Area heal follows owner faction');
 w.replaySourceRelay(rule(w,'Recover'),a,w.pet,'area');assert(a.hp>100,'Direct self heal keeps actual follower as recipient');
 w.pet.x=a.x+3;w.pet.y=a.y+2;w.sourceBuffBank().values={};w.replaySourceRelay(rule(w,'Protection'),a,w.pet,'area');assert.equal(w.sourceBuffValue('defense'),0,'Rounded native area excludes three-by-two corners');
}
console.log('PASS native Follow Me faction redirection, follower-centred AOE, shared budget, caster lifetime and area/self helper distinction');

{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.sourceFollowMe(BBTKBalance.reviewedFX.followme);w.replaySourceRelay(rule(w,'Earthquake'),a,w.pet,'area');
 const e=w._timedMoves.find(e=>e.caster===a);assert(e&&w.timedMoveValid(e));w._sourceFollow.until=w.clock;assert(!w.timedMoveValid(e),'Expired owner link cancels queued allegiance copy');
}

{
 const w=fixture(),a=actor(w,'scyther');w.catalog.scizor={...w.catalog.scyther,name:'Scizor'};a.name='scizor';w.selectTarget(a.id);w.team[0].key='scyther';const m=rule(w,'Shredder Team');w.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);
 assert(w.sourceClones(m,w.pet,a));const primary=w._sourceClones,enemy=w.sourceCloneGroup(a);
 assert(primary&&enemy&&primary!==enemy,'Reflected Shredder Team creates two independent owner groups');assert.equal(primary.clones.length,2);assert.equal(enemy.clones.length,3,'Scizor source branch creates three images');
 assert(!w._sourceMirrors.has(a));const all=w.sourceCloneGroups().flatMap(g=>g.clones);assert.equal(new Set(all.map(c=>c.x+','+c.y+','+c.z)).size,all.length,'Independent groups never overlap');assert.equal(new Set(all.map(c=>c.visualId)).size,all.length);
 assert(all.every(c=>!w.canWalk(c.x,c.y,c.z)),'All groups participate in native collision');assert(!w.sourceClones(m,enemy.clones[0],w.pet),'Native isImage guard prevents image-owned groups');
 const ownedCount=w.team.length,enemyHp=a.hp,decoy=enemy.clones.find(c=>w.distance(c,w.pet)<=3);assert(decoy);const decoyHp=decoy.hp;w.damage(a,10,'normal');assert.equal(a.hp,enemyHp);assert(decoy.hp<decoyHp,'Wild-owned images absorb real incoming damage without owner KO/rewards');
 w.beginActorAction(a,rule(w,'Harden'),650,w.pet);w.tick(0);assert(enemy.clones.every(c=>c.relayBuffs?.defense?.value===.2),'Independent wild images receive original owner helper callback');assert.equal(w._sourceClones,primary,'Wild helper cannot replace primary group');
 a.alive=false;w.tick(0);assert(!w.sourceCloneGroup(a));assert.equal(w._sourceClones,primary,'Enemy owner death removes only its images');assert.equal(w.team.length,ownedCount);assert(!JSON.stringify(w.save()).includes('_sourceRelayCloneGroups'));assert(!JSON.stringify(w.save()).includes('_sourceFollowGroups'));
 w.clock=12001;w.tick(0);assert.equal(w.sourceCloneGroups().length,0,'All images expire at source twelve-second lifetime');
}
{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);w.sourceFollowMe(BBTKBalance.reviewedFX.followme);
 const own=w._sourceFollow,enemy=w._sourceFollowGroups.get(a);assert(own&&enemy&&own!==enemy);assert.equal(own.chosen.length,0,'Reflected before-self network reserves link before primary callback');assert.equal(w.sourceFollowOwner(w.pet),a);assert.equal(w.sourceFollowOwner(a),null,'Caster exhaustion prevents self link and cycles');
 const petHp=w.team[0].hp,enemyHp=a.hp;w.replaySourceRelay(rule(w,'Bite'),w.pet,a,'target');assert.equal(a.hp,enemyHp,'Wild-owned follower cannot target its owner');
 w.replaySourceRelay({...rule(w,'Stomp'),_sourceRelayBudget:{remaining:20}},w.pet,a,'area');assert(w.team[0].hp<petHp,'Reverse faction matrix-origin3 can hit the owned side');const beforeTimed=w.team[0].hp;w.replaySourceRelay({...rule(w,'Earthquake'),_sourceRelayBudget:{remaining:20}},w.pet,a,'area');assert(w._timedMoves.some(e=>e.caster===w.pet&&!e.companion),'Reverse faction timed context keeps real pet caster and wild allegiance');for(let i=0;i<10;i++)w.tick(100);assert.equal(w.team[0].hp,beforeTimed,'Earthquake origin2 is visual only and cannot hit caster tile');assert.equal(a.hp,enemyHp);
 w.replaySourceRelay(rule(w,'Protection'),w.pet,a,'area');assert(w.wildBuffValue(a,'defense')>0,'Reverse faction area support heals/buffs wild side');assert.equal(w.sourceBuffValue('defense'),0);
 w.clock=5001;w.tick(0);assert.equal(w.sourceFollowOwner(w.pet),null);assert.equal(w._sourceFollowGroups.size,0);assert(!w.actorStatuses(w.pet).silence,'Each network cleans its own adapter silence on expiry');
}
{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);const oldForm=w.form().key;w.sourceClones(rule(w,'Shredder Team'),a,w.pet);assert(w.sourceCloneGroup(a));w.sourceFollowMe(BBTKBalance.reviewedFX.followme,a);assert.equal(w.sourceFollowOwner(w.pet),a);w.pet={...w.pet};w.tick(0);assert.equal(w.sourceCloneGroups().length,0);assert.equal(w.sourceFollowOwner(w.pet),null,'Recall invalidates every independent owner context');assert.equal(w.form().key,oldForm);
}
console.log('PASS independent before-self Follow/Shredder groups, reverse faction, Scizor image branch, collision/HP/helper/expiry, no clone recursion or save/party contamination');


{
 const w=fixture(),a=actor(w);w.selectTarget(a.id);w.sourceFollowMe(BBTKBalance.reviewedFX.followme);w.clock=1000;const b=actor(w,'rattata',15,13);w.sourceFollowMe(BBTKBalance.reviewedFX.followme);assert.equal(w.sourceFollowOwner(a),w.pet,'Recast keeps earlier source storage link');assert.equal(w.sourceFollowOwner(b),a,'Existing follower receives before-self callback and owns the newly linked foe');w.clock=5001;w.tick(0);assert.equal(w.sourceFollowOwner(a),null,'Recast never extends earlier follower deadline');assert.equal(w.sourceFollowOwner(b),a,'New independent links retain their own later deadline');
}

 // Bone Chop uses actual original XML rows, not a borrowed learned skill.
 {
  const verified=[];
  for(const name of ['cubone','marowak']){
   const w=fixture(),a=actor(w,name),row=w.sourceWildProfile(a)?.attacks.find(r=>String(r.name).toLowerCase()==='bone chop');
   if(!row||Number(row.chance??100)<=0)continue;
   const interval=Number(row.speed??row.interval)||w.data.sourceRelays.engineReference.defaultSpellIntervalMs;
   const bank=w.wildBuffBank(a,true);bank.nativeAt={};
   for(const r of w.sourceWildProfile(a).attacks){const k=BBTKCombat.norm(r.name||'');if(k!=='bonechop')bank.nativeAt[k]=Infinity;}
   w.random=()=>0;const before=w.team[0].hp;w.tickNativeWildPassives(a);assert.equal(bank.nativeAt.bonechop,interval);w.clock=interval-1;w.tickNativeWildPassives(a);assert.equal(w.team[0].hp,before);
   w.clock=interval;w.tickNativeWildPassives(a);assert(w.team[0].hp<before,'real Bone Chop Ground hit '+name);assert(w.nativeEffects.some(e=>e.id===154),'native Bone Chop FX');assert(before-w.team[0].hp<=20,'bounded defense damage');
   const after=w.team[0].hp;w.tickNativeWildPassives(a);assert.equal(w.team[0].hp,after,'one poll per interval');
   w.clock+=interval;w.actorStatuses(a).sleep={remaining:1000};w.tickNativeWildPassives(a);assert.equal(w.team[0].hp,after,'sleep guard');
   assert(!w.activeMoves().some(m=>BBTKCombat.norm(m.move)==='bonechop'));verified.push({name,interval,chance:Number(row.chance??100)});
  }
  assert(verified.length>0,'at least one real registered Bone Chop species');console.log('NATIVE_WILD_BONE_CHOP '+JSON.stringify(verified));
 }
