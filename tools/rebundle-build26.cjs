'use strict';
// Incremental code-only release from the immutable, fully tested Build25
// payload. All map/data/sprite/music/credit bytes remain exactly the same.
// The substitutions mirror tools/build.mjs (LF, QA stripping, inline escaping,
// bootstrap JSON encoding, and service worker version derivation).
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process'),vm=require('node:vm');
const prev='a4a16dca9c4b20035f939bc6135d481565321a2e',build=26,commit=process.env.BBTK_NATIVE_COMMIT;
const css=[],core=[],app=['src/audio-foundation.js','src/audio-ui.js','src/keyboard-ui.js','src/map-ui.js'];
const allowed=[...app,'AGENTS.md','docs/RELEASE-POLICY.md','.github/workflows/build26-audio-output-release.yml','tests/audio-foundation.test.cjs','tests/web-audio-unlock-browser.cjs','tests/travel-map-access-browser.cjs','tests/touch-audio-capture-browser.cjs','docs/TRAVEL-MAP-ACCESS-20261209.md','tests/environment-music-browser.cjs','tests/audio-pilot-browser.cjs','tests/sound-design-browser.cjs','tools/rebundle-build26.cjs','tools/verify-build26-production-preflight.cjs','native/android/app/src/androidTest/java/com/ronvotri/bbtk/Schema2SaveSeedTest.java','native/android/app/src/androidTest/java/com/ronvotri/bbtk/Schema2UpgradeSmokeTest.java'];
a.equal(Number(process.env.BBTK_NATIVE_BUILD),build);a.match(commit,/^[a-f0-9]{40}$/);
a.equal(cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),commit);
const diff=cp.execFileSync('git',['diff','--name-only',prev,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
a(diff.every(n=>allowed.includes(n)),JSON.stringify(diff.filter(n=>!allowed.includes(n))));
a([...css,...core,...app].every(n=>diff.includes(n)),'All owner-approved modules must be included');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const read=n=>fs.readFileSync(n,'utf8').replace(/\r\n/g,'\n'),old=n=>cp.execFileSync('git',['show',prev+':'+n],{encoding:'utf8',maxBuffer:8*1024*1024}).replace(/\r\n/g,'\n');
const hashes=()=>Object.fromEntries(fs.readdirSync('dist').sort().filter(n=>fs.statSync(path.join('dist',n)).isFile()).map(n=>[n,sha(fs.readFileSync(path.join('dist',n)))]));
const before=hashes(),prior=JSON.parse(read('test-results/previous-stage/build25-stage.json'));
a.equal(prior.build,25);a.equal(prior.commit,prev);a.equal(prior.publication,false);
for(const [name,digest] of Object.entries(prior.webHashes))a.equal(before[name],digest,'Immutable Build25 payload '+name);
a.equal(before['index.html'],prior.webHashes['index.html']);
require('./verify-build21-public-audio.cjs').validate();
const escapeScript=s=>s.replace(/<\/script/gi,'<\\/script');
const qaStrip=(n,s)=>n==='src/app.js'?s.replace(/\/\* QA_START \*\/[\s\S]*?\/\* QA_END \*\//,''):s;
function once(haystack,needle,replacement,label){
 const i=haystack.indexOf(needle);a(i>=0&&haystack.indexOf(needle,i+needle.length)<0,'Expected one exact source block: '+label);
 return haystack.slice(0,i)+replacement+haystack.slice(i+needle.length);
}
const index='dist/index.html',sw='dist/sw.js',priorHtml=fs.readFileSync(index,'utf8'),worker=read('src/service-worker.js');
let html=priorHtml,source=require('./verify-build21-public-audio.cjs').appSource(html),oldSource=source;
for(const n of css)html=once(html,old(n),read(n),n);
for(const n of core)html=once(html,escapeScript(old(n)),escapeScript(read(n)),n);
for(const n of app)source=once(source,qaStrip(n,old(n)),qaStrip(n,read(n)),n);
new vm.Script(source,{filename:'Build26 application'});
const marker="const app=document.createElement('script');app.textContent=",endMarker=';document.body.append(app);',i=html.indexOf(marker)+marker.length,end=html.indexOf(endMarker,i);
a(i>=marker.length&&end>i);a.equal(JSON.parse(html.slice(i,end)),oldSource);
html=html.slice(0,i)+escapeScript(JSON.stringify(source))+html.slice(end);
a.equal(require('./verify-build21-public-audio.cjs').appSource(html),source);
for(const n of [...css,...core])a(html.includes(n.endsWith('.css')?read(n):escapeScript(read(n))),n);
for(const n of app)a(source.includes(qaStrip(n,read(n))),n);
for(const [i,m] of [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].entries())new vm.Script(m[1],{filename:'Build26 inline '+i});
const oldWorker=fs.readFileSync(sw,'utf8'),header=oldWorker.match(/^const CACHE='bbtk-([a-f0-9]{16})',FILES=(\[[^\n]*\]);\n/);
a(header&&oldWorker.slice(header[0].length)===worker,'Original service worker source mismatch');
a.equal(header[1],sha(priorHtml+worker).slice(0,16),'Build25 cache identity mismatch');
const version=sha(html+worker).slice(0,16);a.notEqual(version,header[1]);
fs.writeFileSync(index,html);fs.writeFileSync(sw,"const CACHE='bbtk-"+version+"',FILES="+header[2]+";\n"+worker);
const after=hashes();
a.deepEqual(Object.keys(after),Object.keys(before));
a.deepEqual(Object.keys(after).filter(n=>after[n]!==before[n]).sort(),['index.html','sw.js']);
a.equal(JSON.stringify(require('./verify-build21-public-audio.cjs').audioPack(html)),JSON.stringify(require('./verify-build21-public-audio.cjs').audioPack(priorHtml)));
require('./verify-build21-public-audio.cjs').validate();
fs.writeFileSync('test-results/build26-rebundle-proof.json',JSON.stringify({build,commit,priorBuild:25,priorCommit:prev,priorArtifact:16307396453,changedSource:[...css,...core,...app],changedOutput:['index.html','sw.js'],before,after,serviceWorkerCache:version},null,2));
console.log('PASS exact source-only rebuild of Build26 from verified Build25: only index.html and sw.js changed; all music, maps, sprite/data and licenses remain byte-identical.');
