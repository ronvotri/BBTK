'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const base='https://bbtk-web.pages.dev',sha=b=>crypto.createHash('sha256').update(b).digest('hex'),stage=require('../test-results/build15-stage.json'),files=['index.html','sw.js',...Object.keys(stage.webHashes).filter(n=>n!=='index.html')];
(async()=>{const checked={};
 for(const name of files){const expected=sha(fs.readFileSync(path.join('dist',name))),url=base+'/'+(name==='index.html'?'':name)+'?bbtk-build15='+stage.commit.slice(0,12);let last;
  for(let attempt=0;attempt<6;attempt++){try{const r=await fetch(url,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(45000),redirect:'follow'});assert(r.ok&&new URL(r.url).origin===base,'Unexpected public response');const actual=sha(Buffer.from(await r.arrayBuffer()));assert.equal(actual,expected,name+' public digest');checked[name]=actual;last=null;break;}catch(e){last=e;if(attempt<5)await new Promise(r=>setTimeout(r,10000));}}
  if(last)throw last;
 }
 fs.writeFileSync('test-results/build15-live-web.json',JSON.stringify({build:15,commit:stage.commit,origin:base,checked},null,2));console.log('PASS actual production Web entry/worker and '+Object.keys(checked).length+' payload digests');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
