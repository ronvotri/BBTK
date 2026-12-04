const fs=require('fs'),path=require('path'),zlib=require('zlib'),assert=require('assert'),{chromium}=require('./gameplay-browser.cjs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const page=await browser.newPage(),root=path.resolve(__dirname,'../assets/native-v1'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));let count=0,nonempty=0;
 for(const pack of Object.values(manifest.packs)){
  const data=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.join(root,pack.file),'utf8'),'base64')));
  for(const e of Object.values(data.entries))for(const src of e.sheets){
   const result=await page.evaluate(async({src,meta})=>{const im=new Image();im.src=src;await im.decode();if(im.naturalWidth!==meta.sheet[0]||im.naturalHeight!==meta.sheet[1])throw Error('Decoded dimension mismatch');const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let visible=false;for(let i=3;i<pixels.length;i+=4)if(pixels[i]){visible=true;break;}im.src='';canvas.width=canvas.height=0;return visible;},{src,meta:e.meta});count++;nonempty+=Number(result);
  }
 }
 assert.equal(count,444);assert(nonempty>300);console.log('PASS native PNG browser decoding and pixel draw of every original layer, sequential memory-bounded image release',{count,nonempty});
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
