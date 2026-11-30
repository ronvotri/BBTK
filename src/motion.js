(function(root){
  const STEP_MS=root.BBTKCore?.STEP_MS||250;
  function frameAt(meta,ms){
    const durations=meta.d,total=durations.reduce((a,b)=>a+b,0);let t=(Math.max(0,ms)*.06)%total;
    for(let i=0;i<durations.length;i++){if(t<durations[i])return i;t-=durations[i];}return 0;
  }
  class Motion {
    constructor(){this.entries=new Map();}
    beginStep(id,target,clock,lag=0){
      const state=this.entries.get(id);if(!state)return;
      const at=clock-Math.max(0,Math.min(30,lag)),t=Math.max(0,Math.min(1,(at-state.at)/state.duration));
      const x=state.x+(state.tx-state.x)*t,y=state.y+(state.ty-state.y)*t;
      Object.assign(state,{x,y,tx:target.x,ty:target.y,z:target.z,at,duration:target.stepDuration||STEP_MS});
    }
    sample(id,target,clock){
      let state=this.entries.get(id);
      if(!state){state={x:target.x,y:target.y,tx:target.x,ty:target.y,z:target.z,at:clock,duration:STEP_MS};this.entries.set(id,state);}
      const position=()=>{const t=Math.min(1,Math.max(0,(clock-state.at)/state.duration));return {x:state.x+(state.tx-state.x)*t,y:state.y+(state.ty-state.y)*t,z:state.z,moving:t<1&&(state.x!==state.tx||state.y!==state.ty)};};
      if(target.z!==state.z||Math.abs(target.x-state.tx)>2||Math.abs(target.y-state.ty)>2){state.x=state.tx=target.x;state.y=state.ty=target.y;state.z=target.z;state.at=clock;}
      else if(target.x!==state.tx||target.y!==state.ty){const current=position();state.x=current.x;state.y=current.y;state.tx=target.x;state.ty=target.y;state.at=clock;state.duration=target.stepDuration||STEP_MS*Math.max(.1,Math.hypot(state.tx-state.x,state.ty-state.y));}
      return position();
    }
    clear(){this.entries.clear();}
  }
  root.BBTKMotion={Motion,frameAt};if(typeof module!=='undefined')module.exports=root.BBTKMotion;
})(typeof globalThis!=='undefined'?globalThis:this);
