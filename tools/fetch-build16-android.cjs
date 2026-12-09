'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {verify,fetchSafe,hashFile}=require('../native/shared/update-protocol.cjs'),cfg=require('../native/channel.json');
(async()=>{const prior=verify(require('../tests/fixtures/native-build16-released.json'),cfg);
assert.equal(prior.build,16);assert.equal(Number(process.env.BBTK_NATIVE_BUILD||cfg.build),17);assert.equal(prior.commit,'6225f7eb6541d8656064ed6ccb052d034c543053');
const p=prior.packages.android,file=path.resolve('test-results/native-android-prior-b16.apk'),tmp=file+'.part';
await fs.promises.mkdir(path.dirname(file),{recursive:true});
let handle;try{const r=await fetchSafe(p.url,{signal:AbortSignal.timeout(180000)});if(!r.body)throw Error('Missing released APK body');handle=await fs.promises.open(tmp,'w');let bytes=0;for await(const chunk of r.body){bytes+=chunk.byteLength;if(bytes>p.bytes)throw Error('Released APK exceeds signed size');await handle.writeFile(chunk);}await handle.close();handle=null;assert.equal(bytes,p.bytes);assert.equal(await hashFile(tmp),p.sha256);await fs.promises.rename(tmp,file);console.log('PASS actual signed released Build16 APK downloaded and verified: '+bytes+' bytes');}finally{if(handle)await handle.close();await fs.promises.rm(tmp,{force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
