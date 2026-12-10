'use strict';
// Read-only production verification. Never publish over an unknown deploy.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const origin='https://bbtk-web.pages.dev',previousHost='https://b2ebc7ab.bbtk-web.pages.dev',previousCommit='5a1fbba9ee48dd83182b7896c86d58f82d7e3d50';
const old=JSON.parse(fs.readFileSync('test-results/previous-publication/build24-live-web.json')),stage={build:Number(process.env.BBTK_NATIVE_BUILD),commit:process.env.BBTK_NATIVE_COMMIT};
stage.webHashes=Object.fromEntries(fs.readdirSync('dist').filter(n=>(/\.(html|js|png|webp|webmanifest)$/.test(n)||n==='CREDITS.md')&&n!=='sw.js'&&n!=='qa.html').map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(path.join('dist',n))).digest('hex')]));
a.equal(old.build,24);a.equal(old.origin,origin);a.equal(old.commit,previousCommit);a(Number.isSafeInteger(stage.build)&&stage.build>21);a.match(stage.commit,/^[a-f0-9]{40}$/);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),local=n=>sha(fs.readFileSync(path.join('dist',n))),next={...stage.webHashes,'sw.js':local('sw.js')};
const report={previousCommit,commit:stage.commit,expectedPrevious:old.checked['index.html'],expectedNext:next['index.html'],probes:[],canonical:null};
async function get(base,name,query){
 const url=base+'/'+(name==='index.html'?'':name)+query;
 try{
  const r=await fetch(url,{headers:{'Cache-Control':'no-cache','Pragma':'no-cache'},signal:AbortSignal.timeout(45000),redirect:'follow'});
  if(!r.ok||new URL(r.url).origin!==base){await r.body?.cancel();return{base,name,query,status:r.status,valid:false};}
  const h=crypto.createHash('sha256');let bytes=0;for await(const c of r.body){bytes+=c.length;if(bytes>26*1024*1024)throw Error('Response exceeds payload bound');h.update(c);}
  return{base,name,query,status:r.status,valid:true,bytes,digest:h.digest('hex'),type:r.headers.get('content-type'),cache:r.headers.get('cf-cache-status')};
 }catch(e){return{base,name,query,valid:false,error:String(e.message).slice(0,180)};}
}
async function probe(base,name,query){const row=await get(base,name,query);report.probes.push(row);return row;}
async function checkAll(base,hashes,query){
 for(const [name,digest] of Object.entries(hashes)){const row=await probe(base,name,query);a(row.valid&&row.digest===digest,'Unexpected '+name+' from '+base+'; refuse overwrite');}
}
async function canonical(){
 const token=process.env.CF_TOKEN,account=process.env.CF_ACCOUNT;
 if(!token||!account)return null;
 const apiUrl='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(account)+'/pages/projects/bbtk-web';
 try{
  const r=await fetch(apiUrl,{headers:{Authorization:'Bearer '+token,Accept:'application/json'},signal:AbortSignal.timeout(30000)});
  if(!r.ok){report.cfReadStatus=r.status;return null;}
  const data=await r.json(),p=data.result,d=p?.canonical_deployment;
  if(!data.success||p?.name!=='bbtk-web'||!d)return null;
  const u=new URL(d.url);a(u.protocol==='https:'&&/^[a-z0-9-]+\.bbtk-web\.pages\.dev$/.test(u.hostname)&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash,'Unexpected canonical deployment URL');
  a.equal(d.environment,'production');
  return{url:u.origin,id:d.id,environment:d.environment,branch:p.production_branch,commit:d.deployment_trigger?.metadata?.commit_hash||null};
 }catch(e){report.cfReadError=String(e.message).slice(0,180);return null;}
}
(async()=>{
 const oldQuery='?bbtk-build24='+previousCommit.slice(0,12),newQuery='?bbtk-build'+stage.build+'='+stage.commit.slice(0,12);
 const fresh='?bbtk-verified='+stage.commit.slice(0,12)+'-'+Date.now();
 report.canonical=await canonical();
 const roots=[];
 for(const query of ['',oldQuery,newQuery,fresh])roots.push(await probe(origin,'index.html',query));
 const classify=d=>d===old.checked['index.html']?'previous':d===next['index.html']?'candidate':null;
 let kind=null,verifiedBase=null;
 if(report.canonical){
  const row=await probe(report.canonical.url,'index.html',fresh),found=classify(row.digest);
  // Canonical production bytes, not an old cached alias, decide. Verify
  // every previously published payload, or every exact candidate payload.
  a(found,'Canonical production deployment is not the approved previous/candidate Web');
  if(found==='previous')a.equal(report.canonical.url,previousHost,'Different production deployment; require explicit reconciliation');
  const hashes=found==='previous'?old.checked:next;
  await checkAll(report.canonical.url,hashes,found==='previous'?oldQuery:newQuery);
  const aliases=roots.filter(r=>r.valid&&r.digest===hashes['index.html']);
  a(aliases.length>0,'Canonical verified but production alias has no matching entry; investigate before overwrite');
  await checkAll(origin,hashes,aliases.find(r=>r.query===fresh)?.query||aliases[0].query);
  kind=found;verifiedBase=report.canonical.url;
 }else{
  // If the API cannot be read, insist both plain and fresh production
  // entries are the same known bytes, and check all files at the fresh URL.
  const plain=roots[0],uncached=roots[3];kind=classify(plain.digest);
  a(kind&&plain.valid&&uncached.valid&&uncached.digest===plain.digest,'Cannot establish unchanged production from both plain/fresh responses');
  await checkAll(origin,kind==='previous'?old.checked:next,fresh);verifiedBase=origin;
 }
 report.approved={kind,verifiedBase};console.log('PASS production preflight: '+JSON.stringify({kind,verifiedBase,canonical:report.canonical,files:kind==='previous'?Object.keys(old.checked).length:Object.keys(next).length}));
})().catch(e=>{report.failure=e.message;console.error(e.message);process.exitCode=1;}).finally(()=>{
 fs.writeFileSync('test-results/build'+stage.build+'-production-preflight.json',JSON.stringify(report,null,2));
 console.log('PRODUCTION_PREFLIGHT '+JSON.stringify({canonical:report.canonical,cfReadStatus:report.cfReadStatus,cfReadError:report.cfReadError,expectedPrevious:report.expectedPrevious,expectedNext:report.expectedNext,entryProbes:report.probes.filter(x=>x.name==='index.html'),failure:report.failure,approved:report.approved}));
});
