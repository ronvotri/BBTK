'use strict';
const {ipcMain,app}=require('electron'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {manager,hashFile,atomic}=require('./update-protocol.cjs');
const {resolveFastInstallation,makeFastPlan}=require('./update-fast.cjs');
function install(window,cfg){
 const packagedWindows=process.platform==='win32'&&app.isPackaged;
 // A valid marked Fast installation takes priority over any inherited portable environment.
 const detected=packagedWindows?resolveFastInstallation(app.getPath('exe'),cfg.build):null;
 const fast=detected&&detected.commit===cfg.commit?detected:null;
 const portable=packagedWindows&&!fast&&!!process.env.PORTABLE_EXECUTABLE_FILE;
 const folder=path.join(app.getPath('userData'),fast?'native-updates-fast':'native-updates'),updates=manager({...cfg,updatesEnabled:cfg.updatesEnabled&&(portable||!!fast)},folder,{kind:fast?'windowsFast':'windows'});
 const trusted=event=>event.sender===window.webContents&&event.senderFrame===window.webContents.mainFrame&&new URL(event.senderFrame.url).origin===cfg.origin;
 const ready=updates.init();
 ipcMain.handle('bbtk-native-update',async(event,command,arg)=>{
  if(!trusted(event))throw Error('Update caller refused');await ready;
  if(command==='status')return updates.state();if(command==='check'){const s=await updates.check();if(s.phase==='available'&&s.auto)return updates.download();return s;}
  if(command==='download')return updates.download();if(command==='auto')return updates.setAuto(arg);
  if(command==='apply'){const safe=await window.webContents.executeJavaScript('typeof BBTKNativeUpdateSave===\"function\"&&BBTKNativeUpdateSave()');if(safe!==true)throw Error('Leave combat and save before applying');await launch(true);window.destroy();app.quit();return true;}
  throw Error('Unknown update command');
 });
 async function launch(restart){
  if(fast){const p=await updates.applyInfo(),plan=await makeFastPlan({installation:fast,ready:{file:p.candidate,manifest:{build:p.build,commit:p.commit},sha256:p.sha256,bytes:p.bytes},directory:folder,launch:restart});
   const child=cp.spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',plan.script,'-Config',plan.config],{detached:true,windowsHide:true,stdio:'ignore'});await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});child.unref();return;}
  const target=process.env.PORTABLE_EXECUTABLE_FILE;if(process.platform!=='win32'||!app.isPackaged||!target||!path.isAbsolute(target)||path.extname(target).toLowerCase()!=='.exe')throw Error('Installed portable Windows package required');
  const p=await updates.applyInfo(),request=path.join(folder,'apply.json'),helper=path.join(folder,'apply.ps1');await fs.promises.writeFile(helper,await fs.promises.readFile(path.join(__dirname,'update-apply.ps1')));await atomic(request,{...p,target,previousSha256:await hashFile(target),pid:process.pid,restart});
  const child=cp.spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',helper,'-Request',request],{detached:true,windowsHide:true,stdio:'ignore'});await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});child.unref();
 }
 window.on('closed',()=>updates.cancel());
 return updates;
}
module.exports={install};
