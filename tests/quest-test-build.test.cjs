'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),{createHash}=require('node:crypto');
const B=require('../tools/quest-test-build.cjs'),{serverFor}=require('../tools/serve-quest-test.cjs');
const hash='a'.repeat(64),sha=b=>createHash('sha256').update(b).digest('hex');
test('only explicit local test CLI enables candidate build',()=>{
 const p=path.resolve('candidate.json'),s=path.resolve('scratch');
 assert.equal(B.options([]),null);assert.equal(B.options(['--qa']),null);
 assert.deepEqual(B.options(['--quest-test','--quest-package',p,'--expected-quest-sha',hash,'--quest-scratch',s]),{package:p,expectedSha:hash,scratch:s});
 for(const argv of [['--quest-test'],['--quest-package',p],['--quest-test','--qa'],['--quest-test','--quest-package',p,'--expected-quest-sha','bad','--quest-scratch',s]])
  assert.throws(()=>B.options(argv));
 assert.notEqual(B.storageKey(hash),'pokebbtk-standalone-v001');
});
test('real app anchors produce candidate-only source without modifying production files',()=>{
 const app=fs.readFileSync(path.resolve(__dirname,'../src/app.js'),'utf8').replace(/\r\n/g,'\n').replace(/\/\* QA_START \*\/[\s\S]*?\/\* QA_END \*\//,'');
 const platform=fs.readFileSync(path.resolve(__dirname,'../src/platform-ui.js'),'utf8').replace(/\r\n/g,'\n');
 const builder=fs.readFileSync(path.resolve(__dirname,'../tools/build.mjs'),'utf8');
 const order=builder.match(/const app=\[(.*?)\]\.map\(/s);
 assert(order,'Actual app build order');
 const names=order[1].split(',').map(s=>s.trim().replace(/^'|'$/g,''));
 const combined=names.map(name=>fs.readFileSync(path.resolve(__dirname,'../src',name),'utf8').replace(/\r\n/g,'\n')).join('\n').replace(/\/\* QA_START \*\/[\s\S]*?\/\* QA_END \*\//,'');
 const result=B.appSource(combined+'\n'+fs.readFileSync(path.resolve(__dirname,'../src/custom-quest-ui.js'),'utf8'));
 new vm.Script(builder.match(/const app=/)?B.appSource(app+'\n'+platform):'');
 new vm.Script(result);
 assert(result.includes('const STORAGE=BBTKQuestTest.storageKey'));
 assert(result.includes('let world=BBTKQuestTest.createWorld(D,saved)'));
 assert(result.includes('return BBTKQuestTest.noUpdate()'));
 assert(result.includes('BBTKQuestTest.installUI()'));
 assert(app.includes("const STORAGE='pokebbtk-standalone-v001'"));
 assert.throws(()=>B.appSource('changed'),/anchor changed/);
 const page=B.pageSource(fs.readFileSync(path.resolve(__dirname,'../src/page.html'),'utf8'));
 assert(!page.includes('rel="manifest"'));assert(page.includes('LOCAL ONLY'));
});
test('candidate bootstrap refuses public/file/native/controlled origins before touching storage',()=>{
 const script=fs.readFileSync(path.resolve(__dirname,'../src/quest-test-bootstrap.js'),'utf8');
 const writes=[],storage={setItem:(k,v)=>writes.push(['set',k,v]),removeItem:k=>writes.push(['remove',k])};
 const ctx={BBTK_QUEST_TEST_SETTINGS:{payloadSha256:hash,worldSha256:hash,runtime:{}},
  location:{protocol:'http:',hostname:'127.0.0.1',pathname:B.route(hash)+'index.html'},navigator:{},localStorage:storage};
 vm.createContext(ctx);vm.runInContext(script,ctx);
 for(const bad of [{protocol:'https:',hostname:'example.com'},{protocol:'file:',hostname:''},{pathname:'/index.html'}]){
  const old=ctx.location;ctx.location={...old,...bad};assert.throws(()=>ctx.BBTKQuestTest.guard(),/dedicated localhost/);ctx.location=old;
 }
 ctx.BBTK_NATIVE_CONTAINER='android';assert.throws(()=>ctx.BBTKQuestTest.guard());delete ctx.BBTK_NATIVE_CONTAINER;
 ctx.navigator.serviceWorker={controller:{}};assert.throws(()=>ctx.BBTKQuestTest.guard());delete ctx.navigator.serviceWorker;
 assert.deepEqual(writes,[]);ctx.BBTKQuestTest.guard();assert(writes.every(row=>row[1].startsWith(B.storageKey(hash))));
});
test('loopback server only serves verified listed files under candidate route',async t=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bbtk-quest-test-unit-'));t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
 const web=path.join(temp,'web');fs.mkdirSync(web);const body=Buffer.from('<title>Quest test</title>');
 fs.writeFileSync(path.join(web,'index.html'),body);
 const receipt={schema:'bbtk-local-quest-test-v1',status:'LOCAL_TEST_ONLY',releaseAuthorized:false,readyForLocalQA:true,directoryId:path.basename(temp),
  payloadSha256:hash,worldSha256:hash,storageKey:B.storageKey(hash),route:B.route(hash),files:{'index.html':{bytes:body.length,sha256:sha(body)}}};
 fs.writeFileSync(path.join(temp,'quest-test-receipt.json'),JSON.stringify(receipt));
 const {server}=serverFor(temp);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base='http://127.0.0.1:'+server.address().port;
 assert.equal(await (await fetch(base+B.route(hash)+'index.html')).text(),body.toString());
 for(const suffix of ['/index.html',B.route(hash)+'sw.js',B.route(hash)+'../quest-test-receipt.json',B.route(hash)+'%2e%2e%2fquest-test-receipt.json'])
  assert.equal((await fetch(base+suffix)).status,404);
 assert.equal((await fetch(base+B.route(hash)+'index.html',{method:'POST'})).status,403);
 fs.writeFileSync(path.join(web,'index.html'),'tampered');assert.throws(()=>B.readLocalBuild(temp),/hash changed/);
});

test('every build audit write uses the selected normal or disposable audit directory',()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../tools/build.mjs'),'utf8');
 assert(source.includes("const auditDir=localTest?localTest.audit:path.join(root,'test-results')"));
 // Covers the original slash-containing path spelling as well as a
 // separate path component. The normal default declaration is the only
 // direct reference to the checkout test-results directory.
 const references=source.split('\n').filter(line=>line.includes('test-results'));
 assert.equal(references.length,1,references.join('\n'));
 for(const name of ['service-room-audit.json','camp-source-tent.png','camp-source-tent.json',
 'owned-passive-source-audit.json','shiny-selected-native-variants.json','shiny-native-source-audit.json',
 'shiny-unresolved-source-evidence.json','shiny-pmd-runtime-audit.json','environment-music-audit.json','pokemon-cry-audit.json'])
  assert(source.includes("path.join(auditDir,'"+name+"')"),name);
});
