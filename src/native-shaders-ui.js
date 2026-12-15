/* Manual source-shader preview only. No gameplay shader assignment or unlock. */
let shaderPreviewRenderer=null,shaderPreviewToken=0,shaderPreviewKind=null,shaderPreviewColors=null;
const shaderPreviewDetails=$('shaderPreviewDetails'),shaderPreviewCanvas=$('shaderPreviewCanvas');
const shaderPreviewPanel=shaderPreviewDetails.closest('[data-panel="settings"]');
function shaderPreviewVisible(){return mobileMenuOpen&&!document.hidden&&shaderPreviewDetails.open&&!shaderPreviewPanel.hidden&&!shaderPreviewDetails.closest('[hidden],[inert]');}
function shaderPreviewRelease(){
 shaderPreviewToken++;shaderPreviewRenderer?.dispose();shaderPreviewRenderer=null;shaderPreviewKind=null;shaderPreviewColors=null;
 shaderPreviewCanvas.hidden=true;
}
function shaderPreviewStatus(message){$('shaderPreviewStatus').textContent=message;}
function shaderPreviewDraw(){
 if(!shaderPreviewRenderer||!shaderPreviewKind)return;
 try{
  const effect=$('shaderPreviewMode').value==='rainbow'?'rainbow':'default',time=Number($('shaderPreviewTime').value);
  shaderPreviewRenderer.render(shaderPreviewKind+'_'+effect,time,shaderPreviewColors);
  $('shaderPreviewTimeValue').textContent=time.toFixed(1)+' giây';shaderPreviewCanvas.hidden=false;
 }catch(error){shaderPreviewRelease();shaderPreviewStatus('Không hiển thị được shader trên thiết bị này. Game vẫn dùng đồ họa thường.');}
}
async function shaderPreviewImage(src){
 const image=new Image();image.src=src;await image.decode();return image;
}
async function shaderPreviewPrepare(){
 shaderPreviewRelease();if(!shaderPreviewVisible()||document.body.dataset.ready!=='true')return;
 const token=shaderPreviewToken,kind=$('shaderPreviewKind').value==='outfit'?'outfit':'map';
 shaderPreviewStatus('Đang nạp dữ liệu shader gốc...');
 let renderer=null;
 try{
  const pack=D.nativeShaders;
  if(!pack)throw Error('No native shader pack');
  const effect=await shaderPreviewImage(pack.rainbow.src);
  if(effect.naturalWidth!==pack.rainbow.width||effect.naturalHeight!==pack.rainbow.height)throw Error('Original Rainbow texture dimensions');
  if(token!==shaderPreviewToken)return;
  const sample=document.createElement('canvas');let w,h,label,colors=null;
  if(kind==='map'){
   w=160;h=112;sample.width=w;sample.height=h;const g=sample.getContext('2d');
   if(!canvas.width||!canvas.height)throw Error('Game map not ready');
   const sw=Math.min(canvas.width,w*2),sh=Math.min(canvas.height,h*2);
   g.imageSmoothingEnabled=false;g.drawImage(canvas,Math.floor((canvas.width-sw)/2),Math.floor((canvas.height-sh)/2),sw,sh,0,0,w,h);
   label='Bản đồ đang chơi (ảnh cắt xem thử).';
  }else{
   const equipped=String(world.trainerOutfit()),entries=D.appearance?.entries||{};
   const look=entries[equipped]?.meta.layers===2?equipped:Object.keys(entries).find(id=>entries[id].meta.layers===2);
   if(!look)throw Error('No original two-layer outfit');
   const entry=entries[look],m=entry.meta,cell=BBTKNativeWorld.rect(m,0,2);
   w=cell.w;h=cell.h;sample.width=w*2;sample.height=h;
   const [base,mask]=await Promise.all(entry.sheets.slice(0,2).map(shaderPreviewImage));
   if(token!==shaderPreviewToken)return;
   const g=sample.getContext('2d');g.imageSmoothingEnabled=false;
   g.drawImage(base,cell.sx,cell.sy,w,h,0,0,w,h);g.drawImage(mask,cell.sx,cell.sy,w,h,w,0,w,h);
   colors=BBTKShaders.outfitColorMatrix(look===equipped?world.outfitColors():[0,0,0,0],BBTKAppearance.color);
   label=look===equipped?'Trang phục đang mặc, look '+look+'. Shader mặc định dùng màu nhân vật; Rainbow giữ nguyên công thức gốc.':'Mẫu trang phục gốc, look '+look+' (chỉ xem thử).';
  }
  if(token!==shaderPreviewToken)return;
  renderer=new BBTKShaders.Renderer(shaderPreviewCanvas,pack);
  renderer.setEffect(effect);renderer.setSource(sample,kind,w,h);
  shaderPreviewRenderer=renderer;shaderPreviewKind=kind;shaderPreviewColors=colors;
  shaderPreviewStatus(label+' Chưa áp dụng vào gameplay.');
  shaderPreviewDraw();
 }catch(error){
  renderer?.dispose();if(token!==shaderPreviewToken)return;
  shaderPreviewRelease();shaderPreviewStatus('Không nạp được bản xem thử WebGL2. Game vẫn dùng đồ họa thường.');
 }
}
shaderPreviewDetails.addEventListener('toggle',()=>{if(shaderPreviewDetails.open)shaderPreviewPrepare();else shaderPreviewRelease();});
$('shaderPreviewKind').onchange=shaderPreviewPrepare;$('shaderPreviewMode').onchange=shaderPreviewDraw;$('shaderPreviewTime').oninput=shaderPreviewDraw;
shaderPreviewCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();shaderPreviewRelease();shaderPreviewStatus('WebGL đã mất kết nối. Đóng và mở lại bản xem thử.');});
function shaderPreviewCloseIfHidden(){
 if(!mobileMenuOpen||shaderPreviewPanel.hidden||document.hidden){
  shaderPreviewDetails.open=false;shaderPreviewRelease();
 }
}
const shaderPreviewObserver=new MutationObserver(shaderPreviewCloseIfHidden);
shaderPreviewObserver.observe(shaderPreviewPanel,{attributes:true,attributeFilter:['hidden']});
shaderPreviewObserver.observe($('menuButton'),{attributes:true,attributeFilter:['aria-expanded']});
document.addEventListener('visibilitychange',shaderPreviewCloseIfHidden);
