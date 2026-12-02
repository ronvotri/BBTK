/* Reference-only graphics audit; does not execute GLSL or load the archive into production. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'assets/original-library');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
function unpack(meta){
 const encoded=fs.readFileSync(path.join(dir,meta.file));
 assert.equal(sha(encoded),meta.sha256);
 const raw=zlib.gunzipSync(Buffer.from(encoded.toString('ascii'),'base64'));
 assert.equal(sha(raw),meta.decodedSha256);
 return JSON.parse(raw);
}
const things=unpack(manifest.things),sources=unpack(manifest.sources);
assert.deepEqual(things.categories.map(c=>Object.keys(c).length),manifest.things.categoryCounts);
// The 8.54 exporter preserves raw attribute 22 as four bytes. Enumerate it
// separately: decoding two little-endian words does not prove client light
// intensity/color semantics or map placement. No automatic runtime binding.
const labels=['items','outfits','magicEffects','distanceProjectiles'];
const raw22={},rows=[];
for(const [index,category] of things.categories.entries()){
 const counts={},pairs=new Map();
 let with22=0,nonzeroFirstWord=0;
 for(const [id,t] of Object.entries(category)){
  for(const tag of Object.keys(t.attrs||{}))counts[tag]=(counts[tag]||0)+1;
  if(!Object.hasOwn(t.attrs||{},'22'))continue;
  const data=Buffer.from(t.attrs['22'],'base64');
  assert.equal(data.length,4,labels[index]+':'+id+' raw tag 22');
  const firstWord=data.readUInt16LE(0),secondWord=data.readUInt16LE(2);
  with22++;if(firstWord!==0)nonzeroFirstWord++;
  const key=firstWord+':'+secondWord;pairs.set(key,(pairs.get(key)||0)+1);
  rows.push({category:labels[index],clientId:Number(id),firstWord,secondWord});
 }
 raw22[labels[index]]={total:Object.keys(category).length,with22,nonzeroFirstWord,distinctPairs:pairs.size,attributeCounts:counts,pairs:[...pairs].map(([pair,count])=>({pair,count}))};
}
const shaderFiles=[],textures=[],lightReferences=[],lightContext=[];
for(const [name,entry] of Object.entries(sources.files).sort(([a],[b])=>a.localeCompare(b))){
 const raw=Buffer.from(entry.rawBase64,'base64');
 assert.equal(sha(raw),entry.sha256,name);
 if(/^OTClient\/data\/shaders\/[^/]+\.frag$/i.test(name)){
  const source=raw.toString('utf8');
  const uniforms=[...new Set([...source.matchAll(/\buniform\s+(?:(?:lowp|mediump|highp)\s+)?\w+\s+(\w+)/g)].map(m=>m[1]))];
  shaderFiles.push({path:name,bytes:raw.length,sha256:entry.sha256,uniforms});
 }else if(/^OTClient\/data\/images\/shaders\/[^/]+\.png$/i.test(name)){
  assert.equal(raw.subarray(0,8).toString('hex'),'89504e470d0a1a0a',name);
  textures.push({path:name,width:raw.readUInt32BE(16),height:raw.readUInt32BE(20),sha256:entry.sha256});
 }else if(/\.lua$/i.test(name)){
  const lines=raw.toString('utf8').split(/\r?\n/);
  const matches=[];
  for(const [i,line] of lines.entries()){
   const calls=[...line.matchAll(/\b(?:doSetCreatureLight|doSetItemLight|doSetWorldLight|getWorldLight|getWorldTime|setWorldLight|setCreatureLight|setItemLight|setShader|doSetShader|doCreatureSetShader)\b/g)].map(m=>m[0]);
   if(calls.length){
     matches.push({line:i+1,calls:[...new Set(calls)]});
     lightContext.push({path:name,line:i+1,context:lines.slice(Math.max(0,i-4),i+5).join('\n')});
    }
  }
  if(matches.length)lightReferences.push({path:name,matches});
 }
}
const flashEvidence=lightContext.filter(x=>/\/order\.lua$/i.test(x.path)&&/doSetCreatureLight\s*\(\s*poke\s*,\s*8\s*,\s*215\s*,\s*-1\s*\)/.test(x.context));
assert(flashEvidence.length,'original Flash literal missing');
console.log('GRAPHICS LIGHT CONTEXT '+JSON.stringify(lightContext.slice(0,32)));
const report={schema:1,lightContext,flashEvidence,scope:'Original reference archive inventory only; raw DAT tag 22 candidates, not verified light semantics or runtime restoration.',archiveSha256:{things:manifest.things.sha256,sources:manifest.sources.sha256},raw22,rows,shaderFiles,textures,lightReferences,remaining:['Confirm DAT 8.54 light attribute semantics against the matching client implementation.','Recover original ambient/world clock and shader registration/binding evidence; the archive does not include a full client engine.','Resolve actual map/actor/effect placement and lifetime before binding lights.','Implement and test a bounded renderer; separately verify physical mobile devices.'],runtimeChanged:false};
const resultDir=path.join(root,'test-results');fs.mkdirSync(resultDir,{recursive:true});
fs.writeFileSync(path.join(resultDir,'graphics-source-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log('GRAPHICS SOURCE INVENTORY '+JSON.stringify({raw22:Object.fromEntries(Object.entries(raw22).map(([k,v])=>[k,{total:v.total,with22:v.with22,nonzeroFirstWord:v.nonzeroFirstWord,distinctPairs:v.distinctPairs}])),shaderFiles:shaderFiles.map(s=>s.path),textures:textures.map(t=>t.path),lightReferenceFiles:lightReferences.map(s=>s.path),runtimeChanged:false}));
