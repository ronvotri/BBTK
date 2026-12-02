const assert=require('assert/strict'),C=require('../src/game-clock.js');
assert.equal(C.floorLabel(7),'Mặt đất');for(let z=0;z<=15;z++)assert.equal(C.floorLabel(z),z===7?'Mặt đất':z<7?'Lầu '+(7-z):'Hầm '+(z-7));assert.equal(C.formatMinute(0),'00:00');assert.equal(C.formatMinute(867),'14:27');assert.equal(C.formatMinute(1439),'23:59');assert.equal(C.formatMinute(1440),'00:00');
console.log('PASS16 presentation-only floor labels, HH:mm formatting and midnight wrap');
