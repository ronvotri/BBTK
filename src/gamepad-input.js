/* Chrome may expose built-in Android pads with mapping="". Read the input;
 * mapping is a layout hint, not a connected/unsupported flag. */
(function(root){
 'use strict';
 const profiles=['auto','direct','android6','android25'],detected=new Map(),triggers=new Map();
 function read(p,profile='auto'){
  const raw=Array.from(p?.axes||[],v=>Number.isFinite(Number(v))?Math.max(-1,Math.min(1,Number(v))):0);
  const buttons=Array.from({length:17},(_,i)=>{const b=p?.buttons?.[i];return typeof b==='number'?b>.55:!!b?.pressed||Number(b?.value||0)>.55;});
  const key=String(p?.id||'')+':'+(p?.index??0)+':'+raw.length+':'+(p?.buttons?.length||0);
  const standard=p?.mapping==='standard';let mode=standard?'auto':profiles.includes(profile)?profile:'auto';
  if(!standard&&mode==='auto'){
   // A common six-axis Android layout has both analog triggers resting at-1.
   // Remember that observation so pressing a trigger cannot change stick axes.
   if(!detected.has(key)&&[6,8].includes(raw.length)){
    const six=raw[2]<-.95&&raw[5]<-.95,twentyFive=raw[3]<-.95&&raw[4]<-.95;
    if(six!==twentyFive){if(detected.size>=16)detected.delete(detected.keys().next().value);detected.set(key,six?'android6':'android25');}
   }
   mode=detected.get(key)||'auto';
  }
  const right=mode==='android6'?[3,4]:mode==='android25'?[2,5]:[2,3];
  if(!standard){
   if(raw.length>=8){buttons[12]||=raw[7]<-.55;buttons[13]||=raw[7]>.55;buttons[14]||=raw[6]<-.55;buttons[15]||=raw[6]>.55;}
  }
  // Trigger axes may report -1..1, while button values report0..1. Normalize
  // before applying an early press and a lower release threshold. A face button
  // must not win simply because the trigger has not crossed55% travel yet.
  const triggerKey=key+':'+mode;
  if(triggers.size>=16&&!triggers.has(triggerKey))triggers.delete(triggers.keys().next().value);
  const state=triggers.get(triggerKey)||{held:[false,false],bipolar:[false,false]};triggers.set(triggerKey,state);
  const triggerAxes=!standard?(mode==='android6'?[2,5]:mode==='android25'?[3,4]:null):null;
  const triggerValues=[6,7].map((index,j)=>{const b=p?.buttons?.[index];let value=typeof b==='number'?b:b?.pressed?1:Number(b?.value||0);value=Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;
   if(triggerAxes){const axis=raw[triggerAxes[j]]??0;if(axis<-.95)state.bipolar[j]=true;value=Math.max(value,state.bipolar[j]?(axis+1)/2:Math.max(0,axis));}
   buttons[index]=value>(state.held[j] ? .05 : .12);state.held[j]=buttons[index];return value;
  });
  const axes=[raw[0]||0,raw[1]||0,raw[right[0]]||0,raw[right[1]]||0];
  const result={buttons,axes,triggerValues,standard,profile:mode,usable:p&&p.connected!==false&&(p.axes?.length>=2||p.buttons?.length>=4)};
  return root.BBTKNativePad?.merge?.(p,result)||result;
 }
 // Normalize each device once per poll; avoid repeating allocation, trigger
 // hysteresis and native bridge merges for the selected controller.
 function pickSample(pads,current,profile,deadzone){
  const usable=[];for(const pad of pads||[]){if(!pad)continue;const input=read(pad,profile);if(input.usable)usable.push({pad,input});}
  const prior=usable.find(s=>s.pad.index===current);
  const active=s=>{const r=s.input;return r.buttons.some(Boolean)||Math.hypot(r.axes[0],r.axes[1])>deadzone||Math.hypot(r.axes[2],r.axes[3])>deadzone;};
  return prior&&active(prior)?prior:usable.find(active)||prior||usable[0]||null;
 }
 function pick(pads,current,profile,deadzone){return pickSample(pads,current,profile,deadzone)?.pad||null;}
 root.BBTKPadInput={read,pick,pickSample,profiles};if(typeof module!=='undefined')module.exports=root.BBTKPadInput;
})(typeof globalThis!=='undefined'?globalThis:this);
