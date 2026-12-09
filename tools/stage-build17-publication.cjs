'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const build=17,commit=process.env.BBTK_NATIVE_COMMIT,prefix=commit.slice(0,12),cfg=require('../native/channel.json');
assert.match(commit,/^[a-f0-9]{40}$/);assert.equal(Number(process.env.BBTK_NATIVE_BUILD),build);
const base='test-results',dest=path.join(base,'native-candidates'),win=path.join(base,'build17-windows'),android=path.join(base,'build17-android'),files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)]);
const locate=(d,n)=>{const a=files(d).filter(p=>path.basename(p)===n);assert.equal(a.length,1,n);return a[0];},json=(d,n)=>JSON.parse(fs.readFileSync(locate(d,n),'utf8').replace(/^\uFEFF/,'')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const names={windows:'BBTK-PC-b17-'+prefix+'.exe',windowsFast:'BBTK-PC-Fast-b17-'+prefix+'.zip',android:'BBTK-RGCube-b17-'+prefix+'.apk'};
const fast=json(win,'native-fast-package.json'),qa=json(win,'native-fast-validation.json'),pc=json(win,'native-desktop-package.json'),apk=json(android,'native-apk-verification.json'),old=json(android,'native-apk-prior-verification.json'),prior=require('../native/shared/update-protocol.cjs').verify(require('../tests/fixtures/native-build16-released.json'),cfg);
assert.equal(fast.build,build);assert.equal(fast.commit,commit);assert.equal(fast.name,names.windowsFast);
assert(qa.actualArchive&&qa.rootExeLauncher&&qa.originalLauncherUnchanged&&qa.oldUpdaterExtracted&&qa.previousRetained&&qa.portableSharedSave&&qa.signedFixture&&qa.smoke.ok&&qa.smoke.reloadCoins===43210&&qa.smoke.packageIdentity?.commit===commit&&qa.smoke.packageIdentity?.build===build&&qa.smoke.packageIdentity?.updateEnabled);
assert.equal(qa.build,build);assert.equal(qa.commit,commit);assert.equal(qa.oldBuild,16);assert.equal(qa.oldCommit,prior.commit);assert.equal(qa.releasedArchiveSha256,prior.packages.windowsFast.sha256);
assert(pc.smoke.ok&&pc.smoke.packaged&&pc.smoke.reloadCoins===43210&&pc.smoke.packageIdentity?.commit===commit&&pc.smoke.packageIdentity?.build===build);
assert.equal(apk.build,build);assert.equal(apk.file,names.android);assert.equal(apk.gameVersion,'0.1.35');assert.equal(apk.certificate,cfg.androidCertificateSha256);assert.equal(old.build,16);assert.equal(old.sha256,prior.packages.android.sha256);assert.equal(old.certificate,cfg.androidCertificateSha256);assert.equal(prior.build,16);assert.equal(prior.commit,'6225f7eb6541d8656064ed6ccb052d034c543053');
for(const n of ['native-android-prior-instrumentation.txt','native-android-upgrade.txt','native-android-instrumentation.txt','native-android-protocol.txt','native-android-touch-orientation.txt'])assert(fs.readFileSync(locate(android,n),'utf8').includes('OK (1 test)'),n);
const webHashes={};for(const name of fs.readdirSync('dist').filter(n=>/\.(html|js|png|webp|webmanifest)$/.test(n)&&n!=='sw.js'&&n!=='qa.html'))webHashes[name]=sha(fs.readFileSync(path.join('dist',name)));
for(const [d,platform]of [[win,'windows'],[android,'android']]){
 const payload=json(d,'build17-payload-'+platform+'.json');assert.equal(payload.build,build);assert.equal(payload.commit,commit);assert.equal(payload.platform,platform);assert.deepEqual(payload.hashes,webHashes,'Native/Web gameplay content mismatch: '+platform);
}
fs.mkdirSync(dest,{recursive:true});const artifacts={};
for(const [k,n] of Object.entries(names)){
 const file=locate(k==='android'?android:win,n),bytes=fs.statSync(file).size,digest=sha(fs.readFileSync(file));assert(bytes>0&&bytes<=500000000);
 if(k==='windows'){assert.equal(bytes,pc.bytes);assert.equal(digest,pc.sha256);assert.equal(n,pc.file);}
 if(k==='android'){assert.equal(bytes,apk.bytes);assert.equal(digest,apk.sha256);}
 if(k==='windowsFast'){assert.equal(bytes,fast.bytes);assert.equal(digest,fast.sha256);}
 fs.copyFileSync(file,path.join(dest,n));artifacts[k]={name:n,bytes,sha256:digest};
}
fs.writeFileSync(path.join(base,'build17-stage.json'),JSON.stringify({build,commit,priorBuild:16,artifacts,webHashes},null,2));
console.log('PASS all tested native packages and identical Web gameplay payload '+JSON.stringify({build,commit,artifacts,files:Object.keys(webHashes).length}));
