'use strict';
const assert=require('node:assert/strict'),C=require('../src/calendar-dates.js');
assert.deepEqual(C.date(1),{index:1,year:1,month:1,day:1,weekday:0,season:0});
assert.deepEqual(C.date(29),{index:29,year:1,month:2,day:1,weekday:0,season:0});
assert.equal(C.date(85).season,1);assert.equal(C.date(169).season,2);assert.equal(C.date(253).season,3);
assert.deepEqual(C.date(337),{index:337,year:2,month:1,day:1,weekday:0,season:0});
for(const n of [1,7,28,29,84,85,112,336,337,100000,C.MAX_DAY]){const d=C.date(n);assert.equal(C.indexOf(d.year,d.month,d.day),n);}
assert.equal(C.shiftMonth(1,-1),null);assert.equal(C.shiftMonth(336,1),364);assert.equal(C.shiftMonth(337,-1),309);
assert.equal(C.indexOf(1,13,1),null);assert.equal(C.indexOf(1,1,29),null);assert.equal(C.indexOf(1.5,1,1),null);
assert.throws(()=>C.date(0),RangeError);assert.equal(C.events.length,0);
const entries=[{id:'w',title:'Weekly test fixture',rule:{kind:'weekly',weekday:0}},{id:'m',title:'Monthly test fixture',rule:{kind:'monthly',day:1}},{id:'a',title:'Annual test fixture',rule:{kind:'annual',month:2,day:1}},{id:'o',title:'Once test fixture',rule:{kind:'once',year:1,month:2,day:1}}];
assert.deepEqual(C.eventsFor(29,entries).map(e=>e.id),['w','m','a','o']);assert.deepEqual(C.eventsFor(365,entries).map(e=>e.id),['w','m','a']);assert.deepEqual(C.eventsFor(30,entries),[]);assert.deepEqual(C.eventsFor(29),[]);
console.log('PASS fictional date/weekday/month/year/season boundaries, 1:1 day-index conversion and read-only recurring/once event matching; no live events');
