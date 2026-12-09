'use strict';
const assert=require('node:assert/strict'),C=require('../src/calendar-dates.js');
assert.equal(C.MONTHS,4);assert.equal(C.DAYS,30);assert.equal(C.YEAR,120);
assert.deepEqual(C.date(1),{index:1,year:1,month:1,day:1,weekday:0,season:0});
assert.deepEqual(C.date(30),{index:30,year:1,month:1,day:30,weekday:1,season:0});
assert.deepEqual(C.date(31),{index:31,year:1,month:2,day:1,weekday:2,season:1});
assert.equal(C.date(61).season,2);assert.equal(C.date(91).season,3);
assert.deepEqual(C.date(120),{index:120,year:1,month:4,day:30,weekday:0,season:3});
assert.deepEqual(C.date(121),{index:121,year:2,month:1,day:1,weekday:1,season:0});
for(let n=1;n<=C.YEAR*3;n++){
 const d=C.date(n),next=C.date(n+1);
 assert.equal(C.indexOf(d.year,d.month,d.day),n);
 assert.equal(next.weekday,(d.weekday+1)%7);
 if(d.day===30){assert.equal(next.day,1);assert.equal(next.season,(d.season+1)%4);}
}
for(const n of [100000,C.MAX_DAY]){const d=C.date(n);assert.equal(C.indexOf(d.year,d.month,d.day),n);}
assert.equal(C.shiftMonth(1,-1),null);assert.equal(C.shiftMonth(120,1),150);assert.equal(C.shiftMonth(121,-1),91);
assert.equal(C.indexOf(1,5,1),null);assert.equal(C.indexOf(1,1,31),null);assert.equal(C.indexOf(1.5,1,1),null);
assert.equal(C.label(31),'Thứ Tư, ngày 1 mùa Hạ · Năm 1');assert.equal(C.shortLabel(120),'30 Đông · Thứ Hai');
assert.throws(()=>C.date(0),RangeError);assert.equal(C.events.length,0);
const entries=[{id:'w',title:'Weekly test fixture',rule:{kind:'weekly',weekday:2}},{id:'m',title:'Each-season test fixture',rule:{kind:'eachSeason',day:1}},{id:'a',title:'Annual test fixture',rule:{kind:'annual',month:2,day:1}},{id:'o',title:'Once test fixture',rule:{kind:'once',year:1,month:2,day:1}}];
assert.deepEqual(C.eventsFor(31,entries).map(e=>e.id),['w','m','a','o']);assert.deepEqual(C.eventsFor(151,entries).map(e=>e.id),['m','a']);assert.deepEqual(C.eventsFor(32,entries),[]);assert.deepEqual(C.eventsFor(31),[]);
console.log('PASS four 30-day seasons, 120-day year, continuous weekdays, exact date-index conversion and weekly/seasonal/annual/once matching; no live events');
