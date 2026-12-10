'use strict';
// Signed schema2 predecessor, captured once and shared across all platform jobs.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const cfg=require('../native/channel-v2.json'),{verify,fetchSafe,hashFile}=require('../native/shared/update-protocol.cjs');
const file='test-results/native-predecessor.json';
function validate(envelope,build=Number(process.env.BBTK_NATIVE_BUILD)){
 a(Number.isSafeInteger(build)&&build>21&&build<=2100000000,'Invalid successor build');
 const m=verify(envelope,cfg);a.equal(m.schema,2);a(m.build>=21&&m.build<build,'Released schema2 predecessor must be lower than candidate');
 if(process.env.BBTK_EXPECT_PRIOR_BUILD)a.equal(m.build,Number(process.env.BBTK_EXPECT_PRIOR_BUILD),'Unexpected live predecessor');
 return m;
}
function read(p=file){const envelope=JSON.parse(fs.readFileSync(p,'utf8'));return{envelope,manifest:validate(envelope)};}
async function snapshot(){
 const r=await fetchSafe(cfg.feed+'?at='+Date.now(),{signal:AbortSignal.timeout(30000)}),chunks=[];let size=0;
 for await(const b of r.body){size+=b.length;a(size<=100000,'Feed too large');chunks.push(b);}
 const envelope=JSON.parse(Buffer.concat(chunks).toString('utf8')),m=validate(envelope);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(envelope,null,2));console.log('Verified live schema2 predecessor '+m.build+' '+m.commit);
}
async function fetchPackage(kind,target){
 const {manifest}=read(),p=manifest.packages[kind];a(p&&['android','windowsFast'].includes(kind));
 const tmp=target+'.part';let handle;
 try{const r=await fetchSafe(p.url,{signal:AbortSignal.timeout(300000)});handle=await fs.promises.open(tmp,'w');let size=0;for await(const b of r.body){size+=b.length;a(size<=p.bytes,'Released file exceeds signed size');await handle.writeFile(b);}await handle.close();handle=null;a.equal(size,p.bytes);a.equal(await hashFile(tmp),p.sha256);await fs.promises.rename(tmp,target);console.log('Verified released '+kind+' build '+manifest.build);}
 finally{if(handle)await handle.close();await fs.promises.rm(tmp,{force:true});}
}
module.exports={validate,read,snapshot,fetchPackage};
if(require.main===module)(async()=>{switch(process.argv[2]){case 'snapshot':await snapshot();break;case 'android':await fetchPackage('android','test-results/native-android-prior.apk');break;case 'build':console.log(read().manifest.build);break;default:throw Error('Unknown predecessor operation');}})().catch(e=>{console.error(e);process.exitCode=1;});
