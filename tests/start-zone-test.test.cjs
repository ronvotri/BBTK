'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const L=require('../tools/start-zone-test.cjs'),B=require('../tools/zone-test-build.cjs'),H='a'.repeat(64);
const args=['--zone-package',path.resolve('zone.json'),'--expected-zone-sha',H,'--zone-scratch',path.resolve('scratch')];
test('one-step CLI only accepts explicit package/hash/scratch and bounded port',()=>{
 a.deepEqual(L.parse(args),{package:args[1],expectedSha:H,scratch:args[5],port:8769});
 a.equal(L.parse([...args,'--port','9876']).port,9876);
 for(const bad of [[],[...args,'--deploy'],[...args,'--qa'],[...args,'--port','0'],[...args,'--port','65536'],[...args,'--port','1','--port','2'],[...args,'--zone-test'],['--zone-package','relative','--expected-zone-sha',H,'--zone-scratch',args[5]]])a.throws(()=>L.parse(bad));
});
test('launch only accepts one completed exact hash receipt directly inside approved scratch',t=>{
 const scratch=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'bbtk-zone-launch-')));
 t.after(()=>fs.rmSync(scratch,{recursive:true,force:true}));
 const directory=path.join(scratch,'zone-test-'+H.slice(0,12)+'-'+'c'.repeat(32)),web=path.join(directory,'web');
 fs.mkdirSync(web,{recursive:true});const html=Buffer.from('local only');fs.writeFileSync(path.join(web,'index.html'),html);
 const record={schema:'bbtk-local-zone-test-v1',status:'LOCAL_TEST_ONLY',releaseAuthorized:false,readyForLocalQA:true,directoryId:path.basename(directory),
  payloadSha256:H,worldSha256:H,route:B.route(H),storageKey:B.storageKey(H),files:{'index.html':{bytes:html.length,sha256:createHash('sha256').update(html).digest('hex')}}};
 fs.writeFileSync(path.join(directory,'zone-test-receipt.json'),JSON.stringify(record));
 const marker='ZONE_TEST_LOCAL '+JSON.stringify({directory,payloadSha256:H,releaseAuthorized:false});
 const opt={expectedSha:H,scratch};
 a.equal(L.verifyResult('build log\n'+marker+'\n',opt).directory,directory);
 a.throws(()=>L.verifyResult(marker+'\n'+marker,opt),/ambiguous/);
 a.throws(()=>L.verifyResult(marker,{...opt,expectedSha:'b'.repeat(64)}),/approved/);
 a.throws(()=>L.verifyResult(marker,{...opt,scratch:path.dirname(scratch)}),/outside/);
 a.throws(()=>L.verifyResult(marker.replace('"releaseAuthorized":false','"releaseAuthorized":true'),opt),/approved/);
 fs.writeFileSync(path.join(web,'index.html'),Buffer.alloc(html.length,65));a.throws(()=>L.verifyResult(marker,opt),/hash changed/);
});
