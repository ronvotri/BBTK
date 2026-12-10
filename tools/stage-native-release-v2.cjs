'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const build=Number(process.env.BBTK_NATIVE_BUILD),commit=process.env.BBTK_NATIVE_COMMIT,prefix=commit.slice(0,12),cfg=require('../native/channel-v2.json');
const {envelope:predecessor,manifest:prior}=require('./released-predecessor.cjs').read();
assert.match(commit,/^[a-f0-9]{40}$/);assert(Number.isSafeInteger(build)&&build>prior.build);
const base='test-results',dest=path.join(base,'native-candidates'),win=path.join(base,'build'+build+'-windows'),android=path.join(base,'build'+build+'-android'),files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)]);
const locate=(d,n)=>{const a=files(d).filter(p=>path.basename(p)===n);assert.equal(a.length,1,n);return a[0];},json=(d,n)=>JSON.parse(fs.readFileSync(locate(d,n),'utf8').replace(/^\uFEFF/,'')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const single=Number(process.env.BBTK_NATIVE_UPDATE_SCHEMA||1)===2,v2=require('../native/channel-v2.json');assert(single,'This stage only accepts a two-package candidate');
const names={windowsFast:'BBTK-PC-b'+build+'-'+prefix+'.zip',android:'BBTK-RGCube-b'+build+'-'+prefix+'.apk'};
assert(!files(win).some(f=>/\.exe$/i.test(f)),'No standalone PC EXE artifact');
const fast=json(win,'native-fast-package.json'),qa=json(win,'native-fast-validation.json'),apk=json(android,'native-apk-verification.json'),old=json(android,'native-apk-prior-verification.json');
assert.equal(fast.build,build);assert.equal(fast.commit,commit);assert.equal(fast.name,names.windowsFast);
assert(qa.actualArchive&&qa.rootExeLauncher&&qa.originalLauncherUnchanged&&qa.oldUpdaterExtracted&&qa.previousRetained&&qa.portableSharedSave&&qa.signedFixture&&qa.smoke.ok&&qa.smoke.reloadCoins===43210&&qa.smoke.packageIdentity?.commit===commit&&qa.smoke.packageIdentity?.build===build&&qa.smoke.packageIdentity?.updateEnabled);
assert.equal(qa.build,build);assert.equal(qa.commit,commit);assert.equal(qa.oldBuild,prior.build);assert.equal(qa.oldCommit,prior.commit);assert.equal(qa.releasedArchiveSha256,prior.packages.windowsFast.sha256);
assert(qa.singlePc&&qa.updateSchema===2&&qa.feed===v2.feed&&qa.freshSmoke?.ok&&qa.freshSmoke.packaged&&qa.freshSmoke.reloadCoins===43210&&qa.freshSmoke.packageIdentity?.commit===commit&&qa.freshSmoke.packageIdentity?.build===build);
assert.equal(apk.build,build);assert.equal(apk.file,names.android);assert.equal(apk.gameVersion,'0.1.35');assert.equal(apk.certificate,cfg.androidCertificateSha256);assert.equal(old.build,prior.build);assert.equal(old.sha256,prior.packages.android.sha256);assert.equal(old.certificate,cfg.androidCertificateSha256);assert.equal(prior.schema,2);assert.equal(qa.predecessorSchema,2);assert.equal(qa.legacyBridgeFixture,false);
for(const n of ['native-android-prior-instrumentation.txt','native-android-upgrade.txt','native-android-instrumentation.txt','native-android-protocol.txt','native-android-touch-orientation.txt'])assert(fs.readFileSync(locate(android,n),'utf8').includes('OK (1 test)'),n);
const webHashes={};for(const name of fs.readdirSync('dist').filter(n=>(/\.(html|js|png|webp|webmanifest)$/.test(n)||n==='CREDITS.md')&&n!=='sw.js'&&n!=='qa.html'))webHashes[name]=sha(fs.readFileSync(path.join('dist',name)));
assert(Object.keys(webHashes).filter(n=>/^native-music\.[a-f0-9]+\.js$/.test(n)).length===1&&webHashes['CREDITS.md']);
for(const [d,platform]of [[win,'windows'],[android,'android']]){
 const payload=json(d,'build'+build+'-payload-'+platform+'.json');assert.equal(payload.build,build);assert.equal(payload.commit,commit);assert.equal(payload.platform,platform);assert.deepEqual(payload.hashes,webHashes,'Native/Web gameplay content mismatch: '+platform);
}
fs.mkdirSync(dest,{recursive:true});const artifacts={};
for(const [k,n] of Object.entries(names)){
 const file=locate(k==='android'?android:win,n),bytes=fs.statSync(file).size,digest=sha(fs.readFileSync(file));assert(bytes>0&&bytes<=500000000);
 if(k==='android'){assert.equal(bytes,apk.bytes);assert.equal(digest,apk.sha256);}
 if(k==='windowsFast'){assert.equal(bytes,fast.bytes);assert.equal(digest,fast.sha256);}
 fs.copyFileSync(file,path.join(dest,n));artifacts[k]={name:n,bytes,sha256:digest};
}
const manifest=require('./native-candidate-manifest.cjs').create(dest,commit,build,v2);assert.equal(manifest.schema,2);assert.deepEqual(Object.keys(manifest.packages).sort(),['android','windowsFast']);for(const [kind,p] of Object.entries(manifest.packages)){assert.equal(p.bytes,artifacts[kind].bytes);assert.equal(p.sha256,artifacts[kind].sha256);}
fs.writeFileSync(path.join(base,'build'+build+'-stage.json'),JSON.stringify({build,commit,priorBuild:prior.build,priorCommit:prior.commit,predecessor,artifacts,webHashes,manifest,publication:false},null,2));
console.log('PASS all tested native packages and identical Web gameplay payload '+JSON.stringify({build,commit,artifacts,files:Object.keys(webHashes).length}));
