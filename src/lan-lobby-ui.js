/* Explicitly mounted internal preview; never injected into production HTML.
 * Caller owns gameplay pause/input isolation; no world mutation or save writes. */
(function(root){
 'use strict';
 const errors={'incompatible-rules':'Hai máy không cùng dữ liệu chiến đấu hoặc đấu trường.','pairing-timeout':'Quá thời gian kết nối.','connection-lost':'Mất kết nối.','peer-left':'Đối thủ đã rời phòng.','invalid-team-selection':'Hãy chọn từ 1 đến 6 Pokémon.','invalid-local-approval':'Đội hình đã thay đổi hoặc chưa sẵn sàng.'};
 const stateLabels={idle:'Chọn đội hình',pairing:'Đang kết nối',handshake:'Đang kiểm tra phiên bản',negotiating:'Đang kiểm tra đội hình',lobby:'Kiểm tra đội hình',locking:'Đang khóa đội hình',locked:'Đội hình đã khóa',closed:'Phòng đã đóng'};
 function mount({world,arena,opponent=null,parent=root.document.body}){
  if(!world?.team?.length||!root.BBTKLANLobby)throw Error('missing-preview-game');
  const doc=parent.ownerDocument,host=doc.createElement('section'),shadow=host.attachShadow({mode:'open'});
  host.dataset.bbtkLanPreview='true';
  shadow.innerHTML=`<style>
   *{box-sizing:border-box} [hidden]{display:none!important}
   dialog{color:#222;background:#fafafa;border:1px solid #aaa;border-radius:14px;padding:16px;width:min(680px,94vw);max-width:94vw;max-height:90dvh;overflow:auto;font:14px/1.45 system-ui,sans-serif}
   dialog::backdrop{background:rgba(0,0,0,.55)} h2,h3,p{margin:0 0 8px} h2{font-size:20px}h3{font-size:15px}
   .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}.row>*{min-width:0}
   .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.team{background:white;border:1px solid #ccc;border-radius:8px;padding:8px;overflow-wrap:anywhere}
   .member{padding:5px 0;border-top:1px solid #ddd}.skill{font-size:12px;color:#565656}.warning{color:#8a4f00}
   label{display:block;font-weight:600;margin:5px 0}input,textarea,button{font:inherit;border:1px solid #aaa;border-radius:6px;padding:8px;color:#222;background:white}
   input[type=text],textarea{width:100%;min-width:0}textarea{resize:vertical;min-height:65px}button{min-height:44px;cursor:pointer}button:disabled{opacity:.45;cursor:default}
   fieldset{margin:8px 0;border:1px solid #ccc;border-radius:8px;padding:8px}legend{font-weight:600}input[type=checkbox]{width:19px;height:19px;vertical-align:middle}
   #status{font-weight:700} #notice{min-height:1.4em} #exit{margin-left:auto}
   @media(max-width:480px){dialog{padding:12px}.grid{grid-template-columns:1fr}.row button{flex:1}#exit{flex:0 0 auto}}
  </style><dialog aria-labelledby="lanTitle">
   <div class="row"><h2 id="lanTitle">Đấu trường · Thử nghiệm</h2><button id="exit" type="button">Đóng</button></div>
   <p id="status" role="status" data-testid="lan-status">Chọn đội hình</p>
   <p id="notice" class="warning" role="alert"></p>
   <section id="setup">
    <label for="playerName">Tên huấn luyện viên</label><input id="playerName" type="text" maxlength="32" value="Huấn luyện viên" autocomplete="off">
    <fieldset><legend>Chọn 1–6 Pokémon</legend><div id="choices"></div></fieldset>
    <label for="offerIn">Mã phòng của chủ phòng (nếu tham gia)</label><textarea id="offerIn" spellcheck="false"></textarea>
    <div class="row"><button id="host" type="button">Tạo phòng</button><button id="join" type="button">Tham gia phòng</button><button id="ai" type="button" hidden>Đấu AI (offline)</button></div>
   </section>
   <section id="exchange" hidden>
    <label id="codeLabel" for="codeOut">Mã kết nối</label><textarea id="codeOut" readonly spellcheck="false"></textarea><button id="copy" type="button">Sao chép mã</button>
    <section id="hostAnswer" hidden><label for="answerIn">Mã phản hồi từ khách</label><textarea id="answerIn" spellcheck="false"></textarea><button id="connect" type="button">Kết nối</button></section>
   </section>
   <div id="teams" class="grid" hidden><section id="own" class="team"></section><section id="other" class="team"></section></div>
   <div class="row" id="actions" hidden><button id="approve" type="button">Xác nhận đội hình</button><button id="start" type="button">Bắt đầu trận</button><button id="reset" type="button">Rời phòng / Chọn lại</button></div>
   <section id="arenaPanel" hidden></section>
  </dialog>`;
  const $=id=>shadow.getElementById(id),dialog=shadow.querySelector('dialog');
  let lobby=null,busy=false,disposed=false,code='',notice='',reason='',restorePad=()=>{};
  let padFocus=true;
  const el=(tag,value)=>{const n=doc.createElement(tag);if(value!==undefined)n.textContent=String(value);return n;};
  const nameOf=key=>world.catalog?.[key]?.name??key;
  const arenaPanel=root.BBTKLANArenaUI.mount({container:$('arenaPanel'),arena,catalog:world.catalog,metronomeMatrices:root.BBTKContent.compileSourceVisuals(D.content).matrices,send:(kind,...args)=>lobby?.[kind](...args),sprite:s=>{if(!s)return '';return (typeof pokemonBodySprite==='function'&&pokemonBodySprite(s))||(!s.shiny&&typeof portrait==='function'?portrait(s):'');},
   sheet:(s,name)=>{
    if(!s)return null;
    if(s.shinyFallbackKey){const art=shinyFallbackArt(s),n=name==='Shoot'?'Attack':name;return {meta:art?.animations?.[n],image:shinyFallbackImage(s,n),variant:'shiny-fallback'};}
    if(s.shinyPmdKey){const art=shinyPmdArt(s);return {meta:art?.animations?.[name],image:shinyPmdImage(s,name),variant:'shiny-pmd'};}
    if(s.shiny)return null; // never substitute a normal sheet for a Shiny.
    return {meta:D.pkmsvvSprites?.[s.id]?.[name],image:pmdImage(s.id,name),variant:'normal'};
   },outfitCell:(id,direction,age)=>{const entry=D.nativeWorld?.outfits[id];if(!entry)return null;const meta=entry.meta,row=[2,1,1,1,0,3,3,3][direction]??2,frame=Math.floor(Math.max(0,age)/125)%meta.frames;return {meta,row,frame,image:worldNativeCell('outfits',String(id),entry,root.BBTKNativeWorld.rect(meta,frame,row,0))};},moveFor:(key,index)=>root.BBTKCombat.profile(world.catalog[key]).active.find(m=>m.index===index),passiveMoveFor:(key,index)=>root.BBTKLANDirectCombat.reviewedPassivePlan(world.catalog[key],root.BBTKCombat.profile(world.catalog[key]).passive,D.sourceOwnedPassives).find(p=>p.move.index===index)?.move,fxSheet:id=>world.isCaptureEffect(id)?null:{meta:D.content?.effects?.[id],image:nativeImage('effects',id)},
   itemCell:(id,x,y,now)=>{const entry=D.nativeWorld?.items[id];if(!entry)return null;const meta=entry.meta;return {meta,image:worldNativeCell('items',String(id),entry,root.BBTKNativeWorld.rect(meta,Math.floor(now/500),x,y,0))};},
    projectileCell:(id,from,to)=>{const entry=D.nativeWorld?.projectiles[id];if(!entry)return null;const [px,py]=root.BBTKProjectiles.pattern(from,to);return {meta:entry.meta,image:worldNativeCell('projectiles',String(id),entry,root.BBTKNativeWorld.rect(entry.meta,0,px,py))};}});
  const picked=()=>Array.from($('choices').querySelectorAll('input:checked'),n=>Number(n.value));
  world.team.forEach((m,i)=>{const label=el('label'),input=el('input');input.type='checkbox';input.value=String(i);input.checked=true;input.dataset.testid='slot-'+i;label.append(input,doc.createTextNode(' '+nameOf(m.key)+' · Lv '+m.level));$('choices').append(label);});
  function team(node,roster,kit,ready,title){
   node.replaceChildren(el('h3',title+' · '+(ready?'Đã xác nhận':'Chưa xác nhận')));
   if(!roster){node.append(el('p','Chờ đối thủ'));return;}
   node.append(el('p',roster.name));
   roster.team.forEach((m,i)=>{
    const item=el('div');item.className='member';item.append(el('strong',nameOf(m.key)+' · Lv '+m.level+(m.boost?' · Boost '+m.boost:'')+(i===roster.active?' · Đang chọn':'')));
    const moves=kit?.[i],active=moves?.active??[],passive=moves?.passive??[],summary=el('div','Active '+active.filter(x=>x.usable).length+'/'+active.length+' · Passive '+passive.filter(x=>x.usable).length+'/'+passive.length);
    summary.className='skill';item.append(summary);
    for(const [label,rows] of [['Active',active],['Passive',passive]]){
     if(!rows.length)continue;
     const detail=el('details');detail.append(el('summary',label));
     for(const skill of rows){const row=el('div',skill.name+' · '+(!skill.supported?'Chưa hỗ trợ PvP':!skill.learned?'Chưa học (Lv '+skill.level+')':'Có thể dùng'));row.className='skill'+(!skill.usable?' warning':'');detail.append(row);}
     item.append(detail);
    }
    if(!active.some(x=>x.usable)){const warning=el('p','Chưa có active skill dùng được trong PvP.');warning.className='skill warning';item.append(warning);}
    node.append(item);
   });
  }
  function render(){
   if(disposed)return;
   const v=lobby?.view(),state=v?.state??'idle',phase=v?.phase??'idle',closed=!!v?.closed;
   $('status').dataset.state=state;$('status').dataset.phase=phase;$('status').dataset.mode=v?.mode??'lan';
   $('lanTitle').textContent=v?.mode==='ai'?'Đấu trường AI · Offline':'Đấu trường · Thử nghiệm';
   $('status').textContent=closed?(errors[reason]??'Phòng đã đóng'):(phase==='active'?'Trận đấu đã bắt đầu':phase==='finished'?'Trận đấu kết thúc':phase==='waiting'||phase==='preparing'?'Chờ đối thủ bắt đầu':stateLabels[state]??state);
   $('notice').textContent=notice;
   $('setup').hidden=!!lobby;$('exchange').hidden=closed||!code||state!=='pairing';
   $('codeOut').value=code;$('codeLabel').textContent=v?.role==='host'?'Mã phòng gửi cho khách':'Mã phản hồi gửi cho chủ phòng';
   $('hostAnswer').hidden=v?.role!=='host';$('connect').disabled=busy;
   $('teams').hidden=!v||closed||state==='idle'||!!v.frame;$('actions').hidden=!v;
   $('approve').hidden=!!v?.frame;$('start').hidden=!!v?.frame;
   if(v&&!closed&&!v.frame){team($('own'),v.local,v.localKit,v.localReady,'Đội của bạn');team($('other'),v.remote,v.remoteKit,v.remoteReady,v.mode==='ai'?'Đội AI':'Đội đối thủ');}
   else{$('own').replaceChildren();$('other').replaceChildren();}
   $('approve').disabled=busy||closed||state!=='lobby'||v.localReady||!v.digest;
   $('start').disabled=busy||closed||state!=='locked'||phase!=='idle';
   $('reset').disabled=busy;$('host').disabled=busy;$('join').disabled=busy;$('ai').hidden=!opponent;$('ai').disabled=busy;
   arenaPanel.update(v);
  }
  function clear(){
   const old=lobby;lobby=null;code='';reason='';notice='';$('answerIn').value='';$('offerIn').value='';old?.close();render();
  }
  function destroy(){if(disposed)return;disposed=true;restorePad();arenaPanel.destroy();const old=lobby;lobby=null;old?.close();dialog.close();host.remove();}
  async function run(action){
   if(busy||disposed)return;busy=true;notice='';render();
   try{await action();}catch(e){if(!disposed)notice=errors[e.code]??'Không thể thực hiện thao tác ('+String(e.code??e.message??'lỗi')+').';}
   finally{busy=false;render();}
  }
  function event(e){if(disposed)return;if(e.type==='closed')reason=e.reason;if(e.type==='movement-frame'){arenaPanel.update(lobby?.view(),e.results??[]);}else render();}
  async function pair(role){
   const slots=picked(),name=$('playerName').value.trim(),offer=$('offerIn').value.trim();
   if(!slots.length||slots.length>6)throw Object.assign(Error('invalid-team-selection'),{code:'invalid-team-selection'});
   if(!name)throw Error('Tên không được bỏ trống');
   if(role==='guest'&&!offer)throw Error('Chưa nhập mã phòng');
   const next=await (role==='ai'?root.BBTKOfflineDuel.create({world,name,slots,arena,opponent,onEvent:event}):root.BBTKLANLobby.create({world,name,slots,arena,onEvent:event}));
   if(disposed){next.close();return;}lobby=next;render();if(role==='ai')return;
   try{const result=role==='host'?await next.createOffer():await next.acceptOffer(offer);if(!disposed&&lobby===next&&!next.view().closed)code=result;}
   catch(e){if(!disposed&&lobby===next&&next.view().state==='idle'){lobby=null;next.close();reason='';}throw e;}
  }
  $('host').onclick=()=>run(()=>pair('host'));$('join').onclick=()=>run(()=>pair('guest'));$('ai').onclick=()=>run(()=>pair('ai'));
  $('connect').onclick=()=>run(async()=>{const answer=$('answerIn').value.trim();if(!answer)throw Error('Chưa nhập mã phản hồi');await lobby.acceptAnswer(answer);});
  $('approve').onclick=()=>run(()=>lobby.approve(lobby.view().digest));
  $('start').onclick=()=>run(()=>lobby.start());
  $('reset').onclick=clear;$('exit').onclick=destroy;
  $('copy').onclick=()=>run(async()=>{try{await root.navigator.clipboard.writeText(code);notice='Đã sao chép mã.';}catch{$('codeOut').focus();$('codeOut').select();notice='Mã đã được chọn, hãy sao chép thủ công.';}});
  dialog.addEventListener('cancel',e=>{e.preventDefault();destroy();});
  dialog.addEventListener('keydown',e=>{arenaPanel.keydown(e);e.stopPropagation();});
  dialog.addEventListener('keyup',e=>{arenaPanel.keyup(e);e.stopPropagation();});
  dialog.addEventListener('keypress',e=>e.stopPropagation());
  parent.append(host);dialog.showModal();
  // The installed game polls gamepads even while paused. Explicit preview
  // ownership intercepts that exact poll, including the lobby before battle.
  // No production code changes; restore the original and neutral gate on exit.
  if(typeof pollGamepad==='function'&&typeof padConfig==='function'&&typeof padReset==='function'){
   const original=pollGamepad,blur=()=>{padFocus=false;arenaPanel.release();},focus=()=>{padFocus=true;arenaPanel.release();};
   const takeover=()=>{let pads=[];try{pads=Array.from(root.navigator.getGamepads?.()??[]);}catch{}arenaPanel.pollPad(pads,padConfig(),padFocus);};
   padReset();pollGamepad=takeover;root.addEventListener('blur',blur);root.addEventListener('focus',focus);
   restorePad=()=>{root.removeEventListener('blur',blur);root.removeEventListener('focus',focus);if(pollGamepad===takeover){pollGamepad=original;padReset();}};
  }
  render();
  return Object.freeze({destroy});
 }
 root.BBTKLANLobbyUI=Object.freeze({mount});
})(typeof globalThis!=='undefined'?globalThis:this);
