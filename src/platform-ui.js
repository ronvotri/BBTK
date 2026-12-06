const fullscreenElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
function fullscreenState(){$('fullscreenButton').textContent=fullscreenElement()?'Thoát toàn màn hình':'Bật toàn màn hình';resize();}
$('fullscreenButton').onclick=async()=>{
 try{
  if(fullscreenElement()){if(document.exitFullscreen)await document.exitFullscreen();else document.webkitExitFullscreen();}
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen({navigationUI:'hide'});
  else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
  else throw Error('unsupported');
  $('fullscreenStatus').textContent=fullscreenElement()?'Đang chơi toàn màn hình. Dùng nút này hoặc phím Esc để thoát.':'';fullscreenState();
 }catch{$('fullscreenStatus').textContent='Trình duyệt này chưa cho bật toàn màn hình. Bạn có thể thêm BBTK vào màn hình chính và mở từ biểu tượng game.';}
};
document.addEventListener('fullscreenchange',fullscreenState);document.addEventListener('webkitfullscreenchange',fullscreenState);
window.visualViewport?.addEventListener('resize',resize);
let updateRegistration=null,reloadingUpdate=false;
function offerUpdate(){if(updateRegistration?.waiting){$('updateStatus').textContent='Có bản mới. Lưu tiến trình rồi tải lại để cập nhật.';$('updateButton').textContent='Lưu và cập nhật';}}
async function checkGameUpdate(){
 if(!('serviceWorker' in navigator)||location.protocol==='file:'){$('updateStatus').textContent='Bản file offline: tải ZIP mới để cập nhật. Save JSON cũ vẫn dùng được.';return;}
 try{
  updateRegistration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
  updateRegistration.addEventListener('updatefound',()=>{const worker=updateRegistration.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed')offerUpdate();});});
  await updateRegistration.update();offerUpdate();if(!updateRegistration.waiting)$('updateStatus').textContent='Đang dùng BBTK'+(D.appVersion?' v'+D.appVersion:'')+'. Bản offline mới sẽ sẵn sàng sau khi tải dữ liệu xong.';
 }catch{$('updateStatus').textContent='Chưa kiểm tra cập nhật được. Bạn vẫn có thể tiếp tục chơi.';}
}
$('updateButton').onclick=async()=>{if(updateRegistration?.waiting){save();reloadingUpdate=true;updateRegistration.waiting.postMessage({type:'SKIP_WAITING'});}else await checkGameUpdate();};
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloadingUpdate)location.reload();});
if(location.protocol==='https:'&&!window.BBTK_NATIVE_CONTAINER)checkGameUpdate();
