const fs=require('fs'),z=require('zlib'),assert=require('assert/strict'),C=require('../src/casino.js');
const content=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync('assets/content.json.gz.b64','utf8'),'base64'))),r=C.rules(content);
assert.equal(r.bet,10000);assert.deepEqual(r.times,[500,1000,1500,1700]);assert.deepEqual(r.lines,[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]);
for(const [symbol,payout]of [[1,200000],[5,400000],[6,400000],[7,800000],[8,800000]])assert.deepEqual(C.outcome(Array(9).fill(symbol),r),{payout,wins:8});
assert.deepEqual(C.outcome([1,2,3,4,5,6,7,8,1],r),{payout:0,wins:0});
for(const bad of [[],Array(9).fill(0),Array(9).fill(9),Array(9).fill(1.1)])assert.throws(()=>C.outcome(bad,r));
const p={version:1,key:'1230,672,6',paid:10000,board:Array(9).fill(8),remaining:1200,stage:1};assert(C.clean(p,r));assert.equal(C.clean({...p,payout:99999999},r).payout,undefined);
for(const changes of [{paid:1},{remaining:-1},{remaining:1701},{stage:4},{key:'1,2,99'},{version:2},{board:Array(99).fill(8)}])assert.equal(C.clean({...p,...changes},r),null);
assert.equal(Object.entries(content.mapItems).filter(([,a])=>a.some(i=>[3718,3719].includes(i.sid))).length,18);for(const id of [3718,3719])assert(content.images[id]?.src);
assert.throws(()=>C.rules({scripts:{'actions/scripts/casino.lua':content.scripts['actions/scripts/casino.lua'].replace('local pay = 10000','local pay = 1')}}));
console.log('PASS original Casino eight lines/exact10000 stake/500–1700ms timing/native levers,18 placed machines, bounded pending-save data');

assert(C.clean({...p,remaining:1683.75,stage:0},r));for(const remaining of [NaN,Infinity,-Infinity])assert.equal(C.clean({...p,remaining},r),null);
