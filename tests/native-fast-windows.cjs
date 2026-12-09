'use strict';
// Native Windows QA: real signed ZIP selection, extraction, atomic pointer,
// launcher restart, malicious ZIP rejection and boot/Host/Join of the real package.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),{Readable}=require('node:stream'),{execFileSync}=require('node:child_process');
const {manager,verify,fetchSafe,hashFile:shaFile}=require('../native/shared/update-protocol.cjs'),{resolveFastInstallation,makeFastPlan}=require('../native/desktop/update-fast.cjs');
const cfg=require('../native/channel.json');
const ps=(args,env={})=>execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',...args],{env:{...process.env,...env},windowsHide:true,stdio:'pipe',timeout:360000});
const makeArchive=(root,zip)=>ps(['-Command','Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory($env:FAST_ROOT,$env:FAST_ZIP,[IO.Compression.CompressionLevel]::Optimal,$false)'],{FAST_ROOT:root,FAST_ZIP:zip});
const parse=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const marker=(dir,build,commit)=>fs.writeFileSync(path.join(dir,'BBTK-FAST-APP.json'),JSON.stringify({format:'BBTK-FAST-1',build,commit}));
const pointer=(root,name)=>fs.writeFileSync(path.join(root,'current.txt'),name+'\n');
function createTinyApp(dir,build,commit,realExe=false){
 fs.mkdirSync(path.join(dir,'resources'),{recursive:true});
 if(realExe)fs.copyFileSync(path.join(process.env.SystemRoot,'System32','whoami.exe'),path.join(dir,'BBTK.exe'));else fs.writeFileSync(path.join(dir,'BBTK.exe'),'old exe');
 fs.writeFileSync(path.join(dir,'resources','app.asar'),'test asar');
 fs.writeFileSync(path.join(dir,'resources.pak'),'test page');
 fs.writeFileSync(path.join(dir,'icudtl.dat'),'test game');
 marker(dir,build,commit);
}
function makeRoot(root,build,commit){fs.mkdirSync(root,{recursive:true});fs.writeFileSync(path.join(root,'BBTK-FAST.txt'),'BBTK-FAST-1\n');pointer(root,'app-'+build);createTinyApp(path.join(root,'app-'+build),build,commit);}
async function plan(root,dir,zip,build,commit,launch=false,shaOverride){
 const oldName=fs.readFileSync(path.join(root,'current.txt'),'utf8').trim(),oldBuild=Number(oldName.split('-')[1]);
 const installation=resolveFastInstallation(path.join(root,oldName,'BBTK.exe'),oldBuild);assert.ok(installation);
 return makeFastPlan({installation,directory:dir,ready:{file:zip,manifest:{build,commit},sha256:shaOverride||await shaFile(zip),bytes:fs.statSync(zip).size},launch,pid:2147483000});
}
const apply=p=>ps(['-File',p.script,'-Config',p.config]);
test('Fast Start rejects tampering, traversal and keeps current version; explicit restart selects the new folder',async t=>{
 assert.equal(process.platform,'win32');
 const dir=await fs.promises.mkdtemp(path.join(os.tmpdir(),'pkm-fast-'));
 // The asynchronous launcher has just started the disposable whoami EXE.
 // Windows may briefly retain an executable or its working directory. Keep
 // cleanup mandatory, with bounded retries on EBUSY/EPERM rather than hiding failures.
 t.after(()=>fs.promises.rm(dir,{recursive:true,force:true,maxRetries:12,retryDelay:200}));
 const root=path.join(dir,'game folder'),stage=path.join(dir,'archive'),old='a'.repeat(40),next='b'.repeat(40);
 makeRoot(root,1,old);createTinyApp(path.join(stage,'app-2'),2,next,true);
 const valid=path.join(dir,'good.zip');makeArchive(stage,valid);
 const original=fs.readFileSync(path.join(root,'current.txt'),'utf8');const bad=await plan(root,dir,valid,2,next,false,'0'.repeat(64));
 assert.throws(()=>apply(bad));assert.equal(fs.readFileSync(path.join(root,'current.txt'),'utf8'),original);
 const malicious=path.join(dir,'malicious.zip');
 ps(['-Command','Add-Type -AssemblyName System.IO.Compression; Add-Type -AssemblyName System.IO.Compression.FileSystem; $f=[IO.File]::Open($env:FAST_ZIP,[IO.FileMode]::CreateNew); try {$z=[IO.Compression.ZipArchive]::new($f,[IO.Compression.ZipArchiveMode]::Create,$true); try {$e=$z.CreateEntry("app-2/../../outside.txt");$w=[IO.StreamWriter]::new($e.Open());try{$w.Write("escape")}finally{$w.Dispose()}}finally{$z.Dispose()}}finally{$f.Dispose()}'],{FAST_ZIP:malicious});
 const traversal=await plan(root,dir,malicious,2,next);assert.throws(()=>apply(traversal));assert.equal(fs.readFileSync(path.join(root,'current.txt'),'utf8'),original);assert.equal(fs.existsSync(path.join(dir,'outside.txt')),false);
 const linkZip=path.join(dir,'link.zip');
 ps(['-Command','Add-Type -AssemblyName System.IO.Compression; Add-Type -AssemblyName System.IO.Compression.FileSystem; $f=[IO.File]::Open($env:FAST_ZIP,[IO.FileMode]::CreateNew); try {$z=[IO.Compression.ZipArchive]::new($f,[IO.Compression.ZipArchiveMode]::Create,$true); try {$e=$z.CreateEntry("app-2/link");$e.ExternalAttributes=-1610612736}finally{$z.Dispose()}}finally{$f.Dispose()}'],{FAST_ZIP:linkZip});
 const linkPlan=await plan(root,dir,linkZip,2,next);assert.throws(()=>apply(linkPlan));assert.equal(fs.readFileSync(path.join(root,'current.txt'),'utf8'),original);
 const good=await plan(root,dir,valid,2,next,true);apply(good);const result=parse(good.config+'.result');
 assert.equal(result.ok,true);assert.equal(result.launched,true);assert.ok(result.pid>0);
 assert.equal(fs.readFileSync(path.join(root,'current.txt'),'utf8').trim(),result.folder);
 assert.equal(fs.readFileSync(path.join(root,'app-1','BBTK.exe'),'utf8'),'old exe');
 assert.equal(fs.existsSync(path.join(root,result.folder,'BBTK.exe')),true);
 assert.equal(fs.readFileSync(path.join(root,'previous.txt'),'utf8').trim(),'app-1');
 fs.copyFileSync('test-results/native-fast-root/BBTK.exe',path.join(root,'BBTK.exe'));const started=require('node:child_process').spawnSync(path.join(root,'BBTK.exe'),[],{windowsHide:true,stdio:'pipe',timeout:30000});assert.equal(started.status,0,'GUI launcher follows current pointer');
});


test('Actual published Fast updater installs signed candidate, preserves original launcher and save',async t=>{
 const report=JSON.parse(fs.readFileSync('test-results/native-fast-package.json','utf8')),zip=path.resolve('native/desktop/output',report.name),build=report.build,commit=report.commit,selected=require('../native/desktop/native-config.json'),single=selected.schema===2;
 assert.equal(selected.build,build);assert.equal(selected.commit,commit);if(single){assert.equal(report.name,`BBTK-PC-b${build}-${commit.slice(0,12)}.zip`);assert(!fs.readdirSync('native/desktop/output').some(n=>/\.exe$/i.test(n)),'Separate EXE forbidden');}
 assert.equal(await shaFile(zip),report.sha256);assert.equal(fs.statSync(zip).size,report.bytes);
 const dir=await fs.promises.mkdtemp(path.join(os.tmpdir(),'bbtk-fast-real-'));t.after(()=>fs.promises.rm(dir,{recursive:true,force:true,maxRetries:12,retryDelay:200}));
 // Reuse immutable, signed Build17 release bytes, rather than constructing
 // a dummy old installation. Never use an unsigned archive or modify release assets.
 const predecessorFile=process.env.BBTK_RELEASE_PREDECESSOR;
 const released=predecessorFile?require('../tools/released-predecessor.cjs').read(predecessorFile).manifest:verify(require('./fixtures/native-build17-released.json'),cfg),oldBuild=released.build,prior=released.packages.windowsFast;
 assert.equal(released.schema,predecessorFile?2:1);assert(build>oldBuild);
 const oldZip=path.join(dir,'released-build'+oldBuild+'.zip'),root=path.join(dir,'game folder'),cache=path.join(dir,'update');
 const response=await fetchSafe(prior.url,{signal:AbortSignal.timeout(180000)}),output=await fs.promises.open(oldZip,'wx');let total=0;
 try{for await(const chunk of Readable.fromWeb(response.body)){total+=chunk.length;if(total>prior.bytes)throw Error('Released Fast archive too large');await output.writeFile(chunk);}}finally{await output.close();}
 assert.equal(total,prior.bytes);assert.equal(await shaFile(oldZip),prior.sha256);
 ps(['-Command','Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory($env:FAST_ZIP,$env:FAST_ROOT)'],{FAST_ROOT:root,FAST_ZIP:oldZip});
 const oldExe=path.join(root,'app-'+oldBuild,'BBTK.exe'),launcher=path.join(root,'BBTK.exe'),oldLauncherHash=await shaFile(launcher);
 const archive=path.join(root,'app-'+oldBuild,'resources','app.asar'),oldModuleDir=path.join(dir,'released-updater');
 fs.mkdirSync(oldModuleDir);fs.mkdirSync(cache);
 const asar=require(path.resolve('native/desktop/node_modules/@electron/asar'));
 for(const file of ['update-protocol.cjs','update-fast.cjs','update-fast.ps1','native-config.json'])fs.writeFileSync(path.join(oldModuleDir,file),asar.extractFile(archive,file));
 const oldCfg=parse(path.join(oldModuleDir,'native-config.json'));assert.equal(oldCfg.build,oldBuild);assert.equal(oldCfg.commit,released.commit);assert.equal(oldCfg.publicKeySpki,cfg.publicKeySpki);assert.equal(oldCfg.schema,released.schema);if(predecessorFile)assert.equal(oldCfg.feed,require('../native/channel-v2.json').feed);
 const oldProtocol=require(path.join(oldModuleDir,'update-protocol.cjs')),oldFast=require(path.join(oldModuleDir,'update-fast.cjs'));
 assert.equal(oldFast.resolveFastInstallation(oldExe,oldBuild)?.commit,released.commit);
 // Boot the *released* root EXE first, using the real existing profile.
 const {spawn}=require('node:child_process'),data=path.resolve('test-results/native-desktop-profile');
 fs.mkdirSync(data,{recursive:true});
 const boot=async(reportFile,folder=root,expectCoins=true)=>{
  const child=spawn(path.join(folder,'BBTK.exe'),[],{windowsHide:true,stdio:'ignore',cwd:folder,env:{...process.env,PORTABLE_EXECUTABLE_FILE:'',BBTK_NATIVE_QA_REPORT:reportFile,BBTK_NATIVE_QA_DATA:data,BBTK_NATIVE_QA_EXPECT_COINS:expectCoins?'43210':''}});
  const timer=setTimeout(()=>child.kill(),120000);let code;try{code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',resolve);});}finally{clearTimeout(timer);}assert.equal(code,0,'Released launcher startup');return parse(reportFile);
 };
 const priorSmoke=await boot(path.resolve('test-results/native-fast-build'+oldBuild+'-smoke.json'),root,!single);assert(priorSmoke.ok&&priorSmoke.reloadCoins===43210&&priorSmoke.updateKind==='windowsFast'&&priorSmoke.packageIdentity?.build===oldBuild);
 let freshSmoke=null;if(single){
  const fresh=path.join(dir,'fresh BBTK PC');ps(['-Command','Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory($env:FAST_ZIP,$env:FAST_ROOT)'],{FAST_ROOT:fresh,FAST_ZIP:zip});
  freshSmoke=await boot(path.resolve('test-results/native-desktop-fresh-zip-smoke.json'),fresh);assert(freshSmoke.ok&&freshSmoke.packaged&&freshSmoke.reloadCoins===43210&&freshSmoke.updateKind==='windowsFast'&&freshSmoke.packageIdentity?.build===build&&freshSmoke.packageIdentity?.commit===commit&&freshSmoke.packageIdentity?.updateEnabled&&freshSmoke.packageIdentity?.archiveDiskFile,'Fresh ZIP and existing save');
  assert(fs.statSync(path.join(fresh,'BBTK.exe')).size<1024*1024);assert(!fs.existsSync(path.join(fresh,'START-BBTK.cmd')));
 }
 // Ephemeral test signing key supplies the not-yet-published candidate to
 // the original released update protocol; real installed key is untouched.
 const key=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'}),config={...oldCfg,publicKeySpki:key.publicKey.export({type:'spki',format:'der'}).toString('base64')};
 const url='https://github.com/ronvotri/BBTK/releases/download/v0.1.35/BBTK-',tail='-b'+build+'-'+commit.slice(0,12),dummy={bytes:1,sha256:'0'.repeat(64)};
 const manifest={schema:1,product:cfg.product,channel:cfg.channel,version:'0.1.35',build,commit,packages:{windows:{...dummy,url:url+'PC'+tail+'.exe'},android:{...dummy,url:url+'RGCube'+tail+'.apk',appId:cfg.androidApplicationId,certificate:cfg.androidCertificateSha256},windowsFast:{format:'fast-start-v1',url:url+'PC-Fast'+tail+'.zip',bytes:report.bytes,sha256:report.sha256}}};
 if(released.schema===2){manifest.schema=2;delete manifest.packages.windows;manifest.packages.windowsFast.url=url+'PC'+tail+'.zip';}
 const bytes=Buffer.from(JSON.stringify(manifest)),envelope={body:bytes.toString('base64'),signature:crypto.sign('sha256',bytes,key.privateKey).toString('base64')};
 const u=oldProtocol.manager(config,cache,{kind:'windowsFast',fetcher:async url=>{if(String(url).startsWith(config.feed+'?'))return new Response(JSON.stringify(envelope));assert.equal(String(url),manifest.packages.windowsFast.url);return new Response(Readable.toWeb(fs.createReadStream(zip)));}});
 await u.init();assert.equal((await u.check()).phase,'available');assert.equal((await u.download()).phase,'ready');
 const restored=oldProtocol.manager(config,cache,{kind:'windowsFast'});await restored.init();assert.equal(restored.state().phase,'ready');
 const ready=await restored.applyInfo();assert(ready.candidate.endsWith('.zip'));
 const installation=oldFast.resolveFastInstallation(oldExe,oldBuild),p=await oldFast.makeFastPlan({installation,directory:cache,ready:{file:ready.candidate,manifest:{build:ready.build,commit:ready.commit},sha256:ready.sha256,bytes:ready.bytes},pid:2147483000,launch:false});
 apply(p);const result=parse(p.config+'.result');assert(result.ok&&!result.launched);assert.equal(result.build,build);assert.equal(result.commit,commit);assert.equal(fs.readFileSync(path.join(root,'previous.txt'),'utf8').trim(),'app-'+oldBuild);assert.equal(await shaFile(launcher),oldLauncherHash);
 const newExe=path.join(root,result.folder,'BBTK.exe');assert(resolveFastInstallation(newExe,build));
 const installed=JSON.parse(asar.extractFile(path.join(path.dirname(newExe),'resources','app.asar'),'native-config.json').toString('utf8'));assert.deepEqual(installed,selected);assert.equal(resolveFastInstallation(installation.exe,oldBuild),null);assert(fs.existsSync(oldExe));
 const source=path.resolve('test-results/native-fast-root','app-'+build);
 const inventory=(d,base=d)=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?inventory(path.join(d,e.name),base):[path.relative(base,path.join(d,e.name))]).sort();
 const names=inventory(source);assert.deepEqual(inventory(path.dirname(newExe)),names);for(const n of names)assert.equal(await shaFile(path.join(path.dirname(newExe),n)),await shaFile(path.join(source,n)),'Fast installed bytes mismatch '+n);
 const smoke=path.resolve('test-results/native-fast-smoke.json');assert(fs.statSync(launcher).size<1024*1024);assert(!fs.existsSync(path.join(root,'START-BBTK.cmd')));
 const s=await boot(smoke);assert(s.ok&&s.packaged&&s.reloadCoins===43210&&s.updateKind==='windowsFast'&&s.packageIdentity?.build===build&&s.packageIdentity?.commit===commit&&s.packageIdentity?.updateEnabled===true&&s.packageIdentity?.archiveDiskFile===true,'Actual launcher smoke: '+JSON.stringify(s));
 fs.writeFileSync('test-results/native-fast-validation.json',JSON.stringify({build,commit,actualArchive:true,rootExeLauncher:true,originalLauncherUnchanged:true,oldBuild,oldCommit:released.commit,releasedArchiveSha256:prior.sha256,oldUpdaterExtracted:true,priorSmoke,signedFixture:true,verifiedInstalledFiles:names.length,previousRetained:true,portableSharedSave:true,singlePc:single,freshSmoke,updateSchema:installed.schema,feed:installed.feed,legacyBridgeFixture:released.schema===1,predecessorSchema:released.schema,fastUpdaterKind:s.updateKind,smoke:s},null,2));
 console.log('PASS released actual updater and original EXE launcher -> signed candidate ZIP, old folder/launcher retained, exact installed bytes and shared save');
});
