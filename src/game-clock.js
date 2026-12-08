/* One persisted world calendar. Keep the existing reference-cycle phase
 * and combat simulation clock independent. Legacy saves begin at Day 1
 * with their original displayed time; no offline wall-clock advancement.
 */
(function(root){
 'use strict';
 const offsets=new WeakMap(),calendarCache=new WeakMap(),MAX_DAY=1000000000;
 function floorLabel(z){return Number.isInteger(z)&&z>=0&&z<=15?z===7?'Mặt đất':z>7?'Hầm '+(z-7):'Lầu '+(7-z):'Tầng không xác định';}
 function formatMinute(n){const m=((Math.floor(n)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
 function normalize(story,config){
  const n=story?.gameClockPhaseMs,d=story?.gameClockDay,p=config.periodMs;
  const valid=Number.isFinite(n)&&n>=0&&n<p,phase=valid?n:0;
  return {phase,day:valid&&Number.isSafeInteger(d)&&d>=1&&d<=MAX_DAY?d:1,midnightOffset:config.initialMinute*p/1440};
 }
 function elapsedMs(clock,period){return Number.isFinite(clock)&&clock>=0&&clock<=Number.MAX_SAFE_INTEGER-2*period?clock:0;}
 // Saved phase and light profile retain the original canonical 3,600,000ms
 // coordinate space. Only elapsed active simulation time is scaled.
 function phaseElapsed(clock,config){return elapsedMs(clock,config.realDayMs||config.periodMs)*config.periodMs/(config.realDayMs||config.periodMs);}
 function calendarAt(base,clock,config){
  const period=config.periodMs,elapsed=elapsedMs(clock,period),phaseMs=(base.phase+elapsed)%period;
  const initialDayMs=(base.midnightOffset+base.phase)%period;
  const day=Math.min(MAX_DAY,base.day+Math.floor((initialDayMs+elapsed)/period));
  const dayMs=(base.midnightOffset+phaseMs)%period,minute=dayMs*1440/period;
  const phase=minute<config.sunrise||minute>=config.sunsetEnd?'night':minute<config.sunriseEnd?'sunrise':minute<config.sunset?'day':'sunset';
  return {day,dayMs,minute:Math.floor(minute),phase,phaseMs};
 }
 if(root.BBTKCore){const W=root.BBTKCore.World,config=()=>root.BBTKLighting.referenceConfig;
  function anchor(world){if(!offsets.has(world))offsets.set(world,{...normalize(world.story,config()),clockAt:0});return offsets.get(world);}
  function elapsed(world){return phaseElapsed(Math.max(0,world.clock-anchor(world).clockAt),config());}
  // Keep this scalar hot path for the canvas compositor. Day is derived
  // lazily; reading either clock does not write to story or consume RNG.
  W.prototype.gameClockMs=function(){const c=config();return (anchor(this).phase+elapsedMs(elapsed(this),c.periodMs))%c.periodMs;};
  // Many NPCs, markers, HUD and ambience queries use exactly the same
  // simulation timestamp. Share one immutable result; a camp rest replaces
  // the anchor even if combat clock is unchanged.
  W.prototype.gameCalendar=function(){
   const base=anchor(this),c=config(),t=this.clock,last=calendarCache.get(this);
   if(last&&last.base===base&&last.clock===t&&last.config===c)return last.value;
   const value=Object.freeze(calendarAt(base,phaseElapsed(Math.max(0,t-base.clockAt),c),c));
   calendarCache.set(this,{base,clock:t,config:c,value});return value;
  };
  // Rest advances only the world calendar anchor, not world.clock, timers, HP or RNG.
  W.prototype.restAtCamp=function(option){
   const api=root.BBTKLivingWorld;if(!api||api.campReason(this))return false;
   const now=this.gameCalendar(),c=config(),delta=api.restDuration(now,option,c);
   if(!Number.isFinite(delta)||delta<=0||delta>c.periodMs)return false;
   const next=calendarAt(normalize({gameClockPhaseMs:now.phaseMs,gameClockDay:now.day},c),delta,c);
   if(next.day>=MAX_DAY)return false;
   offsets.set(this,{...normalize({gameClockPhaseMs:next.phaseMs,gameClockDay:next.day},c),clockAt:this.clock});
   return true;
  };
  const save=W.prototype.save;W.prototype.save=function(){
   const result=save.call(this),now=this.gameCalendar();result.story=result.story||{};
   result.story.gameClockPhaseMs=now.phaseMs;result.story.gameClockDay=now.day;return result;
  };
 }
 const api={floorLabel,formatMinute,normalize,phaseElapsed,calendarAt,MAX_DAY,text:world=>formatMinute(world.gameCalendar().minute)};
 root.BBTKGameClock=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
