// Synthetic save only. Walk controls without clicking transaction buttons.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('./gameplay-browser.cjs');
(async()=>{
 const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
 const p=await b.newPage({viewport:{width:360,height:360}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.BBTK_TEST_URL||pathToFileURL(path.resolve('dist/index.html')).href);
 await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
 const report=await p.evaluate(async()=>{
  const report={};
  function press(i){
   const d=document.activeElement.closest('dialog[open]')||document.querySelector('dialog[open]');
   padState.menuRepeat=null;
   padNavigateModal(d||$('sidePanel'),d,{[i]:true},k=>k===i,0,0,padBindings(),performance.now());
  }
  function check(ok,reason){if(!ok)throw Error(reason+' at '+padMenuKey(document.activeElement));}
  function clear(){for(const d of document.querySelectorAll('dialog[open]'))d.close();closeMobileMenu();padState.menuScope=null;}
  for(const [name,start] of Object.entries({
   settings:()=>openMenu('settings'),journal:()=>openMenu('journey'),controls:()=>openControls('gamepad'),
   trainer:openTrainer,wardrobe:openWardrobe,bag:openBag,equipment:openBagEquipment,quick:()=>openItemPicker(0),
   map:openWorldMap,weather:openWeatherInfo,clan:openClan,practice:openPractice,coliseum:openColiseum,
   field:openFieldCommands,characters:openCharacters,camp:openCamp,party:openParty
  })){
   clear();await start();const d=document.querySelector('dialog[open]')||(mobileMenuOpen?$('sidePanel'):null);
   check(d,name+' closed');const all=padButtons(d),seen=new Set();
   padMenuFocus(padMenuDefault(d));
   for(let i=0;i<=all.length+1;i++){
    const current=document.activeElement;
    seen.add(current);
    // Explore each grid row with Right, then resume vertical traversal.
    if(current.closest('#partyList,#bagGrid,#shopGrid,#pcGrid,#depotGrid,#dexList')){
     const grid=current.parentElement;
     while(grid.contains(document.activeElement)){
      press(15);
      if(seen.has(document.activeElement))break;
      seen.add(document.activeElement);
     }
     padMenuFocus(current);
    }
    press(13);
   }
   report[name]={id:d.id,count:all.length,missing:all.filter(el=>!seen.has(el)).map(padMenuKey)};
  }
  clear();openDex();padState.menuScope=$('dex');padMenuFocus($('dexSearch'));
  press(0);check(padText.open,'keyboard');press(0);press(1);check(!padText.open&&!$('dexSearch').value,'cancel');
  press(0);press(15);press(0);press(15);press(15);press(15);press(0);
  for(let i=0;i<4;i++)press(13);
  check(document.activeElement.textContent==='OK','OK key');press(0);
  check($('dexSearch').value==='25'&&$('dexList').children.length===1,'search applied');
  clear();world.team.push({key:'magikarp',level:5,hp:100,xp:0});openPokemonInfo(0);
  for(let i=0;i<35&&!document.activeElement.matches('.infoMoveRow');i++)press(13);
  check(document.activeElement.matches('.infoMoveRow'),'reach move');press(0);
  check($('skillInfoDialog').open,'skill detail');press(1);check(!$('skillInfoDialog').open&&$('pokemonInfo').open,'back');
  return report;
 });
 console.log(JSON.stringify(report),errors);assert.deepEqual(errors,[]);
 for(const [name,row] of Object.entries(report))assert.deepEqual(row.missing,[],name);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
