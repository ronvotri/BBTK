/* Native diagnostics deliberately remain distinct from browser Gamepad traces. */
function openNativePadDiagnostics(){
 if(window.BBTK_NATIVE_CONTAINER!=='android'||!window.BBTKNativePad)return;
 let dialog=$('bbtkNativePadDialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='bbtkNativePadDialog';dialog.style.cssText='max-width:min(94vw,650px);max-height:90dvh;overflow:auto';
  const title=document.createElement('h3');title.textContent='RG Cube — chẩn đoán Android native';
  const help=document.createElement('p');help.textContent='Bấm L2, R2, rồi giữ mỗi cò + A. Dữ liệu dưới đây lấy từ Android, không phải Chrome. Trục analog mới chỉ ghi nhận; chưa đoán mapping.';
  const data=document.createElement('pre');data.id='bbtkNativePadLive';data.style.cssText='font:12px monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:38vh;overflow:auto';
  const copy=document.createElement('button');copy.textContent='Sao chép JSON native';copy.onclick=async()=>{const text=JSON.stringify(BBTKNativePad.recording(),null,2);try{await navigator.clipboard.writeText(text);data.textContent='Đã sao chép.\n'+text;}catch{const box=document.createElement('textarea');box.value=text;box.style.cssText='width:95%;height:150px';dialog.append(box);box.focus();box.select();}};
  const close=document.createElement('button');close.textContent='Đóng';close.onclick=()=>dialog.close();dialog.append(title,help,data,copy,close);document.body.append(dialog);dialog.addEventListener('close',()=>syncOverlayPause());dialog.addEventListener('cancel',()=>queueMicrotask(syncOverlayPause));
 }
 dialog.showModal();syncOverlayPause();const render=()=>{if(!dialog.open)return;const s=BBTKNativePad.snapshot();$('bbtkNativePadLive').textContent=s?JSON.stringify(s,null,2):'Chưa nhận sự kiện native. Bấm một nút trên tay cầm. Dữ liệu chưa được xác nhận trên RG Cube thật.';setTimeout(render,200);};render();
}

/* Whole-package updates; Web service workers remain separate. */
window.BBTKNativeUpdateSave=function(){try{
 if(!window.BBTK_NATIVE_CONTAINER||characterSwitching||characterReloadPending||world.travelling||world.travelState()||world.path.length||world.autoAttack||world.pendingCast||world.gymBattle||world._practice||world.storyState().arena?.active||world.storyState().arena?.pendingReturn)return false;
 if(world.target?.alive||world.wild.some(w=>w.alive&&w.attackAt&&w.z===world.player.z&&world.distance(world.player,w)<=14))return false;
 const state=world.save(),value=JSON.stringify(state);persistCharacterSave(state);localStorage.setItem(STORAGE,value);return localStorage.getItem(STORAGE)===value;
}catch{return false;}};
window.BBTKNativeImportSave=text=>{if(window.BBTK_NATIVE_CONTAINER!=='android'||typeof text!=='string'||text.length>4000000)return Promise.resolve(false);return $('saveFile').onchange({target:{files:[new File([text],'PokeBBTK-save.json',{type:'application/json'})],value:''}});};
if(window.BBTK_NATIVE_CONTAINER){
 const android=window.BBTK_NATIVE_CONTAINER==='android',api=window.BBTKNativeDesktop;
 const section=document.createElement('section');section.id='nativeUpdates';section.innerHTML='<h3>CẬP NHẬT ỨNG DỤNG</h3><p id="nativeUpdateStatus" role="status"></p><button id="nativeCheck">Kiểm tra bản ứng dụng</button><button id="nativeDownload" hidden>Tải bản đã xác minh</button><button id="nativeApply" hidden>Lưu và cài bản mới</button><label><input id="nativeAuto" type="checkbox"> Tự tải khi có bản mới</label>';
 document.querySelector('[data-panel="settings"]').append(section);
 const invoke=async(command,arg)=>{if(android){if(command==='status')return JSON.parse(BBTKNativeHost.updateStatus());BBTKNativeHost.update(command,JSON.stringify(arg??null));return JSON.parse(BBTKNativeHost.updateStatus());}if(!api)throw Error('Native updater unavailable');return command==='auto'?api.setAuto(arg):api[command]();};
 const drawNative=s=>{const messages={disabled:'Bản candidate · kênh cập nhật chưa được bật.',idle:'Sẵn sàng kiểm tra.',checking:'Đang kiểm tra chữ ký bản mới…',available:'Có bản ứng dụng mới: build '+s.latestBuild,downloading:'Đang tải '+Math.round(s.bytes/1048576)+' / '+Math.round(s.total/1048576)+' MB',ready:'Bản mới đã xác minh. Kết thúc chiến đấu rồi lưu và cài.',current:'Đang dùng bản ứng dụng hiện tại.',error:'Chưa cập nhật được: '+s.error};$('nativeUpdateStatus').textContent='BBTK v0.1.35 · build '+s.build+' · '+(messages[s.phase]||s.phase)+(s.error&&s.phase!=='error'?' · '+s.error:'');$('nativeAuto').checked=s.auto;$('nativeAuto').disabled=!s.enabled;$('nativeDownload').hidden=s.phase!=='available';$('nativeApply').hidden=!s.ready;$('nativeCheck').disabled=s.phase==='checking'||s.phase==='downloading';};
 async function command(name,arg){try{if(name==='apply'&&!BBTKNativeUpdateSave())throw Error('Hãy kết thúc chiến đấu/di chuyển và kiểm tra dung lượng lưu trước khi cập nhật.');drawNative(await invoke(name,arg));}catch(e){$('nativeUpdateStatus').textContent=e.message;}}
 $('nativeCheck').onclick=()=>command('check');$('nativeDownload').onclick=()=>command('download');$('nativeApply').onclick=()=>command('apply');$('nativeAuto').onchange=()=>command('auto',$('nativeAuto').checked);
 $('updateButton').onclick=()=>command('check');checkGameUpdate=()=>command('check');$('offlineButton').textContent='Dữ liệu offline đã có trong ứng dụng';$('offlineButton').onclick=()=>{$('offlineStatus').textContent='Không cần tải lại dữ liệu. Xuất/nhập JSON để chuyển save giữa Chrome và ứng dụng.';};
 const fullscreenLabel=enabled=>{$('fullscreenButton').textContent=enabled?'Thoát toàn màn hình':'Bật toàn màn hình';};
 if(android){fullscreenLabel(BBTKNativeHost.isFullscreen?.()??true);$('fullscreenButton').onclick=()=>BBTKNativeHost.toggleFullscreen();window.addEventListener('bbtk-native-fullscreen',e=>fullscreenLabel(e.detail?.enabled===true));}else if(api?.toggleFullscreen)$('fullscreenButton').onclick=async()=>fullscreenLabel(await api.toggleFullscreen());
 // Check/download in the background; applying always remains an explicit safe-save action.
 const notice=document.createElement('button');notice.id='nativeUpdateNotice';notice.hidden=true;notice.textContent='Bản mới đã tải · Lưu và cài';notice.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2000;max-width:85vw';notice.onclick=()=>command('apply');document.body.append(notice);
 const refresh=async()=>{try{const s=await invoke('status');drawNative(s);notice.hidden=!s.ready;}catch{}};
 const backgroundCheck=async()=>{if(document.hidden||navigator.onLine===false)return;try{const s=await invoke('status');if(s.enabled&&s.auto&&!['checking','downloading','ready'].includes(s.phase))await invoke('check');}catch{}await refresh();};
 refresh();setTimeout(backgroundCheck,3000);setInterval(backgroundCheck,15*60*1000);window.addEventListener('online',backgroundCheck);setInterval(refresh,1500);
}
