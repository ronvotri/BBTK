'use strict';
// Run the full existing browser suite in its original order. Each test
// already runs in a separate Node process. Collect ALL failures in one CI
// run, and never permit packaging unless every test succeeded.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),pkg=require('../package.json');
const commands=pkg.scripts['test:browser'].split(' && ');
assert(commands.length>0&&commands.every(c=>/^node tests\/[a-zA-Z0-9_.-]+\.cjs$/.test(c)),'Unexpected browser suite command; update runner explicitly');
const results=[];
for(const command of commands){
 const file=command.slice(5),start=Date.now();
 console.log('\n--- Browser regression '+file+' ---');
 const r=spawnSync(process.execPath,[file],{cwd:root,stdio:'inherit',env:process.env,timeout:300000});
 const entry={file,passed:r.status===0&&!r.error&&!r.signal,exitCode:r.status,signal:r.signal,error:r.error?.message,ms:Date.now()-start};
 results.push(entry);console.log('BROWSER_RESULT '+JSON.stringify(entry));
}
fs.mkdirSync(path.join(root,'test-results'),{recursive:true});
fs.writeFileSync(path.join(root,'test-results/browser-regression-summary.json'),JSON.stringify(results,null,2)+'\n');
const failures=results.filter(r=>!r.passed);
console.log('Full browser suite: '+(results.length-failures.length)+'/'+results.length+' passed; failures '+JSON.stringify(failures));
if(failures.length)process.exitCode=1;
