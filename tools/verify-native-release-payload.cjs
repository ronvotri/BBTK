'use strict';
// Verify packaged payload, not only the staging folder. Normalize the single
// platform bootstrap marker; other gameplay bytes must equal dist exactly.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),cp=require('node:child_process');
const platform=process.argv[2],build=Number(process.env.BBTK_NATIVE_BUILD),commit=cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();assert(Number.isSafeInteger(build)&&build>21&&build<=2100000000);assert(['windows','android'].includes(platform));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
let get;
if(platform==='windows'){
 const asar=require(path.resolve('native/desktop/node_modules/@electron/asar')),archive=path.resolve('native/desktop/output/win-unpacked/resources/app.asar');
 get=p=>asar.extractFile(archive,p);
}else{
 const d='native/android/app/build/outputs/apk/release',apk=path.join(d,fs.readdirSync(d).find(x=>x.endsWith('.apk')));
 get=p=>cp.execFileSync('unzip',['-p',apk,'assets/'+p],{maxBuffer:32*1024*1024});
}
const cfg=JSON.parse(get('native-config.json').toString('utf8')),m=JSON.parse(get('www/native-files.json').toString('utf8')),pin=require(Number(process.env.BBTK_NATIVE_UPDATE_SCHEMA||1)===2?'../native/channel-v2.json':'../native/channel.json');
assert.equal(cfg.build,build);assert.equal(cfg.commit,commit);assert.equal(cfg.publicKeySpki,pin.publicKeySpki);assert.equal(cfg.androidCertificateSha256,pin.androidCertificateSha256);assert.equal(cfg.schema,pin.schema);assert.equal(cfg.feed,pin.feed);assert.equal(cfg.updatesEnabled,true);assert.equal(m.build,build);assert.equal(m.platform,platform);
const hashes={};for(const [name,entry] of Object.entries(m.files)){
 const b=get('www/'+name);assert.equal(b.length,entry.bytes);assert.equal(sha(b),entry.sha256,'packaged '+name);
 if(name!=='CREDITS.md'&&!/\.(html|js|png|webp|webmanifest)$/.test(name))continue;
 let raw=b;if(name==='index.html'){const marker='<script>window.BBTK_NATIVE_CONTAINER='+JSON.stringify(platform)+';</script>',s=b.toString('utf8');assert.equal(s.split(marker).length,2);raw=Buffer.from(s.replace(marker,''));}
 assert.equal(sha(raw),sha(fs.readFileSync(path.join('dist',name))),'packaged gameplay payload '+name);hashes[name]=sha(raw);
}
assert(hashes['index.html']&&Object.keys(hashes).length>=10&&Object.keys(hashes).some(x=>x.startsWith('world.')));
fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/build'+build+'-payload-'+platform+'.json',JSON.stringify({build,commit,platform,hashes},null,2));
console.log('PASS actual packaged '+platform+' payload matches tested build '+JSON.stringify({build,commit,files:Object.keys(hashes).length}));
