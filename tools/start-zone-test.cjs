#!/usr/bin/env node
/* Explicit local build + loopback launch. Never deploys or modifies normal game output. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const B=require('./zone-test-build.cjs'),{serverFor}=require('./serve-zone-test.cjs');
const ROOT=path.resolve(__dirname,'..'),DEFAULT_PORT=8769;
function parse(argv){
 const args=argv.slice(),indexes=args.map((v,i)=>v==='--port'?i:-1).filter(i=>i>=0);
 let port=DEFAULT_PORT;
 if(indexes.length){
  if(indexes.length!==1)throw Error('Use one --port');
  const i=indexes[0],s=args[i+1];
  if(!/^\d+$/.test(s||'')||Number(s)<1||Number(s)>65535)throw Error('Explicit port must be 1..65535');
  port=Number(s);args.splice(i,2);
 }
 const opt=B.options(['--zone-test',...args]);
 if(!opt)throw Error('Missing Zone Test arguments');
 return {...opt,port};
}
function verifyResult(stdout,opt){
 const marks=String(stdout).split(/\r?\n/).filter(s=>s.startsWith('ZONE_TEST_LOCAL '));
 if(marks.length!==1)throw Error('Missing or ambiguous completed Zone Test receipt');
 const result=JSON.parse(marks[0].slice('ZONE_TEST_LOCAL '.length)),scratch=fs.realpathSync(opt.scratch);
 if(result.releaseAuthorized!==false||result.payloadSha256!==opt.expectedSha||!path.isAbsolute(result.directory||''))
  throw Error('Build result is not the approved Zone Test');
 const dir=fs.realpathSync(result.directory);
 if(path.dirname(dir)!==scratch||!/^zone-test-[a-f0-9]{12}-[a-f0-9]{32}$/.test(path.basename(dir)))
  throw Error('Build result is outside the approved scratch directory');
 const {record}=B.readLocalBuild(dir);
 if(record.payloadSha256!==opt.expectedSha)throw Error('Completed receipt has the wrong package SHA');
 return {directory:dir,record};
}
function buildLocal(opt,{root=ROOT,print=console.log}={}){
 // Reuse the existing strict parser and builder. No shell interpolation,
 // arbitrary flags, npm scripts, build-all or release credentials.
 const args=['--zone-test','--zone-package',opt.package,'--expected-zone-sha',opt.expectedSha,'--zone-scratch',opt.scratch];
 B.options(args);
 const result=spawnSync(process.execPath,['--max-old-space-size=6144','tools/build.mjs',...args],
  {cwd:root,encoding:'utf8',maxBuffer:24*1024*1024,timeout:20*60*1000,windowsHide:true});
 if(result.stdout)print(result.stdout.trimEnd());
 if(result.stderr)console.error(result.stderr.trimEnd());
 if(result.status!==0)throw result.error||Error('Local Zone Test build failed: '+result.status);
 return verifyResult(result.stdout,opt);
}
function launch(opt){
 console.log('ZONE TEST ONLY — validating package and building into separate scratch. No public deployment.');
 const {directory}=buildLocal(opt),{server,record}=serverFor(directory);
 server.on('error',err=>{
  console.error('Cannot start loopback server: '+err.message);
  console.error('Verified test build retained at: '+directory);
  console.error('Use node tools/serve-zone-test.cjs TEST_DIRECTORY PORT with a free port.');
  process.exitCode=1;
 });
 server.listen(opt.port,'127.0.0.1',()=>{
  console.log('\nLOCAL ZONE TEST: http://127.0.0.1:'+server.address().port+record.route+'index.html');
  console.log('Directory: '+directory+'\nUse a dedicated browser profile. Keep this terminal open; Ctrl+C stops only this test.');
 });
 return server;
}
if(require.main===module){
 try{
  if(process.argv.length===3&&process.argv[2]==='--help'){
   console.log('node tools/start-zone-test.cjs --zone-package ABSOLUTE_JSON --expected-zone-sha PAYLOAD_SHA --zone-scratch ABSOLUTE_EXISTING_DIR [--port 8769]');
  }else launch(parse(process.argv.slice(2)));
 }catch(error){console.error('ZONE TEST refused: '+error.message);process.exitCode=1;}
}
module.exports={parse,verifyResult,buildLocal,launch};
