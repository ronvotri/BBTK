/* Source-backed immediate visuals for the shared arena. Presentation only.
 * Explicitly excludes timed/sequence, area-status, passive dispatch and
 * special mechanisms until their confirmed event adapters are reviewed. */
(function(root){
 'use strict';
 function plan(move,caster,target){
  if(!move)return null;
  const C=root.BBTKLANDirectCombat,B=root.BBTKBalance,s=B.sourceSpec(move);
  if(!s||s.timed||s.sequence||s.special||s.projectiles?.length)return null;
  const buff=C.buffSpec(move),direct=C.reviewed(move),status=C.statusSpec(move),area=C.extraEffect(move)?.kind==='area-damage';
  if(!buff&&!direct&&!status&&!area)return null;
  const from={...caster,dir:B.facingFor(caster,target)},to=buff?from:target;
  const magic=(B.sourceVisualPlan(move,from,to)??[]).filter(e=>Number.isInteger(e.id)&&e.delay===0);
  const projectiles=Number.isInteger(s.projectile)&&s.projectileReviewed===true&&!buff?[{id:s.projectile,from:{x:from.x,y:from.y,z:from.z},to:{x:to.x,y:to.y,z:to.z}}]:[];
  return {kind:buff?'buff':status?'status':area?'area-damage':'damage',magic,projectiles};
 }
 root.BBTKArenaSourceFX=Object.freeze({plan});
 if(typeof module!=='undefined')module.exports=root.BBTKArenaSourceFX;
})(typeof globalThis!=='undefined'?globalThis:this);
