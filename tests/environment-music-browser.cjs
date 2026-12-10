'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,args:['--autoplay-policy=user-gesture-required']});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[],remote=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/i.test(r.url()))remote.push(r.url());});
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href+'?bbtk-audio-qa=1');await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const audit=JSON.parse(fs.readFileSync('test-results/environment-music-audit.json'));a.equal(audit.tracks.length,17);for(const t of audit.tracks){a(t.attenuationDb<=0&&Number.isFinite(t.loudness.i)&&t.loudness.i<=t.targetLUFS+1&&t.loudness.tp<=-3);a.equal(t.gain,['music-arena','music-battle'].includes(t.id)?.35:t.id==='music-pyramid'?.30:.45);}a(fs.readFileSync('dist/index.html','utf8').includes('src="'+audit.file+'"'));a(fs.readFileSync('dist/sw.js','utf8').includes('./'+audit.file));
 a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().musicCount),17);a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().context),'not-started');
 const decoded=await p.evaluate(async()=>{const c=new AudioContext(),rows=[];try{for(const [id,x]of Object.entries(NATIVE_MUSIC_PACK.assets)){const buf=await c.decodeAudioData(BBTKAudio.packedBytes(x.base64,4*1024*1024));const bytes=buf.length*buf.numberOfChannels*4;if(buf.numberOfChannels!==1||buf.duration<=5||buf.duration>95.2||bytes>24*1024*1024)throw Error('Music PCM budget '+id);rows.push({id,duration:buf.duration,bytes});}}finally{await c.close();}return rows;});a.equal(decoded.length,17);
 await p.evaluate(()=>{openMenu('settings');$('settingsAudio').open=true;});await p.locator('#audioUnlock').click();await p.waitForFunction(()=>BBTKAudioPilot.stats().context==='running');
 for(const t of audit.tracks){await p.locator('#audioMusicPreview').selectOption(t.id);await p.locator('#audioPlayMusic').click();try{await p.waitForFunction(id=>BBTKAudioPilot.stats().music===id&&BBTKAudioPilot.stats().musicPreview===id,t.id);}catch(e){throw Error('Music preview '+t.id+' '+JSON.stringify(await p.evaluate(()=>({audio:BBTKAudioPilot.stats(),menu:mobileMenuOpen,panel:currentPanel,paused})))+' pageErrors='+JSON.stringify(errors),{cause:e});}const s=await p.evaluate(()=>BBTKAudioPilot.stats());a(s.loops<=2&&s.fading<=2&&s.decodedBytes<=24*1024*1024);}
 await p.locator('#audioStopMusic').click();await p.waitForFunction(()=>BBTKAudioPilot.stats().musicPreview===null);
 await p.locator('#audioVolume-music').selectOption('0');await p.waitForFunction(()=>BBTKAudioPilot.stats().music===null);a.equal(await p.evaluate(()=>BBTKAudioPilot.preferences().ambience),.9);
 await p.locator('#audioVolume-music').selectOption('50');await p.waitForFunction(()=>!!BBTKAudioPilot.stats().music);
 // Test the actual soundtrack selector used by the packaged browser game.
 // Explicit session fixtures exercise reserved player-battle routing only:
 // this single-player build does not implement actual player combat yet.
 const routing=await p.evaluate(()=>{
  const w={player:{x:10,y:10,z:7},clock:1000,story:{},data:{sourcePlaces:{towns:[],regions:[]}},terrainAt:()=>[],safe:()=>false,travelState:()=>null};
  const day={phase:'day'},pick=()=>BBTKMusicScenes.resolve(w,day,{battle:true});
  const result=[pick()];w.target={alive:true,attackAt:1};w.wild=[w.target];result.push(pick());w.playerBattle={active:true,mode:'field-duel'};result.push(pick());w.playerBattle={active:true,mode:'pvp'};result.push(pick());delete w.playerBattle;result.push(pick());return result;
 });
 a.deepEqual(routing,['music-field','music-field','music-battle','music-arena','music-field']);
 await p.locator('#audioToggle').click();await p.waitForFunction(()=>BBTKAudioPilot.stats().loops===0);
 a.deepEqual(errors,[]);a.deepEqual(remote,[]);a.equal(await p.evaluate(()=>world.save().version),1);
 fs.writeFileSync('test-results/environment-music-browser.json',JSON.stringify({decoded,allPreview:true,playerBattleRouting:routing,offlineFile:true,physicalListening:false},null,2));
 console.log('PASS seventeen actual offline tracks, WebAudio decode/preview, independent music mute, bounded crossfade and no network '+JSON.stringify(decoded));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
