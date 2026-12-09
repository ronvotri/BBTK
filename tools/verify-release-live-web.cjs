'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const stage={build:Number(process.env.BBTK_NATIVE_BUILD),commit:process.env.BBTK_NATIVE_COMMIT},preview=process.env.BBTK_WEB_TEST_PREVIEW==='1',origin=preview?'https://build23-owner-test.bbtk-web.pages.dev':'https://bbtk-web.pages.dev';
stage.webHashes=Object.fromEntries(fs.readdirSync('dist').filter(n=>(/\.(html|js|png|webp|webmanifest)$/.test(n)||n==='CREDITS.md')&&n!=='sw.js'&&n!=='qa.html').map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(path.join('dist',n))).digest('hex')]));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),local=name=>sha(fs.readFileSync(path.join('dist',name)));
async function get(name){const r=await fetch(origin+'/'+(name==='index.html'?'':name)+'?bbtk-build'+stage.build+'='+stage.commit.slice(0,12)+'-'+Date.now(),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(45000),redirect:'follow'});a(r.ok&&new URL(r.url).origin===origin);return sha(Buffer.from(await r.arrayBuffer()));}
(async()=>{
 a(Number.isSafeInteger(stage.build)&&stage.build>21);a.match(stage.commit,/^[a-f0-9]{40}$/);
 const checked={};for(const name of ['index.html','sw.js',...Object.keys(stage.webHashes).filter(n=>n!=='index.html')]){
  const expected=local(name);let last;for(let i=0;i<6;i++){try{const got=await get(name);a.equal(got,expected,name);checked[name]=got;last=null;break;}catch(e){last=e;if(i<5)await new Promise(r=>setTimeout(r,10000));}}if(last)throw last;
 }
 fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/build'+stage.build+(preview?'-preview-web.json':'-live-web.json'),JSON.stringify({build:stage.build,commit:stage.commit,origin,preview,checked},null,2));console.log('PASS live Web '+Object.keys(checked).length+' exact payload digests');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
