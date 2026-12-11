/* Independent offline save1 characters. No bundled server/account data. */
const CHARACTER_STORAGE=STORAGE+'-characters-v1';
let characterRegistry=null,characterSwitching=false,characterReloadPending=false;
function validCharacterSave(s){return s?.version===1&&Array.isArray(s.team)&&s.team.length>0&&s.team.every(t=>world.catalog[t.key])&&s.player&&Number.isInteger(s.player.x)&&Number.isInteger(s.player.y)&&Number.isInteger(s.player.z);}
function characterName(s){return String(s.story?.character?.name||'Huấn luyện viên').trim().slice(0,32)||'Huấn luyện viên';}
function characterLevel(s){const declared=Number(s.story?.character?.level),xp=Math.max(0,Number(s.story?.trainerXp)||0);let n=1;while(n<350&&50*((n+1)**3-6*(n+1)**2+17*(n+1)-12)/3<=xp)n++;return Math.max(Number.isInteger(declared)&&declared>0?Math.min(350,declared):1,n);}
function readCharacters(){
 if(characterRegistry)return characterRegistry;
 try{const r=JSON.parse(localStorage.getItem(CHARACTER_STORAGE));if(r?.version===1&&Array.isArray(r.profiles)&&r.profiles.length<=8&&r.profiles.every(p=>typeof p.id==='string'&&validCharacterSave(p.save))&&new Set(r.profiles.map(p=>p.id)).size===r.profiles.length&&r.profiles.some(p=>p.id===r.active))characterRegistry=r;}catch{}
 if(!characterRegistry)characterRegistry={version:1,active:'legacy',profiles:[{id:'legacy',save:world.save()}]};
 // The existing save1 key remains authoritative for the active character.
 const current=characterRegistry.profiles.find(p=>p.id===characterRegistry.active);if(current&&validCharacterSave(saved))current.save=saved;
 return characterRegistry;
}
function writeCharacters(next,activeSave){
 const previousRegistry=localStorage.getItem(CHARACTER_STORAGE),previousSave=localStorage.getItem(STORAGE);
 try{localStorage.setItem(CHARACTER_STORAGE,JSON.stringify(next));if(activeSave)localStorage.setItem(STORAGE,JSON.stringify(activeSave));}
 catch(error){try{if(previousRegistry===null)localStorage.removeItem(CHARACTER_STORAGE);else localStorage.setItem(CHARACTER_STORAGE,previousRegistry);if(previousSave===null)localStorage.removeItem(STORAGE);else localStorage.setItem(STORAGE,previousSave);}catch{}throw error;}
 characterRegistry=next;
}
function persistCharacterSave(value){if(!characterRegistry)return;const r=JSON.parse(JSON.stringify(characterRegistry)),p=r.profiles.find(p=>p.id===r.active);if(p){p.save=value;writeCharacters(r,null);}}
function archiveImportedCharacter(value){
 if(!validCharacterSave(value))throw Error('Bản lưu nhân vật không hợp lệ.');
 const r=JSON.parse(JSON.stringify(readCharacters()));r.profiles.find(p=>p.id===r.active).save=world.save();
 if(r.profiles.length>=8)throw Error('Đã đủ 8 nhân vật. Hãy giữ bản JSON dự phòng.');
 const id='character-'+crypto.randomUUID();r.profiles.push({id,save:value});r.active=id;writeCharacters(r,value);
}
function renderCharacters(){
 const r=readCharacters(),list=$('characterList');list.replaceChildren();
 for(const profile of r.profiles){const s=profile.save,button=document.createElement('button');button.type='button';button.className='characterCard';button.dataset.character=profile.id;button.dataset.active=String(profile.id===r.active);
  const title=document.createElement('strong');title.textContent=characterName(s);const details=document.createElement('span');details.textContent=(world.resolveTrainerSex(s.story)===1?'Nam ♂':'Nữ ♀')+' · Cấp '+characterLevel(s);const party=document.createElement('span');party.className='muted';party.textContent=s.team.length+' Pokémon trong đội'+(s.story?.testTools?.version===1&&s.story.testTools.gm===true?' · GM':'');const text=document.createElement('div');text.className='characterCardText';text.append(title,details,party);button.append(characterAvatar(profile),text);button.onclick=()=>enterCharacter(profile.id);list.append(button);}
}
async function enterCharacter(id){
 if(characterSwitching)return;const r=readCharacters(),profile=r.profiles.find(p=>p.id===id);if(!profile)return;characterSwitching=true;
 try{if(id===r.active){writeCharacters(r,world.save());$('characterDialog').close();syncOverlayPause();return;}const next=JSON.parse(JSON.stringify(r));next.profiles.find(p=>p.id===next.active).save=world.save();next.active=id;writeCharacters(next,profile.save);characterReloadPending=true;location.reload();}
 catch{characterStatus('Không đủ chỗ lưu. Hãy xuất JSON dự phòng trước khi đổi nhân vật.');}
 finally{characterSwitching=false;}
}
function characterStatus(text){$('characterStatus').textContent=text;}
function openCharacters(){closeMobileMenu();if($('characterDialog').open)return;readCharacters().profiles.find(p=>p.id===characterRegistry.active).save=world.save();renderCharacters();characterStatus('Chọn nhân vật để vào game. Tiến trình của mỗi nhân vật được lưu riêng.');$('characterDialog').showModal();syncOverlayPause();}
function initializeCharacters(){
 const dialog=document.createElement('dialog');dialog.id='characterDialog';dialog.setAttribute('aria-labelledby','characterHeading');dialog.innerHTML='<h2 id="characterHeading">Chọn nhân vật</h2><div id="characterList"></div><p id="characterStatus" role="status"></p><button id="characterImport" type="button">Nạp nhân vật từ JSON</button>';
 dialog.addEventListener('cancel',e=>e.preventDefault());document.body.append(dialog);$('characterImport').onclick=()=>$('saveFile').click();
 const button=document.createElement('button');button.id='characterButton';button.textContent='Chọn nhân vật';button.onclick=openCharacters;$('loadButton').after(button);openCharacters();
}
