'use strict';
// Fail closed on any unrecognized production deployment or map.
// The audited baseline is the actual owner-approved Studio promotion,
// not the stale Build28 Web preflight or the newer native-only Build29.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const old=JSON.parse(fs.readFileSync('test-results/build30-production-baseline.json')),origin='https://bbtk-web.pages.dev',approved={id:'18fef536-0f16-45c8-b910-bf2bc9a48d8d',url:'https://18fef536.bbtk-web.pages.dev',commit:'228dedf9cbaa16d1e0889daf39393b3742c6b7b0'},worldSha='21ed0a95298f307153fd61f23a2cacf2a375b24a60e696ec5f61cf408f799c71',build=Number(process.env.BBTK_NATIVE_BUILD),commit=process.env.BBTK_NATIVE_COMMIT;
const report={build,commit,origin,worldSha,probes:[],verified:false};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
async function canonical(){
 a(process.env.CF_TOKEN&&process.env.CF_ACCOUNT,'Missing Cloudflare read authorization');
 const u='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(process.env.CF_ACCOUNT)+'/pages/projects/bbtk-web';
 const r=await fetch(u,{headers:{Authorization:'Bearer '+process.env.CF_TOKEN,Accept:'application/json'},signal:AbortSignal.timeout(30000)});a(r.ok,'Cloudflare metadata read '+r.status);
 const j=await r.json(),p=j.result,d=p?.canonical_deployment;
 a(j.success&&p?.name==='bbtk-web'&&p.production_branch==='main'&&d?.environment==='production','Unexpected production project');
 const url=new URL(d.url);a(url.protocol==='https:'&&/^[a-z0-9-]+\.bbtk-web\.pages\.dev$/.test(url.hostname)&&!url.username&&!url.password&&url.pathname==='/'&&!url.search&&!url.hash,'Invalid production origin');
 return {id:d.id,url:url.origin,commit:d.deployment_trigger?.metadata?.commit_hash};
}
async function check(base,name,digest){
 a(/^[a-zA-Z0-9_.\/-]+$/.test(name)&&!name.split('/').some(x=>!x||x==='.'||x==='..'),'Invalid artifact name');
 a(/^[a-f0-9]{64}$/.test(digest),'Invalid artifact hash');
 const url=base+'/'+(name==='index.html'?'':name.split('/').map(encodeURIComponent).join('/'))+'?bbtk-build31-preflight='+commit.slice(0,12)+'-'+Date.now();
 const r=await fetch(url,{headers:{'Cache-Control':'no-cache','Pragma':'no-cache'},redirect:'follow',signal:AbortSignal.timeout(60000)});
 a(r.ok&&new URL(r.url).origin===base,'Unexpected response '+name);
 const h=crypto.createHash('sha256');let bytes=0;for await(const b of r.body){bytes+=b.length;a(bytes<=26*1024*1024,'Response exceeds approved asset bound '+name);h.update(b);}
 const actual=h.digest('hex');report.probes.push({base,name,digest:actual,bytes});a.equal(actual,digest,'Unexpected '+name+' from '+base+'; refuse overwrite');
}
(async()=>{
 a.equal(build,31);a.equal(commit,'076cb3a8c8a07754d58c82d2df9d8456ff2b5163');
 a(old.schema===1&&old.readOnly&&old.verified&&old.previousCommit===approved.commit&&old.mapSha===worldSha&&old.origin===origin);
 a.deepEqual(old.canonical,approved);a.equal(old.artifactId,16477222386);a.equal(old.artifactDigest,'sha256:6e0715ccc7aa5de1b304c0e2feb871a30f8b74da24ba6f207806477009ca289c');
 a.equal(old.checked['index.html'],'28a2e97827d1f557f74ebb6e04c752bf4d0fb5b1f422278c620ce398b1524a2d');
 a.equal(Object.keys(old.checked).length,27);a(old.checked['sw.js']&&old.checked['CREDITS.md']);
 const files=Object.fromEntries(walk('dist').map(f=>[path.relative('dist',f).split(path.sep).join('/'),sha(fs.readFileSync(f))]));
 const oldMaps=Object.keys(old.checked).filter(n=>/^world\..*\.js$/.test(n)),newMaps=Object.keys(files).filter(n=>/^world\..*\.js$/.test(n));
 a.equal(oldMaps.length,1);a.deepEqual(newMaps,oldMaps,'Candidate must preserve exact promoted world filename');a.equal(files[newMaps[0]],old.checked[oldMaps[0]],'Candidate must preserve exact promoted world bytes');
 report.canonical=await canonical();a.deepEqual(report.canonical,approved,'Production changed since approved Studio audit; reconcile separately, never overwrite');
 for(const [name,digest] of Object.entries(old.checked)){await check(approved.url,name,digest);await check(origin,name,digest);}
 a.deepEqual(await canonical(),approved,'Production changed during preflight');
 report.verified=true;console.log('PASS Build31 production preflight: exact approved Studio canonical deployment, '+Object.keys(old.checked).length+' prior files at both origins and unchanged candidate world bytes');
})().catch(e=>{report.failure=e.message;console.error(e.message);process.exitCode=1;}).finally(()=>{fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/build31-production-preflight.json',JSON.stringify(report,null,2));});
