'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),{pack,modules}=require('../tools/pack-lan-preview.cjs');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'bbtk-lan-pack-'));
try{
 fs.mkdirSync(path.join(root,'src'));fs.mkdirSync(path.join(root,'dist'));fs.mkdirSync(path.join(root,'dist/assets'));
 for(const n of modules)fs.writeFileSync(path.join(root,n),'// '+n+'\n');
 for(const n of ['index.html','sw.js','data.one.js','content.one.js','world.one.js','assets/tile.png'])fs.writeFileSync(path.join(root,'dist',n),n);
 const one=pack(root),two=pack(root);assert.deepEqual(one,two);
 assert.deepEqual(one.identity.modules.map(r=>r.name),modules);assert.equal(one.identity.payload.length,6);
 for(const r of one.identity.payload)assert.equal(r.sha256,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'dist',r.name))).digest('hex'));
 fs.writeFileSync(path.join(root,'dist/data.one.js'),'changed data');const changed=pack(root);assert.notDeepEqual(changed.identity,one.identity);assert.notEqual(changed.sha256,one.sha256);
 fs.writeFileSync(path.join(root,'dist/data.one.js'),'data.one.js');assert.deepEqual(pack(root),one);
 fs.appendFileSync(path.join(root,modules.at(-1)),'// changed');assert.notEqual(pack(root).identity.modules.at(-1).sha256,one.identity.modules.at(-1).sha256);
 fs.unlinkSync(path.join(root,'dist/world.one.js'));assert.throws(()=>pack(root),/Complete built game/);
 console.log('PASS internal LAN preview manifest deterministic exact bytes, payload/module changes and missing assets');
}finally{fs.rmSync(root,{recursive:true,force:true});}
