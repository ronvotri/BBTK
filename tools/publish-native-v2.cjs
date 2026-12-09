'use strict';
// First canonical single-PC publication. Do not mutate the legacy schema1 feed.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {verify,fetchSafe}=require('../native/shared/update-protocol.cjs'),{create,sign}=require('./native-candidate-manifest.cjs');
const defaultCfg=require('../native/channel-v2.json'),legacyCfg=require('../native/channel.json'),legacyEnvelope=require('../tests/fixtures/native-build17-released.json');
const feed='/contents/candidate-pc.json',legacyFeed='/contents/candidate.json?ref=native-updates',branch='native-updates';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
function plan(dir,stage,cfg=defaultCfg){
 const envelope=read(path.join(dir,'candidate-pc.json')),m=verify(envelope,cfg);
 assert.equal(cfg.schema,2);assert.equal(m.schema,2);assert.equal(m.build,stage.build);assert.equal(m.commit,stage.commit);assert.deepEqual(m,stage.manifest);
 assert.deepEqual(Object.keys(m.packages).sort(),['android','windowsFast']);
 const assets=Object.values(m.packages).map(p=>{
  const name=new URL(p.url).pathname.split('/').pop(),file=path.join(dir,name),b=fs.readFileSync(file);
  assert(fs.lstatSync(file).isFile()&&!fs.lstatSync(file).isSymbolicLink());assert.equal(b.length,p.bytes);assert.equal(sha(b),p.sha256);
  return{name,file,url:p.url,bytes:p.bytes,sha256:p.sha256};
 });
 assert.equal(assets.filter(a=>a.name.endsWith('.zip')).length,1);assert.equal(assets.filter(a=>a.name.endsWith('.apk')).length,1);
 assert(!fs.readdirSync(dir).some(n=>/\.exe$|PC-Fast-.*\.zip$/i.test(n)));
 const predecessor=stage.predecessor||null;if(predecessor){const previous=verify(predecessor,cfg);assert.equal(previous.schema,2);assert(previous.build<m.build);assert.equal(previous.build,stage.priorBuild);assert.equal(previous.commit,stage.priorCommit);}
 return{envelope,manifest:m,assets,predecessor};
}
const decode=entry=>JSON.parse(Buffer.from(entry.content,'base64').toString('utf8'));
async function current(p,{api,cfg=defaultCfg,legacy=legacyCfg,expectedLegacy=legacyEnvelope}){
 const old=decode(await api('GET',legacyFeed)),m=verify(old,legacy);
 assert.equal(m.schema,1);assert.equal(old.body,expectedLegacy.body,'Legacy feed changed; first migration needs fresh authorization');
 let entry=null;try{entry=await api('GET',feed+'?ref='+branch);}catch(e){if(e.status!==404)throw e;}
 if(entry){const e=decode(entry),prior=verify(e,cfg);assert.equal(prior.schema,2);assert(prior.build<=p.manifest.build,'v2 rollback refused');if(prior.build===p.manifest.build)assert.equal(e.body,p.envelope.body,'Same build conflict refused');else if(p.predecessor)assert.equal(e.body,p.predecessor.body,'Live predecessor changed after QA');}else assert(!p.predecessor,'Expected released schema2 predecessor is missing');
 return entry;
}
async function list(api,release){
 const rows=[];for(let page=1;page<=50;page++){const a=await api('GET','/releases/'+release.id+'/assets?per_page=100&page='+page);assert(Array.isArray(a));rows.push(...a);if(a.length<100)return rows;}throw Error('Too many release assets');
}
function matches(row,a){return row?.name===a.name&&row.state==='uploaded'&&row.digest==='sha256:'+a.sha256&&row.size===a.bytes;}
async function releaseAssets(p,io,allowUpload){
 await current(p,io);const release=await io.api('GET','/releases/tags/v0.1.35');assert.equal(release.tag_name,'v0.1.35');assert(!release.draft);
 const names=new Map((await list(io.api,release)).map(a=>[a.name,a]));
 // Detect every conflict before uploading anything.
 for(const a of p.assets){const old=names.get(a.name);if(old)assert(matches(old,a),'Existing asset conflict '+a.name);}
 for(const a of p.assets)if(!names.has(a.name)){assert(allowUpload,'Missing approved asset '+a.name);const added=await io.upload(release,a);assert(matches(added,a),'Uploaded digest mismatch '+a.name);}
 const rows=await list(io.api,release);for(const a of p.assets)assert(rows.some(row=>matches(row,a)),'Release asset mismatch '+a.name);
 return release;
}
async function stagePublic(p,io){
 await releaseAssets(p,io,true);
 const checked={};for(const a of p.assets){const got=await io.publicHash(a);assert.equal(got.sha256,a.sha256);assert.equal(got.bytes,a.bytes);checked[a.name]=got;}
 return{build:p.manifest.build,commit:p.manifest.commit,checked};
}
async function activateNative(p,io,proof){
 // Native packages are self-contained and independently tested against
 // the exact staged offline Web payload. Never invent a live Web proof.
 assert.equal(proof.build,p.manifest.build);assert.equal(proof.commit,p.manifest.commit);
 assert.deepEqual(Object.keys(proof.checked).sort(),p.assets.map(a=>a.name).sort());
 for(const a of p.assets){assert.deepEqual(proof.checked[a.name],{bytes:a.bytes,sha256:a.sha256});}
 await releaseAssets(p,io,false);const old=await current(p,io);
 if(old&&decode(old).body===p.envelope.body)return;
 const content=Buffer.from(JSON.stringify(p.envelope,null,2)).toString('base64');
 await io.api('PUT',feed,{branch, ...(old?{sha:old.sha}:{}),message:'Owner-approved BBTK canonical PC/Android build '+p.manifest.build,content});
 const live=decode(await io.api('GET',feed+'?ref='+branch));assert.equal(live.body,p.envelope.body);assert.deepEqual(verify(live,io.cfg||defaultCfg),p.manifest);
 assert.equal(decode(await io.api('GET',legacyFeed)).body,(io.expectedLegacy||legacyEnvelope).body,'Legacy feed must remain unchanged');
}
async function activate(p,io,proof,web){
 assert.equal(web.build,p.manifest.build);assert.equal(web.commit,p.manifest.commit);assert.equal(web.origin,defaultCfg.origin);assert(web.checked?.['index.html']&&web.checked?.['sw.js']);
 return activateNative(p,io,proof);
}
async function verifyRawFeed(p){
 let last;
 for(let attempt=0;attempt<8;attempt++){
  try{
   const r=await fetchSafe(defaultCfg.feed+'?at='+Date.now(),{signal:AbortSignal.timeout(30000)}),chunks=[];let count=0;
   for await(const b of r.body){count+=b.length;assert(count<=100000,'Feed too large');chunks.push(b);}
   const live=JSON.parse(Buffer.concat(chunks).toString('utf8'));assert.equal(live.body,p.envelope.body);assert.deepEqual(verify(live,defaultCfg),p.manifest);return live;
  }catch(e){last=e;if(attempt<7)await new Promise(r=>setTimeout(r,10000));}
 }
 throw last;
}
async function publicHash(a){
 const r=await fetchSafe(a.url,{signal:AbortSignal.timeout(300000)}),h=crypto.createHash('sha256');let bytes=0;
 for await(const c of r.body){bytes+=c.length;if(bytes>a.bytes)throw Error('Public download larger than signed asset');h.update(c);}
 return{bytes,sha256:h.digest('hex')};
}
module.exports={plan,current,stagePublic,activate,activateNative};
if(require.main===module)(async()=>{
 assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.BBTK_NATIVE_PUBLICATION_APPROVED,'yes');assert(process.env.GITHUB_TOKEN);
 const mode=process.argv[2],dir='test-results/native-candidates',build=Number(process.env.BBTK_NATIVE_BUILD);assert(Number.isSafeInteger(build)&&build>=20&&build<=2100000000);const prefix='test-results/build'+build,stage=read(prefix+'-stage.json');
 assert.equal(stage.build,build);assert.equal(stage.commit,process.env.BBTK_NATIVE_COMMIT);assert.equal(stage.publication,false);if(build>21){assert(stage.predecessor,'Successor requires signed predecessor QA evidence');require('./released-predecessor.cjs').validate(stage.predecessor,build);}
 const headers={Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
 const api=async(method,route,body)=>{const r=await fetch('https://api.github.com/repos/ronvotri/BBTK'+route,{method,headers:{...headers,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});if(!r.ok){const e=Error('GitHub API '+method+' '+route+' HTTP '+r.status);e.status=r.status;throw e;}return r.json();};
 const upload=async(release,asset)=>{const u=new URL(release.upload_url.split('{')[0]);assert.equal(u.origin,'https://uploads.github.com');assert(u.pathname.startsWith('/repos/ronvotri/BBTK/releases/'));u.searchParams.set('name',asset.name);const r=await fetch(u,{method:'POST',headers:{...headers,'Content-Type':'application/octet-stream'},body:fs.readFileSync(asset.file),signal:AbortSignal.timeout(600000)});if(!r.ok)throw Error('Release upload HTTP '+r.status);return r.json();};
 const io={api,upload,publicHash};
 if(mode==='prepare'){
  assert(process.env.BBTK_UPDATE_SIGNING_KEY,'Permanent Actions signer required');
  const m=create(dir,stage.commit,stage.build,defaultCfg);assert.deepEqual(m,stage.manifest);
  fs.writeFileSync(path.join(dir,'candidate-pc.json'),JSON.stringify(sign(m,process.env.BBTK_UPDATE_SIGNING_KEY,defaultCfg),null,2));
  const p=plan(dir,stage),proof=await stagePublic(p,io);fs.writeFileSync(prefix+'-public-native-proof.json',JSON.stringify(proof,null,2));console.log('PASS signed canonical package uploads and actual public downloads '+JSON.stringify(proof));
 }else if(mode==='activate'){
  const p=plan(dir,stage),proof=read(prefix+'-public-native-proof.json'),web=read(prefix+'-live-web.json');
  for(const [name,digest]of Object.entries(stage.webHashes))assert.equal(web.checked[name],digest,'Live web payload '+name);
  await activate(p,io,proof,web);fs.writeFileSync('test-results/published-build'+build+'.json',JSON.stringify(p.envelope,null,2));
  console.log('PASS signed v2 production feed; v1 unchanged '+JSON.stringify({build:p.manifest.build,commit:p.manifest.commit,packages:p.manifest.packages,feed:defaultCfg.feed}));
 }else if(mode==='activate-native-only'){
  assert.equal(process.env.BBTK_NATIVE_ONLY_APPROVED,'yes','Independent native release not authorized');
  const p=plan(dir,stage),proof=read(prefix+'-public-native-proof.json');
  await activateNative(p,io,proof);
  const live=await verifyRawFeed(p);
  if(p.predecessor){const prior=verify(p.predecessor,defaultCfg),{manager}=require('../native/shared/update-protocol.cjs'),dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bbtk-live-feed-'));try{const updater=manager({...defaultCfg,build:prior.build},path.join(dir,'windowsFast'),{kind:'windowsFast'});await updater.init();const status=await updater.check();assert.equal(status.phase,'available');assert.equal(status.latestBuild,build);assert.equal(status.total,p.manifest.packages.windowsFast.bytes);const android=verify(live,defaultCfg);assert(android.build>prior.build);assert.deepEqual(android.packages.android,p.manifest.packages.android);}finally{fs.rmSync(dir,{recursive:true,force:true});}console.log('PASS PC updater discovery and signed Android successor metadata from released build '+prior.build);}
  fs.writeFileSync('test-results/published-build'+build+'.json',JSON.stringify(live,null,2));
  fs.writeFileSync(prefix+'-native-release-status.json',JSON.stringify({build,commit:stage.commit,feed:defaultCfg.feed,rawFeedVerified:true,webProductionVerified:false,packages:p.manifest.packages},null,2));
  console.log('PASS native-only public release: actual downloaded bytes and raw signed schema2 feed; legacy v1 unchanged, no claim of Web production '+JSON.stringify({build,commit:stage.commit,packages:p.manifest.packages,feed:defaultCfg.feed}));
 }else throw Error('Use prepare, activate, or activate-native-only');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
