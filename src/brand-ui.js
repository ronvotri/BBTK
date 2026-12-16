let otherArmed=false;
const svgIcon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
$('otherButton').innerHTML=svgIcon('M9 12V4a1.5 1.5 0 0 1 3 0v7-3a1.5 1.5 0 0 1 3 0v3-1a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v4c0 4-3 6-6 6h-2c-2 0-3-1-4-3l-4-5a1.7 1.7 0 0 1 2-2l2 2');
$('autoAttackButton').innerHTML=svgIcon('m5 3 11 11m-1 2 4 4m-5-1 5-5M19 3 8 14m1 2-4 4m5-1-5-5M4 3h3M17 3h3');
$('autoAttackButton').setAttribute('aria-label','Bật hoặc tắt tự động đánh');
function armOtherOrder(mode='point'){
 world.cancelFishing?.('Đã dừng câu để ra lệnh.');otherArmed=true;armedBallSlot=null;world.ropeArmed=mode==='rope';world.blinkArmed=mode==='blink';world.prepareOtherOrder();
 world.message(mode==='blink'?'Blink: chọn điểm đến.':mode==='rope'?'Chọn điểm dây thừng ở cửa hang.':'Other: chọn cây, đá hoặc đất trống để ra lệnh Pokémon.');
}
function disarmOtherOrder(){otherArmed=false;world.ropeArmed=false;world.blinkArmed=false;}
function toggleOtherOrder(){if(otherArmed)disarmOtherOrder();else armOtherOrder();renderUI();}
$('otherButton').onclick=toggleOtherOrder;
const oldArmBall=armBall;armBall=function(slot){disarmOtherOrder();oldArmBall(slot);};
const typePalette={grass:['#348b69','#e5f5eb'],fire:['#c15d46','#fff0e9'],water:['#417eb0','#e7f2fd'],electric:['#9b7619','#fff6d9'],bug:['#708b36','#f0f6df'],poison:['#9560a7','#f5eafa'],psychic:['#b9517c','#fcebf3'],ice:['#438d96','#e8f8f8'],fighting:['#b6694c','#fbede4'],rock:['#8f7750','#f4eddf'],ground:['#a77b43','#f9efd9'],ghost:['#79639e','#efebf9'],dragon:['#6860ac','#efecff'],dark:['#696578','#eeedf3'],steel:['#637f85','#eaf2f3'],flying:['#688bab','#edf4fb'],fairy:['#b36f9d','#fbeef7'],normal:['#8b8176','#f4f0eb']};
function applyType(element,species){if(!element)return;const [accent,soft]=typePalette[species?.type1]||typePalette.normal;element.style.setProperty('--type-accent',accent);element.style.setProperty('--type-soft',soft);}
const collectionColors={
 electric:'#ffcb37',fire:'#ff9664',water:'#79b6ff',grass:'#70dfac',bug:'#b9dd70',
 poison:'#cc9ff3',psychic:'#ff99bc',ice:'#88dfeb',fighting:'#ff997d',rock:'#dabb90',
 ground:'#f4bd73',ghost:'#b8a0ef',dragon:'#9d9afb',dark:'#aba7bb',steel:'#9ebdca',
 flying:'#9ec9ff',fairy:'#ffadde',normal:'#d8cabd'
};
function collectionTheme(element,species){
 applyType(element,species);
 element.style.setProperty('--species-color',collectionColors[species?.type1]||collectionColors.normal);
}
// Presentation only. Leave the actual stat values and species visibility to the game.
function renderSpeciesTypes(host,species){
 host.replaceChildren();
 for(const type of [species.type1,species.type2]){
  if(!type||type==='none')continue;
  const tag=document.createElement('span');
  tag.className='speciesType';
  tag.textContent=TYPE[type]||type;
  applyType(tag,{type1:type});
  host.append(tag);
 }
}
function paintStatBars(host){
 const cells=host.querySelectorAll('.statGrid > span');
 const ceiling=Math.max(150,...Array.from(cells,c=>Number(c.querySelector('b').textContent)||0));
 for(const cell of cells){
  const value=Number(cell.querySelector('b').textContent)||0;
  cell.style.setProperty('--stat-fill',Math.max(0,value/ceiling*100)+'%');
 }
}
const themedInfo=renderPokemonInfo;renderPokemonInfo=function(){themedInfo();collectionTheme($('pokemonInfo'),world.catalog[world.team[inspectedMember].key]);};
const themedDex=dexDetail;dexDetail=function(key){themedDex(key);applyType($('dexDetail'),world.dexUnlocked(key)?world.catalog[key]:null);};
const themedDexList=dexList;dexList=function(){themedDexList();for(const b of $('dexList').children){const id=Number(b.textContent.match(/#(\d+)/)?.[1]);const s=D.species.find(s=>s.id===id);if(s&&world.dexUnlocked(s.key))applyType(b,s);}};
$('dexFound').onclick=()=>{$('dexFound').setAttribute('aria-pressed',String($('dexFound').getAttribute('aria-pressed')!=='true'));dexList();};
const brandHUD=renderCompactHUD;renderCompactHUD=function(){brandHUD();if(paused&&otherArmed)disarmOtherOrder();applyType(document.documentElement,world.form());$('otherButton').setAttribute('aria-pressed',String(otherArmed));canvas.classList.toggle('ordering',otherArmed);};
const brandCloseWindows=closeOwnedWindows;closeOwnedWindows=function(){disarmOtherOrder();brandCloseWindows();};
document.addEventListener('keydown',e=>{if(e.key==='Escape')disarmOtherOrder();});
const captureWithField=drawCaptureEffects;drawCaptureEffects=function(){captureWithField();for(const e of world.fieldEffects||[]){if(e.z!==world.player.z)continue;const meta=D.fieldActions.effects[e.ability],im=spriteImages['capture:field:'+e.ability];if(!meta||!im||world.isCaptureEffect?.(meta.serverId))continue;const [x,y]=screen(e.x,e.y,e.z),frame=Math.min(meta.frames-1,Math.floor((world.clock-e.born)/800*meta.frames));ctx.drawImage(im,frame*meta.w,0,meta.w,meta.h,x+32-meta.w,y+32-meta.h,meta.w,meta.h);if(world.clock>=e.born&&world.clock<e.born+800)lightingAt('magic',meta.serverId,x,y,e.z);}};
