'use strict';
const {app,BrowserWindow,protocol,session,ipcMain}=require('electron'),path=require('node:path'),fs=require('node:fs');
app.setPath('userData',process.env.BBTK_NATIVE_QA_REPORT&&process.env.BBTK_NATIVE_QA_DATA?path.resolve(process.env.BBTK_NATIVE_QA_DATA):path.join(app.getPath('appData'),'BBTK-Offline'));
const ORIGIN='https://bbtk-web.pages.dev';let window;
function ownPage(url){try{const u=new URL(url);return u.origin===ORIGIN&&['/','/index.html'].includes(u.pathname);}catch{return false;}}
app.whenReady().then(()=>{
 const root=path.join(__dirname,'www'),manifest=JSON.parse(fs.readFileSync(path.join(root,'native-files.json'),'utf8'));
 protocol.handle('https',request=>{
  try{const u=new URL(request.url),name=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));if(u.origin!==ORIGIN||!manifest.files[name]||!/^[a-zA-Z0-9_.-]+$/.test(name))throw Error('Not packaged');
   return new Response(fs.readFileSync(path.join(root,name)),{headers:{'Content-Type':manifest.files[name].mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch{return new Response('Not packaged',{status:404});}
 });
 session.defaultSession.setPermissionRequestHandler((contents,permission,callback)=>callback(false));
 window=new BrowserWindow({width:1100,height:800,minWidth:320,minHeight:320,show:false,icon:path.join(__dirname,'www/app-icon-v012-192.png'),backgroundColor:'#eeeeee',webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 window.webContents.on('will-navigate',(event,url)=>{if(!ownPage(url))event.preventDefault();});
 window.webContents.on('will-redirect',(event,url)=>{if(!ownPage(url))event.preventDefault();});
 ipcMain.handle('bbtk-native-fullscreen',event=>{if(event.sender!==window.webContents||event.senderFrame!==window.webContents.mainFrame||!ownPage(event.senderFrame.url))throw Error('Invalid fullscreen caller');window.setFullScreen(!window.isFullScreen());return window.isFullScreen();});
 require('./update-client.cjs').install(window,require('./native-config.json'));
 if(process.env.BBTK_NATIVE_QA_REPORT)require('./qa.cjs').install(window,app,process.env.BBTK_NATIVE_QA_REPORT);
 window.once('ready-to-show',()=>window.show());window.loadURL(ORIGIN+'/');
});
app.on('window-all-closed',()=>app.quit());
