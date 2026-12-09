/* BBTK offline audio foundation. No DOM, network, autoplay or game-state writes.
 * The host supplies only build-verified local packed assets; unlock() must be
 * called from a trusted user gesture. No music or third-party audio bundled here.
 */
(function(root){
 'use strict';
 const groups=Object.freeze(['music','ambience','combat','creature','ui']);
 const defaults=Object.freeze({enabled:true,master:1,music:.5,ambience:.9,combat:.8,creature:.8,ui:.4});
 const loopGroups=new Set(['music','ambience']);
 const limit=(v,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.min(1,Math.max(0,v)):fallback;
 function preferences(value={}){
  value=value||{};const result={enabled:value.enabled!==false};
  for(const name of ['master',...groups])result[name]=limit(value[name],defaults[name]);return result;
 }
 const preferenceRevision=2;
 // Legacy device settings stored the old default alongside other adjustments.
 // Only migrate that exact old value once. Explicit newer levels/mute stay intact.
 function restorePreferences(value){
  const old=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const migrated=(old.revision===undefined||old.revision===1)&&old.ambience===.7;
  return {settings:preferences(migrated?{...old,ambience:defaults.ambience}:old),migrated};
 }
 function packedBytes(encoded,max){
  if(typeof encoded!=='string'||!encoded.length||encoded.length>Math.ceil(max/3)*4||encoded.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error('Invalid local audio bytes');
  const raw=root.atob(encoded);if(!raw.length||raw.length>max)throw Error('Audio asset byte budget');
  return Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer;
 }
 class Mixer{
  constructor(assets={},options={}){
   this.assets=Object.freeze({...assets});this.settings=preferences(options.settings);
   this.createContext=options.createContext||(()=>{
    const C=root.AudioContext||root.webkitAudioContext;if(!C)return null;
    // A 96/192 kHz hardware default can make a 95-second mono track exceed
    // the bounded PCM cache after decode resampling. Use a supported bounded
    // context rate; the browser still routes/resamples to the chosen device.
    try{return new C({sampleRate:48000,latencyHint:'interactive'});}catch{return new C();}
   });
   this.context=null;this.master=null;this.outputMeter=null;this.meterSamples=null;this.buses={};this.foreground=true;this.closed=false;this.hasUnlocked=false;
   this.cache=new Map();this.pending=new Map();this.cacheBytes=0;this.maxBytes=24*1024*1024;this.maxEntries=32;this.maxPackedBytes=4*1024*1024;
   this.voices=new Set();this.maxVoices=12;this.loops=new Map();this.outgoing=new Map();this.tokens={music:0,ambience:0};this.generation=0;this.lastError=null;this.played=0;this.loopStarts=0;this.lastPlayed=null;this.recentPlayed=[];
  }
  _fail(error){this.lastError=String(error?.message||error);return false;}
  _running(){return !this.closed&&this.foreground&&this.settings.enabled&&this.context?.state==='running';}
  async unlock(){
   if(this.closed||!this.foreground||!this.settings.enabled)return false;
   try{
    if(!this.context){
     const ctx=this.createContext();if(!ctx)return this._fail('AudioContext unavailable');
     this.context=ctx;this.master=ctx.createGain();
     if(typeof ctx.createAnalyser==='function'){
      this.outputMeter=ctx.createAnalyser();this.outputMeter.fftSize=2048;
      this.meterSamples=new Float32Array(this.outputMeter.fftSize);
      this.master.connect(this.outputMeter);this.outputMeter.connect(ctx.destination);
     }else this.master.connect(ctx.destination);
     for(const group of groups){const gain=ctx.createGain();gain.connect(this.master);this.buses[group]=gain;}
     this._apply();
    }
    const ctx=this.context,gen=this.generation;
    // A browser may keep resume() pending until an eligible activation. Do
    // not let that promise block the next real gesture. Invoke resume()
    // synchronously in the activation handler; never defer it to a timer.
    const finish=async()=>{
     if(this.closed||ctx!==this.context||!this.foreground||!this.settings.enabled){if(ctx.state==='running')await ctx.suspend();return false;}
     if(this._running())this.hasUnlocked=true;
     return gen===this.generation&&this._running();
    };
    if(ctx.state==='running')return await finish();
    const resumed=Promise.resolve(ctx.resume()).then(finish).catch(error=>this._fail(error));
    let deadline;
    try{return await Promise.race([resumed,new Promise(resolve=>{deadline=setTimeout(()=>resolve(false),1600);})]);}
    finally{clearTimeout(deadline);}
    // A late resume still runs finish() and must respect foreground/mute.
   }catch(error){return this._fail(error);}
  }
  _apply(){
   if(!this.master)return;
   this.master.gain.value=this.settings.enabled?this.settings.master:0;
   for(const group of groups)this.buses[group].gain.value=this.settings[group];
  }
  setPreferences(value){
   const was=this.settings.enabled;this.settings=preferences({...this.settings,...value});this._apply();
   if(was&&!this.settings.enabled)this.stopAll();
   return {...this.settings};
  }
  async setForeground(value){
   const next=!!value,changed=this.foreground!==next;this.foreground=next;
   if(next){
    // Resume only a context that was previously unlocked by the player.
    // Its loop sources and playback position survive screen-off suspension.
    return this.hasUnlocked&&this.context&&this.settings.enabled?this.unlock():false;
   }
   if(changed){
    this.generation++;this.tokens.music++;this.tokens.ambience++;
    for(const v of [...this.voices,...this.outgoing.values()])this._stop(v);
    this.voices.clear();this.outgoing.clear();
   }
   try{
    const ctx=this.context;if(ctx?.state==='running')await ctx.suspend();
    // A wake event may have arrived during the asynchronous suspend.
    if(this.foreground&&this.hasUnlocked&&this.settings.enabled)return this.unlock();
   }catch(error){return this._fail(error);}
   return false;
  }
  async preload(ids){
   for(const id of new Set(ids||[])){if(!this._running())break;await this._buffer(id);}
  }
  _entry(id){
   if(typeof id!=='string'||!Object.hasOwn(this.assets,id))return null;
   const e=this.assets[id];return e&&groups.includes(e.bus)&&typeof e.base64==='string'?e:null;
  }
  _trim(){
   while(this.cache.size>this.maxEntries||this.cacheBytes>this.maxBytes){const [key,row]=this.cache.entries().next().value;this.cache.delete(key);this.cacheBytes-=row.bytes;}
  }
  async _buffer(id){
   const entry=this._entry(id);if(!entry||!this._running())return null;
   if(this.cache.has(id)){const row=this.cache.get(id);this.cache.delete(id);this.cache.set(id,row);return row.buffer;}
   if(this.pending.has(id))return this.pending.get(id);
   // At most two decodes in flight. Burst SFX drops excess requests instead of
   // accumulating a delayed sound queue or decoding the whole audio library.
   if(this.pending.size>=2)return null;
   const ctx=this.context;
   const task=Promise.resolve().then(async()=>{
    const bytes=packedBytes(entry.base64,this.maxPackedBytes),buffer=await ctx.decodeAudioData(bytes);
    const size=buffer.length*buffer.numberOfChannels*4;
    if(this.closed||ctx!==this.context||!Number.isSafeInteger(size)||size<1||size>this.maxBytes)throw Error('Decoded audio budget exceeded');
    if(!loopGroups.has(entry.bus)&&size>2*1024*1024)throw Error('SFX PCM budget exceeded');
    this.cache.set(id,{buffer,bytes:size});this.cacheBytes+=size;this._trim();return buffer;
   }).catch(error=>{if(ctx===this.context)this._fail(error);return null;}).finally(()=>{if(this.pending.get(id)===task)this.pending.delete(id);});
   this.pending.set(id,task);return task;
  }
  _release(voice){
   if(voice.released)return;voice.released=true;this.voices.delete(voice);
   if(this.loops.get(voice.bus)===voice)this.loops.delete(voice.bus);
   if(this.outgoing.get(voice.bus)===voice)this.outgoing.delete(voice.bus);
   try{voice.source.disconnect();voice.gain.disconnect();}catch{}
  }
  _stop(voice,delay=0){
   if(!voice||voice.released)return;
   if(delay>0){
    const at=this.context.currentTime;
    voice.gain.gain.cancelScheduledValues(at);voice.gain.gain.setValueAtTime(voice.gain.gain.value,at);
    voice.gain.gain.linearRampToValueAtTime(0,at+delay);
    try{voice.source.stop(at+delay);}catch{this._release(voice);}
   }else{try{voice.source.stop();}catch{}this._release(voice);}
  }
  _voice(id,entry,buffer,{loop=false,gain=1,rate=1,fade=0}={}){
   const ctx=this.context,source=ctx.createBufferSource(),node=ctx.createGain();
   const voice={id,bus:entry.bus,source,gain:node,released:false};source.buffer=buffer;source.loop=loop;
   source.playbackRate.value=Math.min(2,Math.max(.5,Number.isFinite(rate)?rate:1));node.gain.value=fade?0:limit(gain,1);
   source.connect(node);node.connect(this.buses[entry.bus]);source.onended=()=>this._release(voice);
   try{source.start();if(fade)node.gain.linearRampToValueAtTime(limit(gain,1),ctx.currentTime+fade);return voice;}
   catch(error){this._release(voice);this._fail(error);return null;}
  }
  async play(id,options={}){
   const entry=this._entry(id);if(!entry||loopGroups.has(entry.bus)||!this._running()||(!options.priority&&this.voices.size>=this.maxVoices))return false;
   const started=performance.now(),gen=this.generation,buffer=await this._buffer(id);
   if(!buffer||gen!==this.generation||!this._running()||(Number.isFinite(options.maxDelayMs)&&performance.now()-started>options.maxDelayMs))return false;
   if(this.voices.size>=this.maxVoices){
    if(!options.priority)return false;
    this._stop([...this.voices].find(v=>!v.priority)||this.voices.values().next().value);
   }
   const gain=limit(options.gain,1)*limit(entry.gain,1),voice=this._voice(id,entry,buffer,{gain,rate:options.rate});if(!voice)return false;
   voice.priority=options.priority===true;this.voices.add(voice);this.played++;this.lastPlayed={id,gain,rate:voice.source.playbackRate.value};this.recentPlayed.push({...this.lastPlayed});if(this.recentPlayed.length>16)this.recentPlayed.shift();return true;
  }
  async setLoop(bus,id,{gain=1}={}){
   if(!loopGroups.has(bus))return false;
   const token=++this.tokens[bus],gen=this.generation,old=this.loops.get(bus);
   if(id==null){this._retire(bus,old);return true;}
   const entry=this._entry(id);if(!entry||entry.bus!==bus||!this._running())return false;
   const sceneGain=bus==='ambience'?limit(gain,1):1,target=limit(entry.gain,1)*sceneGain;
   if(old?.id===id){
    if(old.sceneGain===sceneGain)return true;
    const at=this.context.currentTime,param=old.gain.gain;
    param.cancelScheduledValues(at);param.setValueAtTime(param.value,at);param.linearRampToValueAtTime(target,at+.35);old.sceneGain=sceneGain;return true;
   }
   const buffer=await this._buffer(id);
   if(!buffer||gen!==this.generation||token!==this.tokens[bus]||!this._running())return false;
   const voice=this._voice(id,entry,buffer,{loop:true,gain:target,fade:bus==='music'?2.5:.35});if(!voice)return false;
   voice.sceneGain=sceneGain;
   this._retire(bus,this.loops.get(bus));this.loops.set(bus,voice);this.loopStarts++;return true;
  }
  _retire(bus,old){
   if(!old)return;
   this._stop(this.outgoing.get(bus));this.loops.delete(bus);this.outgoing.set(bus,old);this._stop(old,bus==='music'?2.5:.35);
  }
  stopAll(){
   this.generation++;this.tokens.music++;this.tokens.ambience++;
   for(const v of [...this.voices,...this.loops.values(),...this.outgoing.values()])this._stop(v);
   this.voices.clear();this.loops.clear();this.outgoing.clear();
  }
  outputSignal(){
   const ctx=this.context,m=this.outputMeter,s=this.meterSamples;
   if(!m||!s||!ctx||ctx.state!=='running'||!this.foreground||!this.settings.enabled)return {available:!!m,peak:0,rms:0,sampleRate:ctx?.sampleRate||0};
   try{m.getFloatTimeDomainData(s);let peak=0,sum=0;for(const v of s){peak=Math.max(peak,Math.abs(v));sum+=v*v;}return {available:true,peak,rms:Math.sqrt(sum/s.length),sampleRate:ctx.sampleRate||0};}
   catch{return {available:false,peak:0,rms:0,sampleRate:ctx.sampleRate||0};}
  }
  // Explicit user recovery: reopen the graph, preserve preferences and save.
  // Create/resume the replacement within the same trusted event.
  restartOutput(){
   if(this.closed||!this.foreground||!this.settings.enabled)return Promise.resolve(false);
   const old=this.context;this.stopAll();this.context=null;this.master=null;this.outputMeter=null;this.meterSamples=null;this.buses={};this.cache.clear();this.cacheBytes=0;this.pending.clear();this.hasUnlocked=false;this.lastError=null;
   try{if(old&&old.state!=='closed')Promise.resolve(old.close()).catch(()=>{});}catch{}
   return this.unlock();
  }
  async close(){
   this.closed=true;this.stopAll();this.cache.clear();this.cacheBytes=0;
   const ctx=this.context;this.context=null;this.outputMeter=null;this.meterSamples=null;try{if(ctx&&ctx.state!=='closed')await ctx.close();}catch(error){this._fail(error);}
  }
  stats(){return {voices:this.voices.size,loops:this.loops.size,fading:this.outgoing.size,decoded:this.cache.size,decodedBytes:this.cacheBytes,pending:this.pending.size,played:this.played,loopStarts:this.loopStarts,lastPlayed:this.lastPlayed?{...this.lastPlayed}:null,recentPlayed:this.recentPlayed.map(x=>({...x})),error:this.lastError,output:this.outputSignal()};}
 }
 const api={Mixer,preferences,restorePreferences,preferenceRevision,groups,defaults,packedBytes};root.BBTKAudio=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
