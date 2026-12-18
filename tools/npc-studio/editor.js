// Appended only to the isolated Studio build. Original NPCs stay read-only.
;(()=>{
const panel=$('ns'), key='bbtk-world-studio-npcs-v1', originals=D.npcs.slice();
const art=new Map(originals.filter(n=>n.src&&n.look).map(n=>[n.look,n]));
const moods=['neutral','happy','sad'], axes=['x','y','z'];
let rows=[], draft, picking=false, broken=false;
const same=(a,b)=>axes.every(k=>a[k]===b[k]);
const note=t=>$('nsMsg').textContent=t;
const time=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
function validate(list){
 if(!Array.isArray(list)||list.length>200)throw Error('Tối đa 200 nhân vật.');
 const ids=new Set(), occupied=originals.slice();
 for(const r of list){
  if(!r||typeof r.id!=='string'||!/^studio-[a-f0-9-]{36}$/.test(r.id)||ids.has(r.id))throw Error('ID không hợp lệ hoặc trùng.');
  ids.add(r.id);StudioDialogue.validate(r);
  if(typeof r.name!=='string'||!/^[A-Za-z][A-Za-z .'-]{0,43}$/.test(r.name)||storyName(r.name)!==r.name||originals.some(n=>n.name===r.name))throw Error('Tên tiếng Anh trống, sai hoặc trùng khóa gốc.');
  if(!art.has(r.look)||!Array.isArray(r.colors)||r.colors.length!==4||!r.colors.every(c=>Number.isInteger(c)&&c>=0&&c<133))throw Error('Mẫu hoặc màu sai.');
  if(!axes.every(k=>Number.isInteger(r[k])&&r[k]>=0&&r[k]<=(k==='z'?15:65535))||occupied.some(o=>same(o,r)))throw Error('Tọa độ sai hoặc đã có NPC.');
  occupied.push(r);
  if(![r.from,r.to].every(t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||typeof r.text!=='string'||!r.text.trim()||r.text.length>800||typeof r.quest!=='boolean'||typeof r.shop!=='boolean')throw Error('Kiểm tra giờ, lời chào và vai trò.');
  if(!moods.includes(r.mood)||!r.faces||!moods.every(m=>typeof r.faces[m]==='string'&&(!r.faces[m]||r.faces[m].length<500000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(r.faces[m]))))throw Error('Ảnh PNG không hợp lệ.');
 }
 return list;
}
function parse(str){
 const p=JSON.parse(str);
 if(p?.schema!==1)throw Error('Sai phiên bản dữ liệu NPC.');
 return validate(p.npcs);
}
function actor(r){
 const {w,h,src}=art.get(r.look);
 return {id:r.id,name:r.name,x:r.x,y:r.y,z:r.z,look:r.look,w,h,src,role:'studio',studio:r,dir:2};
}
function sync(){
 for(const n of D.npcs)if(n.studio)delete spriteImages['npc:'+n.id];
 D.npcs=originals.concat(rows.map(actor));
 world.npcs=world.npcs.filter(n=>!n.studio).concat(rows.map(actor));
 for(const r of rows){const im=new Image();im.src=art.get(r.look).src;spriteImages['npc:'+r.id]=im;}
}
const encode=list=>JSON.stringify({schema:1,npcs:list});
function commit(list){
 validate(list);
 localStorage.setItem(key,encode(list));rows=list;broken=false;sync();
}
if(!panel){
 rows=originals.filter(n=>n.studio).map(n=>n.studio);
}else try{rows=parse(localStorage.getItem(key)||encode([]));sync();}
catch(e){broken=true;console.error(e);}
const oldUniform=npcUniform, oldAvailable=BBTKCore.World.prototype.npcAvailable,oldOpen=openNpc,oldFace=updateDialogueFace;
npcUniform=(n,c)=>n.studio?n.studio.colors:oldUniform(n,c);
BBTKCore.World.prototype.npcAvailable=function(n){
 if(!n?.studio)return oldAvailable.call(this,n);
 const a=time(n.studio.from),b=time(n.studio.to),v=this.gameCalendar().minute;
 return a===b||(a<b?v>=a&&v<b:v>=a||v<b);
};
updateDialogueFace=function(){
 const r=rows.find(r=>r.id===activeNpc);
 if(!r){face.style.backgroundRepeat='';return oldFace();}
 const url=r.faces[currentMood||r.mood];
 face.hidden=!url;$('npcPortrait').hidden=!!url;
 if(url){face.style.backgroundRepeat='no-repeat';face.style.backgroundImage='url("'+url+'")';face.style.backgroundSize='contain';face.style.backgroundPosition='center';face.setAttribute('aria-label',r.name);}
};
let currentMood;
const proto=BBTKCore.World.prototype,canShop=proto.canShop,market=proto.marketAt;
proto.canShop=function(id){
 if(!this.npcs.find(n=>n.id===id)?.studio?.shop)return canShop.call(this,id);
 return this.canTalk(id)&&!this.gymBattle&&!this._practice&&!this.travelState();
};
proto.marketAt=function(id){
 if(!this.npcs.find(n=>n.id===id)?.studio?.shop)return market.call(this,id);
 return Object.values(BBTKMarkets.townMarkets).find(m=>m.rank===0);
};
openNpc=function(id){
 const r=rows.find(r=>r.id===id);
 if(!r)return oldOpen(id);
 if(!world.canTalk(id))return false;
 closeMobileMenu();world.cancelTarget();world.path=[];pendingTalk=null;keys.clear();resetTouch();activeNpc=id;
 $('npcName').textContent=r.name;$('npcRole').textContent='Trò chuyện';$('npcText').textContent=r.text;
 const list=StudioDialogue.nodes(r),v=StudioDialogue.counts();
 function speak(n){
  currentMood=n.mood;
  StudioDialogue.render(n,v,$('npcText'),$('npcActions'),to=>{
   if(!dialogue.open||activeNpc!==id)return;
   const next=list.find(item=>item.id===to);
   if(next)return speak(next);
   if(to==='mission')return StudioServices.prompt(r);
   closeNpc();
   if(to==='practice'&&r.services?.team.length)return StudioServices.fight(r);
   if(to==='shop')openShop(id);
   if(to==='practice')openPractice();
  });
  $('npcText').scrollTop=0;$('npcActions').scrollTop=0;
  updateDialogueFace();$('npcActions').firstElementChild.focus({preventScroll:true});
 }
 dialogue.showModal();syncOverlayPause();npcPortraitState=null;
 renderNpcPortrait(world.npcs.find(n=>n.id===id));speak(StudioDialogue.first(list,v));return true;
};
if(!panel)return;
const positions=axes.map((k,i)=>{
 const label=document.createElement('label');label.textContent=k.toUpperCase();
 const el=document.createElement('input');el.type='number';el.min=0;el.max=i===2?15:65535;el.required=true;el.id='ns'+k;
 label.append(el);$('nsPos').append(label);return el;
});
const colors=['Tóc','Áo','Quần','Giày'].map((part,i)=>{
 const label=document.createElement('label');label.textContent=part;
 const el=document.createElement('select');el.id='nsColor'+i;
 for(let j=0;j<133;j++){const o=new Option(j,j);o.style.backgroundColor='rgb('+BBTKAppearance.color(j)+')';el.add(o);}
 el.onchange=()=>{draft.colors[i]=+el.value;preview();};label.append(el);$('nsColors').append(label);return el;
});
function preview(){
 const n=art.get(draft.look),img=$('nsSprite'),entry=D.npcActions?.entries[n.look]||D.appearance?.entries[n.look];
 for(const b of $('nsArt').children)b.setAttribute('aria-pressed',String(+b.value===n.look));
 colors.forEach((el,i)=>{el.disabled=!entry?.sheets[1];el.value=draft.colors[i];el.style.borderBottom='5px solid rgb('+BBTKAppearance.color(+el.value)+')';});
 img.src=n.src;
 if(entry?.sheets[1]){
  const token=img.dataset.token=crypto.randomUUID();
  function render(tries){if(img.dataset.token!==token||draft.look!==n.look)return;
   const cell=appearanceCell(n.look,0,2,draft.colors);
   if(cell)img.src=cell.toDataURL();else if(tries)setTimeout(()=>render(tries-1),80);}
  render(15);
 }
 moods.forEach(m=>$('ns-'+m).src=draft.faces[m]||n.src);
}
for(const n of art.values()){
 const b=document.createElement('button'),img=new Image();img.src=n.src;b.type='button';b.value=n.look;b.title=storyName(n.name);
 b.append(img,String(n.look));b.onclick=()=>{draft.look=n.look;preview();};$('nsArt').append(b);
}
moods.forEach((m,i)=>{
 const label=document.createElement('label'),img=new Image(),input=document.createElement('input'),clear=document.createElement('button');
 img.id='ns-'+m;input.type='file';input.accept='image/png';clear.type='button';clear.textContent='Bỏ ảnh';
 clear.onclick=()=>{draft.faces[m]='';preview();};
 input.onchange=async()=>{
  const f=input.files[0],r=draft;input.value='';if(!f)return;
  try{
   if(f.type!=='image/png'||f.size>300000)throw Error();
   const pic=await createImageBitmap(f);if(pic.width>2048||pic.height>2048)throw Error();
   const c=document.createElement('canvas');c.width=c.height=232;
   const scale=232/Math.max(pic.width,pic.height),w=pic.width*scale,h=pic.height*scale;
   c.getContext('2d').drawImage(pic,(232-w)/2,(232-h)/2,w,h);pic.close();
   r.faces[m]=c.toDataURL();preview();
  }catch{note('Chọn PNG tối đa 300 KB, mỗi chiều ≤ 2048 px.');}
 };
 label.append(['Bình thường','Vui','Buồn'][i],img,input,clear);$('nsFaces').append(label);
});
function place(p){positions.forEach((el,i)=>el.value=p[axes[i]]);}
function read(){
 return {...draft,...Object.fromEntries(axes.map((k,i)=>[k,positions[i].valueAsNumber])),name:$('nsName').value.trim(),from:$('nsFrom').value,to:$('nsTo').value,mood:$('nsMood').value,text:$('nsText').value.trim(),quest:$('nsQuest').checked,shop:$('nsShop').checked};
}
function free(p){
 return D.tiles[axes.map(k=>p[k]).join(',')]?.walk&&!world.npcs.some(n=>same(n,p)&&n.id!==p.id)&&!same(world.player,p);
}
function near(){
 for(let d=1;d<=4;d++)for(let y=-d;y<=d;y++)for(let x=-d;x<=d;x++){
  const p={x:world.player.x+x,y:world.player.y+y,z:world.player.z};
  if(free(p)&&world.lineOfSight(world.player,p))return place(p);
 }
 note('Không có ô gần. Hãy chọn trên map.');
}
function load(r){
 draft=structuredClone(r||{id:'studio-'+crypto.randomUUID(),name:'Iris',mood:'neutral',text:'Chào bạn! Hôm nay bạn muốn đi đâu?',from:'00:00',to:'00:00',look:[...art.keys()].find(k=>D.appearance?.entries[k]?.sheets[1])||art.keys().next().value,colors:[0,0,0,0],faces:{neutral:'',happy:'',sad:''}});
 $('nsList').replaceChildren(new Option('Bản nháp',''),...rows.map(n=>new Option(n.name+' · '+n.x+', '+n.y+', '+n.z,n.id)));
 $('nsList').value=rows.some(n=>n.id===draft.id)?draft.id:'';
 $('nsId').textContent=draft.id;
 for(const k of ['Name','Text','From','To','Mood'])$('ns'+k).value=draft[k.toLowerCase()];
 $('nsQuest').checked=!!draft.quest;$('nsShop').checked=!!draft.shop;
 $('nsDelete').disabled=$('nsVisit').disabled=!$('nsList').value;
 note(broken?'Dữ liệu lỗi. Hãy xuất bản sao trước khi nhập lại.':'');
 summary();if(r)place(r);else near();preview();
}
function summary(){$('nsSummary').textContent=(draft.dialogue?.length||1)+' đoạn thoại';}
$('nsLines').onclick=()=>StudioDialogue.open({...read(),sprite:art.get(draft.look).src,apply:(list,shop)=>{
 $('nsShop').checked=shop;
 draft.dialogue=list;$('nsText').value=list[0].text;$('nsMood').value=list[0].mood;summary();note('Đã áp dụng. Bấm Lưu NPC để giữ thay đổi.');
}});
function show(){keys.clear();resetTouch();paused=true;panel.showModal();}
panel.onclose=()=>syncOverlayPause();
$('nsOpen').onclick=()=>{if(picking){picking=false;show();return;}load(rows[0]);show();};
$('nsExit').onclick=()=>panel.close();
$('nsNear').onclick=near;
$('nsNew').onclick=()=>load();
$('nsList').onchange=e=>load(rows.find(r=>r.id===e.target.value));
$('nsClone').onclick=()=>{load({...read(),id:'studio-'+crypto.randomUUID()});near();};
$('nsPick').onclick=()=>{panel.close();picking=true;world.message('Chạm vào ô muốn đặt NPC.');};
canvas.addEventListener('pointerdown',e=>{
 if(!picking)return;
 e.preventDefault();e.stopImmediatePropagation();picking=false;
 const b=canvas.getBoundingClientRect(),[x,y]=screen(0,0);
 place({x:Math.floor(((e.clientX-b.left)*canvas.width/b.width/zoom-x)/32),y:Math.floor(((e.clientY-b.top)*canvas.height/b.height/zoom-y)/32),z:world.player.z});show();
},true);
async function check(r){
 await D.world.around(r.x,r.y,r.z);
 if(!free(r))throw Error('Ô bị chặn, thiếu nền hoặc trùng người chơi.');
}
$('nsForm').onsubmit=async e=>{
 e.preventDefault();if(broken)return note('Hãy nhập lại bản sao hợp lệ.');
 try{
  const r=read(),list=rows.filter(n=>n.id!==r.id).concat(r);validate(list);await check(r);
  commit(list);load(r);note('Đã lưu '+r.name+' trên map thử.');
 }catch(err){note(err.message);}
};
$('nsVisit').onclick=async()=>{
 const r=rows.find(n=>n.id===draft.id);if(!r)return;
 await D.world.around(r.x,r.y,r.z);
 for(const [x,y] of [[0,1],[0,-1],[1,0],[-1,0]]){
  const p={x:r.x+x,y:r.y+y,z:r.z};
  if((free(p)||same(world.player,p))&&world.lineOfSight(p,r)){
   world.path=[];Object.assign(world.player,p);motion.clear();panel.close();return;
  }
 }
 note('Không tìm thấy ô đứng cạnh NPC.');
};
$('nsDelete').onclick=()=>{if(!broken&&confirm('Xóa '+draft.name+' trên bản thử?')){commit(rows.filter(n=>n.id!==draft.id));load(rows[0]);}};
$('nsExport').onclick=()=>{
 const a=document.createElement('a');a.download='BBTK-NPC-v1.json';a.href=URL.createObjectURL(new Blob([localStorage.getItem(key)||encode(rows)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
$('nsImport').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>5000000)throw Error('Tệp quá lớn.');
  const list=parse(await f.text());for(const r of list)await check(r);
  if(confirm('Thay danh sách thử bằng '+list.length+' NPC?')){commit(list);load(rows[0]);note('Đã nhập.');}
 }catch(err){note(err.message);}
};
})();
