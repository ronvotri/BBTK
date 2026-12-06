/* Android-only native trigger observations. No browser-axis guesses or save writes. */
(function(root){
 'use strict';
 let state=null,received=0;const records=[];
 const clock=()=>root.performance?.now?.()??Date.now();
 function receive(value){
  if(root.BBTK_NATIVE_CONTAINER!=='android')return false;
  if(!value||value.schema!==1||!Number.isSafeInteger(value.sequence)||value.sequence<0||
     typeof value.name!=='string'||value.name.length>180||!Number.isInteger(value.deviceId)||
     !Array.isArray(value.keys)||value.keys.length>32||!value.keys.every(k=>Number.isInteger(k)&&k>=19&&k<=110)||
     !value.axes||typeof value.axes!=='object'||Array.isArray(value.axes)||Object.keys(value.axes).length>32)return false;
  for(const [axis,n]of Object.entries(value.axes))if(!/^\d{1,2}$/.test(axis)||!Number.isFinite(n)||Math.abs(n)>2)return false;
  if(state&&value.sequence<=state.sequence)return false;
  state={schema:1,sequence:value.sequence,deviceId:value.deviceId,name:value.name,
   connected:value.connected===true,focused:value.focused===true,keys:[...value.keys],axes:{...value.axes},
   triggerSource:'key-events-only; semantic axes are diagnostic pending RG Cube measurement'};
  received=clock();records.push({...state,at:Math.round(received)});if(records.length>256)records.shift();return true;
 }
 function matches(p){
  if(root.BBTK_NATIVE_CONTAINER!=='android'||!state?.connected||!state.focused||clock()-received>2000)return false;
  const name=state.name.trim().toLowerCase(),id=String(p?.id||'').trim().toLowerCase();
  return name.length>2&&(id===name||id.startsWith(name+' ('));
 }
 function merge(p,input){
  if(!matches(p))return input;
  const buttons=input.buttons.slice(),triggerValues=input.triggerValues.slice();
  for(const [index,key,slot]of [[6,104,0],[7,105,1]])if(state.keys.includes(key)){buttons[index]=true;triggerValues[slot]=1;}
  return {...input,buttons,triggerValues,nativeTriggerSource:'Android KeyEvent 104/105'};
 }
 root.BBTKNativePad={receive,merge,snapshot:()=>state?{...state,keys:[...state.keys],axes:{...state.axes},ageMs:Math.round(clock()-received)}:null,
  recording:()=>({format:'bbtk-native-pad-record-1',physicalDeviceUnverified:true,samples:records.map(s=>({...s,keys:[...s.keys],axes:{...s.axes}}))})};
 if(typeof module!=='undefined')module.exports=root.BBTKNativePad;
})(typeof globalThis!=='undefined'?globalThis:this);
