'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create,sign}=require('../tools/native-candidate-manifest.cjs'),P=require('../tools/publish-native-v2.cjs');
const v2=require('../native/channel-v2.json'),v1=require('../native/channel.json'),legacy=require('./fixtures/native-build17-released.json');
function fixture(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bbtk-v2-publish-')),keys=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'}),cfg={...v2,publicKeySpki:keys.publicKey.export({format:'der',type:'spki'}).toString('base64')},commit='d'.repeat(40),build=20;
 for(const name of ['BBTK-PC-b20-dddddddddddd.zip','BBTK-RGCube-b20-dddddddddddd.apk'])fs.writeFileSync(path.join(dir,name),name);
 const m=create(dir,commit,build,cfg),e=sign(m,keys.privateKey.export({format:'pem',type:'pkcs8'}),cfg);
 fs.writeFileSync(path.join(dir,'candidate-pc.json'),JSON.stringify(e));const p=P.plan(dir,{build,commit,manifest:m},cfg),assets=[{name:'old.zip',digest:'sha256:old',size:1,state:'uploaded'}],writes=[],uploads=[];
 let current=null,legacyNow=legacy;
 const entry=e=>({sha:'fixture',content:Buffer.from(JSON.stringify(e)).toString('base64')});
 const api=async(method,route,body)=>{
  if(method==='GET'){
   if(route.includes('candidate.json?'))return entry(legacyNow);
   if(route.includes('candidate-pc.json?')){if(current)return entry(current);const err=Error('missing');err.status=404;throw err;}
   if(route==='/releases/tags/v0.1.35')return{id:123,tag_name:'v0.1.35',draft:false};
   if(route.startsWith('/releases/123/assets?'))return assets.slice();
  }
  writes.push({method,route,body});a.equal(method,'PUT');a.equal(route,'/contents/candidate-pc.json');a.equal(body.branch,'native-updates');current=JSON.parse(Buffer.from(body.content,'base64').toString('utf8'));return{};
 };
 const io={cfg,api,upload:async(_,asset)=>{uploads.push(asset.name);const row={name:asset.name,digest:'sha256:'+asset.sha256,size:asset.bytes,state:'uploaded'};assets.push(row);return row;},publicHash:async asset=>({bytes:asset.bytes,sha256:asset.sha256})};
 const web={build,commit,origin:v2.origin,checked:{'index.html':'fixture','sw.js':'fixture'}};
 const pm=JSON.parse(JSON.stringify(m));pm.build=build-1;for(const pkg of Object.values(pm.packages))pkg.url=pkg.url.replace('-b'+build+'-','-b'+pm.build+'-');const predecessor=sign(pm,keys.privateKey.export({format:'pem',type:'pkcs8'}),cfg);
 return{dir,p,io,web,assets,writes,uploads,predecessor,changeLegacy:()=>{legacyNow={...legacy,body:'bad'};},setCurrent:e=>{current=e;},cleanup:()=>fs.rmSync(dir,{recursive:true,force:true})};
}
test('two exact packages only; upload and verify public bytes before v2 activation; old assets and v1 untouched',async()=>{const f=fixture();try{
 const proof=await P.stagePublic(f.p,f.io);a.equal(f.uploads.length,2);a.equal(f.writes.length,0);a.equal(f.assets[0].name,'old.zip');a(f.uploads.every(n=>!n.endsWith('.exe')&&!n.includes('PC-Fast')));
 await a.rejects(()=>P.activate(f.p,f.io,proof,{...f.web,checked:{}}));a.equal(f.writes.length,0);
 await P.activate(f.p,f.io,proof,f.web);a.equal(f.writes.length,1);a.equal(f.writes[0].route,'/contents/candidate-pc.json');
 await P.stagePublic(f.p,f.io);await P.activate(f.p,f.io,proof,f.web);a.equal(f.uploads.length,2);a.equal(f.writes.length,1);
 }finally{f.cleanup();}});
test('conflict, public digest error and changed v1 fail closed without feed mutation',async()=>{const f=fixture();try{
 const a0=f.p.assets[0];f.assets.push({name:a0.name,digest:'sha256:wrong',size:a0.bytes,state:'uploaded'});await a.rejects(()=>P.stagePublic(f.p,f.io),/Existing asset conflict/);a.equal(f.uploads.length,0);f.assets.pop();
 const original=f.io.publicHash;f.io.publicHash=async()=>({bytes:1,sha256:'bad'});await a.rejects(()=>P.stagePublic(f.p,f.io));a.equal(f.writes.length,0);f.io.publicHash=original;
 const proof=await P.stagePublic(f.p,f.io);f.changeLegacy();await a.rejects(()=>P.activate(f.p,f.io,proof,f.web));a.equal(f.writes.length,0);
 }finally{f.cleanup();}});

test('independent native activation requires exact public proof, never a fabricated Web witness',async()=>{const f=fixture();try{
 const proof=await P.stagePublic(f.p,f.io),bad=JSON.parse(JSON.stringify(proof));
 delete bad.checked[f.p.assets[0].name];await a.rejects(()=>P.activateNative(f.p,f.io,bad));a.equal(f.writes.length,0);
 const corrupt=JSON.parse(JSON.stringify(proof));corrupt.checked[f.p.assets[0].name].sha256='bad';await a.rejects(()=>P.activateNative(f.p,f.io,corrupt));a.equal(f.writes.length,0);
 await a.rejects(()=>P.activateNative(f.p,f.io,{...proof,build:19}));a.equal(f.writes.length,0);
 await P.activateNative(f.p,f.io,proof);a.equal(f.writes.length,1);a.equal(f.writes[0].route,'/contents/candidate-pc.json');
 await P.activateNative(f.p,f.io,proof);a.equal(f.writes.length,1);
 }finally{f.cleanup();}});

test('successor must use the same signed predecessor tested by both packages',async()=>{const f=fixture();try{
 f.p.predecessor=f.predecessor;
 await a.rejects(()=>P.stagePublic(f.p,f.io),/predecessor is missing/);a.equal(f.uploads.length,0);
 f.setCurrent(f.predecessor);const proof=await P.stagePublic(f.p,f.io);
 f.setCurrent(null);await a.rejects(()=>P.activateNative(f.p,f.io,proof));a.equal(f.writes.length,0);
 f.setCurrent(f.predecessor);await P.activateNative(f.p,f.io,proof);a.equal(f.writes.length,1);
 await P.activateNative(f.p,f.io,proof);a.equal(f.writes.length,1);
 }finally{f.cleanup();}});
