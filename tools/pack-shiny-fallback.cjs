'use strict';
/* Read prepared local assets only. No network requests. */
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const DECODED='bb07cca818a0f71a7c3592da4f350ada1a8162eb2945cbcdf01526d3fd6e6073',PIN='4492902b5df3232a4be51b1f1bfef91a422e2361',AUDIT='45cefceb52ee0bedfcaba831ca4c69055c70f22f110c657007baf4e0e2d54678',ACTIONS=['Idle','Walk','Attack','Hurt'];
function png(url,expected,w,h){
 assert(typeof url==='string'&&url.startsWith('data:image/png;base64,'));
 const b=Buffer.from(url.slice(22),'base64');assert.equal(sha(b),expected,'source PNG hash');
 assert(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.toString('ascii',12,16)==='IHDR','PNG header');
 assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);
}
function load(root,plan){
 const dir=path.join(root,'assets/shiny-fallback'),manifestPath=path.join(dir,'manifest.json');
 if(!fs.existsSync(manifestPath))throw Error('Missing verified Shiny asset bundle. Extract BBTK-Shiny-fallback-runtime.zip at repository root, or run tools/prepare-shiny-assets.py from the pinned source checkout. See docs/SHINY-OWNER-040.md.');
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 assert.equal(manifest.schema,1);assert.equal(manifest.source.repo,'PMDCollab/SpriteCollab');assert.equal(manifest.source.commit,PIN);assert.equal(manifest.payload.file,'runtime.json.gz.b64');assert.equal(manifest.sourceAuditSha256,AUDIT);
 assert.equal(manifest.species,49);assert.equal(manifest.animations,196);assert.equal(manifest.frameCells,8904);assert.equal(manifest.directions,8);assert.equal(manifest.overlappingWhiteAnchors,48);
 const encoded=fs.readFileSync(path.join(dir,manifest.payload.file));assert.equal(sha(encoded),manifest.payload.sha256);assert.equal(encoded.length,manifest.payload.bytes);
 const raw=z.gunzipSync(Buffer.from(encoded.toString('ascii'),'base64'));assert.equal(sha(raw),DECODED,'pinned decoded art payload');assert.equal(manifest.payload.decodedSha256,DECODED);
 const payload=JSON.parse(raw);assert.equal(payload.schema,1);assert.equal(payload.source.repo,'PMDCollab/SpriteCollab');assert.equal(payload.source.commit,PIN);assert.equal(payload.sourceAuditSha256,AUDIT);
 assert.deepEqual(Object.keys(payload.byBase).sort(),plan.fallbackQueue.map(r=>r.key).sort());
 const checkedCredits=new Map();
 function credit(name,expected){
  assert(/^(?:LICENSE\.md|README\.md|credit_names\.txt|\d{4}\/(?:sprite-credits\.txt|portrait-credits\.txt|AnimData\.xml))$/.test(name),'credit path');
  const bytes=fs.readFileSync(path.join(dir,'credits',name));assert.equal(sha(bytes),expected,'credit hash '+name);assert(bytes.length&&bytes.toString('utf8').trim());checkedCredits.set(name,bytes);return bytes;
 }
 for(const [name,hash] of Object.entries(manifest.credits))credit(name,hash);
 assert.equal(checkedCredits.size,150);for(const n of ['LICENSE.md','README.md','credit_names.txt'])assert(checkedCredits.has(n));
 assert(checkedCredits.get('LICENSE.md').toString('utf8').includes('Attribution-NonCommercial'));
 let cells=0;const credits=[];
 for(const r of plan.fallbackQueue){
  const s=payload.byBase[r.key],prefix=String(r.id).padStart(4,'0')+'/';assert.equal(s.id,r.id);assert.equal(s.key,r.key);assert.equal(s.sourcePath,'sprite/'+prefix+'0000/0001');
  png(s.portrait,s.portraitSha256,40,40);
  const sc=credit(prefix+'sprite-credits.txt',s.spriteCreditSha256),pc=credit(prefix+'portrait-credits.txt',s.portraitCreditSha256);credit(prefix+'AnimData.xml',s.animDataSha256);
  assert.deepEqual(Object.keys(s.animations).sort(),ACTIONS.slice().sort());
  for(const action of ACTIONS){
   const m=s.animations[action];assert([m.w,m.h,m.n,m.r].every(v=>Number.isSafeInteger(v)&&v>0));assert.equal(m.r,8);assert.equal(m.d.length,m.n);assert(m.d.every(v=>Number.isInteger(v)&&v>0));assert(m.w*m.n*m.h*m.r<=4194304,'sheet pixel budget');png(m.src,m.sha256,m.w*m.n,m.h*m.r);
   assert.equal(m.anchors.length,8);assert.equal(m.bounds.length,8);
   for(let row=0;row<8;row++){assert.equal(m.anchors[row].length,m.n);assert.equal(m.bounds[row].length,m.n);for(let col=0;col<m.n;col++){
    const p=m.anchors[row][col],b=m.bounds[row][col];assert(p.length===2&&p.every(Number.isInteger)&&p[0]>=0&&p[0]<m.w&&p[1]>=0&&p[1]<m.h);
    assert(b.length===4&&b.every(Number.isInteger)&&b[0]>=0&&b[1]>=0&&b[2]<=m.w&&b[3]<=m.h&&b[2]>b[0]&&b[3]>b[1]);cells++;
   }}
  }
  credits.push('### #'+r.id+' '+r.key+' — Shiny sprite and portrait\n\nSource: https://github.com/PMDCollab/SpriteCollab/tree/'+PIN+'/'+s.sourcePath+'\n\nSprite credits (original records):\n\n'+sc.toString('utf8').trim()+'\n\nPortrait credits (original records):\n\n'+pc.toString('utf8').trim());
 }
 assert.equal(cells,8904);
 const creditText='\n\n## Shiny fallback sprites — SpriteCollab (49 species)\n\nSource pinned at '+PIN+'. Original PNGs are unchanged; the game uses their frame offsets and durations. Contributor material is CC BY-NC 4.0; this does not grant Pokémon IP rights. Noncommercial fan use only.\n\n'+credits.join('\n\n')+'\n\n### Upstream contributor name registry\n\n'+checkedCredits.get('credit_names.txt').toString('utf8')+'\n\n### Upstream license (verbatim)\n\n'+checkedCredits.get('LICENSE.md').toString('utf8')+'\n';
 return {payload,creditText,report:{species:49,animations:196,frameCells:cells,decodedSha256:DECODED,sourceCommit:PIN}};
}
module.exports={load,DECODED};
