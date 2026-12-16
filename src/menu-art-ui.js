// Inline, offline menu emblems. Keep the original buttons and accessible names.
const menuEmblems={
 trainer:['#136e68','#62dfbd','M4 12V9a8 7 0 0 1 16 0v3Z','M5 12v2a7 7 0 0 0 14 0v-2M9 15v1m6-1v1M3 12l4-3h10l4 3Z'],
 bag:['#a94512','#ffb83f','M4 19V10a8 7 0 0 1 16 0v9q0 2-2 2H6q-2 0-2-2Z','M9 4V2h6v2M7 14h10v5H7zM8 9h8m-2 0v2'],
 journal:['#5944a0','#ba9afa','M6 4h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V6q0-2 2-2Z','M9 2h6v4H9zM8 13l3 3 5-6'],
 dex:['#ae253f','#ff6f75','M4 3h16v18H4z','M4 9h16M6 6h3m7 0h1M15 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0M4 15h5m6 0h5'],
 party:['#216a50','#52d790','M2 12a10 10 0 0 1 20 0Z','M2 12a10 10 0 0 0 20 0ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z'],
 menu:['#2e5484','#75bafa','M3 3h7v7H3zM14 14h7v7h-7z','M14 3h7v7h-7zM3 14h7v7H3z'],
 shop:['#086963','#48d7b6','M3 10l2-7h14l2 7q-2 4-6 1-3 3-6 0-4 3-6-1Z','M5 13v8h14v-8M10 21v-6h4v6'],
 bait:['#933956','#ff94ae','M4 17Q1 7 8 8q4 0 4 5t4 3q2-2-1-6l5-2q5 12-4 13-7 1-8-8l-1 4Z','M15 8a4 4 0 1 1 8 0 4 4 0 1 1-8 0M18 7v1'],
 box:['#24598a','#71c9ff','M2 7l10-5 10 5v10l-10 5-10-5Z','M2 7l10 5 10-5M12 12v10M7 5l10 5v3']
};
function menuEmblem(name){
 const [ink,fill,base,detail]=menuEmblems[name];
 return '<svg class="menuEmblem" aria-hidden="true" viewBox="0 0 24 24" style="--ink-icon:'+ink+';--fill-icon:'+fill+'"><path d="'+base+'"/><path d="'+detail+'"/></svg>';
}
function installMenuEmblems(){
 $('settingsButton').innerHTML=menuEmblem('menu');
 for(const name of ['trainer','bag','journal','dex','party','menu']){
  const button=$(name+'Button');
  button.innerHTML=menuEmblem(name);
  button.style.setProperty('--tile',menuEmblems[name][1]);
 }
 for(const [id,name] of Object.entries({bagDialog:'bag',shopDialog:'shop',pcDialog:'box',depotDialog:'box',trainerDialog:'trainer',partyDialog:'party',itemPicker:'bag'})){
  const header=$(id)?.querySelector('.modalhead');
  if(header)header.insertAdjacentHTML('afterbegin',menuEmblem(name));
 }
}
installMenuEmblems();
