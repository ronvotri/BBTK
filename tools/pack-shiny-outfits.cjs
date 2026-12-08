/* Deterministic extraction of actual Shiny outfit sheets from the archived
 * original DAT/SPR library. No Python/Pillow dependency in native builds.
 * Unnamed or ambiguous look IDs are NOT guessed or recolored. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const norm=v=>String(v||'').toLowerCase().replace(/♀/g,'f').replace(/♂/g,'m').replace(/[^a-z0-9]/g,'');
function aliases(s){
 const set=new Set([norm(s.key),norm(s.name)]);
 if(s.id===29)for(const k of ['nidoranf','nidoranfe','nidoranfemale'])set.add(k);
 if(s.id===32)for(const k of ['nidoranm','nidoranma','nidoranmale'])set.add(k);
 return set;
}
function attrs(s){return Object.fromEntries([...String(s||'').matchAll(/([a-zA-Z][\w]*)\s*=\s*(["'])(.*?)\2/g)].map(m=>[m[1].toLowerCase(),m[3]]));}
const sig=Buffer.from([137,80,78,71,13,10,26,10]);
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
function decodeRGBA(bytes){
 assert(bytes.subarray(0,8).equals(sig),'PNG signature');
 let width,height,depth,color,interlace,compression,filter,parts=[];
 for(let at=8;at+12<=bytes.length;){
  const n=bytes.readUInt32BE(at),kind=bytes.toString('ascii',at+4,at+8),d=bytes.subarray(at+8,at+8+n);assert.equal(d.length,n,'PNG chunk bounds');
  if(kind==='IHDR'){width=d.readUInt32BE(0);height=d.readUInt32BE(4);depth=d[8];color=d[9];compression=d[10];filter=d[11];interlace=d[12];}
  else if(kind==='IDAT')parts.push(d);else if(kind==='IEND')break;
  at+=n+12;
 }
 assert(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width*height<=4194304,'PNG dimensions');
 assert(depth===8&&color===6&&compression===0&&filter===0&&interlace===0,'Archive PNG must be RGBA8 noninterlaced');
 const stride=width*4,raw=zlib.inflateSync(Buffer.concat(parts)),pixels=Buffer.alloc(stride*height);
 assert.equal(raw.length,(stride+1)*height,'PNG raw scanlines');
 for(let y=0;y<height;y++){
  const type=raw[y*(stride+1)];assert(type<=4,'PNG filter');
  for(let x=0;x<stride;x++){
   const at=y*stride+x,left=x>=4?pixels[at-4]:0,up=y?pixels[at-stride]:0,ul=y&&x>=4?pixels[at-stride-4]:0;
   pixels[at]=(raw[y*(stride+1)+x+1]+(type===1?left:type===2?up:type===3?Math.floor((left+up)/2):type===4?paeth(left,up,ul):0))&255;
  }
 }
 return {width,height,pixels};
}
const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let n=0;n<8;n++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc(b){let n=0xffffffff;for(const v of b)n=crcTable[(n^v)&255]^(n>>>8);return (n^0xffffffff)>>>0;}
function chunk(kind,data){const b=Buffer.alloc(data.length+12);b.writeUInt32BE(data.length);b.write(kind,4,'ascii');data.copy(b,8);b.writeUInt32BE(crc(b.subarray(4,-4)),b.length-4);return b;}
function encodeRGBA(width,height,pixels){
 const head=Buffer.alloc(13);head.writeUInt32BE(width);head.writeUInt32BE(height,4);head[8]=8;head[9]=6;
 const stride=width*4,raw=Buffer.alloc((stride+1)*height);
 for(let y=0;y<height;y++)pixels.copy(raw,y*(stride+1)+1,y*stride,(y+1)*stride);
 return Buffer.concat([sig,chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
function opaque(pixels){for(let i=3;i<pixels.length;i+=4)if(pixels[i])return true;return false;}
function collect(content,species){
 const nameMap=new Map(),hits=new Map();
 for(const s of species)for(const alias of aliases(s)){if(nameMap.has(alias)&&nameMap.get(alias)!==s.key)nameMap.set(alias,null);else nameMap.set(alias,s.key);}
 function add(name,id,evidence,sourceFolder=false){
  const n=norm(name),key=nameMap.get(n.startsWith('shiny')?n.slice(5):sourceFolder?n:'');
  id=Number(id);if(!key||!Number.isInteger(id)||id<=0)return;
  // A folder called shiny also stores named special/quest forms in the source.
  // The bare Onix.xml points to Crystal Onix; do not infer a Shiny from its path.
  const nativeName=norm(content.outfitNames?.[id]);
  if(sourceFolder&&!n.startsWith('shiny')&&nativeName&&!nativeName.startsWith('shiny'))return;
  const choices=hits.get(key)||new Map(),row=choices.get(id)||{id,evidence:[]};
  if(!row.evidence.includes(evidence))row.evidence.push(evidence);choices.set(id,row);hits.set(key,choices);
 }
 for(const [id,name]of Object.entries(content.outfitNames||{}))add(name,id,'lib/poke name.lua:'+id);
 for(const [key,form]of Object.entries(content.forms||{}))add(form.name||key,form.look,'form:'+form.source);
 for(const [key,def]of Object.entries(content.monsterDefinitions||{})){add(key,def.look?.type,'registry:'+def.source);add(def.name,def.look?.type,'registered XML:'+def.source);}
 for(const [file,raw]of Object.entries(content.monsterArchive||{})){
  const monster=attrs(raw.match(/<monster\b([^>]*?)>/i)?.[1]),look=attrs(raw.match(/<look\b([^>]*?)\/?>/i)?.[1]),base=file.split('/').at(-1).replace(/\.xml$/i,'');
  if(!monster.name||!look.type)continue;
  // Exact explicit shiny XML name or exact filename in the Shiny folder.
  // A level template or arbitrary custom outfit cannot become a Shiny by ID.
  add(monster.name,look.type,file);
  if(norm(base).startsWith('shiny')||file.split('/').slice(0,-1).some(p=>norm(p)==='shiny'))add(base,look.type,file+':filename',true);
 }
 return hits;
}
function chooseLook(valid,content,species){
 if(valid.length===1)return {row:valid[0],method:'unique-exact-name'};
 const baseAliases=aliases(species),shinyAliases=new Set([...baseAliases].map(a=>'shiny'+a));
 const canonical=Object.entries(content.monsterDefinitions||{}).filter(([key,def])=>shinyAliases.has(norm(key))&&shinyAliases.has(norm(def.name)));
 const canonicalIds=new Set(canonical.map(([,def])=>Number(def.look?.type)));
 const registered=valid.filter(row=>canonicalIds.has(row.id));
 if(canonicalIds.size)return registered.length===1&&canonicalIds.size===1?{row:registered[0],method:'canonical-registered-XML'}:null;
 // The original monster registry does not register these Shiny species, but
 // the exact non-NPC species XML and imported Shiny form table agree on a
 // combat outfit. Distinguish these from duplicate named action/mount looks.
 const direct=Object.entries(content.monsterArchive||{}).filter(([file])=>{
  const m=file.match(/^monster\/pokemon\/shiny\/([^/]+)\.xml$/i);
  return m&&baseAliases.has(norm(m[1]));
 }).map(([file,raw])=>{
  const monster=attrs(raw.match(/<monster\b([^>]*?)>/i)?.[1]),look=attrs(raw.match(/<look\b([^>]*?)\/?>/i)?.[1]);
  return {file,name:norm(monster.name),id:Number(look.type)};
 });
 if(direct.length){
  const ids=new Set(direct.map(x=>x.id));
  if(ids.size!==1||direct.some(x=>!Number.isInteger(x.id)||x.id<=0||!(baseAliases.has(x.name)||shinyAliases.has(x.name))))return null;
  const id=direct[0].id,forms=Object.entries(content.forms||{}).filter(([key,form])=>shinyAliases.has(norm(key))&&shinyAliases.has(norm(form.name)));
  const agreeing=forms.some(([,form])=>Number(form.look)===id&&direct.some(x=>String(form.source).toLowerCase()===x.file.toLowerCase()));
  if(!agreeing||forms.some(([,form])=>Number(form.look)!==id)||!shinyAliases.has(norm(content.outfitNames?.[id])))return null;
  const selected=valid.find(row=>row.id===id);
  return selected?{row:selected,method:'canonical-archived-XML'}:null;
 }
 const known=valid.filter(row=>content.outfits?.[row.id]&&row.evidence.some(e=>e.startsWith('lib/poke name.lua:')));
 return known.length===1?{row:known[0],method:'unique-existing-named-look'}:null;
}
function originalOutfitArt(root){
 const dir=path.join(root,'assets/original-library'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 const enc=fs.readFileSync(path.join(dir,manifest.things.file));assert.equal(sha(enc),manifest.things.sha256,'DAT archive');
 const raw=zlib.gunzipSync(Buffer.from(enc.toString('ascii'),'base64'));assert.equal(sha(raw),manifest.things.decodedSha256);
 const things=JSON.parse(raw).categories[1],atlasCache=new Map();
 function atlas(id){
  const meta=manifest.atlases.find(a=>id>=a.first&&id<=a.last);assert(meta,'Unknown SPR slot '+id);
  if(atlasCache.has(meta.first)){const x=atlasCache.get(meta.first);atlasCache.delete(meta.first);atlasCache.set(meta.first,x);return x;}
  const png=fs.readFileSync(path.join(dir,meta.file));assert.equal(sha(png),meta.sha256,'SPR atlas '+meta.file);
  const decoded=decodeRGBA(png);assert.deepEqual([decoded.width,decoded.height],meta.size);assert.equal(sha(decoded.pixels),meta.rgbaSha256,'SPR RGBA '+meta.file);
  const value={...decoded,first:meta.first};atlasCache.set(meta.first,value);
  if(atlasCache.size>8)atlasCache.delete(atlasCache.keys().next().value);return value;
 }
 function render(look,t){
  const w=t.w*32,h=t.h*32,n=t.frames,width=w*n,height=h*4,pixels=Buffer.alloc(width*height*4);
  for(let direction=0;direction<4;direction++)for(let frame=0;frame<n;frame++)for(let sy=0;sy<t.h;sy++)for(let sx=0;sx<t.w;sx++){
   const ix=(((((frame*t.pz)*t.py)*t.px+direction%t.px)*t.layers)*t.h+sy)*t.w+sx,id=t.sprites[ix];
   assert(Number.isInteger(id)&&id>=0&&id<=manifest.spriteCount,'DAT SPR index '+look);if(!id)continue;
   const a=atlas(id),cell=id-a.first,sourceX=cell%32*32,sourceY=Math.floor(cell/32)*32,dx=frame*w+(t.w-sx-1)*32,dy=direction*h+(t.h-sy-1)*32;
   for(let y=0;y<32;y++){const offset=((sourceY+y)*a.width+sourceX)*4;a.pixels.copy(pixels,((dy+y)*width+dx)*4,offset,offset+128);}
  }
  if(!opaque(pixels))return null;
  const png=encodeRGBA(width,height,pixels);
  return {w,h,n,src:'data:image/png;base64,'+png.toString('base64'),pixelSha256:sha(pixels)};
 }
 return {manifest,things,render};
}
// This is a literal spell pose, not a Shiny or ordinary species identity.
function installSourcePoses(root,content,art=originalOutfitArt(root)){
 const {manifest,things,render}=art,rows=[];
 for(const look of [1019]){
  const t=things[look];assert(t&&[t.w,t.h,t.frames,t.px,t.py,t.pz,t.layers].every(n=>Number.isInteger(n)&&n>0)&&t.w*t.h*t.frames*4096<=4194304&&t.sprites?.some(Boolean),'Missing archived source pose '+look);
  const pose=render(look,t);assert(pose,'Transparent archived source pose '+look);
  const {pixelSha256,...sheet}=pose;
  const old=content.outfits[look];
  if(old){const d=decodeRGBA(Buffer.from(old.src.split(',')[1],'base64'));assert(d.width===sheet.w*sheet.n&&d.height===sheet.h*4&&sha(d.pixels)===pixelSha256,'Existing pose art mismatch '+look);}
  content.outfits[look]=sheet;
  rows.push({look,source:'spells/scripts/Passive/substitute.lua',datSha256:manifest.things.sha256,frames:sheet.n,width:sheet.w,height:sheet.h,pixelSha256});
 }
 return rows;
}
function pack(root,species,content,options={}){
 const art=originalOutfitArt(root),{manifest,things,render}=art,hits=collect(content,species);
 const sourcePoses=options.sourcePoses?installSourcePoses(root,content,art):[];
 const report={schema:1,scope:'Exact Shiny name/XML look evidence and original DAT/SPR pixels. No inferred ID adjacency.',covered:[],missing:[],conflicts:[],sourceDat:manifest.things.sha256,byBase:{}};
 for(const s of species){
  const candidates=[...(hits.get(s.key)?.values()||[])],baseLook=Number(content.monsterDefinitions?.[s.key]?.look?.type||String(s.outfit?.[0]||'').match(/^1:(\d+):/)?.[1]),baseThing=things[baseLook];
  const valid=candidates.filter(row=>{
   const t=things[row.id];return row.id!==baseLook&&t&&[t.w,t.h,t.frames,t.px,t.py,t.pz,t.layers].every(n=>Number.isInteger(n)&&n>0)&&t.w*t.h*t.frames*4096<=4194304&&t.sprites?.some(Boolean)&&(!baseThing||JSON.stringify(baseThing.sprites)!==JSON.stringify(t.sprites));
  });
  // If a unique exact mapping is already shipped, retain it. Conflicting
  // newly discovered candidates stay unresolved unless the name data agrees.
  const selection=chooseLook(valid,content,s),chosen=selection?.row;
  if(!chosen){
   const row={key:s.key,id:s.id,name:s.name,reason:valid.length?'ambiguous look evidence':candidates.length?'no usable distinct DAT outfit':'no exact Shiny name/XML mapping',candidates};
   report.missing.push(row);if(valid.length>1)report.conflicts.push(row);continue;
  }
  const t=things[chosen.id],old=content.outfits?.[chosen.id];let art=old,pixelSha256;
  if(old?.src?.startsWith('data:image/png;base64,')){
   const d=decodeRGBA(Buffer.from(old.src.split(',')[1],'base64'));
   if(d.width===t.w*32*t.frames&&d.height===t.h*32*4&&opaque(d.pixels))pixelSha256=sha(d.pixels);else art=null;
  }else art=null;
  if(!art){const restored=render(chosen.id,t);if(!restored){report.missing.push({key:s.key,id:s.id,name:s.name,reason:'transparent original SPR frames',candidates});continue;}pixelSha256=restored.pixelSha256;art={w:restored.w,h:restored.h,n:restored.n,src:restored.src};content.outfits[chosen.id]=art;}
  const row={key:s.key,id:s.id,look:chosen.id,source:chosen.evidence,method:selection.method,restored:!old||old!==art,frames:art.n,pixelSha256};
  report.covered.push(row);report.byBase[s.key]=chosen.id;
 }
 report.complete=report.missing.length===0;
 if(options.sourcePoses)report.sourcePoses=sourcePoses;
 content.shinyLookEvidence={schema:1,byBase:report.byBase};
 // The owner accepted visually reviewed alternate palettes as this project's
 // Shiny variants. Keep them distinct from original exact named identities.
 // The standalone research audit still calls pack without these options.
 if(options.nativeAlternates){
  const plan=options.nativeAlternates;assert.equal(plan.nativeSource.datSha256,manifest.things.sha256);assert.equal(plan.nativeSource.verifiedNamed,report.covered.length);
  const byBase={},rows=[],used=new Set(Object.values(report.byBase)),baseLooks=new Set(species.map(s=>Number(content.monsterDefinitions?.[s.key]?.look?.type||String(s.outfit?.[0]||'').match(/^1:(\d+):/)?.[1])).filter(Boolean));
  for(const r of plan.nativeCandidates){
   assert(report.missing.some(m=>m.key===r.key)&&!Object.hasOwn(byBase,r.key),'alternate must be unresolved '+r.key);
   assert(!used.has(r.look)&&!baseLooks.has(r.look)&&r.look!==r.baseLook,'alternate look collision '+r.key);
   const base=species.find(s=>s.key===r.key),baseLook=Number(content.monsterDefinitions?.[r.key]?.look?.type||String(base.outfit?.[0]||'').match(/^1:(\d+):/)?.[1]);
   assert.equal(baseLook,r.baseLook,'reviewed ordinary look '+r.key);
   assert(!content.outfitNames?.[r.look]&&!Object.values(content.forms||{}).some(f=>Number(f.look)===r.look)&&!Object.values(content.monsterDefinitions||{}).some(d=>Number(d.look?.type)===r.look),'alternate must not replace a named form '+r.key);
   const t=things[r.look],ordinary=things[baseLook];assert(t&&ordinary&&t.px>=4&&t.frames===ordinary.frames&&r.frameComparisons===t.frames*4,'complete four-direction animation '+r.key);
   const art=render(r.look,t);assert(art&&art.pixelSha256===r.pixelSha256,'owner-reviewed original pixels '+r.key);
   // Reconstruct from DAT/SPR, never from a normal recolor or other pose.
   content.outfits[r.look]={w:art.w,h:art.h,n:art.n,src:art.src};byBase[r.key]=r.look;used.add(r.look);
   rows.push({key:r.key,look:r.look,baseLook,frames:art.n,pixelSha256:art.pixelSha256,method:'owner-selected-archive-alternate',exactSilhouettes:r.exactSilhouettes,frameComparisons:r.frameComparisons});
  }
  assert.equal(rows.length,44);assert.equal(rows.filter(r=>r.exactSilhouettes===r.frameComparisons).length,37);
  const fallbackKeys=new Set(plan.fallbackQueue.map(r=>r.key));assert.equal(fallbackKeys.size,49);assert(report.missing.every(r=>Object.hasOwn(byBase,r.key)!==fallbackKeys.has(r.key)),'partition unresolved species');
  content.shinyAlternateEvidence={schema:1,scope:'Project-selected archived color variants, not original named Shiny identities',byBase,rows};
 }
 return report;
}

/* Reference-only second pass over the full archived Lua library. Literal
 * mentions are research leads, never accepted Shiny combat outfit mappings.
 * A pose, mount, surf, NPC or effect reference is not an identity mapping. */
function auditUnresolvedSources(root,species,content,report){
 const dir=path.join(root,'assets/original-library'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 const meta=manifest.sources,encoded=fs.readFileSync(path.join(dir,meta.file));
 assert.equal(sha(encoded),meta.sha256,'original source archive');
 const raw=zlib.gunzipSync(Buffer.from(encoded.toString('ascii'),'base64'));assert.equal(sha(raw),meta.decodedSha256);
 return auditSourceReferences(JSON.parse(raw).files,species,content,report);
}
function auditSourceReferences(files,species,content,report){
 const byKey=new Map(species.map(s=>[s.key,s])),unresolved=new Map(),names=new Map();
 for(const miss of report.missing){
  const s=byKey.get(miss.key);if(!s)continue;
  const row={key:s.key,id:s.id,name:s.name,reason:miss.reason,existingCandidates:miss.candidates||[],references:[],referenceCount:0,distinctFiles:[],literalLookIds:[]};
  unresolved.set(s.key,row);
  for(const alias of aliases(s)){
   const n='shiny'+alias,old=names.get(n);
   names.set(n,names.has(n)&&old!==s.key?null:s.key);
  }
 }
 let scannedLua=0;
 for(const [file,entry] of Object.entries(files)){
  if(!/\.lua$/i.test(file))continue;
  const raw=Buffer.from(entry.rawBase64,'base64');assert.equal(sha(raw),entry.sha256,file);scannedLua++;
  const lines=raw.toString('latin1').split(/\r?\n/);
  for(let i=0;i<lines.length;i++){
   const line=lines[i];if(!/shiny/i.test(line))continue;
   const matches=[...line.matchAll(/(['"])([^'"\r\n]{1,100})\1/g)];
   for(const m of matches){
    const key=names.get(norm(m[2])),row=unresolved.get(key);if(!row)continue;
    // Numeric keys are identity leads only in the original name lookup file.
    const isNameTable=/(?:^|\/)poke name\.lua$/i.test(file);
    const before=line.slice(0,m.index),after=line.slice(m.index+m[0].length);
    const reverse=isNameTable?before.match(/\[\s*(\d+)\s*\]\s*=\s*$/):null;
    const named=after.match(/^\s*\]\s*=\s*\{\s*(?:lookType|looktype|look)\s*=\s*(\d+)\b/);
    const direct=after.match(/^\s*\]\s*=\s*(\d+)\s*[,;}]/);
    const id=Number((reverse||named||(isNameTable?direct:null))?.[1]||0);
    const kind=id&&isNameTable?'name-table-look-lead':id?'explicit-look-field-lead':'name-reference';
    row.referenceCount++;
    if(!row.distinctFiles.includes(file))row.distinctFiles.push(file);
    if(id&&!row.literalLookIds.some(x=>x.id===id&&x.file===file&&x.line===i+1))row.literalLookIds.push({id,file,line:i+1,kind,importedName:content.outfitNames?.[id]||null});
    if(row.references.length<40)row.references.push({file,line:i+1,kind,lookId:id||null,sourceSha256:entry.sha256});
   }
  }
 }
 const rows=[...unresolved.values()].sort((a,b)=>a.id-b.id);
 return {schema:1,scope:'Unresolved Shiny literal source references; not combat identity or pixel verification. Never used by runtime.',scannedLua,unresolved:rows.length,withReferences:rows.filter(r=>r.referenceCount).length,withLiteralLookLeads:rows.filter(r=>r.literalLookIds.length).length,withoutReferences:rows.filter(r=>!r.referenceCount).length,rows};
}

module.exports={pack,installSourcePoses,collect,chooseLook,decodeRGBA,encodeRGBA,auditUnresolvedSources,auditSourceReferences};
