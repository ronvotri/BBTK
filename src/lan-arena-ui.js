/* Internal synchronized arena view. All positions, HP, cooldowns and results
 * come from verified combat frames. No map/world/save writes or client prediction. */
(function(root){
 'use strict';
 const directions=[[-1,-1,'↖'],[0,-1,'↑'],[1,-1,'↗'],[-1,0,'←'],[0,0,'·'],[1,0,'→'],[-1,1,'↙'],[0,1,'↓'],[1,1,'↘']];
 const keys={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
 const reasons={'out-of-range':'Ngoài tầm đánh','line-of-sight':'Bị chắn tầm nhìn','outside-area':'Ngoài vùng tác dụng','status-blocked':'Đang bị khống chế','cooldown':'Đang hồi chiêu','fainted-member':'Pokémon đã ngất','unsupported-skill':'Skill chưa hỗ trợ','level-locked':'Chưa đủ cấp','fainted':'Pokémon đã ngất','immune':'Mục tiêu miễn nhiễm','protected':'Đang được bảo vệ','target-awake':'Mục tiêu chưa ngủ','target-invisible':'Mục tiêu đang ẩn thân','needs-clones':'Cần ít nhất 2 bản sao từ Shredder Team','invalid-transform-target':'Không thể sao chép Pokémon này'};
 const other=r=>r==='host'?'guest':'host';
 const percent=n=>Math.max(0,Math.min(100,Math.ceil(n)));
 function mount({container,arena,catalog,send,sprite,sheet,moveFor,passiveMoveFor,fxSheet,projectileCell,outfitCell,itemCell,metronomeMatrices}){
  const doc=container.ownerDocument,rows=structuredClone(arena.rows),h=rows.length,w=rows[0].length;
  container.innerHTML=`<style>
   .lan-arena-board{position:relative;width:min(100%,520px);aspect-ratio:var(--board-aspect);margin:8px auto;overflow:hidden;border:1px solid #7e9080;border-radius:8px;background:#e4eadc}
    .lan-arena-board > canvas{position:absolute;width:100%;height:100%;image-rendering:pixelated}
   .lan-arena-board > .lan-magic{inset:0;z-index:3;pointer-events:none}
   .lan-actor{position:absolute;width:var(--tile-width);height:var(--tile-height);display:flex;align-items:center;justify-content:center;pointer-events:none}
   .lan-actor img,.lan-actor canvas{width:95%;height:95%;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 2px 1px #0004)}
   .lan-actor[data-ko=true] img,.lan-actor[data-ko=true] canvas{opacity:.65;transform:rotate(90deg);filter:none}
   .lan-loss{position:absolute;top:0;left:50%;transform:translate(-50%,-20%);font-size:13px;font-weight:bold;color:#9f2222;text-shadow:0 0 2px white;z-index:2;white-space:nowrap}
   .lan-hit-count{position:absolute;top:-15px;left:50%;transform:translateX(-50%);font-size:12px;font-weight:bold;color:#7c3c0c;text-shadow:0 0 2px white;z-index:2;white-space:nowrap;pointer-events:none}
   .lan-actor small{position:absolute;bottom:0;left:50%;transform:translate(-50%,85%);white-space:nowrap;background:#fff;color:#222;border-radius:4px;padding:1px 3px;font-size:10px;z-index:1}
   .lan-actor[data-local=true] small{background:#dcebdc}.lan-actor[data-local=false] small{background:#f8d9d4}
   .lan-side-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
   .lan-side{border:1px solid #ccc;border-radius:8px;padding:7px;overflow-wrap:anywhere}.lan-side p{margin:0;font-size:12px}
   .lan-hp{width:100%;height:12px;accent-color:#488952}.lan-side[data-low=true] .lan-hp{accent-color:#bf4740}
   .lan-controls{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px}
   .lan-dpad{display:grid;grid-template-columns:repeat(3,44px);gap:3px;touch-action:none;user-select:none}
   .lan-dpad button{padding:0;height:44px;touch-action:none}
   .lan-skill-grid,.lan-party-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin:6px 0}
   .lan-skill-grid button,.lan-party-grid button{min-width:0;padding:3px;font-size:11px;overflow-wrap:anywhere;line-height:1.15}
   .lan-skill-grid button strong,.lan-skill-grid button small,.lan-party-grid button small{display:block}.lan-party-grid button img{width:30px;height:30px;object-fit:contain;image-rendering:pixelated}
   .lan-party-grid button[data-current=true]{border:2px solid #478552}
   .lan-feedback{font-size:12px;min-height:18px;color:#744600;overflow-wrap:anywhere}
   .lan-result{font-weight:700;font-size:16px;text-align:center}
   @media(max-width:400px){.lan-skill-grid button,.lan-party-grid button{font-size:10px;padding:2px}.lan-side-grid{gap:5px}}
  </style>
   <div class="lan-side-grid"><section class="lan-side" data-side="own"><strong></strong><progress class="lan-hp" max="100" value="100"></progress><p></p></section><section class="lan-side" data-side="other"><strong></strong><progress class="lan-hp" max="100" value="100"></progress><p></p></section></div>
   <div class="lan-arena-board" aria-label="Đấu trường thử nghiệm"><canvas></canvas><div class="lan-actor" data-role="host"><img alt=""><canvas width="64" height="64" hidden></canvas><small></small><span class="lan-loss" hidden></span><span class="lan-hit-count" hidden></span></div><div class="lan-actor" data-role="guest"><img alt=""><canvas width="64" height="64" hidden></canvas><small></small><span class="lan-loss" hidden></span><span class="lan-hit-count" hidden></span></div><canvas class="lan-magic" aria-hidden="true"></canvas></div>
   <p class="lan-result" role="status"></p><p class="lan-feedback"></p>
   <div class="lan-controls"><div class="lan-dpad" aria-label="Di chuyển"></div><small>Phím mũi tên / WASD · Skill 1–6<br>Cần trái · nút Skill · giữ cò phím tắt + Skill để đổi Pokémon<br><span class="lan-pad-state"></span></small></div>
   <div class="lan-skill-grid" aria-label="Sáu kỹ năng"></div>
   <div class="lan-party-grid" aria-label="Đổi Pokémon"></div>`;
  const q=s=>container.querySelector(s),board=q('.lan-arena-board'),canvas=q('canvas'),ctx=canvas.getContext('2d');
  board.style.setProperty('--board-aspect',w+' / '+h);
  board.style.setProperty('--tile-width',100/w+'%');board.style.setProperty('--tile-height',100/h+'%');
  canvas.width=w*16;canvas.height=h*16;
  const magic=q('.lan-magic'),mg=magic.getContext('2d');magic.width=w*32;magic.height=h*32;mg.imageSmoothingEnabled=false;
  let fxTick=-1,fxDigest=null;const magicEvents=[],missiles=[],sequences=root.BBTKArenaSourceFX.createSequenceFX(),support=root.BBTKArenaSourceFX.createSupportFX(),storms=root.BBTKArenaSourceFX.createStormFX(rows,metronomeMatrices);
  function clearFX(){fxTick=-1;fxDigest=null;sequences.reset();support.reset();storms.reset();magicEvents.length=0;missiles.length=0;mg.clearRect(0,0,magic.width,magic.height);magic.dataset.effect='';magic.dataset.projectile='';}
  function updateFX(f,results){
   if(fxDigest!==f.digest||f.tick<fxTick){clearFX();fxDigest=f.digest;}
   if(f.tick!==fxTick){fxTick=f.tick;
    const queue=p=>{
     for(const e of p.magic){if(magicEvents.length>=96)magicEvents.shift();magicEvents.push({...e,born:f.clockMs+(e.delay||0),start:null});}
     for(const e of p.projectiles){
      // Bounded independent storm pool; ordinary projectiles keep their
      // existing 16 slots. Dropped decorative art never changes a hit.
      const same=x=>!!x.storm===!!e.storm,limit=e.storm?64:16;
      if(missiles.filter(same).length>=limit)missiles.splice(missiles.findIndex(same),1);
      missiles.push({...e,born:f.clockMs+(e.delay||0),start:null});
     }
    };
    queue(sequences.update(f,results,moveFor,passiveMoveFor));
    queue(support.update(f,results,moveFor,passiveMoveFor));
    queue(storms.update(f,results,moveFor,passiveMoveFor));
    queue(root.BBTKArenaSourceFX.confirmedAreaFX(results,f));
    for(const r of results){
    if(r.transform||!r.accepted||!['cast','passive'].includes(r.type)||!['host','guest'].includes(r.role))continue;
    const a=f[r.role],b=f[other(r.role)],m=r.type==='passive'?passiveMoveFor?.(a.key,r.moveIndex):moveFor(a.key,r.moveIndex);
    const plan=root.BBTKArenaSourceFX.plan(m,{x:a.x,y:a.y,z:0,sourceName:a.key},{x:b.x,y:b.y,z:0});
    if(!plan||['body-slam','selfdestruction','dynamic-special'].includes(plan.kind)||plan.kind==='buff'&&(r.type==='passive'||r.reason==='target-fainted')||plan.kind==='heal'&&r.reason!=='ok')continue;
    queue(plan);
   }}
   mg.clearRect(0,0,magic.width,magic.height);const rendered=[],shots=[];
   for(let i=magicEvents.length-1;i>=0;i--){const e=magicEvents[i],{meta,image}=fxSheet(e.id)??{};
    if(e.start===null){if(f.clockMs-e.born>1500){magicEvents.splice(i,1);continue;}if(!meta||!image?.complete||!image.naturalWidth)continue;e.start=f.clockMs;}
    const n=Math.floor((f.clockMs-e.start)/75);if(!meta||n>=meta.frames){magicEvents.splice(i,1);continue;}
    if(!image?.complete||!image.naturalWidth)continue;
    mg.drawImage(image,n*meta.w,0,meta.w,meta.h,(e.x+1)*32-meta.w,(e.y+1)*32-meta.h,meta.w,meta.h);rendered.push(e.id);
   }
   for(let i=missiles.length-1;i>=0;i--){const e=missiles[i];
    if((e.start===null||e.storm)&&e.owner&&(f[e.owner.role].member!==e.owner.member||f[other(e.owner.role)].member!==e.owner.target||f[e.owner.role].hp<=0||e.storm&&f[other(e.owner.role)].hp<=0)){missiles.splice(i,1);continue;}
    if(f.clockMs<e.born)continue;
    const cell=projectileCell?.(e.id,e.from,e.to);
    if(e.start===null){if(f.clockMs-e.born>1500){missiles.splice(i,1);continue;}if(!cell?.image)continue;e.start=f.clockMs;}
    const duration=root.BBTKProjectiles.duration(e.from,e.to),t=(f.clockMs-e.start)/duration;
    if(t>=1){missiles.splice(i,1);continue;}if(!cell?.image)continue;
    const {image,meta}=cell,[dx,dy]=meta.displacement??[0,0],x=e.from.x+(e.to.x-e.from.x)*t,y=e.from.y+(e.to.y-e.from.y)*t;
    mg.drawImage(image,(x+1)*32-meta.w-dx,(y+1)*32-meta.h-dy,meta.w,meta.h);shots.push(e.id);
   }
   magic.dataset.effect=rendered.join(',');magic.dataset.projectile=shots.join(',');
  }
  const cloneNodes=new Map();
  function clearClones(){for(const node of cloneNodes.values())node.remove();cloneNodes.clear();board.dataset.cloneCount='0';}
  function drawClones(frame,local){
   const now=frame.clockMs,live=(frame.clones||[]).filter(c=>c.hp>0&&c.until>now),ids=new Set(live.map(c=>c.id));
   for(const [id,node]of cloneNodes)if(!ids.has(id)){node.remove();cloneNodes.delete(id);}
   for(const c of live){
    let node=cloneNodes.get(c.id);
    if(!node){node=doc.createElement('div');node.className='lan-actor lan-clone';node.dataset.clone=c.id;node.style.opacity='.68';node.append(doc.createElement('img'),doc.createElement('canvas'),doc.createElement('small'));const cv=node.querySelector('canvas');cv.width=cv.height=64;board.insertBefore(node,magic);cloneNodes.set(c.id,node);}
    node.style.left=c.x*100/w+'%';node.style.top=c.y*100/h+'%';node.dataset.local=String(c.role===local);node.dataset.hp=String(percent(c.hp));
    const pose={name:c.hurtUntil>now?'Hurt':c.walkUntil>now?'Walk':'Idle',age:c.hurtUntil>now?Math.max(0,now-(c.hurtUntil-350)):c.walkUntil>now?Math.max(0,now-(c.walkUntil-350)):now,direction:[4,2,0,6][c.dir]??0,loop:c.hurtUntil<=now||!c.hurtUntil};
    const cv=node.querySelector('canvas'),img=node.querySelector('img'),rendered=root.BBTKLANVisual.draw(cv,catalog[c.key],pose,sheet,outfitCell);
    cv.hidden=!rendered;img.hidden=!!rendered;if(!rendered)setImage(img,c.key);
    node.dataset.spriteVariant=rendered?.variant??'fallback';node.querySelector('small').textContent=percent(c.hp)+'%';
   }
   board.dataset.cloneCount=String(live.length);
  }
  function drawField(walls=[],now=0){
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){ctx.fillStyle=rows[y][x]==='#'?'#78867a':rows[y][x]==='X'?'#aa8c82':(x+y)%2?'#dce6d5':'#e4eadc';ctx.fillRect(x*16,y*16,16,16);ctx.strokeStyle='#0000000c';ctx.strokeRect(x*16,y*16,16,16);}
   ctx.imageSmoothingEnabled=false;let rendered=0;
   for(const wall of walls){
    if(wall.until<=now||![2128,2129].includes(wall.cid))continue;
    ctx.fillStyle='#78867a';ctx.fillRect(wall.x*16,wall.y*16,16,16);
    const cell=itemCell?.(wall.cid,wall.x,wall.y,now);
    if(cell?.image){const m=cell.meta,[dx,dy]=m.displacement||[0,0];ctx.drawImage(cell.image,(wall.x+1)*16-(m.w+dx)/2,(wall.y+1)*16-(m.h+dy)/2,m.w/2,m.h/2);rendered++;}
   }
   board.dataset.wallCount=String(walls.length);board.dataset.nativeWalls=String(rendered);
  }
  drawField();
  let state=null,held=null,disposed=false,lastMessageTick=-1,lastSentTick=-1,padMove=[0,0],pendingPad=null;
  const padReader=root.BBTKLANPad.create(),visuals=root.BBTKLANVisual.create();
  const pressed=new Map(),actors={host:q('[data-role=host]'),guest:q('[data-role=guest]')},skillButtons=[],partyButtons=[],moveButtons=[];
  const button=(label,where)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;where.append(b);return b;};
  const name=key=>catalog[key]?.name??key;
  function setImage(img,key){
   if(img.dataset.key===key)return;
   img.dataset.key=key;
   let src='';try{src=sprite(catalog[key])||'';}catch{}
   if(typeof src==='string'&&src)img.src=src;else img.removeAttribute('src');
  }
  const active=()=>!!state&&state.phase==='active'&&state.frame&&!state.frame.outcome&&!state.closed;
  function command(kind,...args){
   if(!active())return false;
   try{return !!send(kind,...args);}catch{return false;}
  }
  function movement(){
   if(held)return held;
   let dx=0,dy=0;for(const v of pressed.values()){dx+=v[0];dy+=v[1];}
   return dx||dy?[Math.sign(dx),Math.sign(dy)]:padMove;
  }
  function drive(){
   if(!active())return;
   const f=state.frame,side=f[state.role],d=movement();
   if(pendingPad){const a=pendingPad,button=a.kind==='cast'?skillButtons[a.slot]:partyButtons[a.slot];
    if(a.member!==side.member||f.clockMs>a.until||button.disabled||button.hidden)pendingPad=null;
    else {if(lastSentTick===f.tick)return;if(command(a.kind,a.slot)){lastSentTick=f.tick;pendingPad=null;}return;}
   }
   if((!d[0]&&!d[1])||side.hp<=0||f.clockMs+50<side.nextAt||lastSentTick===f.tick)return;
   if(command('move',...d))lastSentTick=f.tick;
  }
  function release(){held=null;pressed.clear();padMove=[0,0];pendingPad=null;padReader.reset();const label=q('.lan-pad-state');label.dataset.armed='false';label.textContent='Thả nút và cần để bắt đầu';}
  function pollPad(pads,config,focused){
   const r=padReader.sample(pads,config,!!active()&&focused&&!doc.hidden);padMove=r.move;
   const label=q('.lan-pad-state');label.dataset.armed=String(r.armed);label.dataset.connected=String(r.connected);label.textContent=r.connected?(r.armed?'Tay cầm đã kết nối':'Thả nút và cần để bắt đầu'):'Không dùng tay cầm';
   if(!r.connected||!r.armed){pendingPad=null;return;}
   if(r.action&&active()){const a=r.action,button=a.kind==='cast'?skillButtons[a.slot]:partyButtons[a.slot],f=state.frame;
    if(!pendingPad&&!button.disabled&&!button.hidden)pendingPad={...a,member:f[state.role].member,until:f.clockMs+350};
   }
   drive();
  }
  function keydown(e){
   if(!active()||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName??''))return;
   const key=e.key.length===1?e.key.toLowerCase():e.key;
   if(keys[key]){e.preventDefault();pressed.set(key,keys[key]);drive();}
   else if(/^[1-6]$/.test(key)){e.preventDefault();if(!e.repeat&&!skillButtons[Number(key)-1].disabled)command('cast',Number(key)-1);}
  }
  function keyup(e){const key=e.key.length===1?e.key.toLowerCase():e.key;if(keys[key]){e.preventDefault();pressed.delete(key);}}
  for(const [dx,dy,label] of directions){
   const b=button(label,q('.lan-dpad'));b.setAttribute('aria-label','Di chuyển '+label);b.dataset.dx=String(dx);b.dataset.dy=String(dy);moveButtons.push(b);
   if(!dx&&!dy){b.disabled=true;continue;}
   b.addEventListener('pointerdown',e=>{if(!active()||e.button!==0)return;e.preventDefault();held=[dx,dy];try{b.setPointerCapture(e.pointerId);}catch{}drive();});
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{held=null;});
   b.addEventListener('click',e=>{if(e.detail===0){held=[dx,dy];drive();held=null;}});
  }
  for(let i=0;i<6;i++){
   const b=button('',q('.lan-skill-grid'));b.dataset.skill=String(i);b.append(doc.createElement('strong'),doc.createElement('small'));b.onclick=()=>command('cast',i);skillButtons.push(b);
   const m=button('',q('.lan-party-grid'));m.dataset.party=String(i);m.append(doc.createElement('img'),doc.createElement('small'));m.onclick=()=>command('switchMember',i);partyButtons.push(m);
  }
  const releasePointer=()=>{held=null;};
  // A pointer may leave the shadow dialog or lose capture during a focus
  // transition. Capture-level cleanup prevents a stale held D-pad overriding
  // keyboard/gamepad movement even if the button never sees pointerup.
  root.addEventListener('pointerup',releasePointer,true);root.addEventListener('pointercancel',releasePointer,true);
  root.addEventListener('blur',release);doc.addEventListener('visibilitychange',release);
  function update(v,results=[]){
   if(disposed)return;
   state=v;const f=v?.frame,show=!!f&&!v.closed;container.hidden=!show;
   if(!show){release();visuals.reset();clearFX();clearClones();lastSentTick=-1;lastMessageTick=-1;q('.lan-feedback').textContent='';return;}
   const local=v.role,enemy=other(local),ready=active(),own=f[local],now=f.clockMs,poses=visuals.update(f,results,moveFor,passiveMoveFor);
   if(f.walls?.length||board.dataset.wallCount!=='0')drawField(f.walls||[],now);
   for(const [role,node] of Object.entries(actors)){
    const side=f[role];node.style.left=side.x*100/w+'%';node.style.top=side.y*100/h+'%';node.dataset.x=String(side.x);node.dataset.y=String(side.y);node.dataset.key=side.key;node.dataset.ko=String(side.hp<=0);node.dataset.local=String(role===local);
    const img=node.querySelector('img'),spriteCanvas=node.querySelector('canvas'),pose=poses[role],rendered=root.BBTKLANVisual.draw(spriteCanvas,catalog[side.key],pose,sheet,outfitCell);
    spriteCanvas.hidden=!rendered;img.hidden=!!rendered;
    if(!rendered)setImage(img,side.key);
    node.dataset.pose=pose.name;node.dataset.facing=String(pose.direction);node.dataset.spriteFrame=rendered?String(rendered.frame):'';node.dataset.spriteVariant=rendered?.variant??'fallback';
    const loss=node.querySelector('.lan-loss');loss.hidden=!(pose.loss>0);loss.textContent=pose.loss>0?'-'+pose.loss:'';
    const hitCount=node.querySelector('.lan-hit-count');hitCount.hidden=!(pose.hitCount>0);hitCount.textContent=pose.hitCount>0?pose.hitCount+' HITS':'';
    node.querySelector('small').textContent=name(side.key);
   }
   drawClones(f,local);updateFX(f,results);
   for(const [label,role] of [['own',local],['other',enemy]]){
    const side=f[role],node=q('[data-side='+label+']'),member=side.team[side.slot],roster=role===local?v.local:v.remote;
    node.querySelector('strong').textContent=(label==='own'?'Bạn: ':'Đối thủ: ')+(side.form?name(side.baseKey)+' → '+name(side.key)+' ('+side.form.percent+'%)':name(side.key))+' · Lv '+roster.team[side.slot].level;
    node.querySelector('progress').value=percent(side.hp);node.querySelector('progress').setAttribute('aria-label',label==='own'?'HP của bạn':'HP đối thủ');
    const status=Object.entries(member.statuses).filter(([,x])=>x.until>now).map(([k])=>k);
    node.querySelector('p').textContent=percent(side.hp)+'% HP'+(status.length?' · '+status.join(', '):'');
    node.dataset.low=String(side.hp<25);
   }
   const current=own.team[own.slot],kit=own.form?root.BBTKLANDirectCombat.describeCombatKit(catalog[own.key],{level:v.local.team[own.slot].level}):v.localKit[own.slot];
   for(let i=0;i<6;i++){
    const b=skillButtons[i],skill=kit.active[i],cd=skill?Math.max(0,(current.recharge[skill.index]||0)-now):0;
    const needsClones=skill&&root.BBTKCombat.norm(skill.name)==='teamslice'&&(f.clones||[]).filter(c=>c.owner===own.member&&c.hp>0&&c.until>now).length<2;
    const invalidCopy=skill?.kind==='transform'&&!root.BBTKLANDirectCombat.transformTarget(catalog,f[enemy].baseKey??f[enemy].key);
    const why=!skill?'Trống':!skill.supported?'Chưa hỗ trợ':!skill.learned?'Lv '+skill.level:invalidCopy?'Không thể sao chép':needsClones?'Cần 2 bản sao':cd>0?(cd/1000).toFixed(1)+'s':'Sẵn sàng';
    b.querySelector('strong').textContent=skill?skill.name:String(i+1);b.querySelector('small').textContent=why;b.setAttribute('aria-label',skill?skill.name+' · '+why:'Skill '+(i+1)+' · Trống');
    b.disabled=!ready||own.hp<=0||!skill?.usable||invalidCopy||needsClones||cd>0||now<own.castAt||now<own.swapAt||!!own.timeline;
    b.dataset.remaining=String(cd);
    const m=partyButtons[i],member=v.local.team[i],hp=own.team[i]?.hp??0;m.hidden=!member;m.disabled=!ready||i===own.slot||hp<=0||now<own.nextAt;
    m.dataset.current=String(i===own.slot);m.dataset.hp=String(percent(hp));
    if(member){setImage(m.querySelector('img'),member.key);m.querySelector('small').textContent=percent(hp)+'%';m.setAttribute('aria-label','Đổi sang '+name(member.key)+' · '+percent(hp)+'% HP');}
   }
   for(const b of moveButtons)b.disabled=!ready||own.hp<=0||(b.dataset.dx==='0'&&b.dataset.dy==='0');
   const result=q('.lan-result');
   result.textContent=v.terminal?(v.terminal.outcome==='draw'?'Hòa':v.terminal.outcome===local?'Chiến thắng!':'Thua trận'):f.outcome?'Đang xác nhận kết quả…':'';
   const feedback=q('.lan-feedback'),mine=results.find(x=>x.role===local&&x.type==='cast');
   if(mine){feedback.textContent=mine.accepted?(mine.reason==='immune'?reasons.immune:'Đã thi triển skill'):(reasons[mine.reason]??'Không thể thi triển');lastMessageTick=f.tick;}
   else if(lastMessageTick>=0&&f.tick-lastMessageTick>40){feedback.textContent='';lastMessageTick=-1;}
   if(ready)drive();else release();
  }
  function destroy(){if(disposed)return;disposed=true;release();root.removeEventListener('pointerup',releasePointer,true);root.removeEventListener('pointercancel',releasePointer,true);root.removeEventListener('blur',release);doc.removeEventListener('visibilitychange',release);state=null;container.replaceChildren();}
  return Object.freeze({update,keydown,keyup,pollPad,release,destroy});
 }
 root.BBTKLANArenaUI=Object.freeze({mount});
})(typeof globalThis!=='undefined'?globalThis:this);
