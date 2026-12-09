/* Owner Ditto: copied combat stats and shared calendar deadline. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,statKeys=Object.freeze(['hp','atk','def','spatk','spdef']),traitKeys=new Set(['bonus_hp','bonus_atk','bonus_def','bonus_cd']);
 const isDitto=(w,m=w.team[w.active])=>!!m&&((w.catalog[m.key]?.dexBase||m.key)==='ditto');
 const period=()=>root.BBTKLighting.referenceConfig.periodMs;
 const copyKey=(w,k)=>{const s=w.catalog[k],n=s?.shiny?w.catalog[s.dexBase]:s;return n&&n.key!=='ditto'&&!n.shiny?n.key:null;};
 const remaining=(now,r,p)=>r&&Number.isSafeInteger(r.day)&&Number.isFinite(r.dayMs)&&r.dayMs>=0&&r.dayMs<p?(r.day-now.day)*p+r.dayMs-now.dayMs:0;
 W.prototype.dittoCopyKey=function(target){return isDitto(this)&&!this.transform&&target?.alive&&this.wild.includes(target)?copyKey(this,target.name):null;};
 W.prototype.dittoCopyInfo=function(){
  const m=this.team[this.active],r=this.story?.dittoTransform;
  if(!this.transform||!this.summoned||m?.hp<=0||!isDitto(this,m)||r?.key!==this.transform||r?.memberKey!==m.key||r?.index!==this.active||copyKey(this,r.key)!==r.key)return null;
  const left=remaining(this.gameCalendar(),r,period());if(left<=0||left>period())return null;
  return {key:r.key,percent:70+(this.shinyPower?.(m)||0),minutes:Math.ceil(left*1440/period()),remaining:left};
 };
 W.prototype.dittoCombatStat=function(key,value){if(!statKeys.includes(key)||!this.transform)return value;const info=this.dittoCopyInfo();return info?value*info.percent/100:value;};
 W.prototype.beginDittoTransform=function(target){
  const key=this.dittoCopyKey(target);if(!key)return false;
  const now=this.gameCalendar();if(now.day>=root.BBTKGameClock.MAX_DAY)return false;
  this.storyState().dittoTransform={key,memberKey:this.team[this.active].key,index:this.active,day:now.day+1,dayMs:now.dayMs};
  this.transform=key;this.cooldowns=this.combatBank();this.message('Ditto biến hình thành '+this.form().name+' trong 24 giờ game.');return true;
 };
 W.prototype.expireDittoTransform=function(){
  if(!this.story?.dittoTransform&&!this.transform)return false;
  if(this.dittoCopyInfo())return false;
  if(this.story?.dittoTransform)delete this.story.dittoTransform;
  if(!this.transform||!isDitto(this))return false;
  this.transform=null;this.pendingCast=null;this.petOrder=null;this.guardUntil=0;this.supportBuff=null;this._sourceBuffs=null;this._sourcePoses?.delete(this.pet);this._fieldFlash=null;
  if(this._timedMoves)this._timedMoves=this._timedMoves.filter(e=>!e.companion);
  this.cooldowns=this.combatBank();this.message('Ditto đã trở về hình dạng ban đầu.');return true;
 };
 W.prototype.initializeDittoTransform=function(){
  const r=this.story?.dittoTransform;if(!r)return;
  if(r.index===this.active&&r.memberKey===this.team[this.active]?.key&&isDitto(this)&&this.team[this.active].hp>0&&!this.story.travel&&copyKey(this,r.key)===r.key){
   this.transform=r.key;if(this.dittoCopyInfo()){this.cooldowns=this.combatBank();return;}
  }
  this.transform=null;delete this.story.dittoTransform;
 };
 const trait=W.prototype.sourceTraitValue;W.prototype.sourceTraitValue=function(key,m=this.team[this.active]){return m===this.team[this.active]&&traitKeys.has(key)&&this.dittoCopyInfo()?0:trait.call(this,key,m);};
 const cd=W.prototype.sourceCooldownMs;W.prototype.sourceCooldownMs=function(seconds,m=this.team[this.active]){return isDitto(this,m)?seconds*1000:cd.call(this,seconds,m);};
 // Combat copy does not confer field permissions that could strand a trainer.
 const hm=W.prototype.hasHM;W.prototype.hasHM=function(name){if(this.dittoCopyInfo())return String(this.species().dex?.hm||'').split(/\\r?\\n/).includes(name);return hm.call(this,name);};
 const travel=W.prototype.beginTravel;W.prototype.beginTravel=function(mode){if(this.dittoCopyInfo()){this.message('Ditto chỉ sao chép dạng chiến đấu, không sao chép khả năng di chuyển.');return false;}return travel.call(this,mode);};
 const flash=W.prototype.canUseFlash;W.prototype.canUseFlash=function(...args){return !this.dittoCopyInfo()&&flash.apply(this,args);};
 const order=W.prototype.orderPet;W.prototype.orderPet=function(x,y,z=this.player.z){if(this.dittoCopyInfo()&&this.fieldTarget(x,y,z)){this.message('Ditto không sao chép kỹ năng môi trường.');return false;}return order.call(this,x,y,z);};
 const rest=W.prototype.restAtCamp;W.prototype.restAtCamp=function(...args){const ok=rest.apply(this,args);if(ok)this.expireDittoTransform();return ok;};
 const save=W.prototype.save;W.prototype.save=function(){this.expireDittoTransform();return save.call(this);};
 for(const name of ['toggleSummon','choose','refreshPcParty']){const old=W.prototype[name];if(old)W.prototype[name]=function(...args){const result=old.apply(this,args);if(!this.transform&&this.story?.dittoTransform)delete this.story.dittoTransform;return result;};}
 root.BBTKDitto={isDitto,remaining,statKeys};
})(typeof globalThis!=='undefined'?globalThis:this);
