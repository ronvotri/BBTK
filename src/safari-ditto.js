/* Safari Ditto candidate: hidden identity on existing source spawn lives.
 * Scope is a conservative anchor-based candidate, NOT verified OTBM boundaries. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,ENTRY=Object.freeze([975,756,7]),ANCHOR=Object.freeze([976,769,7]),RADIUS=32,CHANCE=.01,SHINY_CHANCE=.01,BALL=2644;
 const near=(p,a)=>p?.z===a[2]&&Math.max(Math.abs(p.x-a[0]),Math.abs(p.y-a[1]))<=RADIUS;
 const inArea=p=>near(p,ENTRY)||near(p,ANCHOR);
 const sourceArea=w=>w.data.sourcePlaces?.regions?.some(p=>p.id==='saffari'&&p.pos?.every((n,i)=>n===ANCHOR[i]));
 const session=w=>!!(sourceArea(w)&&Number(w.story?.storage?.[60003])===1&&w.story?.safariOrigin&&inArea(w.player)&&!w._practice&&!w.gymBattle&&!w.story?.arena?.active&&!w.story?.arena?.pendingReturn&&!w.story?.digitalRealmOrigin);
 const random=w=>(w.safariDittoRandom||Math.random)();
 const eligible=(w,a)=>!!(a&&inArea({x:a.homeX,y:a.homeY,z:a.z})&&typeof a.sourceName==='string'&&w.catalog[a.name]?.id>=1&&w.catalog[a.name]?.id<=151&&!w.catalog[a.name]?.shiny&&a.name!=='ditto'&&!w.data.sourceRules?.catch?.fossil?.includes(a.name)&&!w.data.sourceRules?.catch?.legend?.includes(a.name)&&!a.gym&&!a.arena&&!a.campaign&&!a.gmSpawn&&!a.practice&&!a.noShiny);
 W.prototype.initializeSafariDitto=function(){
  if(!sourceArea(this)||!this.catalog.ditto||!this.data.shinyRules?.byBase?.ditto)return;
  this._safariDittoSlots=new Map();
  for(const a of this.wild)if(eligible(this,a))this._safariDittoSlots.set(a,{name:a.name,sourceName:a.sourceName,rolled:false,hidden:null,revealed:false});
  // A loaded active Safari session is a fresh world, like the existing wild-Shiny reload rule.
  this.beginSafariDittoSession(true);
 };
 W.prototype.safariDittoHidden=function(a){const row=this._safariDittoSlots?.get(a);return !!(row?.hidden&&!row.revealed);};
 W.prototype.rollSafariDittoLife=function(a,fresh=false){
  const row=this._safariDittoSlots?.get(a);
  if(!row||row.rolled||!session(this)||!a.alive||!eligible(this,a))return false;
  row.rolled=true;
  // Never replace a previously visible natural Shiny at the ticket transaction.
  if(!fresh&&(a.shinyKey||a.shiny===true||this.isShiny?.(a)))return false;
  const roll=random(this);if(!Number.isFinite(roll)||roll<0||roll>=CHANCE)return false;
  const shinyRoll=random(this),variant=this.data.shinyRules.byBase.ditto,shiny=Number.isFinite(shinyRoll)&&shinyRoll>=0&&shinyRoll<SHINY_CHANCE&&this.catalog[variant]?.shiny;
  row.hidden={key:shiny?variant:'ditto',power:shiny?root.BBTKShiny.rollPower(()=>random(this)):0};
  return true;
 };
 W.prototype.beginSafariDittoSession=function(fresh=false){
  if(!session(this)||!this._safariDittoSlots)return;
  for(const a of this._safariDittoSlots.keys()){
   // Entering never changes an already engaged or partially damaged host.
   if(a.alive&&(fresh||a.hp===a.maxHp&&!a.attackAt)&&a!==this.target)this.rollSafariDittoLife(a,fresh);
  }
 };
 W.prototype.resetSafariDittoLife=function(a){
  const row=this._safariDittoSlots?.get(a);if(!row)return;
  if(row.revealed){a.name=row.name;a.sourceName=row.sourceName;a.sourceLook=row.originalLook;}
  row.rolled=false;row.hidden=null;row.revealed=false;
 };
 W.prototype.revealSafariDitto=function(a){
  const row=this._safariDittoSlots?.get(a);
  if(!row?.hidden||row.revealed)return false;
  if(!session(this)||!inArea(a)){row.hidden=null;return false;}
  // Called at the actual KO before story loot, Dex, quest counters and capture use identity.
  const hidden=row.hidden;row.originalLook=a.sourceLook;row.revealed=true;
  a.name='ditto';a.sourceName='Ditto';delete a.shiny;delete a.shinyKey;delete a.shinyPower;
  if(hidden.power){a.shiny=true;a.shinyKey=hidden.key;a.shinyPower=hidden.power;}
  a.sourceLook=hidden.power?this.catalog[hidden.key]?.sourceLook??null:Number(this.sourceDefinition?.(a)?.look?.type)||null;
  this._sourcePoses?.delete(a);
  if(this.autoAttack){this.setAutoAttack?.(false,{keepTarget:true});this.autoAttack=false;if(this.distance(this.player,a)<=5&&this.lineOfSight(this.player,a))this.target=a;}
  this.message('Bất ngờ! '+this.catalog[hidden.key].name+' đã lộ nguyên hình.');
  return true;
 };
 W.prototype.safariDittoCaptureAllowed=function(a,ball){
  const row=this._safariDittoSlots?.get(a);
  return !row?.revealed||session(this)&&inArea(a)&&(ball===undefined||Number(ball)===BALL);
 };
 const outfit=W.prototype.sourceVisualOutfit;
 if(outfit)W.prototype.sourceVisualOutfit=function(a){return this._safariDittoSlots?.get(a)?.revealed?null:outfit.call(this,a);};
 root.BBTKSafariDitto={ENTRY,ANCHOR,RADIUS,CHANCE,SHINY_CHANCE,BALL,inArea,session};
 if(typeof module!=='undefined')module.exports=root.BBTKSafariDitto;
})(typeof globalThis!=='undefined'?globalThis:this);
