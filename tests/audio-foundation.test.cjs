'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{Mixer,preferences,restorePreferences,preferenceRevision,packedBytes}=require('../src/audio-foundation.js');
const gain=()=>({gain:{value:1,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;}},connect(){},disconnect(){}});
function fixture(){
 let contextCalls=0,decodes=0;const sources=[];
 const ctx={state:'suspended',currentTime:1,destination:{},async resume(){this.state='running';},async suspend(){this.state='suspended';},async close(){this.state='closed';},createGain:gain,
  async decodeAudioData(bytes){decodes++;assert(bytes.byteLength>0);return {length:2205,numberOfChannels:1};},
  createBufferSource(){const node={playbackRate:{value:1},start(){this.started=true;},stop(at){this.stopped=at??true;if(at===undefined)this.onended?.();},connect(){},disconnect(){this.disconnected=true;}};sources.push(node);return node;}};
 const assets={step:{bus:'combat',base64:'AQIDBA==',gain:.4},click:{bus:'ui',base64:'AQIDBA=='},hit:{bus:'combat',base64:'BQYHCA=='},rain:{bus:'ambience',base64:'AQIDBA=='},forest:{bus:'ambience',base64:'BQYHCA=='},night:{bus:'ambience',base64:'AQIDBA=='},music:{bus:'music',base64:'AQIDBA=='}};
 const m=new Mixer(assets,{createContext:()=>{contextCalls++;return ctx;}});
 return {m,ctx,sources,get contextCalls(){return contextCalls;},get decodes(){return decodes;}};
}
test('no autoplay/network; trusted unlock only; preference clamps and invalid bytes rejected',async()=>{
 const f=fixture();assert.equal(await f.m.play('click'),false);assert.equal(f.contextCalls,0);
 assert.deepEqual(preferences({master:2,music:-1,ambience:NaN,enabled:false}),{enabled:false,master:1,music:0,ambience:.9,combat:.8,creature:.8,ui:.4});
 assert.throws(()=>packedBytes('https://example.com/audio.ogg',100));assert.throws(()=>packedBytes('AQIDBA==',2));
 assert.equal(await f.m.unlock(),true);assert.equal(f.contextCalls,1);assert.equal(await f.m.play('click'),true);assert.equal(f.decodes,1);
 assert.equal(await f.m.play('click'),true);assert.equal(f.decodes,1);
 f.m.setPreferences({enabled:false});assert.equal(f.m.stats().voices,0);assert.equal(f.m.master.gain.value,0);assert.equal(await f.m.play('click'),false);
 await f.m.close();assert.equal(f.ctx.state,'closed');assert.equal(f.m.stats().decodedBytes,0);
});
test('deduplicate simultaneous decode and bound bursts at 12 voices',async()=>{
 const f=fixture();await f.m.unlock();const results=await Promise.all(Array.from({length:40},()=>f.m.play('hit')));
 assert.equal(results.filter(Boolean).length,12);assert.equal(f.decodes,1);assert.equal(f.m.stats().voices,12);
 f.sources[0].onended();assert.equal(f.m.stats().voices,11);assert(await f.m.play('hit'));assert.equal(f.m.stats().voices,12);f.m.stopAll();assert.equal(f.m.stats().voices,0);
});
test('latest ambience wins, loop transitions bounded and independent music',async()=>{
 const f=fixture();await f.m.unlock();assert(await f.m.setLoop('ambience','rain'));assert(await f.m.setLoop('music','music'));
 const a=f.m.setLoop('ambience','forest'),b=f.m.setLoop('ambience','night');assert.equal(await a,false);assert.equal(await b,true);
 assert.equal(f.m.loops.get('ambience').id,'night');assert.equal(f.m.loops.get('music').id,'music');assert.equal(f.m.stats().loops,2);assert.equal(f.m.stats().fading,1);
 const prev=f.m.outgoing.get('ambience');assert(await f.m.setLoop('ambience','forest'));assert(prev.released);assert.equal(f.m.stats().fading,1);
 assert.equal(await f.m.setLoop('music','hit'),false);await f.m.setForeground(false);assert.equal(f.ctx.state,'suspended');assert.equal(f.m.stats().loops,2);assert.equal(f.m.stats().fading,0);assert.equal(await f.m.play('hit'),false);
 const starts=f.m.stats().loopStarts,voice=f.m.loops.get('music');assert.equal(await f.m.setForeground(true),true);assert.equal(f.ctx.state,'running');assert.equal(f.m.stats().loopStarts,starts);assert.equal(f.m.loops.get('music'),voice);assert(await f.m.play('click'));
});
test('world/scene invalidation drops pending decode and releases resources',async()=>{
 const f=fixture();await f.m.unlock();let resolve;
 f.ctx.decodeAudioData=()=>new Promise(r=>{resolve=r;});
 const pending=f.m.play('click');await Promise.resolve();f.m.stopAll();resolve({length:2205,numberOfChannels:1});
 assert.equal(await pending,false);assert.equal(f.m.stats().voices,0);
 await f.m.close();assert.equal(f.m.stats().decoded,0);assert.equal(await f.m.unlock(),false);
});
test('decode errors and oversized PCM fail closed; no synthetic fallback',async()=>{
 const f=fixture();await f.m.unlock();f.ctx.decodeAudioData=async()=>{throw Error('unsupported')};assert.equal(await f.m.play('click'),false);assert.equal(f.m.stats().pending,0);
 f.ctx.decodeAudioData=async()=>({length:1000000,numberOfChannels:2});assert.equal(await f.m.play('hit'),false);assert.equal(f.m.stats().decoded,0);
 assert.equal(await f.m.play('missing'),false);assert.equal(f.m.stats().voices,0);
});

test('ambient default 90%, one-time 70% migration, other gains and user preferences unchanged',async()=>{
 assert.equal(preferenceRevision,2);
 assert.deepEqual(restorePreferences({}),{settings:{enabled:true,master:1,music:.5,ambience:.9,combat:.8,creature:.8,ui:.4},migrated:false});
 const legacy={enabled:false,master:.6,music:.2,ambience:.7,combat:.5,creature:.3,ui:.1};
 const restored=restorePreferences(legacy);assert(restored.migrated);
 assert.deepEqual(restored.settings,{...legacy,ambience:.9});assert.equal(legacy.ambience,.7);
 for(const level of [0,.1,.3,.6,.8,.9,1]){const s=restorePreferences({...legacy,ambience:level});assert.equal(s.migrated,false);assert.equal(s.settings.ambience,level);}
 assert.equal(restorePreferences({...legacy,revision:2}).settings.ambience,.7);assert.equal(restorePreferences({...legacy,revision:2}).migrated,false);
 assert.equal(restorePreferences(null).settings.ambience,.9);
 const {m}=fixture();await m.unlock();assert.equal(m.buses.ambience.gain.value,.9);
 assert.deepEqual(Object.fromEntries(['music','combat','creature','ui'].map(k=>[k,m.buses[k].gain.value])),{music:.5,combat:.8,creature:.8,ui:.4});
 m.setPreferences({ambience:.7});assert.equal(m.buses.ambience.gain.value,.7);m.setPreferences({ambience:0});assert.equal(m.buses.ambience.gain.value,0);assert.equal(m.buses.combat.gain.value,.8);
 await m.close();
});

test('footstep 60% reduction is per asset, previews and playback share gain; combat unaffected',async()=>{
 const {m}=fixture();await m.unlock();assert(await m.play('step'));assert.deepEqual(m.stats().lastPlayed,{id:'step',gain:.4,rate:1});assert.equal([...m.voices].at(-1).gain.gain.value,.4);
 assert(await m.play('step',{gain:.5}));assert.equal(m.stats().lastPlayed.gain,.2);
 assert(await m.play('hit'));assert.equal(m.stats().lastPlayed.gain,1);assert.equal(m.buses.combat.gain.value,.8);await m.close();
});

test('music has independent calm asset gain and 0.65-second crossfade; ambience and combat stay unchanged',async()=>{
 const {m,ctx}=fixture();await m.unlock();const before=ctx.currentTime;
 const params=[],old=ctx.createGain;ctx.createGain=()=>{const n=old();const ramp=n.gain.linearRampToValueAtTime;n.gain.linearRampToValueAtTime=function(v,t){params.push([v,t]);return ramp.call(this,v,t);};return n;};
 assert(await m.setLoop('music','music'));assert(params.some(([v,t])=>v===1&&t===before+.65));
 assert(await m.setLoop('music',null));assert(params.some(([v,t])=>v===0&&t===before+.65));
 assert.equal(m.buses.music.gain.value,.5);assert.equal(m.buses.ambience.gain.value,.9);assert.equal(m.buses.combat.gain.value,.8);await m.close();
});

test('foreground wake cannot autoplay before the first gesture or override mute',async()=>{const {m,ctx}=fixture();await m.setForeground(false);assert.equal(await m.setForeground(true),false);assert.equal(m.context,null);await m.unlock();await m.setLoop('music','music');await m.setForeground(false);m.setPreferences({enabled:false});assert.equal(await m.setForeground(true),false);assert.equal(ctx.state,'suspended');assert.equal(m.stats().loops,0);await m.close();});
test('preload and priority result playback do not queue stale feedback',async()=>{const {m,ctx}=fixture();await m.unlock();await m.preload(['click']);for(let i=0;i<12;i++)assert(await m.play('hit'));assert(await m.play('click',{priority:true,maxDelayMs:150}));assert.equal(m.stats().voices,12);assert.equal(m.stats().lastPlayed.id,'click');m.stopAll();let resolve;ctx.decodeAudioData=()=>new Promise(r=>resolve=r);const pending=m.play('step',{priority:true,maxDelayMs:0});await Promise.resolve();await new Promise(r=>setTimeout(r,5));resolve({length:100,numberOfChannels:1});assert.equal(await pending,false);});

test('a pending browser resume never blocks a fresh trusted activation',async()=>{
 const {m,ctx}=fixture();let attempts=0,release;
 ctx.resume=()=>++attempts===1?new Promise(r=>{release=r;}):Promise.resolve().then(()=>{ctx.state='running';});
 const stuck=m.unlock();assert.equal(ctx.state,'suspended');assert.equal(attempts,1);
 const next=m.unlock();assert.equal(await next,true);assert.equal(attempts,2);assert(m.hasUnlocked);assert(await m.play('click'));
 assert.equal(await stuck,false,'blocked resume must settle within a bounded time');
 // If the old request finally resolves after backgrounding, no hidden audio.
 await m.setForeground(false);ctx.state='running';release();await new Promise(r=>setImmediate(r));assert.equal(ctx.state,'suspended');await m.close();
});

test('explicit output recovery clears obsolete audio and keeps user settings',async()=>{
 const f=fixture(),m=f.m;let closed=0;const old=f.ctx,source=f.ctx.createBufferSource;
 old.close=async()=>{closed++;old.state='closed';};
 const next={...old,state:'suspended',async resume(){this.state='running';},async close(){this.state='closed';},createBufferSource:source};
 m.createContext=()=>next;
 // First context uses original instance; then restart uses fresh context.
 m.createContext=()=>old;await m.unlock();m.setPreferences({master:.6,music:.4});await m.setLoop('music','music');
 m.createContext=()=>next;assert.equal(await m.restartOutput(),true);assert.equal(closed,1);assert.equal(m.context,next);assert.equal(m.stats().loops,0);assert.equal(m.stats().decoded,0);assert.equal(m.settings.master,.6);assert.equal(m.settings.music,.4);assert(await m.setLoop('music','music'));await m.close();
});

test('rain shelter adjusts only the existing ambience voice without restarting it',async()=>{
 const {m}=fixture();await m.unlock();assert(await m.setLoop('ambience','rain'));assert(await m.setLoop('music','music'));const voice=m.loops.get('ambience'),starts=m.stats().loopStarts;
 assert(await m.setLoop('ambience','rain',{gain:.3}));assert.equal(m.loops.get('ambience'),voice);assert.equal(voice.gain.gain.value,.3);assert.equal(m.stats().loopStarts,starts);
 assert(await m.setLoop('ambience','rain',{gain:1}));assert.equal(voice.gain.gain.value,1);assert.equal(m.stats().loopStarts,starts);assert.equal(m.buses.ambience.gain.value,.9);assert.equal(m.buses.music.gain.value,.5);await m.close();
});
