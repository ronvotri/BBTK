'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const results=await page.evaluate(()=>{
  const check=(b,msg)=>{if(!b)throw Error(msg);},near=(a,b)=>Math.abs(a-b)<1e-7,cfg=BBTKLighting.referenceConfig;
  function fixture(power,key='mewtwo'){
   const w=new BBTKCore.World(D);w.wild=[];w.givePokemon(power?D.shinyRules.byBase.ditto:'ditto',100);w.active=w.team.length-1;const m=w.team[w.active];if(power)m.shinyPower=power;m.hp=63;m.boost=0;w.placePet();
   // Isolate dispatcher from navigation and AI. Real catalog/clock, synthetic actor.
   w.safe=()=>false;w.lineOfSight=()=>true;w.sourceCastPosition=()=>true;const target={...w.pet,x:w.pet.x+1,name:key,sourceName:key,alive:true,id:99001,hp:100,maxHp:100,level:255,attackAt:0};w.wild=[target];w.target=target;return {w,m,target};
  }
  const rows=[];
  for(const q of [0,10,20,30]){
   const {w,m,target}=fixture(q);const old=w.save();check(w.activeMoves()[0].kind==='transform','original Transform');check(w.performCast(0,target),'actual Transform dispatch '+q);
   const info=w.dittoCopyInfo(),s=w.catalog.mewtwo,p=70+q;check(info?.key==='mewtwo'&&info.percent===p&&info.minutes===1440,'copy 24h and strength');check(w.form()===s&&m.hp===63&&m.level===100&&m.key===old.team.at(-1).key,'identity and HP');check(!w.dexUnlocked('mewtwo'),'no ownership/dex grant');
   for(const k of BBTKDitto.statKeys)check(near(w.dittoCombatStat(k,s[k]),s[k]*p/100),'stat '+k);
   for(const k of ['bonus_atk','bonus_def','bonus_hp','bonus_cd'])check(w.sourceTraitValue(k,m)===0,'no duplicate trait '+k);
   for(const move of w.activeMoves())check(w.sourceCooldownMs(move.cd,m)===move.cd*1000,'same cooldown');
   check(JSON.stringify(w.activeMoves())===JSON.stringify(BBTKCombat.profile(s).active),'copied skills');check(JSON.stringify(w.combatProfile().passive)===JSON.stringify(BBTKCombat.profile(s).passive),'copied passives');check(!w.beginTravel('fly'),'no copied traversal');
   w.clock+=cfg.realDayMs/4;w.wild=[];w.cancelTarget();const saved=JSON.parse(JSON.stringify(w.save())),restored=new BBTKCore.World(D,saved);restored.wild=[];check(restored.dittoCopyInfo()?.minutes===1080,'save retains remaining time');check(restored.form().key==='mewtwo'&&restored.team.at(-1).hp===63,'restored copy');check(restored.save().version===1,'schema1');
   restored.clock+=cfg.realDayMs*3/4-2;check(restored.dittoCopyInfo()?.remaining>0,'before expiry');restored.clock+=2;check(restored.expireDittoTransform(),'exact boundary');check(restored.form().dexBase==='ditto'||restored.form().key==='ditto','returned Ditto');check(!restored.story.dittoTransform&&restored.team.at(-1).hp===63,'no heal and cleared record');rows.push({quality:q,percent:p});
  }
  const {w,target}=fixture(30,D.shinyRules.byBase.mewtwo);check(w.performCast(0,target)&&w.form().key==='mewtwo'&&!w.form().shiny,'never copy target Shiny');w.wild=[];w.cancelTarget();
  const reason=BBTKLivingWorld.campReason;try{BBTKLivingWorld.campReason=()=>'';for(let i=0;i<4;i++)check(w.restAtCamp(6),'camp rest');}finally{BBTKLivingWorld.campReason=reason;}check(!w.dittoCopyInfo()&&!w.transform,'camp 24h expires');
  const recall=fixture(0);check(recall.w.performCast(0,recall.target),'recall fixture');recall.w.toggleSummon();check(!recall.w.transform&&!recall.w.story.dittoTransform,'recall clears');
  for(const speciesKey of ['mewtwo','pikachu']){
   const ui=fixture(20,speciesKey);check(ui.w.performCast(0,ui.target),'UI fixture '+speciesKey);world=ui.w;world.wild=[];world.cancelTarget();
   const p=BBTKCombat.profile(world.catalog[speciesKey]),expected=[...p.active.map(m=>['active',m.move,m.index]),...p.passive.map(m=>['passive',m.move,m.index])];
   check(expected.length>0,'Missing source combat profile '+speciesKey);if(speciesKey==='pikachu')check(expected.length>1,'Pikachu must exercise multiple skills');
   world.team[world.active].moveNames={1:'DITTO_CUSTOM_NAME_MUST_NOT_LEAK'};
   openPokemonInfo(world.active);check($('dittoCopyInfo')?.textContent.includes('90%')&&$('dittoCopyInfo').textContent.includes('24 giờ'),'UI shows copy and deadline');
   const actual=[...$('infoMoves').querySelectorAll('.infoMoveRow')].map(r=>[r.dataset.moveKind,r.querySelector('strong')?.textContent,Number(r.dataset.moveIndex)]);
   check($('infoMoves').dataset.combatSpecies===speciesKey&&JSON.stringify(actual)===JSON.stringify(expected),'Copied skills exact source comparison '+JSON.stringify({speciesKey,expected,actual,body:$('infoMoves').innerText.slice(0,600)}));
   const first=$('infoMoves').querySelector('.infoMoveRow');first.click();check($('skillInfoDialog').open&&$('skillInfoName').textContent===expected[0][1],'copied skill detail');closeSkillInfo();
   closePokemonInfo();world.toggleSummon();world.toggleSummon();openPokemonInfo(world.active);check($('infoMoves').dataset.combatSpecies===world.team[world.active].key&&!$('dittoCopyInfo'),'base skill UI after recall');closePokemonInfo();
  }
  return rows;
 });
 assert.deepEqual(results,[{quality:0,percent:70},{quality:10,percent:80},{quality:20,percent:90},{quality:30,percent:100}]);assert.deepEqual(errors,[]);console.log('PASS Ditto Transform: real catalog, dispatch, scaled stats, base cooldown, save1, expiry, recall, UI',JSON.stringify(results));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
