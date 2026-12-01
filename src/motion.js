(function(root){
  const STEP_MS=root.BBTKCore?.STEP_MS||250;
  function frameAt(meta,ms,loop=true){
    const durations=meta.d,total=durations.reduce((a,b)=>a+b,0);if(!(total>0))return 0;
    let t=Math.max(0,ms)*.06;if(!loop&&t>=total)return durations.length-1;if(loop)t%=total;
    for(let i=0;i<durations.length;i++){if(t<durations[i])return i;t-=durations[i];}return durations.length-1;
  }
  function actorAnimation(actor,moving,clock){
    if(actor.fainted)return {name:'Hurt',age:0,loop:false};
    const action=actor.actionUntil>clock,hurt=actor.hurtUntil>clock;
    if(hurt&&(!action||(actor.hurtBorn??0)>(actor.actionBorn??0)))return {name:'Hurt',age:Math.max(0,clock-(actor.hurtBorn??clock)),loop:false};
    if(action){const m=actor.actionMove;return {name:(m?.distance||1)>1||m?.kind==='support'?'Shoot':'Attack',age:Math.max(0,clock-(actor.actionBorn??clock)),loop:false};}
    return {name:moving?'Walk':'Idle',age:clock,loop:true};
  }
  const STICK_DIRECTIONS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  function stickDirection(x,y,radius,previous=-1){
    const length=Math.hypot(x,y),dead=Math.max(5,radius*.22);
    if(length<(previous>=0?dead*.65:dead))return {index:-1,dx:0,dy:0,ax:0,ay:0};
    const angle=Math.atan2(y,x),candidate=(Math.round(angle/(Math.PI/4))+8)%8;
    const delta=previous>=0?Math.atan2(Math.sin(angle-previous*Math.PI/4),Math.cos(angle-previous*Math.PI/4)):Infinity;
    // Keep the current sector through a small angular band; a deliberate turn is instant.
    const index=previous>=0&&Math.abs(delta)<=Math.PI/8+Math.PI/22.5?previous:candidate;
    const [dx,dy]=STICK_DIRECTIONS[index];return {index,dx,dy,ax:x/length,ay:y/length};
  }
  class Motion {
    constructor(){this.entries=new Map();}
    beginStep(id,target,clock,lag=0){
      const state=this.entries.get(id);if(!state)return;
      if(state.z!==target.z||Math.abs(target.x-state.tx)>1||Math.abs(target.y-state.ty)>1){this.entries.delete(id);this.sample(id,target,clock);return;}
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
  root.BBTKMotion={Motion,frameAt,stickDirection,actorAnimation};if(typeof module!=='undefined')module.exports=root.BBTKMotion;
})(typeof globalThis!=='undefined'?globalThis:this);
