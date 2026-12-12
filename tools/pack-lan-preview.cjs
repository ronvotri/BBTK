/* Internal preview pack only. Bind exact built game bytes and ordered LAN
 * module bytes, without modifying dist, publishing or reading user saves. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const modules=Object.freeze(['lan-session','lan-battle-contract','lan-battle-session','lan-duel-movement','lan-duel-session','lan-live-session','lan-direct-combat','lan-combat-session','lan-lobby','offline-trainer','offline-duel','lan-pad','lan-visual','arena-source-fx','lan-arena-ui','lan-lobby-ui'].map(n=>'src/'+n+'.js'));
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const check=(ok,n)=>{if(!ok)throw Error(n);};
function record(name,bytes){check(bytes.length>0,'Empty payload '+name);return {name,bytes:bytes.length,sha256:hash(bytes)};}
function readRegular(file){check(fs.lstatSync(file).isFile(),'Not a regular file: '+file);return fs.readFileSync(file);}
function files(dir,base=dir){
 return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0).flatMap(e=>{
  const file=path.join(dir,e.name);
  check(e.isDirectory()||e.isFile(),'Unsupported preview payload entry '+file);
  return e.isDirectory()?files(file,base):[path.relative(base,file).split(path.sep).join('/')];
 });
}
function pack(root=path.resolve(__dirname,'..')){
 const dist=path.join(root,'dist'),names=files(dist).filter(n=>n!=='qa.html').sort();
 check(names.includes('index.html')&&names.includes('sw.js')&&names.some(n=>/^data\..+\.js$/.test(n))&&names.some(n=>/^content\..+\.js$/.test(n))&&names.some(n=>/^world\..+\.js$/.test(n)),'Complete built game required');
 const payload=names.map(n=>record(n,readRegular(path.join(dist,n))));
 const scripts=modules.map(name=>({name,body:readRegular(path.join(root,name))}));
 const identity={schema:1,wire:5,payload,modules:scripts.map(s=>record(s.name,s.body))};
 const bundle=';Object.defineProperty(globalThis,"BBTKLANPreviewIdentity",{value:'+JSON.stringify(identity)+',writable:false,configurable:false});\n'+scripts.map(s=>s.body.toString('utf8')).join('\n;\n');
 return {identity,bundle,sha256:hash(Buffer.from(bundle))};
}
module.exports={pack,modules};
if(require.main===module){
 const result=pack(),out=path.resolve(__dirname,'../test-results/lan-installed-preview');
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'identity.json'),JSON.stringify(result.identity,null,2)+'\n');fs.writeFileSync(path.join(out,'lan-preview.js'),result.bundle);
 console.log('LAN_PREVIEW_IDENTITY '+JSON.stringify({files:result.identity.payload.length,modules:result.identity.modules.length,sha256:result.sha256,internalOnly:true}));
}
