/* Internal QA on the exact installed game catalog. No synthetic moves,
 * no save writes, no production LAN UI and no physical-network claim. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const page=await b.newPage({viewport:{width:844,height:390}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
  await page.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
  for(const n of ['lan-session','lan-battle-contract','lan-battle-session','lan-duel-movement','lan-duel-session','lan-live-session','lan-direct-combat','lan-combat-session','offline-trainer'])await page.addScriptTag({content:fs.readFileSync('src/'+n+'.js','utf8')});
  const report=await page.evaluate(async()=>{
   paused=true;world.tick=()=>{};
   const check=(ok,n)=>{if(!ok)throw Error(n);},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),clone=structuredClone;
   const catalog=world.catalog,profile=BBTKCombat.profile,sourceOwnedPassives=D.sourceOwnedPassives,pokemonSizes=D.pokemonSizes;
   check(sourceOwnedPassives?.schema===1&&pokemonSizes?.species,'Actual installed source assets required');
   const metronomeMatrices=BBTKContent.compileSourceVisuals(D.content).matrices;
   const api=BBTKLANDirectCombat,{CombatSession}=BBTKLANV5,rules='a'.repeat(64),room='b'.repeat(32);
   const arena={rows:['.......','.......','.......','.......','.......','.......','.......'],host:{x:2,y:3},guest:{x:3,y:3}};
   const contract=BBTKLANBattle.createContract({catalog,profile,rules}),ownedBefore=JSON.stringify(world.save()),sentinel='lan-real-roster-audit';localStorage.setItem(sentinel,'unchanged');
   const species=Object.values(catalog).filter(s=>Number.isInteger(s.id)&&s.id>=1&&s.id<=151&&(!s.dexBase||s.dexBase===s.key)&&!s.shiny&&!/^shiny[ _-]/i.test(s.key));
   check(new Set(species.map(s=>s.id)).size===151,'All 151 actual base Kanto species required');
   const entries=Object.values(catalog).filter(s=>species.some(base=>base.key===s.key||base.key===s.dexBase));
   const kit=s=>api.describeCombatKit(s,{profile,sourceOwnedPassives,level:255});
   const rows=entries.map(s=>({id:s.id,...kit(s),shiny:!!s.shiny||/^shiny[ _-]/i.test(s.key)}));
   const baseRows=rows.filter(r=>species.some(s=>s.key===r.key));
   const counts={baseSpecies:baseRows.length,variants:rows.length-baseRows.length,active:0,supportedActive:0,passive:0,supportedPassive:0,withoutActive:[],moves:{}};
   for(const r of rows){
    const p=profile(catalog[r.key]);check(same(r.active.map(m=>m.index),p.active.map(m=>m.index))&&same(r.passive.map(m=>m.index),p.passive.map(m=>m.index)),'Canonical installed slots '+r.key);
    const low=api.describeCombatKit(catalog[r.key],{profile,sourceOwnedPassives,level:1});
    check(low.active.every((m,i)=>m.supported===r.active[i].supported&&m.usable===(m.supported&&m.level<=1)),'Level gate '+r.key);
    if(!baseRows.includes(r))continue;
    if(!r.active.some(m=>m.supported))counts.withoutActive.push(r.key);
    for(const m of r.active){counts.active++;if(m.supported)counts.supportedActive++;const key=m.name,record=counts.moves[key]??={supported:0,unsupported:0};record[m.supported?'supported':'unsupported']++;}
    for(const m of r.passive){counts.passive++;if(m.supported)counts.supportedPassive++;}
   }
   check(counts.supportedActive===counts.active,'All base Kanto active slots supported, including Ditto');
   const kantoRows=rows.filter(r=>baseRows.includes(r)||r.shiny),complete=kantoRows.flatMap(r=>[...r.active,...r.passive]);
   check(complete.length===2530&&complete.every(m=>m.supported),'Full normal/Shiny installed skill coverage '+complete.filter(m=>m.supported).length+'/'+complete.length);
   const waveNames=new Set(["thunderbolt","magicalleaf","iciclespear","swift","rockslide","razorleaf","bubblebeam","shadowpunch","doubleslap","triplepunch","furyswipes","shadowclaw","thunderpunch","psypulse","psychiccut","meteormash"]),sequenceWave=baseRows.flatMap(r=>r.active.filter(m=>m.supported&&waveNames.has(BBTKCombat.norm(m.name))).map(m=>({key:r.key,name:m.name,slot:m.slot})));check(sequenceWave.length>0,'Installed sequence wave must cover real slots');
   const member=(key,level=100)=>({key,level,boost:0,sizeScale:1,gender:'none',shinyPower:rows.find(r=>r.key===key)?.shiny?20:0});
   // The built World prototype contains the Ditto adapter, unlike the
   // earlier lightweight fixtures. Compare real installed formulas in
   // explicitly untransformed contexts, including both Ditto variants.
   const W=BBTKCore.World.prototype;
   check(typeof W.dittoCopyInfo==='function'&&typeof W.dittoCombatStat==='function','Installed Ditto adapter required');
   const shinyDitto=rows.find(r=>r.shiny&&catalog[r.key].dexBase==='ditto'),shinyPikachu=rows.find(r=>r.shiny&&catalog[r.key].dexBase==='pikachu');
   check(shinyDitto&&shinyPikachu,'Actual Ditto and Pikachu Shiny forms required');
   const sourceMove=profile(catalog.pikachu).active.find(m=>api.reviewed(m));
   check(sourceMove,'Reviewed installed Pikachu direct skill required');
   const traits={bonus_atk:25,bonus_def:15,bonus_hp:35,bonus_cd:10,restype:'none',respoint:0};
   const models=[{...member('pikachu'),sourceTraits:traits},{...member(shinyPikachu.key),shinyPower:30},{...member('ditto'),sourceTraits:traits},{...member(shinyDitto.key),shinyPower:30}];
   const raw=m=>Object.assign(Object.create(W),{team:[m],active:0,form:()=>catalog[m.key],catalog,data:{},pet:{},wild:[],transform:null,summoned:false,shinyPower:x=>x.shinyPower||0,sourceBuffValue:()=>0,actorStatuses:()=>({})});
   const traitAudit=[],statusAudit=[];
   check(typeof W.wildBuffValue==='function'&&typeof W.wildBuffBank==='function','Installed wild-status wrapper required');
   for(const model of models){
    const context=raw(model);
    check(context.dittoCopyInfo()===null,'Original form only '+model.key);
    const cd=api.cooldown(model,catalog[model.key],catalog,sourceMove),expected=Math.ceil(context.sourceCooldownMs(sourceMove.cd,model));
    check(cd===expected,'Installed cooldown parity '+model.key);
    const attacker=models[0],base=raw(attacker).balancedMoveAmount(sourceMove,{name:model.key},true);
    const reduction=(1+context.sourceTraitValue('bonus_def',model)/100)*(1+context.sourceTraitValue('bonus_hp',model)/100)*(1+model.boost*.002)*model.sizeScale;
    const damage=api.directAmount(attacker,model,catalog,sourceMove);
    check(Number.isFinite(damage)&&damage===Math.round(base/reduction*1000)/1000,'Installed original-form damage parity '+model.key);
    if((catalog[model.key].dexBase||model.key)==='ditto')check(cd===sourceMove.cd*1000,'Ditto cooldown must retain installed special rule');
    traitAudit.push({key:model.key,cooldown:cd,damage,originalForm:true});
   }
   async function lock(h,g){const host=contract.project('Chủ phòng',h),guest=contract.project('Khách',g),plan=await contract.propose(room,host,guest);return {host,guest,plan,match:await contract.lock(room,host,guest,{host:plan.digest,guest:plan.digest})};}
   const submit=(s,role,type,args)=>{const f=s.snapshot(),v={digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args};check(s.submit(role,v)==='queued','Intent rejected '+type);};
   const frostAudit=[];
   for(const species of Object.values(catalog).filter(s=>(s.dexBase||s.key)==='jynx')){
    const frost=profile(species).passive.find(m=>BBTKCombat.norm(m.move)==='frostbreath');
    check(frost,'Frost Breath passive '+species.key);
    const entry=api.reviewedPassivePlan(species,[frost],sourceOwnedPassives)[0];
    check(entry?.rule.ownerBalance&&entry.rule.chance===15&&entry.rule.innerChance===100&&entry.rule.interval===2000&&entry.move.cd===12&&entry.move.type==='ice'&&entry.effect.helper?.ms===7000&&entry.effect.helper.chance===.2,'Frost contract '+species.key);
    // Actual installed map is not a test arena. Use the existing isolated
    // arena kernel with the real installed roster, not a fabricated move.
    const {match}=await lock([member(species.key)],[member('rattata')]);
    const isolated=s=>s.key===species.key?{active:[],passive:[frost],reserve:[]}:s.key==='rattata'?{active:[],passive:[],reserve:[]}:profile(s);
    const replay={...match,host:{...match.host,team:match.host.team.map(m=>({...m,activeMoves:[],passiveMoves:[frost.index]}))},guest:{...match.guest,team:match.guest.team.map(m=>({...m,activeMoves:[],passiveMoves:[]}))}};
    let digest;for(let n=0;n<1000;n++){const d=n.toString(16).padStart(64,'0');if(api.passiveRoll(d,replay.host.team[0].id,frost.index,2050,0)<=15){digest=d;break;}}
    check(digest,'find deterministic permitted proc');
    const make=()=>api.createSkillDuel({match:{...replay,digest},arena,catalog,profile:isolated,pokemonSizes,sourceOwnedPassives}),e=make(),peer=make();
    let proc;for(let i=0;i<41;i++){const events=e.advance();check(same(events,peer.advance())&&same(e.snapshot(),peer.snapshot()),'Frost deterministic LAN replay');if(i<40)check(!events.some(r=>r.type==='passive'),'No early proc');proc=events.find(r=>r.type==='passive')||proc;}
    check(proc?.accepted&&proc.damage>0&&e.snapshot().guest.hp<100,'Actual Frost damage '+species.key+' '+JSON.stringify(proc));
    const cd=api.cooldown(replay.host.team[0],species,catalog,entry.move);
    check(e.snapshot().host.team[0].recharge[frost.index]===2050+cd,'Frost cooldown '+species.key);
    for(let i=0;i<40;i++)check(!e.advance().some(r=>r.type==='passive'),'Frost must not reroll during recharge');
    e.close();peer.close();frostAudit.push({species:species.key,damage:proc.damage,cooldown:cd,deterministic:true});
   }
   check(frostAudit.length===2,'Jynx and Shiny Jynx exercised');
   console.log('PASS FROST_BREATH_OWNER '+JSON.stringify(frostAudit));
   // Test every real supported and unsupported active slot on base species
   // in isolation. The engine, not a fabricated move list, decides damage.
   let accepted=0,unsupported=0,geometry=0;
   for(const r of baseRows){
    const {match}=await lock([member(r.key,255)],[member('snorlax',255)]);
    for(const m of r.active){
     const cloneSkill=BBTKCombat.norm(m.name)==='teamslice'&&m.supported;
     // This actual source skill has a legitimate state prerequisite.
     // Force only the fixture poll; do not change installed data or skip
     // the real cast. All other slots retain their existing audit context.
     const pin=cloneSkill&&sourceOwnedPassives.rules[r.key]?.shredderteam;
     if(cloneSkill)check(pin?.variant==='nativeShredder','Installed Shredder registration');
     const rulesForCast=cloneSkill?{schema:1,rules:{[r.key]:{shredderteam:{...pin,chance:100,innerChance:100,interval:2000}}}}:sourceOwnedPassives;
     const s=api.createSkillDuel({match,arena,catalog,pokemonSizes,profile,sourceOwnedPassives:rulesForCast,metronomeMatrices});
     try{
      if(cloneSkill){
       for(let n=0;n<41;n++)s.advance();
       check(s.snapshot().clones?.filter(c=>c.owner===s.snapshot().host.member&&c.hp>0).length===2,'Team Slice actual source summons');
       while(s.snapshot().clockMs<s.snapshot().host.castAt)s.advance();
      }
      submit(s,'host','cast',{slot:m.slot});const result=s.advance().find(x=>x.role==='host'&&x.type==='cast'),f=s.snapshot();
      check(result,'Missing cast result '+r.key+'/'+m.name);
      if(!m.supported){check(!result.accepted&&result.reason==='unsupported-skill'&&Object.keys(f.host.team[0].recharge).length===0&&f.guest.hp===100,'Unsupported slot mutated combat '+r.key+'/'+m.name);unsupported++;}
      else if(result.accepted){
       check((result.transform?f.host.transformRecharge:f.host.team[0].recharge)[m.index]>f.clockMs,'Source cooldown missing '+r.key+'/'+m.name);accepted++;
       // Cross-check real installed single/area status applications against
       // the full production World prototype on a detached owned actor,
       // with no wild registry. This includes the encounters.js wrapper.
       const move=profile(catalog[r.key]).active[m.slot],single=api.statusSpec(move),extra=api.extraEffect(move),status=single||((extra?.kind==='area-status')?extra.status:null);
       if(status){
        const owner=match.guest.team[0],states={},actor={statusImmuneUntil:0},reference=raw(owner);
        Object.assign(reference,{pet:actor,clock:f.clockMs,actorStatuses:()=>states});
        const expected=W.applyStatus.call(reference,actor,status.kind,status.ms);
        check(expected===!!f.guest.team[0].statuses[status.kind],'Actual installed status parity '+r.key+'/'+m.name);
        if(expected){
         check(f.guest.team[0].statuses[status.kind].until===f.clockMs+states[status.kind].remaining&&f.guest.team[0].immuneUntil===actor.statusImmuneUntil,'Status duration/immunity parity '+r.key+'/'+m.name);
         check(reference.wildBuffValue(actor,'invisible')===0,'Owned actor must not borrow wild buff');
        }
        statusAudit.push({key:r.key,move:m.name,status:status.kind,accepted:expected});
       }
      }
      else {check(['out-of-range','outside-area','line-of-sight'].includes(result.reason),'Reviewed installed skill failed '+r.key+'/'+m.name+': '+result.reason);geometry++;}
     }finally{s.close();}
    }
   }
   check(accepted>0&&unsupported===counts.active-counts.supportedActive&&accepted+geometry===counts.supportedActive,'Complete active slot audit');
   check(statusAudit.length>0&&statusAudit.some(r=>r.accepted),'Real installed status applications audited');
   // Test actual normal and Shiny Ditto, including a Shiny target that
   // must resolve to the canonical normal Pikachu plan. No fixture moves.
   const copyAudit=[];
   for(const [key,percent]of [['ditto',70],[shinyDitto.key,100]]){
    const {match:locked}=await lock([{...member(key),shinyPower:percent-70},member('rattata')],[{...member(shinyPikachu.key),shinyPower:30}]);
    const beforeCopy=JSON.stringify(locked),make=()=>api.createSkillDuel({match:locked,arena,catalog,pokemonSizes,profile,sourceOwnedPassives:{schema:1,rules:{}},metronomeMatrices}),duel=make(),peer=make();
    const step=()=>{const events=duel.advance();check(same(events,peer.advance())&&same(duel.snapshot(),peer.snapshot()),'Actual Ditto replay');return events;};
    const both=(type,params)=>{submit(duel,'host',type,params);submit(peer,'host',type,params);};
    try{
     both('cast',{slot:0});const transformed=step().find(r=>r.type==='cast'),f=duel.snapshot();
     check(transformed?.accepted&&transformed.transform?.key==='pikachu'&&transformed.transform.percent===percent,'Actual canonical Transform '+key);
     check(f.host.key==='pikachu'&&f.host.baseKey===key&&f.host.member==='host:0'&&f.host.hp===100&&f.host.transformRecharge[0]===12050,'Identity, HP and real Ditto cooldown '+key);
     const copied=profile(catalog.pikachu).active.findIndex(m=>m.index===sourceMove.index);
     check(copied>=0,'Actual copied active slot');
     while(duel.snapshot().clockMs<500)step();both('cast',{slot:copied});const hit=step().find(r=>r.type==='cast');
     const expected=api.directAmount(locked.host.team[0],locked.guest.team[0],catalog,sourceMove,{attackerForm:{key:'pikachu',percent}});
     check(hit?.accepted&&hit.damage===expected&&hit.damage>0,'Actual copied skill '+key);
     if(percent===100){const normal={...locked.host.team[0],key:'pikachu',shinyPower:0,sourceTraits:null};check(expected===api.directAmount(normal,locked.guest.team[0],catalog,sourceMove),'Full Shiny Ditto equals unboosted canonical form');}
     both('switch',{slot:1});check(step().some(r=>r.type==='switch'&&r.accepted)&&!duel.snapshot().host.form,'Switch clears temporary form');
     check(JSON.stringify(locked)===beforeCopy,'Copy never mutates locked roster');
     copyAudit.push({key,percent,target:shinyPikachu.key,form:'pikachu',damage:hit.damage,replay:true});
    }finally{duel.close();peer.close();}
   }
   // Pick actual usable source species with the largest reviewed kits. Mix
   // real shiny variants where present. The battle is isolated from World.
   const rank=r=>r.active.filter(m=>m.supported).length*10+r.passive.filter(m=>m.supported).length;
   const ordered=baseRows.filter(r=>r.active.some(m=>m.supported)).sort((x,y)=>rank(y)-rank(x)||x.id-y.id);
   check(ordered.length>=6,'Need six actual playable fixture members');
   const h=ordered.slice(0,6).map(r=>member(r.key)),g=ordered.slice(0,6).map((r,i)=>{const alt=rows.find(v=>v.shiny&&catalog[v.key].dexBase===r.key);return member(i%2===0&&alt?alt.key:r.key);});
   const {host,guest,plan,match}=await lock(h,g),matchBefore=JSON.stringify(match),events={host:[],guest:[]},queue=[],sizes={},max={bytes:0,type:null,tick:0},packets={count:0,frames:0},limits=BBTKLAN.MAX_PACKET,actual={switches:0,casts:0,passives:0},rejectedCasts={};
   // Drive both peers with the actual shared legal-intent policy.
   const aiFor=Object.fromEntries(['host','guest'].map(role=>[role,BBTKOfflineTrainer.create({catalog,profile,arena,pokemonSizes,team:match[role].team,kit:match[role].team.map(m=>api.describeCombatKit(catalog[m.key],{profile,sourceOwnedPassives,level:m.level}))})]));
   class Peer{constructor(){this.connectionState='new';}close(){this.connectionState='closed';}}
   const sessions={};
   function make(role){
    const s=new CombatSession({rules,catalog,profile,sourceOwnedPassives,pokemonSizes,metronomeMatrices,local:role==='host'?host:guest,arena,Peer,stallMs:500,onEvent:e=>{if(e.type==='movement-frame'){if(role==='host')for(const r of e.results||[]){if(r.accepted){if(r.type==='switch')actual.switches++;if(r.type==='cast')actual.casts++;if(r.type==='passive')actual.passives++;}else if(r.type==='cast')rejectedCasts[r.reason]=(rejectedCasts[r.reason]||0)+1;}return;}events[role].push(e.type+(e.reason?':'+e.reason:''));}});
    s.role=role;s.room=room;s.state='locked';s.plan=plan;s.match=match;
    let now=0,id=0;const jobs=new Map();
    s.clockNow=()=>now;s.timer=(fn,ms)=>{const k=++id;jobs.set(k,{at:now+ms,fn});s.timers.add(k);return k;};s.clearTimer=k=>{jobs.delete(k);s.timers.delete(k);};
    s.jump=ms=>{now+=ms;for(const [k,j]of [...jobs])if(j.at<=now&&s.timers.has(k)){s.clearTimer(k);j.fn();}};
    return s;
   }
   sessions.host=make('host');sessions.guest=make('guest');const H=sessions.host,G=sessions.guest;
   for(const [s,target]of [[H,G],[G,H]])s.channel={readyState:'open',bufferedAmount:0,send(raw){
    const packet=JSON.parse(raw),bytes=new TextEncoder().encode(raw).length;
    check(bytes<=limits,'Packet overflow '+packet.type);packets.count++;if(packet.type==='movement-frame')packets.frames++;
    sizes[packet.type]=Math.max(sizes[packet.type]||0,bytes);if(bytes>max.bytes)Object.assign(max,{bytes,type:packet.type,tick:packet.payload.frame?.tick??null});queue.push([target,raw]);
   },close(){this.readyState='closed';}};
   const flush=()=>{while(queue.length){const [s,raw]=queue.shift();s.receive(raw);}};
   const jump=()=>{H.jump(50);G.jump(50);flush();check(!H.closed&&!G.closed,'Six-member sessions unexpectedly closed: '+JSON.stringify(events));check(same(H.view(),G.view()),'Frame parity');};
   try{
    await H.activateMovement();flush();await G.activateMovement();flush();
    check(H.movementState==='active'&&G.movementState==='active','Full actual roster setup');
    check(H.view().host.team.length===6&&H.view().guest.team.length===6,'Actual 6v6 frame');
    let switches=0,castRequests=0;const used={host:new Set([0]),guest:new Set([0])};
    // Exercise every member with time for actual source passive polls and
    // real cooldowns. Rotate often enough that all six can enter combat.
    for(let i=0;i<1800&&H.movementState==='active';i++){
     const f=H.view();
     for(const role of ['host','guest']){
      const s=sessions[role],side=f[role],other=f[role==='host'?'guest':'host'],busy=role==='host'?!!s.commands.host:!!s.outstanding;
      if(busy)continue;
      if((i%60===0&&i>0||side.hp<=0)&&f.clockMs>=side.swapAt){
       const next=Array.from({length:6},(_,j)=>(side.slot+j+1)%6).find(j=>j!==side.slot&&side.team[j].hp>0);
       if(next!==undefined&&s.switchMember(next)){switches++;continue;}
      }
      // First 15 simulated seconds rotate all members through the
      // field before damage can knock anyone out. Then stress actual skills.
      if(i<=300||side.hp<=0||other.hp<=0||i%10!==5)continue;
      const view=role==='guest'?f:{...f,host:f.guest,guest:f.host},intent=aiFor[role].choose(view);
      if(intent?.type==='cast'){if(s.cast(intent.slot))castRequests++;}
      else if(intent?.type==='move')s.move(intent.dx,intent.dy);
     }
     flush();jump();for(const role of ['host','guest'])used[role].add(H.view()[role].slot);
    }
    const final=H.view();check(final&&packets.frames>=100&&actual.switches>=10&&actual.casts>0,'Exercise actual accepted 6v6 transport paths: '+JSON.stringify({actual,castRequests,rejectedCasts,host:host.team.map(m=>m.key),guest:guest.team.map(m=>m.key),frame:{clockMs:final?.clockMs,host:final?.host,guest:final?.guest}}));
    check(!rejectedCasts['unsupported-skill'],'Locally reviewed skills must survive session cloning '+JSON.stringify(rejectedCasts));
    check(used.host.size===6&&used.guest.size===6,'All twelve roster slots must enter combat');
    check(max.bytes<limits&&same(H.view(),G.view())&&JSON.stringify(match)===matchBefore,'Bounded actual wire and immutable match');
    check(localStorage.getItem(sentinel)==='unchanged'&&JSON.stringify(world.save())===ownedBefore,'No World or save mutation');
    return {catalog:counts,frostAudit,completeSkillSlots:complete.length,sequenceWave:{slots:sequenceWave.length,moves:[...new Set(sequenceWave.map(x=>x.name))].sort()},variants:rows.filter(r=>r.shiny).length,activeAudit:{accepted,unsupported,geometry},traitAudit,statusAudit,copyAudit,actual,rejectedCasts,host:host.team.map(m=>m.key),guest:guest.team.map(m=>m.key),switches,castRequests,frames:packets.frames,packets:packets.count,bytesByType:sizes,maxPacket:max,packetLimit:limits,outcome:final.outcome,clockMs:final.clockMs,rows,scope:'Actual installed catalog, isolated deterministic channel harness; not exhaustive worst-case or physical network'};
   }finally{H.close();G.close();localStorage.removeItem(sentinel);}
  });
  a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/lan-real-roster-audit.json',JSON.stringify(report,null,2)+'\n');
  console.log('LAN_REAL_ROSTER '+JSON.stringify({...report,rows:undefined,catalog:{...report.catalog,moves:undefined}}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
