/* Local-only candidate assembly. No release credentials or deploy actions. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash,randomUUID}=require('node:crypto');
const {admitQuestCandidate}=require('./admit-quest-candidate.cjs');
const SCHEMA='bbtk-local-quest-test-v1',MAX=4*1024*1024;
const sha=v=>createHash('sha256').update(v).digest('hex');
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const requireThat=(v,m)=>{if(!v)throw Error(m);};
function options(argv){
 const flags=['--quest-test','--quest-package','--expected-quest-sha','--quest-scratch'];
 if(!argv.some(x=>flags.some(f=>x===f||x.startsWith(f+'='))))return null;
 requireThat(argv.length===7&&argv[0]==='--quest-test','Use --quest-test --quest-package FILE --expected-quest-sha HASH --quest-scratch DIR, without other build flags');
 const out={};
 for(let i=1;i<argv.length;i+=2){
  const key=argv[i];requireThat(flags.slice(1).includes(key)&&!Object.hasOwn(out,key)&&argv[i+1]&&!argv[i+1].startsWith('--'),'Invalid or duplicate quest-test option');
  out[key]=argv[i+1];
 }
 requireThat(hash(out['--expected-quest-sha'])&&path.isAbsolute(out['--quest-package']||'')&&path.isAbsolute(out['--quest-scratch']||''),'Quest test requires explicit payload SHA and absolute package/scratch paths');
 return {package:out['--quest-package'],expectedSha:out['--expected-quest-sha'],scratch:out['--quest-scratch']};
}
function separate(a,b){
 const norm=p=>process.platform==='win32'?p.toLowerCase():p;
 const inside=(x,y)=>{const r=path.relative(norm(y),norm(x));return r===''||(!path.isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+path.sep));};
 return !inside(a,b)&&!inside(b,a);
}
function begin(root,opt,inputs){
 const realRoot=fs.realpathSync(root),scratch=fs.realpathSync(opt.scratch);
 requireThat(fs.statSync(scratch).isDirectory()&&separate(scratch,realRoot),'Quest scratch must be separate from checkout and its ancestors');
 const protectedName=/^(original[ -]source|working[ -]world|baseline[s]?|local-test-game|production|builds|dist|editor)$/i;
 requireThat(!scratch.split(/[\\/]/).some(p=>protectedName.test(p)),'Protected world/build folder is not a quest-test scratch root');
 const packagePath=fs.realpathSync(opt.package),stat=fs.statSync(packagePath);
 requireThat(stat.isFile()&&stat.size<=MAX,'Expected a bounded quest package');
 const bytes=fs.readFileSync(packagePath);
 const receipt=admitQuestCandidate(bytes,opt.expectedSha,inputs);
 const payload=JSON.parse(JSON.parse(bytes.toString('utf8')).payloadJson);
 const id='quest-test-'+opt.expectedSha.slice(0,12)+'-'+randomUUID().replace(/-/g,'');
 const stage=fs.mkdtempSync(path.join(scratch,'.bbtk-quest-test-'));
 const final=path.join(scratch,id),output=path.join(stage,'web'),audit=path.join(stage,'audit');
 try{fs.mkdirSync(output);fs.mkdirSync(audit);}catch(e){fs.rmSync(stage,{recursive:true,force:true});throw e;}
 let published=false;
 process.once('exit',()=>{if(!published)try{fs.rmSync(stage,{recursive:true,force:true});}catch{}});
 function finish(){
  requireThat(!published,'Quest test output already finalized');
  const names=fs.readdirSync(output).sort();
  requireThat(names.includes('index.html')&&!names.some(n=>['sw.js','app.webmanifest','_headers','qa.html'].includes(n)),'Quest test contains publishable/PWA output or lacks entry');
  const files={};
  for(const name of names){
   requireThat(/^[A-Za-z0-9_.-]+$/.test(name)&&!name.startsWith('.')&&fs.lstatSync(path.join(output,name)).isFile(),'Unexpected quest-test output entry');
   const value=fs.readFileSync(path.join(output,name));files[name]={bytes:value.length,sha256:sha(value)};
  }
  const record={schema:SCHEMA,status:'LOCAL_TEST_ONLY',releaseAuthorized:false,readyForLocalQA:true,
   directoryId:id,payloadSha256:receipt.payloadSha256,worldSha256:receipt.worldSha256,reviewSha256:receipt.reviewSha256,
   storageKey:storageKey(receipt.payloadSha256),route:route(receipt.payloadSha256),quests:receipt.quests,objectives:receipt.objectives,
   pending:receipt.pending,files};
  fs.writeFileSync(path.join(stage,'quest-test-receipt.json'),JSON.stringify(record,null,2),{flag:'wx'});
  requireThat(!fs.existsSync(final),'Quest test output already exists');
  fs.renameSync(stage,final);published=true;
  return {directory:final,...record};
 }
 return {output,audit,receipt,payload,finish};
}
function storageKey(digest){requireThat(hash(digest),'Invalid quest test hash');return 'bbtk-quest-test-v1-'+digest;}
function route(digest){requireThat(hash(digest),'Invalid quest test hash');return '/quest-test/'+digest+'/';}
function replaceOne(source,old,next){
 requireThat(source.split(old).length===2,'Quest test source integration anchor changed: '+old.slice(0,120));
 return source.replace(old,()=>next);
}
function appSource(source){
 // Restrict these substitutions to the explicitly admitted test build. The
 // normal app source and its existing storage key are unchanged.
 source=replaceOne(source,"const STORAGE='pokebbtk-standalone-v001';","const STORAGE=BBTKQuestTest.storageKey;");
 source=replaceOne(source,'let world=new BBTKCore.World(D,saved),','let world=BBTKQuestTest.createWorld(D,saved),');
 source=replaceOne(source,'async function checkGameUpdate(){','async function checkGameUpdate(){\n return BBTKQuestTest.noUpdate();');
 source=replaceOne(source,"const file=e.target.files[0];if(!file)return;","const file=e.target.files[0];if(!file)return;\n world.message('Bản Quest Test không nhập save chính.');e.target.value='';return;");
 // Keep only automatic local test saves; do not produce a save file that
 // could be accidentally imported into a stable game.
 source=replaceOne(source,'function save(download=false){','function save(download=false){\n if(download){download=false;world.message("Chỉ lưu trong Quest Test, không xuất save sang game chính.");}');
 return source+'\nBBTKQuestTest.installUI();\n';
}
function pageSource(page){
 return replaceOne(replaceOne(page,'<link rel="manifest" href="app.webmanifest?v=12">','<meta name="bbtk-quest-test" content="local-only">'),'<title>Bửu Bối Thần Kỳ</title>','<title>BBTK — QUEST TEST (LOCAL ONLY)</title>');
}
function readLocalBuild(directory){
 const root=fs.realpathSync(directory),record=JSON.parse(fs.readFileSync(path.join(root,'quest-test-receipt.json'),'utf8'));
 requireThat(record.schema===SCHEMA&&record.status==='LOCAL_TEST_ONLY'&&record.releaseAuthorized===false&&record.readyForLocalQA===true&&hash(record.payloadSha256)&&hash(record.worldSha256)
   &&record.directoryId===path.basename(root)&&record.route===route(record.payloadSha256)&&record.storageKey===storageKey(record.payloadSha256),'Not a completed local quest test');
 const web=path.join(root,'web');
 requireThat(fs.realpathSync(web)===web&&fs.lstatSync(web).isDirectory(),'Invalid local test web folder');
 const names=Object.keys(record.files||{}).sort();
 requireThat(names.includes('index.html')&&!names.some(n=>['sw.js','app.webmanifest','_headers','qa.html'].includes(n))&&JSON.stringify(fs.readdirSync(web).sort())===JSON.stringify(names),'Local test output file set changed');
 for(const name of names){
  const entry=record.files[name],file=path.join(web,name);
  requireThat(/^[A-Za-z0-9_.-]+$/.test(name)&&!name.startsWith('.')&&fs.lstatSync(file).isFile(),'Unsafe local test file');
  const value=fs.readFileSync(file);
  requireThat(value.length===entry.bytes&&sha(value)===entry.sha256,'Local test file hash changed: '+name);
 }
 return {web,record};
}
module.exports={options,begin,storageKey,route,appSource,pageSource,readLocalBuild,replaceOne};
