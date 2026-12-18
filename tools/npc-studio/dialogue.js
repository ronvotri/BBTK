// Only the Studio bundle includes these functions. Destinations are data, never code.
;(()=>{
 const $=id=>document.getElementById(id);
 const end=()=>({label:'Tạm biệt',to:'end'});
 const actions=new Map([['end','Kết thúc'],['shop','Mở cửa hàng mẫu'],['practice','Chọn đối thủ đấu tập']]);
 const counts=()=>({xu:world.coins,doi:world.team.length,bong:world.balls});
 function nodes(r){
  const list=structuredClone(r.dialogue??[{id:'start',title:'Lời chào',when:'',choices:[end()]}]);
  if(!Array.isArray(list)||!list.length||list.length>40||list[0]?.id!=='start')throw Error('Thiếu lời chào hoặc quá 40 đoạn.');
  list[0].text=r.text;list[0].mood=r.mood;
  return list;
 }
 function check(list,shop){
  const ids=new Set(),titles=new Set(),reachable=new Set(['start']),exits=new Set();
  const thresholds=new Map();
  const valid=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max;
  for(const n of list){
   if(!n||typeof n.id!=='string'||!/^(start|node-[a-f0-9-]{36})$/.test(n.id)||ids.has(n.id))throw Error('ID đoạn sai hoặc trùng.');
   ids.add(n.id);
   if(!valid(n.title,42)||titles.has(n.title.trim()))throw Error('Mỗi đoạn cần một tên riêng.');
   titles.add(n.title.trim());
   const fail=msg=>{throw Error(n.title+' — '+msg);};
   if(!valid(n.text,800)||!['neutral','happy','sad'].includes(n.mood))fail('Thiếu lời thoại hoặc sai biểu cảm.');
   if(/[{}]/.test(n.text.replace(/\{(xu|doi|bong)\}/g,'')))fail('Chỉ dùng {xu}, {doi}, {bong}.');
   if(n.when!==''){
    if(n.id==='start'||!['xu','doi','bong'].includes(n.when)||!Number.isInteger(n.count)||n.count<1||n.count>(n.when==='doi'?6:9999999))fail('Điều kiện mở đầu không hợp lệ.');
    if(n.count>=(thresholds.get(n.when)??Infinity))fail('Đặt ngưỡng cao hơn trước để không bị che.');
    thresholds.set(n.when,n.count);reachable.add(n.id);
   }
   if(!Array.isArray(n.choices)||!n.choices.length||n.choices.length>6)fail('Cần từ 1 đến 6 lựa chọn.');
   const labels=new Set();
   for(const c of n.choices){
    if(!valid(c?.label,70)||labels.has(c.label.trim()))fail('Nhãn lựa chọn trống hoặc trùng.');
    labels.add(c.label.trim());
    if(c.to==='shop'&&!shop)fail('Bật vai trò Cửa hàng trước khi mở shop.');
    if(c.to==="mission"||actions.has(c.to))exits.add(n.id);
   }
  }
  for(const n of list)for(const c of n.choices)if(c.to!=="mission"&&!actions.has(c.to)&&!ids.has(c.to))throw Error(n.title+' — đích bị xóa. Hãy nối lại.');
  for(let i=0;i<list.length;i++)for(const n of list)for(const c of n.choices){
   if(reachable.has(n.id))reachable.add(c.to);
   if(exits.has(c.to))exits.add(n.id);
  }
  for(const n of list){
   if(!reachable.has(n.id))throw Error(n.title+' — chưa có đường đi tới.');
   if(!exits.has(n.id))throw Error(n.title+' — không có đường thoát.');
  }
 }
 function first(list,v){return list.find(n=>n.when&&v[n.when]>=n.count)||list[0];}
 function render(n,v,box,answers,choose){
  box.textContent=n.text.replace(/\{(xu|doi|bong)\}/g,(_,k)=>String(v[k]));
  answers.replaceChildren();
  for(const c of n.choices){
   const b=document.createElement('button');b.textContent=c.label;b.type='button';
   b.onclick=()=>choose(c.to);answers.append(b);
  }
 }
 const api={nodes,first,counts,render,validate:r=>check(nodes(r),r.shop)};
 if(typeof document==='undefined'){module.exports=api;return;}
 if(!$('ds')){window.StudioDialogue=api;return;}
 let list,index,record;
 const selected=()=>list[index];
 function attempt(fn){
  $('dsError').textContent='';
  try{check(list,$('dsShop').checked);fn();}catch(e){$('dsError').textContent=e.message;}
 }
 function simulate(n){
  $('dsFace').src=record.faces[n.mood]||record.sprite;
  $('dsInfo').textContent=n.title;
  render(n,counts(),$('dsSpeech'),$('dsAnswers'),to=>{
   if(actions.has(to)){$('dsInfo').textContent='Đã chọn • '+actions.get(to);$('dsAnswers').replaceChildren();}
   else simulate(list.find(x=>x.id===to));
  });
 }
 function choices(){
  const n=selected(),box=$('dsChoices');box.replaceChildren();
  for(const c of n.choices){
   const row=document.createElement('div'),label=document.createElement('input'),to=document.createElement('select'),del=document.createElement('button');
   row.className='line';label.placeholder='Câu trả lời';label.maxLength=70;label.value=c.label;
   label.oninput=()=>c.label=label.value;
   to.setAttribute('aria-label','Đi tới');
   for(const [key,title] of actions)to.add(new Option(title,key));
   for(const item of list)to.add(new Option('→ '+item.title,item.id));
   if(!list.some(x=>x.id===c.to)&&!actions.has(c.to))to.add(new Option('⚠ Cần nối lại',c.to));
   to.value=c.to;to.onchange=()=>c.to=to.value;
   del.textContent='×';del.title='Xóa lựa chọn';del.onclick=()=>{n.choices.splice(n.choices.indexOf(c),1);choices();};
   row.append(label,to,del);box.append(row);
  }
  $('dsChoice').disabled=n.choices.length>=6;
 }
 function edit(i){
  index=i;const n=selected();
  $('dsUp').disabled=i<=1;$('dsDown').disabled=!i||i===list.length-1;
  $('dsAnswers').replaceChildren();$('dsSpeech').textContent='';$('dsInfo').textContent='Bấm xem thử để cập nhật.';
  $('dsNode').replaceChildren(...list.map((a,j)=>new Option((j+1)+'. '+a.title,j)));
  $('dsNode').selectedIndex=i;$('dsRemove').disabled=!i;$('dsAdd').disabled=list.length>=40;
  $('dsRule').style.display=i?'flex':'none';
  for(const k of ['Title','Mood','Text','When','Count']){
   const el=$('ds'+k),field=k.toLowerCase();el.value=n[field]??1;
   el.oninput=()=>{
    n[field]=k==='Count'?el.valueAsNumber:el.value;
    if(k==='When'){$('dsCount').hidden=!n.when;n.count=$('dsCount').valueAsNumber;}
    if(k==='Title'){$('dsNode').options[i].text=(i+1)+'. '+n.title;choices();}
    $('dsAnswers').replaceChildren();$('dsInfo').textContent='Bấm xem thử để cập nhật.';
   };
  }
  $('dsCount').hidden=!n.when;choices();
 }
 function move(delta){
  const target=index+delta;
  if(!index||target<1||target>=list.length)return;
  [list[index],list[target]]=[list[target],list[index]];edit(target);
 }
 $('dsUp').onclick=()=>move(-1);$('dsDown').onclick=()=>move(1);
 $('dsNode').onchange=e=>edit(+e.target.value);
 $('dsAdd').onclick=()=>{
  list.push({id:'node-'+crypto.randomUUID(),title:'Đoạn '+(list.length+1),text:'',when:'',mood:'neutral',choices:[end()]});
  edit(list.length-1);$('dsText').focus();
 };
 $('dsRemove').onclick=()=>{if(index&&confirm('Xóa đoạn này? Các lựa chọn trỏ đến đây sẽ cần nối lại.')){list.splice(index,1);edit(0);}};
 $('dsChoice').onclick=()=>{selected().choices.push({label:'',to:'end'});choices();};
 for(const b of $('ds').querySelectorAll('[data-var]'))b.onclick=()=>{
  const t=$('dsText');t.setRangeText('{'+b.dataset.var+'}',t.selectionStart,t.selectionEnd,'end');t.oninput();t.focus();
 };
 $('dsPreview').onclick=()=>attempt(()=>simulate(first(list,counts())));
 $('dsHere').onclick=()=>attempt(()=>simulate(selected()));
 $('dsCancel').onclick=()=>$('ds').close();
 $('dsDone').onclick=()=>attempt(()=>{record.apply(list,$('dsShop').checked);$('ds').close();});
 window.StudioDialogue={nodes,first,counts,render,validate:r=>check(nodes(r),r.shop),open(r){
  record=r;$('dsShop').checked=r.shop;list=nodes(r);edit(0);$('dsHeading').textContent='Hội thoại · '+r.name;
  $('dsError').textContent='';$('ds').showModal();simulate(list[0]);
 }};
})();
