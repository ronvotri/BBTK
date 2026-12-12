/* Source-backed catalog, deterministic natural wildlife fixtures. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {World,key}=require('../src/core.js');
for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing','playability','source-parity'])require('../src/'+f+'.js');
const content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.resolve(__dirname,'../assets/content.json.gz.b64'),'utf8'),'base64'))),scope={};
vm.createContext(scope);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/data.js'),'utf8')+';this.D=GAME_DATA',scope);
function fixture(){
 const tiles={};for(let x=0;x<32;x++)for(let y=0;y<32;y++)tiles[key(x,y,7)]={walk:true,solid:false,safe:false,art:['0:106:0:0']};
 const D={tiles,species:JSON.parse(JSON.stringify(scope.D.species)),start:[12,12,7],spawns:[],npcs:[],images:{},itemCatalog:require('../assets/items.json'),services:require('../assets/services.json'),world:{pack:{transitions:{},loot:{},gymTeams:{}},around:async()=>{}}};
 BBTKContent.install(D,content);
 const w=new World(D);w.team[0].level=100;w.pet={x:13,y:12,z:7,dir:1};w.nextBasic=w.nextPetStep=Infinity;w.random=()=>.99;return w;
}

{
 const w=fixture(),a=w.spawnLocal('abra',100,{x:16,y:12,z:7}),g=w.spawnLocal('gastly',100,{x:17,y:13,z:7}),d=w.spawnLocal('dragonite',100,{x:17,y:14,z:7});
 assert.deepEqual(w.sourceWildProfile(a).basic,{kind:'range',interval:1940,range:6,type:'psychic'});
 assert.equal(w.sourceWildProfile(g).preferredDistance,3);
 assert.equal(w.sourceWildProfile(d).basic.interval,2160);
 const moves=w.naturalWildMoves(d);assert(moves.length>6);assert(moves.some(m=>m.move==='Sky Storm'));assert(moves.some(m=>m.move==='Dragon Claw'));assert(w.activeMoves().length<=6);
 const raw=w.sourceWildProfile(d).attacks.map(a=>a.name);assert(moves.every(m=>raw.includes(m.sourceAttack)));
 assert.strictEqual(w.sourceWildProfile(a),w.sourceWildProfile(a),'Cached XML profile identity');
 const no=w.spawnLocal('rattata',10,{x:19,y:13,z:7},{sourceName:'no such registered form'});assert.equal(w.sourceWildProfile(no),null,'No invented variant inheritance');
}
{
 const w=fixture(),a=w.spawnLocal('abra',100,{x:14,y:12,z:7});a.attackAt=Infinity;a.nextSkillAt=Infinity;w.data.tiles[key(15,12,7)].walk=false;
 const seen=[];for(let i=0;i<30;i++){const old={...a};w.tick(100);assert(w.distance(old,a)<=1);assert(w.canWalk(a.x,a.y,a.z));assert(w.distance(a,w.pet)>0);assert(w.distance(a,w.player)>0);seen.push([a.x,a.y]);}
 assert.equal(w.distance(a,w.pet),3,'Source ranged species retreats to targetdistance3 through legal obstacle route');
 const calls=w.findPathFrom.bind(w);let paths=0;w.findPathFrom=(...args)=>{paths++;return calls(...args);};for(let i=0;i<30;i++)w.tick(100);assert.equal(paths,0,'Settled ranged actor does not recompute paths each frame');
 assert(seen.some(([x,y])=>y!==12),'Blocked straight retreat was routed around');
}
{
 const w=fixture(),a=w.spawnLocal('abra',100,{x:16,y:12,z:7});a.stepAt=Infinity;a.attackAt=1;a.nextSkillAt=Infinity;w.clock=1;
 const before=w.team[0].hp;w.tick(0);assert(w.team[0].hp<before,'Ranged basic lands without melee contact');assert.equal(a.attackAt,1941);
 const after=w.team[0].hp;w.clock=1940;w.tick(0);assert.equal(w.team[0].hp,after);w.clock=1941;w.tick(0);assert(w.team[0].hp<after,'Original interval gates next hit');
 w.applyStatus(a,'sleep',1000);const asleep=w.team[0].hp;w.clock=a.attackAt;w.tick(0);assert.equal(w.team[0].hp,asleep,'Sleep blocks both ranged and melee basic');
}
{
 const w=fixture(),g=w.spawnLocal('gastly',100,{x:16,y:12,z:7});g.attackAt=g.stepAt=Infinity;g.nextSkillAt=0;
 const move=w.naturalWildMoves(g).find(m=>m.move==='Confuse Ray');assert(move);w.chooseSourceWildSkill=()=>({move,attempted:true});
 const before=w.team[0].hp;w.tick(0);assert.equal(w.team[0].hp,before,'Control-only cast never creates damage');assert(w.actorStatuses(w.pet).confusion.remaining>0);
 assert(g.wildMoveReady.confuseray>w.clock);assert(!JSON.stringify(w.save()).includes('wildMoveReady'),'Transient AI decisions are not saved');
}
{
 const w=fixture(),a=w.spawnLocal('abra',100,{x:16,y:12,z:7});a.attackAt=a.stepAt=Infinity;a.nextSkillAt=0;a.hp=10;w.random=()=>0;w.tick(0);assert(a.hp>10,'Actual XML Recover heals its wild caster');assert.equal(w.team[0].hp,100);assert(a.nextHealAt>=15000);
 const p=fixture(),peace=p.spawnLocal('abra',100,{x:15,y:12,z:7});p.tick(0);assert.equal(peace.attackAt,0);assert.equal(p.team[0].hp,100,'Peace list overrides hostile XML until provoked');
}
{
 const w=fixture(),a=w.spawnLocal('rattata',100,{x:14,y:12,z:7});a.attackAt=a.stepAt=Infinity;a.nextSkillAt=0;w.random=()=>.99;w.tick(0);assert(a.nextSkillAt>=6000,'Failed chance roll cannot retry every350ms');assert.equal(w.team[0].hp,100);
}
console.log('PASS original XML pools beyond six, cadence, ranged obstacle retreat/settling, control zero damage, healing, peaceful gate, chance schedule and transient save isolation');

{const w=fixture();for(let i=0;i<8;i++)assert(w.takeWildPathBudget());assert.equal(w.takeWildPathBudget(),false);w.clock++;assert(w.takeWildPathBudget());}

{
 const w=fixture();w.clock=100;for(let i=0;i<8;i++)assert(w.takeWildPathBudget());const a=w.spawnLocal('pidgey',10,{x:20,y:10,z:7});a.homeX=10;a.homeY=10;a.wanderAt=0;assert(w.returnWildHome(a));assert.equal(a.wanderAt,w.clock,'Budget-deferred home actor remains due next frame');w.clock+=100;assert(w.returnWildHome(a));assert(a.x<20,'Deferred actor gets a legal step before700ms');
}

{
 const w=fixture(),a=w.spawnLocal('abra',45,{x:16,y:12,z:7},{sourceName:'Abra 40-50'});assert.equal(w.sourceDefinition(a).source,'level/abra 40-50.xml');assert.equal(w.sourceWildProfile(a).source,'pokemon/psychic/abra.xml');assert.equal(w.naturalWildBasic(a).interval,1940);assert(w.naturalWildMoves(a).some(m=>m.move==='Recover'));
 const script=content.scripts['lib/bbtk function.lua'];assert(script.includes('local rlname = getPokeName(cid)'));assert(script.includes('doCreatePokemon(rlname, math.random(min, max), pos)'));assert(script.includes('doCreateMonster(poke, respawn_place)'));
 const names=content.scripts['lib/poke name.lua'];assert(names.includes('pokemon[getCreatureOutfit(cid).lookType]'));
}

// Reviewed helper/defense behavior on real registered species, not fabricated pools.
{
 const w=fixture(),sn=w.spawnLocal('snorlax',100,{x:14,y:12,z:7});sn.attackAt=sn.stepAt=Infinity;sn.nextSkillAt=Infinity;w.random=()=>0;
 const p=w.sourceWildProfile(sn);assert.equal(p.sourceMaxHp,10000);assert.equal(p.defenses.find(r=>r.name==='hp').interval,'2000');assert(p.defenses.some(r=>r.name==='snore'));
 sn.hp=20;const popupCount=w.popups.length;w.tickWildDefenses(sn);w.clock=1999;w.tickWildDefenses(sn);assert.equal(sn.hp,20);w.clock=2000;w.tickWildDefenses(sn);assert.equal(sn.hp,Math.round((20+sn.maxHp*(1/3000+1/10000))*1000)/1000,'Source passive regen normalized without rounding to a minimum full HP');
 assert.equal(w.popups.length,popupCount,'Original passive hp emits no fake +0 popup');
 sn.statuses.sleep={remaining:10000};const before=w.team[0].hp;w.clock=6000;w.tickWildDefenses(sn);assert(w.team[0].hp<before,'Sleeping Snorlax uses registered Snore defense');
 const sleepTalk=w.naturalWildMoves(sn).find(m=>m.move==='Sleep Talk');assert(w.wildMoveCondition(sn,sleepTalk));sn.statuses.freeze={remaining:5000};assert(!w.wildMoveCondition(sn,sleepTalk));delete sn.statuses.freeze;
 sn.nextSkillAt=0;const hp=w.team[0].hp;w.chooseSourceWildSkill=()=>({move:sleepTalk,attempted:true});w.tick(0);assert(w.team[0].hp<hp,'Sleep Talk damage is allowed during sleep');assert(sn.statuses.sleep.remaining>0);delete sn.statuses.sleep;assert(!w.wildMoveCondition(sn,sleepTalk),'No Sleep Talk while awake');
}
{
 const w=fixture(),g=w.spawnLocal('gastly',100,{x:14,y:12,z:7});g.attackAt=g.stepAt=Infinity;w.random=()=>0;
 const hide=w.naturalWildMoves(g).find(m=>m.move==='Invisible');assert(hide);assert(w.castWildSupport(g,hide));const hp=g.hp;w.damage(g,10);assert.equal(g.hp,hp);assert(!w.applyStatus(g,'sleep',1000));assert(w.sourceActorInvisible(g));w.clock=2900;assert(!w.sourceActorInvisible(g));w.damage(g,10);assert(g.hp<hp);
 g.alive=false;assert.equal(w.wildBuffValue(g,'invisible'),0);g.alive=true;g.respawn=60000;assert.equal(w.wildBuffValue(g,'invisible'),0,'Respawn invalidates old actor bank');
}
{
 const w=fixture(),shell=w.spawnLocal('omanyte',100,{x:14,y:12,z:7});w.random=()=>0;const protect=w.naturalWildMoves(shell).find(m=>m.move==='Protect');assert(w.castWildSupport(shell,protect));const hp=shell.hp;w.damage(shell,10);assert.equal(hp-shell.hp,5,'Protect reduces actual incoming damage');w.castWildSupport(shell,protect);assert.equal(w.wildBuffBank(shell).values.protect.until,12000);w.castWildSupport(shell,protect);assert.equal(w.wildBuffBank(shell).values.protect.until,15000,'Original protect duration caps at15 seconds');
 w.clock=15000;const before=shell.hp;w.damage(shell,10);assert.equal(before-shell.hp,Math.round(10*(1+w.passiveStats().damage)),'Expired defense cannot remain active');
 const playerHp=w.team[0].hp,reflector=w.spawnLocal('kadabra',100,{x:15,y:12,z:7}),reflect=w.naturalWildMoves(reflector).find(m=>m.move==='Reflect');assert(w.castWildSupport(reflector,reflect));w.damage(reflector,10);assert(w.team[0].hp<playerHp,'Bounded reflection uses actual wild defender');assert(playerHp-w.team[0].hp<=8);
 const save=JSON.stringify(w.save());assert(!save.includes('defenseAt'));assert(!save.includes('visuals'));assert(!save.includes('wildBuff'));
}
{
 const w=fixture(),c=w.spawnLocal('chansey',100,{x:15,y:12,z:7}),ally=w.spawnLocal('rattata',100,{x:16,y:12,z:7}),other=w.spawnLocal('rattata',100,{x:15,y:13,z:7},{gym:true});w.random=()=>0;const protection=w.naturalWildMoves(c).find(m=>m.move==='Protection'),emergency=w.naturalWildMoves(c).find(m=>m.move==='Emergency Call');assert(protection&&emergency);w.castWildSupport(c,protection);assert(w.wildBuffValue(ally,'defense')>0);assert.equal(w.wildBuffValue(other,'defense'),0);assert.equal(w.sourceBuffValue('defense'),0,'Enemy support never buffs owned Pokemon');ally.statuses={freeze:{remaining:5000},silence:{remaining:5000}};w.castWildSupport(c,emergency);assert.deepEqual(ally.statuses,{});
 const heal=w.naturalWildMoves(c).find(m=>m.move==='Healarea');ally.hp=10;assert.equal(w.chooseWildHealing(c,w.naturalWildMoves(c)).move,'Healarea','Full-health healer can choose source ally-area healing');c.hp=10;w.sourceHeal(heal,c);assert(ally.hp>10&&c.hp>10);assert.equal(w.team[0].hp,100);
 const g=w.spawnLocal('gastly',100,{x:14,y:13,z:7}),accuracy=w.naturalWildMoves(g).find(m=>m.move==='Dark Accurate');w.team[0].key='rattata';assert.equal(w.incomingDamage(10,true,'ghost',g),0);w.castWildSupport(g,accuracy);assert(w.incomingDamage(10,true,'ghost',g)>0);w.clock=5000;assert.equal(w.incomingDamage(10,true,'ghost',g),0);
}
{
 const w=fixture(),g=w.spawnLocal('gastly',100,{x:14,y:12,z:7}),hide=w.naturalWildMoves(g).find(m=>m.move==='Invisible');w.random=()=>.99;assert(!w.castWildSupport(g,hide));assert.equal(w.wildBuffValue(g,'invisible'),0,'Source internal helper chance is separate from XML chance');
 const f=w.spawnLocal('clefable',100,{x:14,y:13,z:7}),focus=w.naturalWildMoves(f).find(m=>m.move==='Focus');w.random=()=>0;w.castWildSupport(f,focus);const fake={...w.naturalWildMoves(g)[0],move:'Recover',originalRule:content.moves.recover};f.hp=10;w.sourceHeal(fake,f);assert.equal(w.wildBuffValue(f,'focus'),0,'Healing consumes the caster own focus bank');
}
console.log('PASS source HP/Snore/Sleep Talk gates, Hide, actor-local defense/expiry/respawn, ally scope, healing, immunity break, helper chance and save isolation');

{
 const w=fixture(),a=w.spawnLocal('charmander',100,{x:14,y:12,z:7}),rage=w.naturalWildMoves(a).find(m=>m.move==='Rage');w.random=()=>0;assert(w.castWildSupport(a,rage));assert(w.incomingDamage(10,false,'normal',a)>=w.incomingDamage(10,false,'normal'));assert(w.incomingDamage(100,false,'normal',a)<=20,'Attack buff is applied before a single bounded multi-hit budget is split');
 const g=w.spawnLocal('gastly',1,{x:15,y:12,z:7}),hide=w.naturalWildMoves(g).find(m=>m.move==='Invisible');w.random=()=>.1;assert(!w.wildHelperRoll(g,hide),'Original integer roll11 fails threshold10.675');w.random=()=>.09;assert(w.wildHelperRoll(g,hide),'Original integer roll10 succeeds');
 const bee=w.spawnLocal('beedrill',100,{x:16,y:12,z:7}),agility=w.naturalWildMoves(bee).find(m=>m.move==='Agility');w.random=()=>0;assert(w.castWildSupport(bee,agility));assert(w.stepActor(bee,[[17,12]]));assert(bee.stepDuration<420,'Wild speed helper affects actual traversal');
}

{
 const w=fixture(),sn=w.spawnLocal('snorlax',87,{x:14,y:12,z:7},{sourceName:'Snorlax 85-90'});w.random=()=>0;const profile=w.sourceWildProfile(sn);assert.equal(w.sourceDefinition(sn).source,'level/snorlax 85-90.xml');assert.equal(profile.sourceMaxHp,10000);assert.equal(w.sourceWildMaximumHealth(sn),87*160*2,'Recreated map actor uses original doCreatePokemon max-health formula');sn.hp=20;w.tickWildDefenses(sn);w.clock=2000;w.tickWildDefenses(sn);assert.equal(sn.hp,Math.round((20+sn.maxHp*(1/3000+1/(87*160*2)))*1000)/1000);
}

/* Actual registered wild pool. Deterministic fault injection only at the
 * launch boundary: prove rejection does not burn a named skill cooldown or
 * replace an already valid sequence. Ordinary XML/helper RNG is untouched. */
{
 const w=fixture();let actor,move;
 for(const species of w.data.species){
  const candidate=w.spawnLocal(species.key,100,{x:14,y:12,z:7});
  if(!candidate)continue;
  const found=w.naturalWildMoves(candidate)?.find(m=>m.kind==='damage'&&!!BBTKBalance.sourceSpec(m)?.sequence&&m.sourceChance>0&&m.lvl<=100&&w.combatMoveRange(m)>=1&&w.sourceCastPosition(m,candidate,w.pet));
  if(found){actor=candidate;move=found;break;}w.wild=[];
 }
 assert(actor&&move,'Expected registered sequence in actual XML pool');
 w.random=()=>0;actor.attackAt=actor.stepAt=Infinity;actor.nextSkillAt=0;actor.nextHealAt=Infinity;w.clock=100;
 const norm=move.move.toLowerCase().replace(/[^a-z0-9]/g,'');
 w.chooseSourceWildSkill=()=>({move,attempted:true});
 const realStart=w.startTimedMove,realValid=w.targetSequenceValid;
 // Use the real plan/queue implementation; force one validation rejection
 // only for the newly planned context, never the preexisting valid one.
 const active={move,caster:actor,primary:w.pet,companion:false,pet:w.pet,member:w.team[w.active],form:w.form().key,origin:{x:actor.x,y:actor.y,z:7},gym:w.gymBattle,arena:false,sequence:true,range:6,pulses:[{kind:'hit',delay:5000,weight:1}],born:w.clock,next:0,hit:new Set()};
 assert(w.timedMoveValid(active),'real previous context');
 w._timedMoves=[active];
 const prior=actor.wildMoveReady?.[norm];let effects=0,launches=0;
 const shot=w.nativeProjectile;w.nativeProjectile=()=>{effects++;return true;};
 w.targetSequenceValid=e=>e===active?realValid.call(w,e):false;
 w.startTimedMove=function(...args){launches++;return realStart.apply(this,args);};
 w.tick(0);
 assert.equal(launches,1,'one rejected scheduler attempt');
 assert.strictEqual(w._timedMoves[0],active,'rejected launch preserves previous valid sequence');
 assert.equal(effects,0,'rejected launch emits no queued projectile');
 assert.equal(actor.wildMoveReady?.[norm],prior,'no named cooldown spent');
 assert.equal(actor.nextSkillAt,450,'existing 350ms retry');
 w.clock=449;w.tick(0);assert.equal(launches,1,'no early retry');
 w.targetSequenceValid=realValid;w.nativeProjectile=shot;w.clock=450;
 w.tick(0);assert.equal(launches,2,'accepted retry');
 assert(actor.wildMoveReady[norm]>=w.clock+15000,'successful launch commits original named cooldown');
 assert(actor.nextSkillAt>=w.clock+6000,'successful global cadence');
 assert(!w._timedMoves.includes(active),'accepted replacement retires previous sequence');
 assert(!JSON.stringify(w.save()).includes('wildMoveReady'),'no new persisted field');
 console.log('PASS source wild launch transaction '+JSON.stringify({species:actor.name,move:move.move,sourceAttack:move.sourceAttack,rejectedRetryMs:350,committedCooldown:actor.wildMoveReady[norm]-w.clock}));
}

// Independent original table and XML oracle, then actual spawn and combat behavior.
{
 const source=content.scripts['creaturescripts/scripts/mspawn.lua'],body=source.match(/local\s+peace\s*=\s*\{([^}]+)\}/)?.[1];assert(body,'Original peace table must exist');
 const exact=new Set(body.split(',').map(x=>x.trim()).filter(x=>x.length>=2&&["'",'"'].includes(x[0])&&x.at(-1)===x[0]).map(x=>x.slice(1,-1).trim().toLowerCase()).filter(x=>/^[a-z0-9][a-z0-9 .'-]*$/.test(x)));
 assert(exact.has("farfetch'd")&&exact.has('doduo'),'apostrophe and names following it must survive');
 assert.deepEqual(new Set(BBTKContent.sourcePeaceNames(source)),exact);
 const w=fixture(),rows=[];
 for(const s of Object.values(w.catalog)){
  w.wild=[];const actor=w.spawnLocal(s.key,10,{x:20,y:20,z:7});assert(actor);
  const d=w.sourceDefinition(actor),identity=d?.name?.trim().toLowerCase()||s.key;
  const expected=exact.has(identity)||exact.has(s.key)||(s.key==="farfetch'd"&&exact.has('farfetch'))||String(d?.flags?.hostile)==='0';
  assert.equal(actor.peaceful,expected,'Original disposition '+s.key);
  const profile=w.sourceWildProfile(actor);rows.push({name:s.key,peaceful:actor.peaceful,source:profile?.source||null,preferredDistance:profile?.preferredDistance??null,basic:profile?.basic??null,disposition:BBTKContent.sourceWildDisposition(w.data,s.key)});
 }
 fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/build29-wild-disposition.json',JSON.stringify({source:'creaturescripts/scripts/mspawn.lua',peace:[...exact],rows,referenceView:11,offlineTrainerLeash:14,offlineHomeLeash:10,nativeBinaryVerified:false},null,2));
 console.log('BUILD32_WILD_DISPOSITION '+JSON.stringify({species:rows.length,peaceful:rows.filter(r=>r.peaceful).map(r=>r.name),aggressive:rows.filter(r=>!r.peaceful).length,preferredDistances:[...new Set(rows.map(r=>r.preferredDistance))],sourceBasicRanges:[...new Set(rows.map(r=>r.basic?.range??null))],referenceView:11}));
}
{
 const w=fixture();w.clock=1000;w.random=()=>.99;
 const peaceful=w.spawnLocal('doduo',10,{x:17,y:12,z:7}),hostile=w.spawnLocal('rattata',10,{x:23,y:12,z:7}),outside=w.spawnLocal('rattata',10,{x:25,y:12,z:7}),otherFloor={...hostile,id:9999,z:6,attackAt:1000};
 w.wild.push(otherFloor);
 for(const a of w.wild){a.stepAt=Infinity;a.wanderAt=Infinity;a.nextSkillAt=Infinity;}
 assert(peaceful.peaceful&&!hostile.peaceful);w.tick(0);
 assert.equal(peaceful.attackAt,0,'Peaceful waits for provocation');assert(hostile.attackAt>0,'Hostile sees target ten tiles away');assert.equal(outside.attackAt,0,'Outside eleven-tile view');assert.equal(otherFloor.attackAt,0,'No other-floor chase');
 w.damage(peaceful,1);assert(peaceful.attackAt>0,'Peaceful retaliates after damage');
 w.player.x=2;w.pet.x=3;w.tick(0);assert.equal(hostile.attackAt,0,'Lost target leaves pursuit');
 console.log('PASS source-reference wildlife view11, disposition, retaliation, floor and leash');
}

 
// A widened detection radius must not let missing XML bypass the natural
// wildlife path budget, including on the real World.tick path.
{
 const w=fixture();w.clock=1000;const actors=[];
 for(let i=0;i<12;i++){
  const a=w.spawnLocal('rattata',10,{x:18+i%6,y:10+Math.floor(i/6),z:7},i%2?{sourceName:'unregistered test form'}:{});
  assert(a);assert.equal(!!w.sourceWildProfile(a),i%2===0);
  a.attackAt=Infinity;a.nextSkillAt=Infinity;a.wanderAt=Infinity;a.stepAt=0;actors.push(a);
 }
 const original=w.findPathFrom.bind(w),calls=[];
 w.findPathFrom=(actor,...args)=>{if(actors.includes(actor)){calls.push(actor.id);return [];}return original(actor,...args);};
 w.tick(0);assert.equal(calls.length,8,'Shared natural path budget including missing XML');
 assert.equal(new Set(calls).size,8);w.tick(1);
 assert.equal(calls.length,12,'Deferred wildlife receives next-tick path slots');assert.equal(new Set(calls).size,12);
 console.log('PASS dense natural wildlife shared path budget, registered and fallback actors');
}
{
 const w=fixture(),a=w.spawnLocal('rattata',10,{x:18,y:12,z:7},{sourceName:'unregistered test form'});
 w.clock=1000;a.attackAt=Infinity;a.nextSkillAt=Infinity;
 const forbidden=key(17,12,7);w.data.world.pack.transitions[forbidden]=[17,12,6];
 w.findPathFrom=()=>[[17,12]];
 assert(w.approachNaturalWild(a,w.pet));assert.equal(a.x,18,'Fallback cannot enter floor transition');
 delete w.data.world.pack.transitions[forbidden];w.data.tiles[forbidden].safe=true;w.clock=1400;
 assert(w.approachNaturalWild(a,w.pet));assert.equal(a.x,18,'Fallback cannot enter protected tile');
 w.data.tiles[forbidden].safe=false;w.clock=1800;
 assert(w.approachNaturalWild(a,w.pet));assert.equal(a.x,17,'Fallback can take ordinary legal step');
 console.log('PASS missing XML fallback keeps transition and safe-tile guards');
}
