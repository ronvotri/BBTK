/* Read-only visual research. These scores are NOT Shiny identity evidence.
 * All images are composed from original DAT/SPR cells; no generated recolors.
 * This output must never be imported by build.mjs or the runtime. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const P=require('./pack-shiny-outfits.cjs'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=24;
function silhouette(frame){
 const {w,h,pixels}=frame;let left=w,top=h,right=-1,bottom=-1,opaque=0;const mask=Buffer.alloc(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(pixels[i*4+3]){mask[i]=1;opaque++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
 if(!opaque)return null;
 const bw=right-left+1,bh=bottom-top+1,bits=new Uint32Array(N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const sx=left+Math.min(bw-1,Math.floor((x+.5)*bw/N)),sy=top+Math.min(bh-1,Math.floor((y+.5)*bh/N));if(mask[sy*w+sx])bits[y]|=1<<x;}
 const crop=Buffer.alloc(bw*bh*4),cropMask=Buffer.alloc(bw*bh);
 for(let y=0;y<bh;y++){pixels.copy(crop,y*bw*4,((top+y)*w+left)*4,((top+y)*w+left+bw)*4);mask.copy(cropMask,y*bw,(top+y)*w+left,(top+y)*w+left+bw);}
 return {bw,bh,opaque,bits,shape:sha(cropMask),rgba:sha(crop)};
}
function pop(v){v>>>=0;let n=0;while(v){v=(v&(v-1))>>>0;n++;}return n;}
function shapeScore(a,b){
 if(!a||!b)return 0;let inter=0,union=0;
 for(let y=0;y<N;y++){inter+=pop(a.bits[y]&b.bits[y]);union+=pop(a.bits[y]|b.bits[y]);}
 return (union?inter/union:0)*Math.sqrt(Math.min(a.bw,b.bw)/Math.max(a.bw,b.bw)*Math.min(a.bh,b.bh)/Math.max(a.bh,b.bh));
}
function compare(base,candidate){
 if(base.id===candidate.id||base.views.some(v=>!v)||candidate.views.some(v=>!v))return null;
 // Identical directional art is a duplicate/pose, not a recolor candidate.
 if(base.views.every((v,i)=>v.rgba===candidate.views[i].rgba))return null;
 const scores=base.views.map((v,i)=>shapeScore(v,candidate.views[i]));
 const exact=base.views.filter((v,i)=>v.bw===candidate.views[i].bw&&v.bh===candidate.views[i].bh&&v.shape===candidate.views[i].shape).length;
 const score=scores.reduce((x,y)=>x+y,0)/scores.length;
 return {look:candidate.id,score:Number(score.toFixed(4)),exactSilhouettes:exact,perDirection:scores.map(v=>Number(v.toFixed(4))),sameColorViews:base.views.filter((v,i)=>v.rgba===candidate.views[i].rgba).length};
}
function checkedGzip(dir,entry){const enc=fs.readFileSync(path.join(dir,entry.file));assert.equal(sha(enc),entry.sha256,entry.file);const raw=z.gunzipSync(Buffer.from(enc.toString('ascii'),'base64'));assert.equal(sha(raw),entry.decodedSha256,entry.file+' decoded');return JSON.parse(raw);}
// Fresh CI checkouts contain compressed, split assets, not generated data.js.
function readCatalog(root){
 const dir=path.join(root,'assets'),m=JSON.parse(fs.readFileSync(path.join(dir,'data-parts.json'),'utf8'));
 const encoded=m.parts.map(p=>fs.readFileSync(path.join(dir,'data-parts',p),'utf8').replace(/\r\n/g,'\n')).join('');
 const bytes=z.gunzipSync(Buffer.from(encoded,'base64'));assert.equal(sha(bytes),m.sha256,'split catalog checksum');
 return JSON.parse(bytes.toString('utf8').trim().replace(/^const GAME_DATA=/,'').replace(/;$/,''));
}
function lookOf(s,content){return Number(content.monsterDefinitions?.[s.key]?.look?.type||String(s.outfit?.[0]||'').match(/^1:(\d+):/)?.[1]||0);}
function valid(t){return t&&[t.w,t.h,t.frames,t.px,t.py,t.pz,t.layers].every(n=>Number.isInteger(n)&&n>0)&&t.w*t.h*4096<=4194304&&Array.isArray(t.sprites)&&t.sprites.length>=t.w*t.h*t.frames*t.px*t.py*t.pz*t.layers;}
function spriteIndices(t,d,frame=0,layer=0,py=0,pz=0){const result=[];for(let y=0;y<t.h;y++)for(let x=0;x<t.w;x++){const at=((((((frame*t.pz+pz)*t.py+py)*t.px+d%t.px)*t.layers+layer)*t.h+y)*t.w+x);result.push({id:t.sprites[at],x:t.w-x-1,y:t.h-y-1});}return result;}
function compose(t,d,tiles,frame=0,layer=0,py=0,pz=0){const w=t.w*32,h=t.h*32,pixels=Buffer.alloc(w*h*4);for(const cell of spriteIndices(t,d,frame,layer,py,pz)){if(!cell.id)continue;const rgba=tiles.get(cell.id);assert(rgba,'missing verified SPR cell '+cell.id);for(let y=0;y<32;y++)rgba.copy(pixels,((cell.y*32+y)*w+cell.x*32)*4,y*128,(y+1)*128);}return {w,h,pixels};}
function hasAlpha(pixels){for(let i=3;i<pixels.length;i+=4)if(pixels[i])return true;return false;}
function previewFor(t,tiles){
 // Search every real base-layer animation frame and alternate pattern when
 // the first frame is blank. Do not present template/mask layers as art.
 for(let pz=0;pz<t.pz;pz++)for(let py=0;py<t.py;py++)for(let frame=0;frame<t.frames;frame++){
  const frames=[0,1,2,3].map(d=>compose(t,d,tiles,frame,0,py,pz));
  if(frames.some(f=>hasAlpha(f.pixels)))return {frames,views:frames.map(silhouette),frame,py,pz};
 }
 return null;
}
function fullAnimation(t,tiles){
 const w=t.w*32,h=t.h*32,width=w*t.frames,height=h*4,pixels=Buffer.alloc(width*height*4),views=[];
 for(let d=0;d<4;d++)for(let frame=0;frame<t.frames;frame++){
  const f=compose(t,d,tiles,frame);views.push(silhouette(f));
  for(let y=0;y<h;y++)f.pixels.copy(pixels,((d*h+y)*width+frame*w)*4,y*w*4,(y+1)*w*4);
 }
 return {views,png:P.encodeRGBA(width,height,pixels),pixelSha256:sha(pixels),frames:t.frames,directions:t.px,nonblank:views.filter(Boolean).length,total:views.length};
}
function compareAnimation(a,b){
 let exact=0,compared=0,score=0,distinct=0;
 for(let d=0;d<4;d++)for(let frame=0;frame<Math.min(a.frames,b.frames);frame++){
  const x=a.views[d*a.frames+frame],y=b.views[d*b.frames+frame];if(!x||!y)continue;compared++;score+=shapeScore(x,y);if(x.shape===y.shape&&x.bw===y.bw&&x.bh===y.bh)exact++;if(x.rgba!==y.rgba)distinct++;
 }
 return {sameFrameCount:a.frames===b.frames,compared,exact,meanShape:compared?Number((score/compared).toFixed(4)):null,differentColorFrames:distinct,baseNonblank:a.nonblank,baseTotal:a.total,candidateNonblank:b.nonblank,candidateTotal:b.total,basePixelSha256:a.pixelSha256,candidatePixelSha256:b.pixelSha256};
}
function strip(frames){const {w,h}=frames[0],width=w*frames.length,pixels=Buffer.alloc(width*h*4);for(let n=0;n<frames.length;n++)for(let y=0;y<h;y++)frames[n].pixels.copy(pixels,(y*width+n*w)*4,y*w*4,(y+1)*w*4);return P.encodeRGBA(width,h,pixels);}
function html(title,body){return '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+'</title><style>*{box-sizing:border-box}body{font:15px system-ui,sans-serif;margin:24px;color:#e8e8ea;background:#14171d}a{color:#9cceff}h1,h2{line-height:1.25}p,small{color:#bbc3ce}section{border-top:1px solid #444;padding:12px 0}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}article{background:#232934;border:1px solid #414956;border-radius:8px;padding:10px;min-width:0}img{width:100%;height:112px;object-fit:contain;image-rendering:pixelated;background:#72767c;border-radius:5px;display:block;margin-bottom:8px}.base{border:2px solid #81b1d8}.tag{font-size:12px;color:#f6d58a}strong{overflow-wrap:anywhere}.legend{padding:12px;background:#252c38}input{width:min(100%,480px);padding:10px;color:inherit;background:#222831;border:1px solid #525b6c}</style><body><h1>'+esc(title)+'</h1><p><a href="index.html">Tổng quan</a> · <a href="comparison.html">So sánh 93 loài chưa xác minh</a> · <a href="manual-review.html">Rà màu và toàn bộ frame</a> · <a href="gallery.html">Tất cả DAT outfit</a> · <a href="audit.json">Dữ liệu JSON</a></p>'+body+'</body></html>';}
function run(root=path.resolve(__dirname,'..')){
 const dir=path.join(root,'assets/original-library'),out=path.join(root,'test-results/shiny-visual-review');
 fs.mkdirSync(path.join(out,'looks'),{recursive:true});
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')),things=checkedGzip(dir,manifest.things).categories[1];
 const species=readCatalog(root).species,content=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync(path.join(root,'assets/content.json.gz.b64'),'utf8'),'base64')));
 const verified=P.pack(root,species,content),normalByLook=new Map(),verifiedByLook=new Map(verified.covered.map(r=>[r.look,r.name||r.key]));
 for(const s of species){const look=lookOf(s,content);if(look){const names=normalByLook.get(look)||[];names.push(s.name);normalByLook.set(look,names);}}
 const names=new Map();
 const add=(id,name)=>{id=Number(id);if(!id||!name)return;const set=names.get(id)||new Set();set.add(String(name));names.set(id,set);};
 for(const [id,name]of Object.entries(content.outfitNames||{}))add(id,name);
 for(const [k,f]of Object.entries(content.forms||{}))add(f.look,f.name||k);
 for(const [k,f]of Object.entries(content.monsterDefinitions||{}))add(f.look?.type,f.name||k);
 const all=Object.entries(things).map(([id,t])=>({id:Number(id),t})).sort((a,b)=>a.id-b.id),needed=new Set(),unrenderable=[];
 for(const {id,t}of all){if(!valid(t)){unrenderable.push({look:id,reason:'unsupported DAT geometry'});continue;}for(const cell of t.sprites){assert(Number.isInteger(cell)&&cell>=0&&cell<=manifest.spriteCount,'invalid DAT cell '+id);if(cell)needed.add(cell);}}
 const tiles=new Map(),usedAtlases=[];
 for(const a of manifest.atlases){const ids=[...needed].filter(id=>id>=a.first&&id<=a.last);if(!ids.length)continue;const png=fs.readFileSync(path.join(dir,a.file));assert.equal(sha(png),a.sha256,a.file);const im=P.decodeRGBA(png);assert.deepEqual([im.width,im.height],a.size);assert.equal(sha(im.pixels),a.rgbaSha256,a.file+' pixels');usedAtlases.push(a.file);for(const id of ids){const cell=id-a.first,x=cell%32*32,y=Math.floor(cell/32)*32,tile=Buffer.alloc(4096);for(let row=0;row<32;row++)im.pixels.copy(tile,row*128,((y+row)*im.width+x)*4,((y+row)*im.width+x)*4+128);tiles.set(id,tile);}}
 assert.equal(tiles.size,needed.size,'every referenced SPR cell loaded');
 const records=[];
 for(const {id,t}of all){if(!valid(t))continue;const preview=previewFor(t,tiles);if(!preview){const otherVisible=t.sprites.some(id=>id&&hasAlpha(tiles.get(id)));unrenderable.push({look:id,reason:otherVisible?'base layer transparent; nonbase template/layer pixels exist':'all DAT-referenced SPR pixels transparent',frames:t.frames,layers:t.layers,patterns:[t.px,t.py,t.pz]});continue;}const {frames,views,frame,py,pz}=preview;
  const normal=normalByLook.get(id)||[],verifiedShiny=verifiedByLook.get(id)||null,labels=[...(names.get(id)||[])],category=normal.length?'normal':verifiedShiny?'verified-shiny':labels.length?'other-named':'unidentified';
  const png=strip(frames);fs.writeFileSync(path.join(out,'looks',id+'.png'),png);records.push({id,w:t.w*32,h:t.h*32,frames:t.frames,directions:t.px,normal,verifiedShiny,labels,category,previewSha256:sha(png),previewFrame:frame,patternY:py,patternZ:pz,views});
 }
 const byLook=new Map(records.map(r=>[r.id,r])),candidatePool=records.filter(r=>!r.normal.length&&!r.verifiedShiny&&r.directions>=4&&r.patternY===0&&r.patternZ===0),unresolved=[];
 for(const miss of verified.missing){const s=species.find(s=>s.key===miss.key),look=lookOf(s,content),base=byLook.get(look),ranked=base?candidatePool.map(r=>compare(base,r)).filter(Boolean).sort((a,b)=>b.score-a.score||b.exactSilhouettes-a.exactSilhouettes||a.look-b.look):[];
  unresolved.push({id:s.id,key:s.key,name:s.name,baseLook:base?.id||null,reason:base?'visual review required':'normal DAT look unavailable',highShapeCount:ranked.filter(r=>r.score>=.9).length,exactShapeCount:ranked.filter(r=>r.exactSilhouettes===4).length,candidates:ranked.slice(0,8).map(r=>({...r,category:byLook.get(r.look).category,labels:byLook.get(r.look).labels,identity:'unverified'}))});
 }
 const counts=Object.fromEntries(['normal','verified-shiny','other-named','unidentified'].map(c=>[c,records.filter(r=>r.category===c).length]));
 const report={schema:1,scope:'Visual research only. Shape similarity cannot establish Shiny identity. No runtime mappings written.',datSHA256:manifest.things.sha256,atlasCount:usedAtlases.length,verifiedShiny:verified.covered.length,totalSpecies:species.length,totalDATOutfits:all.length,rendered:records.length,unrenderable,counts,candidatePool:candidatePool.length,missing:unresolved.length,withBase:unresolved.filter(r=>r.baseLook).length,withHighShape:unresolved.filter(r=>r.highShapeCount).length,withExactShape:unresolved.filter(r=>r.exactShapeCount).length,rows:unresolved,outfits:records.map(({views,...r})=>r)};
 assert.equal(report.rendered+unrenderable.length,report.totalDATOutfits);assert.equal(report.verifiedShiny+report.missing,species.length);assert(unresolved.every(r=>r.candidates.every(c=>!verifiedByLook.has(c.look)&&!normalByLook.has(c.look))));
 fs.writeFileSync(path.join(out,'audit.json'),JSON.stringify(report,null,2));
 // Manual visual ledger is tied to the actual previous artifact pixels. It
 // can add research leads even below the shape threshold, never runtime IDs.
 const review=JSON.parse(fs.readFileSync(path.join(root,'docs/shiny-visual-review-20261207.json'),'utf8'));assert.equal(review.datSHA256,manifest.things.sha256);
 const fingerprint=sha(Buffer.from(review.rows.map(r=>r.key+':'+[r.baseLook,...r.looks].map(id=>id+'='+byLook.get(id).previewSha256).join(',')).join('\n'),'utf8'));
 assert.equal(fingerprint,review.previewFingerprint,'reviewed first-frame image fingerprint');
 const animDir=path.join(out,'animations');fs.mkdirSync(animDir,{recursive:true});const animations=new Map();
 const animation=id=>{if(!animations.has(id)){const result=fullAnimation(things[id],tiles);animations.set(id,result);fs.writeFileSync(path.join(animDir,id+'.png'),result.png);}return animations.get(id);};
 const reviewedRows=review.rows.map(r=>{const source=unresolved.find(x=>x.key===r.key);assert(source&&source.baseLook===r.baseLook);assert(r.preferredVisualLead===null||r.looks.includes(r.preferredVisualLead));const base=animation(r.baseLook);return {...r,candidates:r.looks.map(id=>{const look=byLook.get(id);assert(look&&!look.normal.length&&!look.verifiedShiny);return {look:id,labels:look.labels,previewSHA256:look.previewSha256,animation:compareAnimation(base,animation(id))};})};});
 const visualReview={schema:1,scope:review.scope,fingerprint,sourceArtifact:review.sourceArtifact,reviewed:reviewedRows.length,preferredVisualLeads:reviewedRows.filter(r=>r.preferredVisualLead!==null).length,ambiguousOrExcluded:reviewedRows.filter(r=>r.preferredVisualLead===null).length,notReviewed:report.missing-reviewedRows.length,verifiedShiny:report.verifiedShiny,rows:reviewedRows};
 fs.writeFileSync(path.join(out,'visual-review.json'),JSON.stringify(visualReview,null,2));
 const plan=JSON.parse(fs.readFileSync(path.join(root,'docs/shiny-candidate-plan-20261207.json'),'utf8'));
 assert.equal(plan.nativeSource.datSha256,manifest.things.sha256);assert.equal(plan.nativeSource.verifiedNamed,report.verifiedShiny);
 const planKeys=new Set();for(const row of plan.nativeCandidates){assert(!planKeys.has(row.key)&&row.approved===false);planKeys.add(row.key);const rr=reviewedRows.find(r=>r.key===row.key),c=rr?.candidates.find(c=>c.look===row.look);assert(rr&&rr.baseLook===row.baseLook&&rr.preferredVisualLead===row.look&&c);const a=c.animation;assert(a.sameFrameCount&&a.compared===row.frameComparisons&&a.exact===row.exactSilhouettes&&a.candidatePixelSha256===row.pixelSha256&&a.differentColorFrames===a.compared,'candidate animation evidence '+row.key);}
 for(const row of plan.fallbackQueue){assert(!planKeys.has(row.key)&&row.approved===false&&unresolved.some(r=>r.key===row.key&&r.id===row.id));planKeys.add(row.key);}assert.equal(planKeys.size,report.missing);assert.equal(plan.nativeCandidates.filter(r=>r.exactSilhouettes===r.frameComparisons).length,37);console.log('SHINY_CANDIDATE_PLAN '+JSON.stringify({native:plan.nativeCandidates.length,fullExact:37,partial:7,fallback:plan.fallbackQueue.length,namedVerified:report.verifiedShiny,runtimeChanged:false}));
 const imageCard=(id,extra)=>'<article><strong>Look '+id+'</strong><div class="tag">'+esc(extra)+'</div><img style="height:auto;min-height:80px;max-height:420px" loading="lazy" src="animations/'+id+'.png" alt="Original four-direction animation frames '+id+'"></article>';
 fs.writeFileSync(path.join(out,'manual-review.html'),html('Manual review · full original animation frames','<p class="legend">44 visually selected alternate palettes are research leads, NOT confirmed Shiny. Rows show the original frame sequence, four directions as four rows. No art is generated or added to runtime.</p>'+reviewedRows.map(r=>'<section><h2>'+esc(r.key)+'</h2><p>'+esc(r.state+' · '+r.note)+'</p><div class="grid">'+imageCard(r.baseLook,'Normal')+r.candidates.map(c=>imageCard(c.look,(c.look===r.preferredVisualLead?'Preferred visual lead · ':'Not approved · ')+c.animation.exact+'/'+c.animation.compared+' exact frame silhouettes; '+c.animation.candidateNonblank+'/'+c.animation.candidateTotal+' visible frames')).join('')+'</div></section>').join('')));
 console.log('SHINY_MANUAL_VISUAL_REVIEW '+JSON.stringify({reviewed:visualReview.reviewed,preferredVisualLeads:visualReview.preferredVisualLeads,ambiguousOrExcluded:visualReview.ambiguousOrExcluded,notReviewed:visualReview.notReviewed,fullFrameChecks:reviewedRows.reduce((n,r)=>n+r.candidates.length,0),verifiedShiny:report.verifiedShiny,preferredFullExact:reviewedRows.filter(r=>r.candidates.some(c=>c.look===r.preferredVisualLead&&c.animation.sameFrameCount&&c.animation.exact===c.animation.compared&&c.animation.compared===c.animation.baseTotal)).length}));
 console.log('SHINY_BLANK_RECOVERY '+JSON.stringify({laterOrAlternatePreview:records.filter(r=>r.previewFrame||r.patternY||r.patternZ).length,stillUnrenderable:unrenderable.length,reasons:unrenderable.reduce((a,r)=>(a[r.reason]=(a[r.reason]||0)+1,a),{})}));
 const card=(r,extra='',base=false)=>'<article class="'+(base?'base':'')+'" data-search="'+esc([r.id,r.category,...r.labels,...r.normal,r.verifiedShiny].filter(Boolean).join(' ').toLowerCase())+'"><img loading="lazy" src="looks/'+r.id+'.png" alt="DAT outfit '+r.id+'"><strong>Look '+r.id+'</strong><div class="tag">'+esc(extra||r.category)+'</div><small>'+esc([...r.normal,r.verifiedShiny,...r.labels].filter(Boolean).join(' · ')||'Chưa có tên ánh xạ')+'<br>'+r.w+' × '+r.h+' · '+r.frames+' frame · '+r.directions+' hướng</small></article>';
 const notice='<p class="legend">Ảnh trích nguyên bản từ DAT/SPR đã kiểm SHA-256, mỗi dải gồm bốn hướng của frame có ảnh đầu tiên (outfit ít hướng có thể lặp hình). Điểm hình dáng chỉ hỗ trợ rà soát; không xác nhận Shiny. Không tự áp dụng ID vào game, không đổi màu sprite.</p>';
 fs.writeFileSync(path.join(out,'index.html'),html('BBTK · Kiểm kê sprite Shiny',notice+'<h2>'+report.rendered+' / '+report.totalDATOutfits+' outfit đã dựng ảnh</h2><p>'+report.verifiedShiny+' / '+report.totalSpecies+' Shiny đã xác minh trước đó. '+report.missing+' loài cần rà soát. '+report.withBase+' loài có outfit thường để đối chiếu.</p><p>'+report.withHighShape+' loài có ít nhất một ứng viên điểm hình dáng ≥ 0,90; '+report.withExactShape+' loài có ứng viên trùng silhouette bốn hướng. Tất cả vẫn cần xác nhận danh tính.</p><p>'+esc(JSON.stringify(counts))+'</p><p><a href="comparison.html">Mở bảng đối chiếu theo từng Pokémon</a> hoặc <a href="gallery.html">xem toàn bộ outfit DAT</a>.</p>'));
 fs.writeFileSync(path.join(out,'comparison.html'),html('So sánh outfit thường và ứng viên',notice+unresolved.map(r=>'<section><h2>#'+r.id+' '+esc(r.name)+'</h2><p>'+esc(r.reason)+' · '+r.highShapeCount+' ứng viên ≥ 0,90 · '+r.exactShapeCount+' trùng silhouette 4 hướng</p><div class="grid">'+(r.baseLook?card(byLook.get(r.baseLook),'Pokémon thường · đối chiếu',true):'<p>Không tìm được look thường trong DAT.</p>')+r.candidates.map(c=>card(byLook.get(c.look),'Ứng viên · hình dáng '+(c.score*100).toFixed(1)+'% · '+c.exactSilhouettes+'/4 trùng silhouette')).join('')+'</div></section>').join('')));
 fs.writeFileSync(path.join(out,'gallery.html'),html('Thư viện outfit DAT',notice+'<p>Tìm theo look ID, tên hoặc nhóm normal / verified-shiny / other-named / unidentified.</p><input id="q" placeholder="Tìm outfit…"><div class="grid">'+records.map(r=>card(r)).join('')+'</div><script>document.getElementById("q").addEventListener("input",e=>{const q=e.target.value.trim().toLowerCase();for(const a of document.querySelectorAll("article"))a.hidden=!a.dataset.search.includes(q);});</script>'));
 console.log('SHINY_VISUAL_AUDIT '+JSON.stringify({totalDATOutfits:report.totalDATOutfits,rendered:report.rendered,unrenderable:unrenderable.length,counts,candidatePool:report.candidatePool,missing:report.missing,withBase:report.withBase,withHighShape:report.withHighShape,withExactShape:report.withExactShape,verifiedShiny:report.verifiedShiny,atlases:report.atlasCount}));
 console.log('SHINY_VISUAL_TOP_LEADS '+JSON.stringify(unresolved.filter(r=>r.highShapeCount).map(r=>({key:r.key,baseLook:r.baseLook,candidates:r.candidates.filter(c=>c.score>=.9).slice(0,3).map(c=>({look:c.look,score:c.score,exactSilhouettes:c.exactSilhouettes,labels:c.labels}))}))));
 return report;
}
module.exports={silhouette,shapeScore,compare,readCatalog,spriteIndices,compose,previewFor,fullAnimation,compareAnimation,run};if(require.main===module)run();
