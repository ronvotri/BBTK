/* Original missile namespace: Lua ID zero is valid and separate from magic/capture IDs. */
(function(root){
 const W=root.BBTKCore.World;
 function pattern(from,to){const dx=to.x-from.x,dy=to.y-from.y;if(!dx&&!dy)return [1,1];return [[2,1],[2,2],[1,2],[0,2],[0,1],[0,0],[1,0],[2,0]][(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];}
 function duration(from,to){return Math.max(1,150*Math.sqrt(Math.hypot(to.x-from.x,to.y-from.y)));}
 W.prototype.nativeProjectile=function(id,from,to,context,born=this.clock){
  if(!this.data.nativeWorld?.projectiles[id]||!context||from.z!==to.z||to.z!==this.player.z||!Number.isFinite(born)||!this.timedMoveValid(context))return false;
  const shot={id:Number(id),from:{x:from.x,y:from.y,z:from.z},to:{x:to.x,y:to.y,z:to.z},context,born,until:born+duration(from,to)};
  if(shot.until<=this.clock)return false;
  this._sourceProjectiles=(this._sourceProjectiles||[]).filter(e=>e.until>this.clock&&this.timedMoveValid(e.context));this._sourceProjectiles.push(shot);if(this._sourceProjectiles.length>96)this._sourceProjectiles.splice(0,this._sourceProjectiles.length-96);return true;
 };
 const tick=W.prototype.tick;W.prototype.tick=function(ms){const result=tick.call(this,ms);if(this._sourceProjectiles?.length)this._sourceProjectiles=this._sourceProjectiles.filter(e=>e.until>this.clock&&this.timedMoveValid(e.context));return result;};
 root.BBTKProjectiles={pattern,duration};if(typeof module!=='undefined')module.exports=root.BBTKProjectiles;
})(typeof globalThis!=='undefined'?globalThis:this);
