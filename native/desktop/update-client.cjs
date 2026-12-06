'use strict';
const {ipcMain,app}=require('electron'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {manager,hashFile,atomic}=require('./update-protocol.cjs');
function install(window,cfg){
 const folder=path.join(app.getPath('userData'),'native-updates'),updates=manager(cfg,folder);let available=false,exiting=false;
 const trusted=event=>event.sender===window.webContents&&event.senderFrame===window.webContents.mainFrame&&new URL(event.senderFrame.url).origin===cfg.origin;
 const ready=updates.init();
 ipcMain.handle('bbtk-native-update',async(event,command,arg)=>{
  if(!trusted(event))throw Error('Update caller refused');await ready;
  if(command==='status')return updates.state();if(command==='check'){const s=await updates.check();if(s.phase==='available'&&s.auto)return updates.download();return s;}
  if(command==='download')return updates.download();if(command==='auto')return updates.setAuto(arg);
  if(command==='apply'){const safe=await window.webContents.executeJavaScript('typeof BBTKNativeUpdateSave===\"function\"&&BBTKNativeUpdateSave()');if(safe!==true)throw Error('Leave combat and save before applying');available=true;await launch(true);window.destroy();app.quit();return true;}
  throw Error('Unknown update command');
 });
 async function launch(restart){const target=process.env.PORTABLE_EXECUTABLE_FILE;if(process.platform!=='win32'||!app.isPackaged||!target||!path.isAbsolute(target)||path.extname(target).toLowerCase()!=='.exe')throw Error('Installed portable Windows package required');
  const p=await updates.applyInfo(),request=path.join(folder,'apply.json'),helper=path.join(folder,'apply.ps1');await fs.promises.writeFile(helper,await fs.promises.readFile(path.join(__dirname,'update-apply.ps1')));await atomic(request,{...p,target,previousSha256:await hashFile(target),pid:process.pid,restart});
  const child=cp.spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',helper,'-Request',request],{detached:true,windowsHide:true,stdio:'ignore'});await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});child.unref();
 }
 window.on('close',async event=>{if(exiting||available||!updates.state().ready)return;event.preventDefault();exiting=true;
  try{const safe=await window.webContents.executeJavaScript('typeof BBTKNativeUpdateSave===\"function\"&&BBTKNativeUpdateSave()');if(safe===true)await launch(false);}catch{}finally{window.destroy();app.quit();}
 });
 return updates;
}
module.exports={install};
