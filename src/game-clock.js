/* Display clock reuses the existing offline reference cycle; simulation timers stay relative. */
(function(root){
 'use strict';
 const offsets=new WeakMap();
 function floorLabel(z){return Number.isInteger(z)&&z>=0&&z<=15?z===7?'Mặt đất':z>7?'Hầm '+(z-7):'Lầu '+(7-z):'Tầng không xác định';}
 function formatMinute(n){const m=((Math.floor(n)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
 if(root.BBTKCore){const W=root.BBTKCore.World;
  W.prototype.gameClockMs=function(){const period=root.BBTKLighting.referenceConfig.periodMs;if(!offsets.has(this)){const n=this.story?.gameClockPhaseMs;offsets.set(this,Number.isFinite(n)&&n>=0&&n<period?n:0);}return (offsets.get(this)+Math.max(0,this.clock))%period;};
  const save=W.prototype.save;W.prototype.save=function(){const result=save.call(this);result.story=result.story||{};result.story.gameClockPhaseMs=this.gameClockMs();return result;};
 }
 const api={floorLabel,formatMinute,text:world=>formatMinute(root.BBTKLighting.referenceClock(world.gameClockMs()).minute)};root.BBTKGameClock=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
