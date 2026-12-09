'use strict';
// Copy only the exact tested ZIP; never repack or change a signed delivery URL.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const pin=Object.freeze({build:19,commit:'1558e5c846ea7351de9367d64929260b5b69ac0b',run:48232963705,bytes:201485289,sha256:'452bc40efe736c2aef0693e125a07029477c1dbfd599ca9c4e594907ef9100a4'});
const [windows,stageDir,output]=process.argv.slice(2);assert(windows&&stageDir&&output,'Usage: stage-pc-only-build19.cjs <windows> <stage> <output>');
const files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>{assert(!e.isSymbolicLink(),'Symlink refused');return e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)];});
const locate=(d,n)=>{const a=files(d).filter(p=>path.basename(p)===n);assert.equal(a.length,1,n);return a[0];};
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const stage=JSON.parse(fs.readFileSync(locate(stageDir,'build19-stage.json'),'utf8'));assert.equal(stage.build,pin.build);assert.equal(stage.commit,pin.commit);assert.equal(stage.priorBuild,17);assert.equal(Object.keys(stage.webHashes).length,18);
const legacy='BBTK-PC-Fast-b19-'+pin.commit.slice(0,12)+'.zip',canonical='BBTK-PC-b19-'+pin.commit.slice(0,12)+'.zip',p=stage.artifacts.windowsFast;
assert.equal(p.name,legacy);assert.equal(p.bytes,pin.bytes);assert.equal(p.sha256,pin.sha256);
const source=locate(windows,legacy);assert.equal(fs.statSync(source).size,pin.bytes);assert.equal(hash(source),pin.sha256);
assert(!fs.existsSync(output),'Use a fresh output directory');fs.mkdirSync(output,{recursive:true});const target=path.join(output,canonical);fs.copyFileSync(source,target,fs.constants.COPYFILE_EXCL);assert.equal(fs.statSync(target).size,pin.bytes);assert.equal(hash(target),pin.sha256);assert.deepEqual(fs.readdirSync(output),[canonical]);
console.log('PASS exact verified single PC ZIP '+JSON.stringify({...pin,original:legacy,canonical,publication:false}));
