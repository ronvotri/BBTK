/** Compose a new directory from the immutable live site. Never copy local gameplay. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function compose(live,built,out){
 const read=(dir,name)=>fs.readFileSync(path.join(dir,name));
 const text=(dir,name)=>read(dir,name).toString('utf8');
 const html=text(live,'index.html'),sw=text(live,'sw.js');
 const one=(s,re)=>{const m=s.match(re);assert.equal(m?.length,1,String(re));return m[0]};
 const data=/data\.[a-f0-9]{12}\.js/g,world=/world\.[a-f0-9]{12}\.js/g;
 const od=one(html,data),ow=one(html,world),nd=one(text(built,'index.html'),data),nw=one(text(built,'index.html'),world);
 function parse(dir,file){
  const raw=text(dir,file);assert.equal(file,'data.'+sha(raw).slice(0,12)+'.js');
  const obj=JSON.parse(raw.slice(16,-1));assert.equal('const GAME_DATA='+JSON.stringify(obj)+';'===raw,true);return obj;
 }
 const a=parse(live,od),b=parse(built,nd);
 for(const k of ['mapImport','mapImportProofs','serviceRooms']){assert(b[k]);a[k]=b[k]}
 assert.equal(JSON.stringify(a)===JSON.stringify(b),true,'Non-map GAME_DATA changed');
 const payload=text(built,nw),encoded=JSON.parse(payload.slice('const WORLD_PACK_GZIP='.length,-1));
 assert.equal(typeof encoded,'string');assert.equal(payload==='const WORLD_PACK_GZIP='+JSON.stringify(encoded)+';',true);
 const digest=sha(require('node:zlib').gunzipSync(Buffer.from(encoded,'base64')));
 assert.equal(digest,b.mapImport.worldSha256);assert.equal(nw,'world.'+digest.slice(0,12)+'.js');
 const swap=s=>{assert.equal(one(s,data),od);assert.equal(one(s,world),ow);return s.replace(od,nd).replace(ow,nw)};
 const next=swap(html),cache=one(sw,/bbtk-[a-f0-9]{16}/g);
 fs.mkdirSync(out);
 for(const name of fs.readdirSync(live)){
  if([od,ow,'index.html','sw.js'].includes(name))continue;
  fs.copyFileSync(path.join(live,name),path.join(out,name));
 }
 for(const name of [nd,nw])fs.copyFileSync(path.join(built,name),path.join(out,name));
 fs.writeFileSync(path.join(out,'index.html'),next);
 fs.writeFileSync(path.join(out,'sw.js'),swap(sw).replace(cache,'bbtk-'+sha(next+sw.slice(sw.indexOf('\n')+1)).slice(0,16)));
 console.log('Map-only',ow,nw,digest);
}
function download(origin,dir){
 assert.match(origin,/^https:\/\/[a-f0-9]{8}\.bbtk-web\.pages\.dev$/);
 fs.mkdirSync(dir);
 function get(name){
  assert.match(name,/^[A-Za-z0-9_-][A-Za-z0-9._-]*$/);
  const target=path.join(dir,name);
  execFileSync('curl',['-q','-fsS','--retry','2','--max-time','120','-o',target,origin+'/'+(name==='index.html'?'':name)]);
  const raw=fs.readFileSync(target);
  assert(raw.length>0,name);if(name!=='index.html')assert(!/^\s*<(?:!doctype|html)/i.test(raw.subarray(0,120).toString()),name);
  return raw.toString('utf8');
 }
 get('index.html');
 const sw=get('sw.js'),files=JSON.parse(sw.split('FILES=')[1].split(';')[0]);
 const names=new Set(['FENGARI-LICENSE.txt','OTCLIENT-LICENSE.txt']);
 for(const file of files){assert(file.startsWith('./'));const n=file.slice(2).split('?')[0];if(n&&n!=='index.html')names.add(n)}
 for(const name of names)get(name);
}
module.exports={compose,download};
if(require.main===module){
 const origin=process.argv[2];
 if(origin==='--verify'){
  compose('live-base','source-check-dist','verify-output');
  assert.deepEqual(fs.readdirSync('dist').sort(),fs.readdirSync('verify-output').sort());
  for(const f of fs.readdirSync('dist'))assert.equal(sha(fs.readFileSync('dist/'+f)),sha(fs.readFileSync('verify-output/'+f)),f);
  process.exit(0);
 }
 download(origin,'live-base');
 fs.copyFileSync('dist/_headers','live-base/_headers');
 compose('live-base','dist','map-output');
 fs.renameSync('dist','source-check-dist');fs.renameSync('map-output','dist');
}
