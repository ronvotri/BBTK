'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('BBTKNativeDesktop',{platform:'windows',gameOrigin:'https://bbtk-web.pages.dev',status:()=>ipcRenderer.invoke('bbtk-native-update','status'),check:()=>ipcRenderer.invoke('bbtk-native-update','check'),download:()=>ipcRenderer.invoke('bbtk-native-update','download'),apply:()=>ipcRenderer.invoke('bbtk-native-update','apply'),setAuto:value=>ipcRenderer.invoke('bbtk-native-update','auto',value),toggleFullscreen:()=>ipcRenderer.invoke('bbtk-native-fullscreen')});
