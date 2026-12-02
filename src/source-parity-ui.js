/* Draw only exported native art; no manufactured wall/pose/clone frames. */
const parityCreature=drawCreature;
drawCreature=function(position,...args){if(world.sourceActorInvisible(position))return;return parityCreature(position,...args);};
const parityAfterEffects=drawCaptureEffects;
drawCaptureEffects=function(){parityAfterEffects();
 for(const wall of world._sourceWalls||[]){if(wall.z!==world.player.z||wall.until<=world.clock||!world.timedMoveValid(wall.context))continue;const entry=D.nativeWorld.items[wall.cid];if(!entry)continue;const m=entry.meta,[x,y]=screen(wall.x,wall.y,wall.z),[dx,dy]=m.displacement;if(!renderEffectVisible('itemCID',wall.cid,x,y,wall.z,m.w,m.h,dx,dy))continue;const cell=worldNativeCell('items',String(wall.cid),entry,BBTKNativeWorld.rect(m,Math.floor(world.clock/500),wall.x,wall.y,wall.z));if(!cell)continue;ctx.drawImage(cell,x+32-m.w-dx,y+32-m.h-dy,m.w,m.h);lightingAt('itemCID',wall.cid,x,y,wall.z);}
 const group=world._sourceClones;if(group&&group.until>world.clock&&world.timedMoveValid(group.context))for(const clone of group.clones){if(clone.z!==world.player.z||clone.hp<=0)continue;const smooth=motion.sample('source-clone:'+clone.visualId,clone,world.clock),[x,y]=screen(smooth.x,smooth.y,clone.z);ctx.fillStyle='rgba(6,16,28,.25)';ctx.beginPath();ctx.ellipse(x+16,y+28,13,4,0,0,Math.PI*2);ctx.fill();drawNativeCreature(clone.sourceLook,x,y,clone,smooth.moving);}
};
