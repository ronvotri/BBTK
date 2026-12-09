'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const soundDesign=require('./pack-sound-design.cjs');
function load(root,{required=false}={}){
 const file=path.join(root,'assets/audio-runtime/pack.json');
 if(!fs.existsSync(file)){if(required)throw Error('Required checked audio pack absent');return null;}
 const plan=JSON.parse(fs.readFileSync(path.join(root,'assets/audio-runtime/pilot-selection.json'),'utf8')),p=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.equal(p.schema,1);assert.deepEqual(p.artifact,plan.artifact);
 assert.deepEqual(p.routes,plan.routes);assert.deepEqual(p.ambience,plan.ambience);
 assert.deepEqual(Object.keys(p.assets).sort(),plan.entries.map(e=>e.id).sort());
 assert.deepEqual(Object.keys(p.provenance).sort(),Object.keys(plan.sources).sort());
 for(const [id,source]of Object.entries(p.provenance)){
  assert.equal(source.license,'CC0-1.0');assert.equal(source.sourceSha256,plan.sources[id]);assert(source.author&&source.page.startsWith('https://opengameart.org/')&&source.download.startsWith('https://opengameart.org/'));
 }
 let total=0;
 for(const e of plan.entries){
  const a=p.assets[e.id];for(const k of ['id','source','original','bus'])assert.equal(a[k],e[k]);
  assert(['ui','combat','creature','ambience'].includes(a.bus));assert.equal(a.codec,'vorbis');
  assert([1,2].includes(a.channels)&&Number.isInteger(a.rate)&&a.rate>0&&a.rate<=96000&&a.duration>0&&a.duration<=(a.bus==='ambience'?25:3));
  assert(Number.isInteger(a.bytes)&&a.bytes>0&&a.bytes<=1_000_000&&/^[a-f0-9]{64}$/.test(a.stagedSha256));
  const b=Buffer.from(a.base64,'base64');assert.equal(b.toString('base64'),a.base64);assert.equal(b.length,a.bytes);assert.equal(b.subarray(0,4).toString(),'OggS');assert.equal(hash(b),a.sha256);
  if(a.bus!=='ambience')assert.equal(a.sha256,a.stagedSha256);
  total+=b.length;
 }
 assert(total<=1_500_000);
 // Keep the verified historical CC0 source pack intact. Retire generic
 // creature noises from runtime; if no authorized local cry pack, stay silent.
 const stepIds=new Set(p.routes.step),routes={...p.routes},retired=new Set();for(const [key,ids]of Object.entries(routes))if(key.startsWith('cast.')||['hit','knockout','summon'].includes(key)){for(const id of ids)retired.add(id);delete routes[key];}
 const runtime={assets:Object.fromEntries(Object.entries(p.assets).filter(([id,a])=>a.bus!=='creature'&&!retired.has(id)).map(([id,a])=>[id,{bus:a.bus,base64:a.base64,...(stepIds.has(id)?{gain:.4}:{})}])),routes,ambience:p.ambience,cryByDex:{}};
 const design=soundDesign.load();Object.assign(runtime.assets,design.assets);Object.assign(runtime.routes,design.routes);runtime.designCount=design.records.length;
 const credits='\n## Audio pilot (CC0-1.0; no external music)\n'+Object.entries(p.provenance).map(([id,s])=>'- '+s.author+' — '+id+' — '+s.page+' — '+s.license).join('\n')+'\nSelection and per-file provenance: assets/audio-runtime/pack.json in source repository. Ambient excerpts edited for looping; listening review pending.\n';
 return {runtime,credits:credits+design.credits,total:total+design.total,count:Object.keys(runtime.assets).length,sourceCount:plan.entries.length,sha256:hash(fs.readFileSync(file))};
}
module.exports={load};
if(require.main===module){const p=load(path.resolve(__dirname,'..'),{required:true});console.log('PASS verified audio runtime pack '+JSON.stringify({count:p.count,bytes:p.total,sha256:p.sha256}));}
