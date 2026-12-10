'use strict';
// Build27 regenerates derived room metadata and face/body thumbnails. Keep
// the entire source world, existing native assets and approved audio immutable.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict'),cp=require('node:child_process'),zlib=require('node:zlib');
const audio=require('./verify-build21-public-audio.cjs'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const priorDir='previous-web',audit='previous-audio-evidence/environment-music-audit.json',priorCommit='62a989eb3c0cde61983785e8fee27d8e56f0b373';
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),hashes=dir=>Object.fromEntries(fs.readdirSync(dir).filter(n=>fs.statSync(path.join(dir,n)).isFile()).map(n=>[n,sha(fs.readFileSync(path.join(dir,n)))]));
const prior=json('test-results/previous-stage/build26-stage.json'),old=hashes(priorDir);
a.equal(prior.build,26);a.equal(prior.commit,priorCommit);a.equal(prior.publication,false);
for(const [name,digest] of Object.entries(prior.webHashes))a.equal(old[name],digest,'Previous tested payload '+name);
a.equal(old['index.html'],prior.webHashes['index.html']);
audio.validate(priorDir,audit);
const files=cp.execFileSync('git',['diff','--name-only',priorCommit,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
a(!files.some(p=>p.startsWith('assets/')||p.startsWith('native/')&&!p.includes('/androidTest/')),'No source assets, map or native runtime may change in Build27');
const record=json(audit),musicName=record.file,body=read(path.join(priorDir,musicName)),prefix='const NATIVE_MUSIC_PACK=';
a(body.startsWith(prefix)&&body.endsWith(';'));const runtime=JSON.parse(body.slice(prefix.length,-1));
if(process.argv[2]==='prepare'){
 const dest='assets/music-runtime/pack.json';fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify({schema:1,source:require('../docs/environment-music-selection.json').source,records:record.tracks,assets:runtime.assets}));
 const pack=require('./pack-environment-music.cjs').load({required:true});a.deepEqual(pack.runtime,runtime);console.log('PASS restored exact prior 17 verified CC0 music assets and source metadata');
}else if(process.argv[2]==='verify'){
 const next=hashes('dist');
 const changeable=n=>n==='index.html'||n==='sw.js'||n==='CREDITS.md'||/^(data|content|native-shiny-pmd-[abc])\.[a-f0-9]+\.js$/.test(n);
 for(const [n,h] of Object.entries(old))if(!changeable(n))a.equal(next[n],h,'Unchanged source payload '+n);
 for(const n of Object.keys(next))if(!changeable(n))a.equal(old[n],next[n],'Unexpected new native/source file '+n);
 // Only generated room metadata may differ in GAME_DATA. Compare actual decoded
 // JSON, not just file naming or the expected list of changed source modules.
 function gameData(dir,hash){const n=Object.keys(hash).filter(n=>/^data\.[a-f0-9]+\.js$/.test(n));a.equal(n.length,1);return JSON.parse(read(path.join(dir,n[0])).replace(/^const GAME_DATA=/,'').replace(/;\s*$/,''));}
 const oldData=gameData(priorDir,old),newData=gameData('dist',next);a(oldData.serviceRooms&&newData.serviceRooms);a(newData.serviceRooms.rooms.some(r=>r.pos.join(',')==='1006,1029,7'&&r.wallArt?.length));
 delete oldData.serviceRooms;delete newData.serviceRooms;a.deepEqual(newData,oldData,'Unexpected non-room data changes');
 // Content pack changes only the PMD manifest; source moves, scripts, items,
 // weather metadata and all underlying content must remain byte-equivalent.
 function unpackContent(dir,hash){const n=Object.keys(hash).filter(n=>/^content\.[a-f0-9]+\.js$/.test(n));a.equal(n.length,1);const s=read(path.join(dir,n[0])),encoded=JSON.parse(s.replace(/^const CONTENT_PACK_GZIP=/,'').replace(/;\s*$/,''));return JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64')));}
 const oldContent=unpackContent(priorDir,old),newContent=unpackContent('dist',next);a.equal(newContent.shinyPmdManifest.species,151);delete oldContent.shinyPmdManifest;delete newContent.shinyPmdManifest;a.deepEqual(newContent,oldContent,'Unexpected source content changes');
 a.equal(next[musicName],old[musicName]);a.deepEqual(audio.audioPack(read('dist/index.html')),audio.audioPack(read(path.join(priorDir,'index.html'))));audio.validate();
 const changedOld=Object.keys(old).filter(n=>old[n]!==next[n]),changedNew=Object.keys(next).filter(n=>old[n]!==next[n]);
 a(changedOld.every(changeable)&&changedNew.every(changeable));
 fs.writeFileSync('test-results/build27-verified-assets.json',JSON.stringify({priorCommit,commit:process.env.BBTK_NATIVE_COMMIT,build:27,world:Object.keys(next).find(n=>/^world\./.test(n)),musicName,changedOld,changedNew,unchanged:Object.keys(next).filter(n=>next[n]===old[n]),sourceMapUnchanged:true,allOriginalContentUnchangedExceptShinyManifest:true,old,new:next},null,2));
 console.log('PASS immutable map/world/native assets/music; only source JS, room metadata, derived PMD art and associated cache/credits changed');
}else throw Error('Use prepare or verify');
