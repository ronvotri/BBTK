const assert=require('assert/strict'),C=require('../src/game-clock.js');
assert.equal(C.floorLabel(7),'Mặt đất');for(let z=0;z<=15;z++)assert.equal(C.floorLabel(z),z===7?'Mặt đất':z<7?'Lầu '+(7-z):'Hầm '+(z-7));assert.equal(C.formatMinute(0),'00:00');assert.equal(C.formatMinute(867),'14:27');assert.equal(C.formatMinute(1439),'23:59');assert.equal(C.formatMinute(1440),'00:00');
console.log('PASS16 presentation-only floor labels, HH:mm formatting and midnight wrap');

const cfg={periodMs:3600000,initialMinute:867,sunrise:300,sunriseEnd:420,sunset:1050,sunsetEnd:1170};
const anchor=(phase,day)=>C.normalize({gameClockPhaseMs:phase,gameClockDay:day},cfg),sample=(a,ms)=>C.calendarAt(a,ms,cfg);
const start=anchor(0,undefined),midnight=(1440-cfg.initialMinute)*2500;
assert.deepEqual(sample(start,0),{day:1,dayMs:2167500,minute:867,phase:'day',phaseMs:0});
assert.equal(sample(start,midnight-1).day,1);assert.equal(sample(start,midnight-1).minute,1439);
assert.deepEqual(sample(start,midnight),{day:2,dayMs:0,minute:0,phase:'night',phaseMs:midnight});
assert.equal(sample(start,3600000).day,2);assert.equal(sample(start,3600000).minute,867);
assert.equal(sample(start,midnight+3600000*4).day,6);
for(const elapsed of [0,10000.25,midnight-.25,midnight,midnight+.25,3600000,36000000+12345.25]){
 const at=sample(start,elapsed),next=sample(anchor(at.phaseMs,at.day),0);
 assert.deepEqual(next,at,'persisted anchor restores exact instant '+elapsed);
 assert.deepEqual(sample(anchor(at.phaseMs,at.day),2500),sample(start,elapsed+2500),'reload advances exactly once');
}
for(const invalid of [-1,3600000,Infinity,NaN,'100',null,undefined]){
 const at=sample(anchor(invalid,300),0);assert.equal(at.phaseMs,0);assert.equal(at.day,1);
}
for(const invalid of [-1,0,1.5,Infinity,NaN,'2',C.MAX_DAY+1,null,undefined]){
 const at=sample(anchor(10000.25,invalid),0);assert.equal(at.phaseMs,10000.25);assert.equal(at.day,1);
}
for(const bad of [-100,NaN,Infinity,Number.MAX_VALUE])assert.deepEqual(sample(start,bad),sample(start,0));
const legacyNight=sample(anchor(midnight+10000,undefined),0);assert.equal(legacyNight.day,1);assert.equal(legacyNight.minute,4);
const phaseAt=m=>sample(anchor(((m-cfg.initialMinute+1440)%1440)*2500,3),0).phase;
assert.equal(phaseAt(299),'night');assert.equal(phaseAt(300),'sunrise');assert.equal(phaseAt(420),'day');assert.equal(phaseAt(1050),'sunset');assert.equal(phaseAt(1170),'night');
console.log('PASS shared calendar exact midnight, multi-day, legacy phase, reload without double counting, malformed imports, independent lighting phase');

const slow={...cfg,realDayMs:7200000};
assert.equal(C.phaseElapsed(5000,slow),2500);
assert.equal(C.phaseElapsed(300000,slow),150000);
assert.equal(C.phaseElapsed(7200000,slow),3600000);
assert.equal(C.phaseElapsed(-1,slow),0);
assert.equal(C.phaseElapsed(Infinity,slow),0);
for(const phase of [0,10000.25,midnight-1,midnight,3599999.9]){
 const legacy=anchor(phase,5);
 assert.deepEqual(C.calendarAt(legacy,0,slow),sample(legacy,0));
}
assert.equal(C.calendarAt(start,C.phaseElapsed(midnight*2-1,slow),slow).day,1);
assert.equal(C.calendarAt(start,C.phaseElapsed(midnight*2,slow),slow).day,2);
assert.equal(C.calendarAt(start,C.phaseElapsed(7200000*4,slow),slow).day,5);
console.log('PASS 120-minute active day; 5 seconds per game minute; unchanged legacy canonical phase and day');
