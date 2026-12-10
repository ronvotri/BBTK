'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const origin='https://bbtk-web.pages.dev',approved='https://6896a7bf.bbtk-web.pages.dev',approvedId='6896a7bf-a119-4c6f-9b44-485f11dd5462';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=(d,n)=>fs.readFileSync(path.join(d,n));
const hashes=d=>Object.fromEntries(fs.readdirSync(d).sort().filter(n=>n!=='qa.html'&&n!=='controller-check.html'&&n!=='mobile-browser-tests.json'&&(n==='CREDITS.md'||/\.(html|js|png|webp|webmanifest|txt)$/.test(n))).map(n=>[n,sha(read(d,n))]));
const previous=hashes('test-results/previous-map'),next=hashes('dist');
const report={build:24,commit:process.env.BBTK_NATIVE_COMMIT,approvedMapCommit:'bb90e179bd2af62b87d55ec970293b334ead9320',approvedDeployment:approvedId,checked:[]};
async function canonical(){const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(process.env.CF_ACCOUNT)+'/pages/projects/bbtk-web',{headers:{Authorization:'Bearer '+process.env.CF_TOKEN},signal:AbortSignal.timeout(30000)});a(r.ok,'Cloudflare production metadata unavailable');const j=await r.json(),p=j.result,d=p?.canonical_deployment;a(j.success&&p.name==='bbtk-web'&&p.production_branch==='main'&&d?.environment==='production');return{id:d.id,url:new URL(d.url).origin};}
async function verify(base,expected){for(const [name,digest] of Object.entries(expected)){const r=await fetch(base+'/'+(name==='index.html'?'':name)+'?bbtk-reconcile24='+Date.now(),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(45000),redirect:'follow'});a(r.ok&&new URL(r.url).origin===base,'Unexpected public URL '+name);const got=sha(Buffer.from(await r.arrayBuffer()));a.equal(got,digest,'Live asset mismatch: '+base+'/'+name);report.checked.push({base,name,digest});}}
(async()=>{
 a.equal(Number(process.env.BBTK_NATIVE_BUILD),24);
 a.equal(previous['index.html'],'d8b5bc7a49505890fc0fcba2de8461cc4c759ce6b7f823919551934f39b6aacc','Prior approved deployment entry does not match recorded live digest');
 const maps=Object.keys(previous).filter(n=>/^world\.[a-f0-9]{12}\.js$/.test(n));a.equal(maps.length,1);const n=maps[0];a.equal(next[n],previous[n],'Build24 would change the already approved live map bytes');a.equal(Object.keys(next).filter(n=>/^world\.[a-f0-9]{12}\.js$/.test(n)).length,1);
 const d=await canonical();report.canonical=d;
 a.equal(d.id,approvedId,'Production changed since map promotion; reconcile before deploying');a.equal(d.url,approved);
 await verify(approved,previous);await verify(origin,previous);
 const last=await canonical();a.deepEqual(last,d,'Production changed during audit; do not overwrite');
 report.ok=true;console.log('PASS exact earlier approved Map Studio deployment and stable alias, all original public payload bytes and identical new map pack; safe to publish tested Build24');
})().catch(e=>{report.failure=e.message;console.error(e.message);process.exitCode=1}).finally(()=>{fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/build24-production-preflight.json',JSON.stringify(report,null,2));});
