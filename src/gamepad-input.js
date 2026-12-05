/* Chrome may expose built-in Android pads with mapping="". Read the input;
 * mapping is a layout hint, not a connected/unsupported flag. */
(function(root){
 'use strict';
 const profiles=['auto','direct','android6','android25'],detected=new Map();
 function read(p,profile='auto'){
  const raw=Array.from(p?.axes||[],v=>Number.isFinite(Number(v))?Math.max(-1,Math.min(1,Number(v))):0);
  const buttons=Array.from({length:17},(_,i)=>{const b=p?.buttons?.[i];return typeof b==='number'?b>.55:!!b?.pressed||Number(b?.value||0)>.55;});
  const standard=p?.mapping==='standard';let mode=standard?'auto':profiles.includes(profile)?profile:'auto';
  if(!standard&&mode==='auto'){
   const key=String(p?.id||'')+':'+raw.length+':'+(p?.buttons?.length||0);
   // A common six-axis Android layout has both analog triggers resting at-1.
   // Remember that observation so pressing a trigger cannot change stick axes.
   if(raw.length===6&&raw[2]<-.95&&raw[5]<-.95){if(detected.size>=16&&!detected.has(key))detected.delete(detected.keys().next().value);detected.set(key,'android6');}
   mode=detected.get(key)||'auto';
  }
  const right=mode==='android6'?[3,4]:mode==='android25'?[2,5]:[2,3];
  if(!standard){
   if(raw.length>=8){buttons[12]||=raw[7]<-.55;buttons[13]||=raw[7]>.55;buttons[14]||=raw[6]<-.55;buttons[15]||=raw[6]>.55;}
   if(mode==='android6'){buttons[6]||=raw[2]>.1;buttons[7]||=raw[5]>.1;}
  }
  const axes=[raw[0]||0,raw[1]||0,raw[right[0]]||0,raw[right[1]]||0];
  return {buttons,axes,standard,profile:mode,usable:p&&p.connected!==false&&(p.axes?.length>=2||p.buttons?.length>=4)};
 }
 function pick(pads,current,profile,deadzone){
  const usable=Array.from(pads||[]).filter(p=>read(p,profile).usable),prior=usable.find(p=>p.index===current);
  const active=p=>{const r=read(p,profile);return r.buttons.some(Boolean)||Math.hypot(...r.axes.slice(0,2))>deadzone||Math.hypot(...r.axes.slice(2))>deadzone;};
  return prior&&active(prior)?prior:usable.find(active)||prior||usable[0]||null;
 }
 root.BBTKPadInput={read,pick,profiles};if(typeof module!=='undefined')module.exports=root.BBTKPadInput;
})(typeof globalThis!=='undefined'?globalThis:this);
