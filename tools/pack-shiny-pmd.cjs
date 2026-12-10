'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),a=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const PIN='4492902b5df3232a4be51b1f1bfef91a422e2361';
function png(url,digest,w,h){a(typeof url==='string'&&url.startsWith('data:image/png;base64,'));const b=Buffer.from(url.slice(22),'base64');a.equal(sha(b),digest);a(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.toString('ascii',12,16)==='IHDR');a.equal(b.readUInt32BE(16),w);a.equal(b.readUInt32BE(20),h);return b;}
function load(root,data,normalHash){
 const dir=path.join(root,'assets/shiny-pmd'),read=n=>fs.readFileSync(path.join(dir,n));
 const m=JSON.parse(read('manifest.json')),encoded=read('runtime.json.gz.b64'),raw=z.gunzipSync(Buffer.from(encoded.toString('ascii'),'base64')),rb=read('report.json'),cb=read('credits.json'),report=JSON.parse(rb),credits=JSON.parse(cb),payload=JSON.parse(raw);
 a.equal(m.schema,1);a.equal(m.species,151);a.equal(m.bytes,encoded.length);a.equal(m.payloadSha256,sha(encoded));a.equal(m.decodedSha256,sha(raw));a.equal(m.reportSha256,sha(rb));a.equal(m.creditsSha256,sha(cb));
 for(const o of [m,report,payload]){a.equal(o.schema,1);a.equal(o.normalDataSha256,normalHash);a.equal(o.source.repo,'PMDCollab/SpriteCollab');a.equal(o.source.commit,PIN);}
 a.equal(report.requested,151);a.equal(report.ready,151);a.deepEqual(report.pending,[]);a.equal(report.rows.length,151);
 // The build uses JSON data; tests also pass data from a separate VM realm.
 // Copy arrays into this realm, keeping all exact identity/content assertions.
 const species=Array.from(data.species).filter(s=>s.id>=1&&s.id<=151).sort((x,y)=>x.id-y.id);
 a.deepEqual(species.map(s=>s.id),Array.from({length:151},(_,i)=>i+1));a.deepEqual(Object.keys(payload.byBase).sort(),species.map(s=>s.key).sort());
 a(typeof credits['LICENSE.md']==='string'&&credits['LICENSE.md'].includes('Attribution-NonCommercial'));a.equal(Object.keys(credits).length,607);
 let actions=0,cells=0;const creditText=[];
 for(const base of species){
  const f=payload.byBase[base.key],n=data.pkmsvvSprites[base.id],row=report.rows.find(r=>r.id===base.id),dex=String(base.id).padStart(4,'0'),prefix='sprite/'+dex+'/0000/0001';
  a.equal(f.id,base.id);a.equal(f.key,base.key);a.equal(f.sourcePath,prefix);a(row.ready&&row.key===base.key&&row.shiny===prefix);a.deepEqual(row.errors,[]);a.deepEqual(Object.keys(f.animations).sort(),Object.keys(n).sort());a.deepEqual(Object.keys(row.actions).sort(),Object.keys(n).sort());
  png(f.portrait,f.portraitSha256,40,40);png(f.normalPortrait,f.normalPortraitSha256,40,40);
  a.equal(f.normalPortraitSha256,row.portraits.normal);a.equal(f.portraitSha256,row.portraits.shiny);
  for(const [kind,expectedSheet]of [['normalBody',sha(Buffer.from(n.Idle.src.slice(22),'base64'))],['shinyBody',f.animations.Idle.sha256]]){
   const b=f[kind];a.equal(b.sheetSha256,expectedSheet);a.equal(b.sha256,row.portraits[kind]);a(Array.isArray(b.bounds)&&b.bounds.length===4&&b.bounds.every(Number.isInteger));const [x,y,x2,y2]=b.bounds;
   a(x>=0&&y>=0&&x2<=n.Idle.w&&y2<=n.Idle.h&&x2>x&&y2>y);a.equal(b.w,x2-x);a.equal(b.h,y2-y);png(b.src,b.sha256,b.w,b.h);
  }a.deepEqual(f.normalBody.bounds,f.shinyBody.bounds);let changed=0;
  for(const [action,meta] of Object.entries(n)){
   const s=f.animations[action],r=row.actions[action];for(const k of ['w','h','n','r','ax','ay'])a.equal(s[k],meta[k],base.key+'/'+action+'/'+k);a.deepEqual(s.d,Array.from(meta.d),base.key+'/'+action+'/durations');a.equal(s.normalSha256,sha(Buffer.from(meta.src.slice(22),'base64')));png(s.src,s.sha256,s.w*s.n,s.h*s.r);a.equal(s.sha256,r.packedShinySha256);a.equal(s.sourceSha256,r.sourceShinySha256);a(/^[a-f0-9]{64}$/.test(s.sourceSha256));a.equal(r.cells,s.n*s.r);a.equal(r.normalSourceShapeMatches,r.nonblank);a(r.nonblank>0);changed+=r.changedFrames;cells+=r.cells;actions++;
  }a(changed>0,'Actual palette change '+base.key);
  const names=['normal-sprite','shiny-sprite','normal-portrait','shiny-portrait'];for(const k of names)a(typeof credits[dex+'/'+k+'.txt']==='string'&&credits[dex+'/'+k+'.txt'].trim());
  creditText.push('### #'+base.id+' '+base.key+'\n\nSource: https://github.com/PMDCollab/SpriteCollab/tree/'+PIN+'/'+prefix+'\n\n'+names.map(k=>k+':\n'+credits[dex+'/'+k+'.txt'].trim()).join('\n\n'));
 }
 return{payload,report:{species:151,actions,cells,decodedSha256:m.decodedSha256,normalDataSha256:normalHash,sourceCommit:PIN},creditText:'\n\n## Shiny PMD sprites — all 151 Kanto species\n\nOriginal SpriteCollab art; Normal and Shiny face portraits and complete Idle body thumbnails are source-backed. Frame alignment uses the exact current Normal layout. CC BY-NC 4.0 contributor art; no grant of Pokemon rights.\n\n'+creditText.join('\n\n')+'\n\n'+credits['credit_names.txt']+'\n\n'+credits['LICENSE.md']+'\n'};
}
module.exports={load};
