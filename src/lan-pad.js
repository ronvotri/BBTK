/* Internal preview-only controller sampling. Reuses installed Android/standard
 * normalization and configured bindings. No game mutation or synthetic keys. */
(function(root){
 'use strict';
 const zero=()=>({move:[0,0],action:null,connected:false,armed:false});
 function create(){
  let id=null,sig='',armed=false,previous=[],sector=-1,index=null;
  function reset(){id=null;sig='';armed=false;previous=[];sector=-1;index=null;}
  function sample(pads,c,enabled){
   if(!enabled||!c?.enabled){reset();return zero();}
   const entry=root.BBTKPadInput.pickSample(pads,index,c.profile,c.deadzone);
   if(!entry){reset();return zero();}
   const {pad,input}=entry,down=input.buttons,[ax,ay,rx,ry]=input.axes,b=c.bindings;
   const identity=String(pad.id)+':'+pad.index,signature=JSON.stringify([c.profile,c.deadzone,b]);
   if(id!==identity||sig!==signature){reset();id=identity;sig=signature;index=pad.index;}
   const neutral=!down.some(Boolean)&&Math.hypot(ax,ay)<=c.deadzone&&Math.hypot(rx,ry)<=c.deadzone;
   if(!armed){previous=down.slice();armed=neutral;return {...zero(),connected:true,armed};}
   const edge=i=>down[i]&&!previous[i];
   const stick=root.BBTKMotion.stickDirection(ax*100,ay*100,100*c.deadzone/.22,sector);sector=stick.index;
   const move=Math.hypot(ax,ay)>c.deadzone?[stick.dx,stick.dy]:[0,0];
   let action=null;
   // LT/assigned shortcut modifier selects party, RT/item modifier suppresses
   // casts. Never open single-player menus or perform item/field actions.
   if(!down[b.itemModifier]){
    for(let i=0;i<6;i++)if(edge(b['skill'+i])){action={kind:down[b.modifier]?'switchMember':'cast',slot:i};break;}
   }
   previous=down.slice();
   return {move,action,connected:true,armed:true};
  }
  return Object.freeze({sample,reset});
 }
 root.BBTKLANPad=Object.freeze({create});
 if(typeof module!=='undefined')module.exports=root.BBTKLANPad;
})(typeof globalThis!=='undefined'?globalThis:this);
