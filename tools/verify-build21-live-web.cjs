'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const stage=require('../test-results/build21-stage.json'),old=require('../test-results/previous-publication/build17-live-web.json'),origin='https://bbtk-web.pages.dev';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),local=name=>sha(fs.readFileSync(path.join('dist',name)));
async function get(name){const r=await fetch(origin+'/'+(name==='index.html'?'':name)+'?bbtk-build21='+stage.commit.slice(0,12)+'-'+Date.now(),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(45000),redirect:'follow'});a(r.ok&&new URL(r.url).origin===origin);return sha(Buffer.from(await r.arrayBuffer()));}
(async()=>{
 a.equal(stage.build,21);a.equal(stage.commit,process.env.BBTK_NATIVE_COMMIT);a.equal(old.build,17);a.equal(old.commit,'a5b9f007a7ac2aaf95bd67b8c282a763df995d87');a.equal(old.origin,origin);
 if(process.argv[2]==='before'){const got=await get('index.html');a(got===old.checked['index.html']||got===local('index.html'),'Production Web changed since Build17; refuse blind overwrite');console.log('PASS approved previous or exact current Web entry');return;}
 const checked={};for(const name of ['index.html','sw.js',...Object.keys(stage.webHashes).filter(n=>n!=='index.html')]){
  const expected=local(name);let last;for(let i=0;i<6;i++){try{const got=await get(name);a.equal(got,expected,name);checked[name]=got;last=null;break;}catch(e){last=e;if(i<5)await new Promise(r=>setTimeout(r,10000));}}if(last)throw last;
 }
 fs.writeFileSync('test-results/build21-live-web.json',JSON.stringify({build:21,commit:stage.commit,origin,checked},null,2));console.log('PASS live Web '+Object.keys(checked).length+' exact payload digests');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
