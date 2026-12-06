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
