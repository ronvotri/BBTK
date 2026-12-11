'use strict';
// Build29 internal candidates inherit the exact published Build28 map,
// source data and audio assets. Only compiled app code, credits and SW may differ.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict'),cp=require('node:child_process');
const audio=require('./verify-build21-public-audio.cjs'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const priorDir='previous-web',audit='previous-audio-evidence/environment-music-audit.json',priorCommit='dd2a2373f2bb8ba5edd17c5adb0bb5588758cb34';
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),hashes=dir=>Object.fromEntries(fs.readdirSync(dir).filter(n=>fs.statSync(path.join(dir,n)).isFile()).map(n=>[n,sha(fs.readFileSync(path.join(dir,n)))]));
const prior=json('test-results/previous-stage/build28-stage.json'),old=hashes(priorDir);
a.equal(prior.build,28);a.equal(prior.commit,priorCommit);a.equal(prior.publication,false);
for(const [name,digest] of Object.entries(prior.webHashes))a.equal(old[name],digest,'Previous tested payload '+name);
audio.validate(priorDir,audit);
const files=cp.execFileSync('git',['diff','--name-only',priorCommit,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
a(!files.some(p=>p.startsWith('assets/')||p.startsWith('native/')),'No source assets, map or native shell changes authorized for Build29');
const record=json(audit),musicName=record.file,body=read(path.join(priorDir,musicName)),prefix='const NATIVE_MUSIC_PACK=';
a(body.startsWith(prefix)&&body.endsWith(';'));const runtime=JSON.parse(body.slice(prefix.length,-1));
if(process.argv[2]==='prepare'){
 const dest='assets/music-runtime/pack.json';fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify({schema:1,source:require('../docs/environment-music-selection.json').source,records:record.tracks,assets:runtime.assets}));
 const pack=require('./pack-environment-music.cjs').load({required:true});a.deepEqual(pack.runtime,runtime);console.log('PASS exact 17 approved Build28 music tracks restored');
}else if(process.argv[2]==='verify'){
 const next=hashes('dist'),immutable=n=>/^(data|world|content|native-.*|loading)\.[a-f0-9]+\.(js|webp)$/.test(n)||/\.png$/.test(n)||n==='app.webmanifest';
 for(const [n,h] of Object.entries(old))if(immutable(n))a.equal(next[n],h,'Unchanged payload '+n);
 for(const [n,h] of Object.entries(next))if(immutable(n))a.equal(old[n],h,'Unexpected new asset '+n);
 a.equal(next[musicName],old[musicName]);a.deepEqual(audio.audioPack(read('dist/index.html')),audio.audioPack(read(path.join(priorDir,'index.html'))));audio.validate();
 const unchanged=Object.keys(next).filter(n=>next[n]===old[n]);
 fs.writeFileSync('test-results/build29-verified-assets.json',JSON.stringify({priorCommit,commit:process.env.BBTK_NATIVE_COMMIT,build:29,world:Object.keys(next).find(n=>/^world\./.test(n)),musicName,unchanged,sourceAssetsUnchanged:true,old,new:next},null,2));
 console.log('PASS Build28 original asset, map, source data and approved audio parity');
}else throw Error('Use prepare or verify');
