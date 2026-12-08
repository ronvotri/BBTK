'use strict';
// A literal named tent from the archived XML/OTB/DAT/SPR evidence. Select
// client item265 (server7617), full three-layer 2x2 object, not loose roof parts.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{decodeRGBA,encodeRGBA}=require('./pack-shiny-outfits.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function pack(root){
 const dir=path.join(root,'assets/original-library'),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 function unpack(key){const meta=m[key],enc=fs.readFileSync(path.join(dir,meta.file));assert.equal(sha(enc),meta.sha256);const raw=zlib.gunzipSync(Buffer.from(enc.toString('ascii'),'base64'));assert.equal(sha(raw),meta.decodedSha256);return JSON.parse(raw);}
 const archive=unpack('things'),xmlEntry=unpack('sources').files['data/items/items.xml'],xml=Buffer.from(xmlEntry.rawBase64,'base64');
 assert.equal(sha(xml),xmlEntry.sha256);
 // Exact source item registration (including ranges).
 const matches=[...xml.toString('latin1').matchAll(/<item\b([^>]+)>/gi)];
 const named=matches.some(match=>{const a=Object.fromEntries([...match[1].matchAll(/([\w-]+)\s*=\s*["']([^"']*)["']/g)].map(r=>[r[1],r[2]]));const start=Number(a.id||a.fromid),end=Number(a.toid||start);return a.name?.toLowerCase()==='tent'&&7617>=start&&7617<=end;});
 assert(named,'archived XML does not register tent7617');assert.equal(Number(archive.otbIds['7617']),265);
 const t=archive.categories[0]['265'],expected=[21272,21276,21273,21274,21275,0,0,21277,21320,0,0,0];
 assert.deepEqual([t.w,t.h,t.layers,t.px,t.py,t.pz,t.frames],[2,2,3,1,1,1,1]);assert.deepEqual(t.sprites,expected);
 const cache=new Map(),w=t.w*32,h=t.h*32,pixels=Buffer.alloc(w*h*4);
 for(let layer=0;layer<t.layers;layer++)for(let sy=0;sy<t.h;sy++)for(let sx=0;sx<t.w;sx++){
  const id=t.sprites[(layer*t.h+sy)*t.w+sx];if(!id)continue;
  const atlas=m.atlases.find(a=>id>=a.first&&id<=a.last);assert(atlas);
  if(!cache.has(atlas.file)){const bytes=fs.readFileSync(path.join(dir,atlas.file));assert.equal(sha(bytes),atlas.sha256);const decoded=decodeRGBA(bytes);assert.deepEqual([decoded.width,decoded.height],atlas.size);assert.equal(sha(decoded.pixels),atlas.rgbaSha256);cache.set(atlas.file,decoded);}
  const a=cache.get(atlas.file),n=id-atlas.first,ax=n%32*32,ay=Math.floor(n/32)*32,dx=(t.w-sx-1)*32,dy=(t.h-sy-1)*32;
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   const i=((ay+y)*a.width+ax+x)*4,j=((dy+y)*w+dx+x)*4,alpha=a.pixels[i+3]/255;if(!alpha)continue;
   const dst=pixels[j+3]/255,out=alpha+dst*(1-alpha);
   for(let k=0;k<3;k++)pixels[j+k]=Math.round((a.pixels[i+k]*alpha+pixels[j+k]*dst*(1-alpha))/out);
   pixels[j+3]=Math.round(out*255);
  }
 }
 let opaque=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])opaque++;
 assert(opaque>256&&opaque<w*h,'source tent should contain nonempty transparent art');
 const png=encodeRGBA(w,h,pixels),disp=t.attrs?.['25']?Buffer.from(t.attrs['25'],'base64'):null;
 const evidence={serverId:7617,clientId:265,name:'tent',w,h,dx:disp?.length>=4?disp.readUInt16LE(0):0,dy:disp?.length>=4?disp.readUInt16LE(2):0,sprites:expected,opaquePixels:opaque,xmlSha256:xmlEntry.sha256,datSha256:m.things.sha256,pixelSha256:sha(pixels),pngSha256:sha(png),pngBytes:png.length};
 return {meta:evidence,src:'data:image/png;base64,'+png.toString('base64'),png};
}
module.exports={pack};
if(require.main===module){const root=path.resolve(__dirname,'..'),a=pack(root),out=path.join(root,'test-results');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'camp-source-tent.png'),a.png);fs.writeFileSync(path.join(out,'camp-source-tent.json'),JSON.stringify(a.meta,null,2));console.log('CAMP_TENT_ART '+JSON.stringify(a.meta));console.log('CAMP_TENT_PNG '+a.png.toString('base64'));}
