/* Android-only native trigger observations. No browser-axis guesses or save writes. */
(function(root){
 'use strict';
 let state=null,received=0;const records=[],browserTriggers=new Map();
 const clock=()=>root.performance?.now?.()??Date.now();
 function receive(value){
  if(root.BBTK_NATIVE_CONTAINER!=='android')return false;
  if(!value||value.schema!==1||!Number.isSafeInteger(value.sequence)||value.sequence<0||
     typeof value.name!=='string'||value.name.length>180||!Number.isInteger(value.deviceId)||
     !Array.isArray(value.keys)||value.keys.length>32||!value.keys.every(k=>Number.isInteger(k)&&k>=19&&k<=110)||
     !value.axes||typeof value.axes!=='object'||Array.isArray(value.axes)||Object.keys(value.axes).length>32)return false;
  for(const [axis,n]of Object.entries(value.axes))if(!/^\d{1,2}$/.test(axis)||!Number.isFinite(n)||Math.abs(n)>2)return false;
  if(state&&value.sequence<=state.sequence)return false;
  if(!value.connected||state&&state.deviceId!==value.deviceId)browserTriggers.clear();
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
  if(root.BBTK_NATIVE_CONTAINER!=='android'||!p?.connected&&p?.connected!==undefined)return input;
  // Prefer the browser as soon as it has actually exposed a trigger.
  // A native key edge can arrive a frame earlier; it is a fallback only.
  // In particular a stale held native key cannot mask a browser release.
  const id=String(p.id||'')+':'+(p.index??0);
  if(!browserTriggers.has(id)){if(browserTriggers.size>=16)browserTriggers.delete(browserTriggers.keys().next().value);browserTriggers.set(id,[false,false]);}
  const observed=browserTriggers.get(id);
  for(let i=0;i<2;i++)if(input.buttons[i+6]||input.triggerValues[i]>.12)observed[i]=true;
  if(!matches(p))return input;
  let buttons=null,triggerValues=null;
  for(const [index,key,slot]of [[6,104,0],[7,105,1]])if(!observed[slot]&&state.keys.includes(key)){
   if(!buttons){buttons=input.buttons.slice();triggerValues=input.triggerValues.slice();}
   buttons[index]=true;triggerValues[slot]=1;
  }
  return buttons?{...input,buttons,triggerValues,nativeTriggerSource:'Android KeyEvent fallback'}:input;
 }
 root.BBTKNativePad={receive,merge,snapshot:()=>state?{...state,keys:[...state.keys],axes:{...state.axes},ageMs:Math.round(clock()-received)}:null,
  recording:()=>({format:'bbtk-native-pad-record-1',physicalDeviceUnverified:true,samples:records.map(s=>({...s,keys:[...s.keys],axes:{...s.axes}}))})};
 if(typeof module!=='undefined')module.exports=root.BBTKNativePad;
})(typeof globalThis!=='undefined'?globalThis:this);
