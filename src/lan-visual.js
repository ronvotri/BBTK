/* Read-only LAN visual poses, using confirmed ticks and installed sprite sheets.
 * No source spell FX or game state mutation. */
(function(root){
 'use strict';
 const roles=['host','guest'],other=r=>r==='host'?'guest':'host';
 function facing(dx,dy,fallback=0){
  dx=Math.sign(dx);dy=Math.sign(dy);
  return dy<0?(dx<0?5:dx>0?3:4):dy>0?(dx<0?7:dx>0?1:0):dx>0?2:dx<0?6:fallback;
 }
 function create(){
  let previous=null,poses={};
  function reset(){previous=null;poses={};}
  function update(frame,results=[],moveFor=()=>null,passiveMoveFor=()=>null){
   if(!frame){reset();return {};}
   if(previous&&(frame.digest!==previous.digest||frame.tick<previous.tick))reset();
   const fresh=!previous||frame.tick!==previous.tick,now=frame.clockMs;
   for(const role of roles){
    const s=frame[role],opp=frame[other(role)],old=previous?.[role];
    if(!poses[role]||poses[role].member!==s.member||old?.key!==s.key){
     poses[role]={member:s.member,direction:facing(opp.x-s.x,opp.y-s.y),walkBorn:now,walkUntil:now,action:null,hurtBorn:-Infinity,hurtUntil:-Infinity,loss:0};
    }
    const p=poses[role];
    if(fresh&&old?.member===s.member){
     if(old.x!==s.x||old.y!==s.y){p.direction=facing(s.x-old.x,s.y-old.y,p.direction);p.walkBorn=now;p.walkUntil=Math.max(now,s.nextAt);}
     if(s.hp<old.hp){p.hurtBorn=now;p.hurtUntil=now+300;p.loss=Math.round((old.hp-s.hp)*1000)/1000;}
    }
    // Refresh only on an authoritative pulse. A missed hit still spins;
    // the local visual never changes HP or extends the combat timeline.
    if(p.spin&&(p.spin.target!==opp.member||opp.hp<=0||s.hp<=0||p.spin.until<=now))p.spin=null;
    if(fresh&&s.hp>0&&opp.hp>0){
     const phase=results.find(r=>r.role===role&&r.type==='area-phase'&&r.accepted&&r.target===opp.member&&root.BBTKLANDirectCombat?.spinSpec(moveFor(s.key,r.moveIndex)));
     if(phase){const move=moveFor(s.key,phase.moveIndex),look=root.BBTKLANDirectCombat.spinLook(move,s.key);
      if(look)p.spin={look,target:opp.member,born:p.spin?.look===look?p.spin.born:now,until:now+1100};
     }
    }
    if(fresh&&s.hp>0&&opp.hp>0&&results.some(r=>r.role===role&&r.type==='impact'&&r.accepted&&r.target===opp.member&&(root.BBTKLANDirectCombat?.hiJumpSpec(moveFor(s.key,r.moveIndex))||root.BBTKLANDirectCombat?.extremeSpeedSpec(moveFor(s.key,r.moveIndex)))))p.jumpHide={target:opp.member,until:now+50};
    if(p.jumpHide&&(p.jumpHide.target!==opp.member||s.hp<=0||opp.hp<=0||p.jumpHide.until<=now))p.jumpHide=null;
    if(p.hitCount&&(p.hitCount.target!==opp.member||s.hp<=0||opp.hp<=0||p.hitCount.until<=now))p.hitCount=null;
    if(fresh&&s.hp>0){
     const cast=results.find(r=>r.role===role&&['cast','passive'].includes(r.type)&&r.accepted===true);
     if(cast){const m=cast.transform?null:(cast.type==='passive'?passiveMoveFor:moveFor)(s.key,cast.moveIndex);p.direction=facing(opp.x-s.x,opp.y-s.y,p.direction);p.action={name:(m?.distance||1)>1||m?.kind==='support'?'Shoot':'Attack',born:now,until:now+450};const look=root.BBTKLANDirectCombat?.jumpKickLook(m,s.key);if(look&&opp.hp>0)p.spin={look,target:opp.member,born:now,until:now+500};if(cast.type==='cast'&&root.BBTKLANDirectCombat?.multiHitSpec(m)?.multi==='fury'&&Number.isInteger(cast.multiCount)&&cast.multiCount>=2&&cast.multiCount<=5&&opp.hp>0)p.hitCount={target:opp.member,count:cast.multiCount,until:now+800};}
    }
   }
   previous=structuredClone(frame);
   return Object.fromEntries(roles.map(role=>{
    const s=frame[role],p=poses[role],fainted=s.hp<=0,bank=s.team?.[s.slot]?.buffs||{},sleep=s.team?.[s.slot]?.statuses?.sleep,rest=sleep?.until>now&&sleep.rest?.outfitUntil>now?sleep.rest:null;
    const sourcePose=bank.sourcePose?.until>now&&[997,1019,383,38,486,775,776,777,778,779,780,781,782].includes(bank.sourcePose.value)?{look:bank.sourcePose.value,lookAge:Math.max(0,now-bank.sourcePose.born)}:null;
    const iron=s.key==='steelix'&&bank.defense?.value===.35&&bank.defense.until>now?{look:761,lookAge:Math.max(0,now-(bank.defense.until-5000))}:null;
    const hurt=p.hurtUntil>now&&(!p.action||p.action.until<=now||p.hurtBorn>=p.action.born);
    const visual=fainted?{name:'Hurt',age:0,loop:false}:hurt?{name:'Hurt',age:now-p.hurtBorn,loop:false}:p.action?.until>now?{name:p.action.name,age:now-p.action.born,loop:false}:p.walkUntil>now?{name:'Walk',age:now-p.walkBorn,loop:true}:{name:'Idle',age:now,loop:true};
    return [role,{...visual,...(!fainted&&rest?.look?{look:rest.look,lookAge:now-rest.born}:!fainted&&p.spin?{look:p.spin.look,lookAge:now-p.spin.born}:!fainted&&sourcePose?sourcePose:!fainted&&iron?iron:{}),...(!fainted&&(p.jumpHide||bank.invisible?.until>now||bank.sourceHide?.until>now)?{invisible:true}:{}),direction:p.direction,fainted,hitCount:!fainted&&p.hitCount?p.hitCount.count:0,loss:p.hurtBorn+550>now?p.loss:0}];
   }));
  }
  return Object.freeze({update,reset});
 }
 function draw(canvas,species,pose,sheet,outfitCell){
  if(!species||!pose)return null;
  if(pose.invisible&&!pose.fainted){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);return {name:'SourceInvisible',row:0,frame:0,variant:'native-invisible'};}
  if(pose.look&&!pose.fainted&&outfitCell){
   const cell=outfitCell(pose.look,pose.direction,pose.lookAge),meta=cell?.meta;
   if(cell?.image&&meta?.w>0&&meta?.h>0){
    const ctx=canvas.getContext('2d'),scale=Math.min(1.7,56/meta.w,56/meta.h);
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(cell.image,Math.round(32-meta.w*scale/2),Math.round(58-meta.h*scale),Math.round(meta.w*scale),Math.round(meta.h*scale));
    return {name:'SourcePose',row:cell.row,frame:cell.frame,variant:'native-outfit-'+pose.look};
   }
  }
  let visual=pose,name=pose.name,source=sheet(species,name);
  if(!source?.meta||!source.image?.complete||!source.image.naturalWidth){
   if(name==='Idle')return null;
   name='Idle';source=sheet(species,name);visual={...pose,age:0,loop:true};
  }
  if(!source?.meta||!source.image?.complete||!source.image.naturalWidth)return null;
  const {meta,image,variant}=source;
  if(!Array.isArray(meta.d)||!meta.w||!meta.h||!meta.r)return null;
  const row=Math.max(0,Math.min(visual.direction,meta.r-1)),frame=visual.fainted?0:Math.max(0,Math.min(meta.n-1,root.BBTKMotion.frameAt(meta,visual.age,visual.loop)));
  const anchor=meta.anchors?.[row]?.[frame]??[meta.ax,meta.ay],ax=Number.isFinite(anchor[0])?anchor[0]:meta.w/2,ay=Number.isFinite(anchor[1])?anchor[1]:meta.h;
  const ctx=canvas.getContext('2d'),scale=Math.min(1.7,56/meta.w,56/meta.h);
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,frame*meta.w,row*meta.h,meta.w,meta.h,Math.round(32-ax*scale),Math.round(58-ay*scale),Math.round(meta.w*scale),Math.round(meta.h*scale));
  return {name,row,frame,variant};
 }
 root.BBTKLANVisual=Object.freeze({create,draw,facing});
 if(typeof module!=='undefined')module.exports=root.BBTKLANVisual;
})(typeof globalThis!=='undefined'?globalThis:this);
