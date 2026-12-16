'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),platform=process.argv[2];
if(!['android','windows'].includes(platform))throw Error('Use android or windows');
const commit=require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const schema=Number(process.env.BBTK_NATIVE_UPDATE_SCHEMA||1);if(![1,2].includes(schema))throw Error('Unknown native update schema');const cfg=require(schema===2?'../native/channel-v2.json':'../native/channel.json');
const build=Number(process.env.BBTK_NATIVE_BUILD||cfg.build);if(!Number.isSafeInteger(build)||build<1||build>2100000000)throw Error('Invalid internal native build');
const destination=platform==='android'?'native/android/app/src/main/assets/www':'native/desktop/www',out=path.join(root,destination);fs.mkdirSync(out,{recursive:true});for(const old of fs.readdirSync(out)){if(!fs.statSync(path.join(out,old)).isFile())throw Error('Unexpected package subdirectory');fs.unlinkSync(path.join(out,old));}
const mime=f=>f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.webmanifest')?'application/manifest+json':f.endsWith('.md')||f.endsWith('.txt')?'text/plain':'application/json';
const files={},source=path.join(root,'dist');
for(const name of fs.readdirSync(source)){
 if(!/^(index\.html|(?:data|world|content|native-[a-z-]+)\.[a-f0-9]+\.js|fengari-web\.0\.1\.4\.js|loading(?:-portrait)?\.[a-f0-9]+\.webp|app\.webmanifest|(?:app-icon(?:-v034-\d+)?|icon-[a-z0-9-]+)\.png|CREDITS\.md|(?:FENGARI-LICENSE|OTCLIENT-LICENSE|NOTICE-PKMSVV)\.txt)$/.test(name))continue;
 let bytes=fs.readFileSync(path.join(source,name));
 if(name==='index.html'){let html=bytes.toString('utf8');if(!html.includes('<html lang="vi">'))throw Error('HTML head missing');html=html.replace('<html lang="vi">','<html lang="vi"><script>window.BBTK_NATIVE_CONTAINER='+JSON.stringify(platform==='android'?'android':'windows')+';</script>');bytes=Buffer.from(html);}
 fs.writeFileSync(path.join(out,name),bytes);files[name]={mime:mime(name),bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
}
if(!files['index.html']||!Object.keys(files).some(f=>f.startsWith('world.'))||Object.keys(files).length<10)throw Error('Incomplete offline content');
const html=fs.readFileSync(path.join(source,'index.html'),'utf8'),shinyNames=[...html.matchAll(/src="(native-shiny-pmd-[abc]\.[a-f0-9]{12}\.js)"/g)].map(m=>m[1]);
if(shinyNames.length!==3||new Set(shinyNames).size!==3||shinyNames.some(n=>!files[n]||files[n].bytes>=25*1024*1024))throw Error('Incomplete native Shiny offline payload');
fs.writeFileSync(path.join(out,'native-files.json'),JSON.stringify({schema:1,gameVersion:'0.1.35',build,platform,origin:'https://bbtk-web.pages.dev',files},null,2));
console.log('NATIVE_PACKAGE_PREPARED='+JSON.stringify({platform,build,files:Object.keys(files).length,bytes:Object.values(files).reduce((s,f)=>s+f.bytes,0)}));

const nativeConfig=path.join(root,platform==='android'?'native/android/app/src/main/assets/native-config.json':'native/desktop/native-config.json');fs.writeFileSync(nativeConfig,JSON.stringify({...cfg,build,commit},null,2));
if(platform==='windows')fs.copyFileSync(path.join(root,'native/shared/update-protocol.cjs'),path.join(root,'native/desktop/update-protocol.cjs'));
