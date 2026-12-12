'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),{createHash}=require('node:crypto');
const B=require('../tools/zone-test-build.cjs'),{serverFor}=require('../tools/serve-zone-test.cjs');
const h='a'.repeat(64),sha=b=>createHash('sha256').update(b).digest('hex'),root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
test('explicit Zone Test flags only, isolated save and no mixed Quest/QA flags',()=>{
 const p=path.resolve('zones.json'),s=path.resolve('scratch');
 a.equal(B.options([]),null);a.equal(B.options(['--qa']),null);
 const args=['--zone-test','--zone-package',p,'--expected-zone-sha',h,'--zone-scratch',s];
 a.deepEqual(B.options(args),{package:p,expectedSha:h,scratch:s});
 for(const bad of [['--zone-test'],['--zone-package',p],[...args,'--qa'],[...args,'--quest-test']])a.throws(()=>B.options(bad));
 a.notEqual(B.storageKey(h),'pokebbtk-standalone-v001');a.notEqual(B.storageKey(h),require('../tools/quest-test-build.cjs').storageKey(h));
});
test('test-only source anchors preserve normal app and character registry',()=>{
 const build=read('tools/build.mjs'),order=build.match(/const app=\[(.*?)\]\.map\(/s);
 a.ok(order);
 const original=order[1].split(',').map(n=>read('src/'+n.trim().replace(/^'|'$/g,''))).join('\n').replace(/\/\* QA_START \*\/[\s\S]*?\/\* QA_END \*\//,'');
 const code=B.appSource(original);new vm.Script(code);
 a.ok(code.includes('const STORAGE=BBTKZoneTest.storageKey'));
 a.ok(code.includes("const CHARACTER_STORAGE=STORAGE+'-characters-v1'"));
 a.ok(code.includes('let world=BBTKZoneTest.createWorld(D,saved)'));
 a.ok(code.includes('return BBTKZoneTest.noUpdate()'));
 a.ok(code.includes('BBTKZoneTest.installUI()'));
 a.ok(original.includes("const STORAGE='pokebbtk-standalone-v001'"));
 const page=B.pageSource(read('src/page.html'));a.ok(!page.includes('rel="manifest"'));a.ok(page.includes('ZONE TEST (LOCAL ONLY)'));
 a.throws(()=>B.appSource('changed'),/anchor changed/);
});
test('bootstrap refuses wrong origins and world before attaching zones, installs only admitted rows',()=>{
 const writes=[],calls=[],data={mapImport:{worldSha256:h}},zones=[{key:'bbtk.zone.test',rect:[1,2,3,4],floors:[7]}];
 const ctx={BBTK_ZONE_TEST_SETTINGS:{payloadSha256:h,worldSha256:h,runtime:{schema:'bbtk-no-landing-runtime-v1',activation:'REVIEWED_CANDIDATE',zones}},
  location:{protocol:'http:',hostname:'127.0.0.1',pathname:B.route(h)+'index.html'},navigator:{},localStorage:{setItem:(k,v)=>writes.push(k),removeItem:k=>writes.push(k)},
  BBTKMapImport:{isVerified:(cert,digest)=>cert===data.mapImport&&digest===h},BBTKZoneRuntime:{installNoLandingZones:(d,r)=>calls.push([d,r])},
  BBTKCore:{World:class{constructor(d,s){this.data=d;this.save=s;}}}};
 vm.createContext(ctx);vm.runInContext(read('src/zone-test-bootstrap.js'),ctx);
 const good=ctx.location;
 for(const bad of [{protocol:'https:',hostname:'example.com'},{protocol:'file:',hostname:''},{pathname:'/index.html'}]){
  ctx.location={...good,...bad};a.throws(()=>ctx.BBTKZoneTest.guard(),/dedicated localhost/);
 }
 ctx.location=good;ctx.navigator.serviceWorker={controller:{}};a.throws(()=>ctx.BBTKZoneTest.guard());delete ctx.navigator.serviceWorker;
 a.deepEqual(writes,[]);a.throws(()=>ctx.BBTKZoneTest.createWorld({mapImport:{}},null),/map verification/);a.deepEqual(calls,[]);
 const w=ctx.BBTKZoneTest.createWorld(data,{test:true});a.equal(w.data,data);a.equal(w.save.test,true);a.equal(calls.length,1);a.equal(calls[0][1],zones);
 a.ok(writes.every(k=>k.startsWith(B.storageKey(h))));
});
test('server permits only listed test files and rejects same-size tampering after startup',async t=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bbtk-zone-test-unit-'));t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
 const web=path.join(temp,'web');fs.mkdirSync(web);const body=Buffer.from('<title>Zone test</title>');
 fs.writeFileSync(path.join(web,'index.html'),body);
 const record={schema:'bbtk-local-zone-test-v1',status:'LOCAL_TEST_ONLY',releaseAuthorized:false,readyForLocalQA:true,directoryId:path.basename(temp),
  payloadSha256:h,worldSha256:h,storageKey:B.storageKey(h),route:B.route(h),files:{'index.html':{bytes:body.length,sha256:sha(body)}}};
 fs.writeFileSync(path.join(temp,'zone-test-receipt.json'),JSON.stringify(record));
 const {server}=serverFor(temp);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base='http://127.0.0.1:'+server.address().port,route=B.route(h);
 a.equal(await (await fetch(base+route+'index.html')).text(),body.toString());
 for(const url of ['/index.html',route+'sw.js',route+'../zone-test-receipt.json',route+'%2e%2e%2fzone-test-receipt.json'])a.equal((await fetch(base+url)).status,404);
 fs.writeFileSync(path.join(web,'index.html'),Buffer.alloc(body.length,65));a.equal((await fetch(base+route+'index.html')).status,409);
 a.throws(()=>B.readLocalBuild(temp),/hash changed/);
});

test('v2 Zone bootstrap attaches explicitly admitted Arena-only or mixed geometry',()=>{
 const calls=[],data={mapImport:{worldSha256:h}},arenas=[{key:'bbtk.zone.arena',rect:[10,20,13,23],floors:[7]}];
 const ctx={BBTK_ZONE_TEST_SETTINGS:{payloadSha256:h,worldSha256:h,runtime:{schema:'bbtk-zone-runtime-v2',activation:'REVIEWED_CANDIDATE',zones:[],arenas}},
  location:{protocol:'http:',hostname:'127.0.0.1',pathname:B.route(h)+'index.html'},navigator:{},localStorage:{setItem(){},removeItem(){}},
  BBTKMapImport:{isVerified:()=>true},BBTKArenaZones:{installReviewedArenaZones:(d,r,s)=>calls.push(['arena',d,r,s])},BBTKZoneRuntime:{installNoLandingZones:(d,r)=>calls.push(['landing',d,r])},
  BBTKCore:{World:class{constructor(d,s){this.data=d;this.save=s;}}}};
 vm.createContext(ctx);vm.runInContext(read('src/zone-test-bootstrap.js'),ctx);
 const w=ctx.BBTKZoneTest.createWorld(data,null);a.equal(w.data,data);
 a.deepEqual(calls,[['arena',data,arenas,h],['landing',data,ctx.BBTK_ZONE_TEST_SETTINGS.runtime.zones]]);
});
