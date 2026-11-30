import fs from 'node:fs';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const manifest=JSON.parse(read('assets/data-parts.json'));
const encoded=manifest.parts.map(name=>read('assets/data-parts/'+name)).join('');
const gameData=gunzipSync(Buffer.from(encoded,'base64'));
if(createHash('sha256').update(gameData).digest('hex')!==manifest.sha256)throw Error('Game asset checksum mismatch');
fs.writeFileSync(path.join(root,'assets/data.js'),gameData);
let page=read('src/page.html').replace('</style>',read('src/mobile.css')+'</style>'),qa=page;
const scripts={DATA:read('assets/data.js'),CORE:read('src/core.js')+'\n'+read('src/motion.js'),APP:read('src/app.js')+'\n'+read('src/journey-ui.js')+'\n'+read('src/touch-ui.js')};
for(const [marker,source] of Object.entries(scripts)){
 const full=source.replace(/<\/script/gi,'<\\/script');
 qa=qa.replace('<!--'+marker+'-->','<script>\n'+full+'\n</script>');
 const production=marker==='APP'?full.replace(/\/\* QA_START \*\/[\s\S]*?\/\* QA_END \*\//,''):full;
 page=page.replace('<!--'+marker+'-->','<script>\n'+production+'\n</script>');
}
const output=path.join(root,'dist');fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(output,'index.html'),page);
if(process.argv.includes('--qa'))fs.writeFileSync(path.join(output,'qa.html'),qa);
for(const name of ['CREDITS.md','NOTICE-PKMSVV.txt'])if(fs.existsSync(path.join(root,name)))fs.copyFileSync(path.join(root,name),path.join(output,name));
console.log('Built dist/index.html: '+Buffer.byteLength(page)+' bytes. Offline; no runtime dependencies.');
