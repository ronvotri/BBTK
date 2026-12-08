'use strict';
const assert=require('node:assert/strict'),L=require('../src/native-lighting.js');
const frame=new L.Frame(800,600,2,7,3);
assert.equal(frame.add([2,215],184,134,7,'item'),true);
assert.equal(frame.add([2,215],184,134,7,'item'),false,'dedup');
assert.equal(frame.add([2,215],184,134,8,'item'),false,'other floor');
assert.equal(frame.add([2,215],-500,-500,7,'item'),false,'off viewport');
assert.equal(frame.add([0,215],184,134,7,'item'),false,'zero');
assert.equal(frame.add([1,30],0,0,7,'magic'),true);
assert.equal(frame.add([1,30],350,250,7,'magic'),true);
assert.equal(frame.add([2,5],185,134,7,'projectile'),true,'nearest survives cap');
assert.equal(frame.sources.length,3);
assert(frame.sources.some(s=>s.kind==='projectile'));
assert.equal(frame.keys.size,3);
assert.equal(new L.Frame(800,600,2,7).sources.length,0,'no stale frame');
assert.deepEqual(L.bufferSize(390,844),[195,422]);
assert.deepEqual(L.bufferSize(3840,2160),[512,288]);
assert.deepEqual(L.bufferSize(0,100),[0,0]);
console.log('PASS bounded native light collector, floor/viewport/dedup/cap, per-frame reset and lightbuffer dimensions');

const C=L.referenceConfig;
assert.equal(C.periodMs,3600000);
assert.deepEqual(L.referenceClock(0),{minute:867,level:250,phase:'day',color:215});
assert.deepEqual(L.referenceClock(9999),L.referenceClock(0));
assert.equal(L.referenceClock(10000).minute,871);
assert.equal(L.referenceClock(3600000),L.referenceClock(0),'full period wraps, constant time');
assert.equal(L.referenceClock(Number.MAX_SAFE_INTEGER).level>=40,true);
assert.equal(L.referenceClock(NaN),L.referenceClock(0));
assert.equal(L.referenceClock(-1),L.referenceClock(0));
const samples=Array.from({length:360},(_,i)=>L.referenceClock(i*10000));
assert(samples.every(s=>s.level>=40&&s.level<=250&&s.minute>=0&&s.minute<1440));
assert.equal(samples.filter(s=>s.phase==='sunset').length,30);
assert.equal(samples.filter(s=>s.phase==='sunrise').length,30);
assert(samples.some(s=>s.phase==='night'&&s.level===40));
assert(samples.some(s=>s.phase==='day'&&s.level===250));
const atMinute=m=>((m-C.initialMinute+1440)%1440)*C.periodMs/1440;
for(const [minute,level,phase] of [[0,40,'night'],[300,40,'sunrise'],[360,145,'sunrise'],[420,250,'day'],[450,250,'day'],[1050,250,'sunset'],[1110,145,'sunset'],[1170,40,'night']]){
 assert.equal(Math.round(L.skyAtMinute(minute).level),level);assert.equal(L.skyAtMinute(minute).phase,phase);assert.equal(L.previewAmbient('reference',7,atMinute(minute),true),level);
}
for(const mode of ['25','50','75','reference']){
 const values=Array.from({length:121},(_,i)=>L.previewAmbient(mode,7,atMinute(300+i),true));
 assert(values.every((v,i)=>i===0||v>=values[i-1]),'sunrise monotonic '+mode);
 assert(values.at(-1)>values[0],'every setting follows time '+mode);
 const dusk=Array.from({length:121},(_,i)=>L.previewAmbient(mode,7,atMinute(1050+i),true));
 assert(dusk.every((v,i)=>i===0||v<=dusk[i-1]),'sunset monotonic '+mode);
}
const night=atMinute(0),morning=atMinute(450);
assert.deepEqual(L.preferences(undefined),{enabled:true,ambient:'50',revision:2});
assert.deepEqual(L.preferences({enabled:true,ambient:'reference'}),{enabled:true,ambient:'50',revision:2});
assert.deepEqual(L.preferences({enabled:false,ambient:'reference'}),{enabled:false,ambient:'50',revision:2});
assert.deepEqual(L.preferences({enabled:false,ambient:'75'}),{enabled:false,ambient:'75',revision:2});
for(const ambient of ['25','50','75','reference']){
 const saved={enabled:true,ambient,revision:2};
 assert.deepEqual(L.preferences(saved),saved);
}
assert.equal(L.previewAmbient(L.preferences({enabled:true,ambient:'reference'}).ambient,7,atMinute(211),true),148,'03:31 legacy reference migrates to visible half influence');
assert.equal(L.previewAmbient(L.preferences({enabled:true,ambient:'reference',revision:2}).ambient,7,atMinute(211),true),40,'explicit 100% remains available');
assert.equal(L.previewAmbient('reference',7,night,true),40);
assert.equal(L.previewAmbient('reference',8,night,true),163);
assert.equal(L.previewAmbient('reference',7,night,false),163);
assert.equal(L.previewAmbient('25',7,night,true),201);
assert.equal(L.previewAmbient('50',7,night,true),148);
assert.equal(L.previewAmbient('75',7,night,true),94);
assert.equal(L.previewAmbient('invalid',7,night,true),148);
assert.equal(L.previewAmbient('50',7,morning,true),253);
assert.equal(L.previewAmbient('50',8,night,true),209);
assert.equal(L.previewAmbient('50',8,morning,true),209);
assert(L.ambientAtClock(atMinute(360)+1000)>L.ambientAtClock(atMinute(360)),'ambient changes within HUD display step');
console.log('PASS shared clock, smooth dawn/dusk at every influence, bright07:30, cave/Flash isolation, saved clock epoch unchanged');

function sampleScene({width=800,height=600,zoom=2,floor=7,x=184,y=134,raw=[2,215],kind='item',empty=false}={}){
 const f=new L.Frame(width,height,zoom,floor);
 if(!empty)assert(f.add(raw,x,y,floor,kind));return f;
}
const a=sampleScene(),b=sampleScene();
assert(L.sameScene(a,b,64,64),'exact repeated scene');
assert(!L.sameScene(a,b,64,65),'ambient change');
assert(!L.sameScene(a,sampleScene({x:184.01}),64,64),'fractional movement despite same rounded key');
assert.equal(a.sources[0].key,sampleScene({x:184.01}).sources[0].key);
for(const change of [{floor:8},{width:801},{height:601},{zoom:1.5},{raw:[2,206]},{raw:[3,215]},{kind:'flash'},{empty:true}]){
 assert(!L.sameScene(a,sampleScene(change),64,64),'must rebuild '+JSON.stringify(change));
}
assert(!L.sameScene(null,b,64,64));
assert(L.sameScene(sampleScene({empty:true}),sampleScene({empty:true}),64,64),'empty ambient can reuse');
console.log('PASS exact lightbuffer scene reuse/invalidation; no reduced quality or stale fractional movement');

const visible=(x,y,w=32,h=32,dx=0,dy=0,raw=null)=>L.effectVisible(400,300,2,x,y,w,h,dx,dy,raw);
assert(visible(0,0));assert(!visible(-200,0));assert(!visible(300,0));assert(!visible(0,-200));assert(!visible(0,300));
assert(visible(-32.25,0),'subpixel edge guard');
assert(visible(210,0,96,64),'large art extends into view');
assert(visible(210,0,32,32,24,0),'displacement extends into view');
assert(!visible(210,0),'sprite outside');
assert(visible(210,0,32,32,0,0,[2,215]),'offscreen light reaches viewport');
assert(!visible(500,0,32,32,0,0,[8,215]),'offscreen light beyond radius');
assert(!visible(210,0,32,32,0,0,[0,215]));
assert(L.effectVisible(400,300,0,10000,10000,32,32),'invalid geometry fails open');
console.log('PASS combat effect rectangle culling, large/displaced sprite edges and offscreen light overlap');

const saturated=new L.Frame(800,600,2,7,3);
for(const x of [180,184,188])assert(saturated.add([1,30],x,134,7,'item'));
assert(saturated.add([8,215],-100,134,7,'flash'),'visible Flash survives ordinary cap even far from center');
assert.equal(saturated.sources.length,3);assert.equal(saturated.keys.size,3);
assert(saturated.add([1,5],184,134,7,'magic'),'nearby ordinary source replaces ordinary source');
assert(saturated.sources.some(s=>s.kind==='flash'),'ordinary source cannot evict Flash');
assert.equal(saturated.sources.length,3);assert.equal(saturated.keys.size,3);
const coincident=new L.Frame(800,600,2,7,1);
assert(coincident.add([8,215],184,134,7,'item'));
assert(coincident.add([8,215],184.01,134,7,'flash'),'coincident rounded key promotes Flash');
assert.equal(coincident.sources.length,1);assert.equal(coincident.keys.size,1);
assert.equal(coincident.sources[0].kind,'flash');
assert.equal(coincident.sources[0].cx,(184.01+16)*2,'keep actual Flash center');
assert(!coincident.add([8,215],184,134,7,'item'),'no duplicate brightening');
assert(!coincident.add([1,5],184,134,7,'magic'),'Flash-only budget stays reserved');
assert(!new L.Frame(800,600,2,7).add([8,215],-1000,134,7,'flash'),'fully offscreen Flash still culled');
assert(!new L.Frame(800,600,2,7).add([8,215],184,134,8,'flash'),'floor guard retained');
console.log('PASS Flash priority under cap, coincident promotion, exact position, unchanged bounds and floor guard');
