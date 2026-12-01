/* Read-only evidence report from the already-packed source, not a Lua interpreter. */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const c=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.join(root,'assets/content.json.gz.b64'),'utf8'),'base64')));
const file='actions/scripts/moves.lua',source=c.scripts[file];
assert(typeof source==='string'&&source.length>1000,'Packed original move source missing');
const starts=[...source.matchAll(/(?:if|elseif)\s+(\w+)\s*==\s*['"]([^'"]+)['"]\s+then/g)];
const reserved=new Set([3,4,9,10,12,13,15,16,21,195,196]);
for(const r of Object.values(c.ballRules))for(const n of [r.oncatch,r.onfail])if(n!==undefined&&n!==null&&n!=='')reserved.add(Number(n));
const sheets=new Set([...reserved].map(n=>c.effects[n]?.src).filter(Boolean));
for(const [n,m]of Object.entries(c.effects))if(sheets.has(m.src))reserved.add(Number(n));
const lineAt=i=>source.slice(0,i).split('\n').length;
const rows=starts.map((m,i)=>{
 const end=starts[i+1]?.index??source.length,block=source.slice(m.index,end),name=m[2].toLowerCase(),rule=c.moves[name];
 const calls=[...block.matchAll(/\b(do[A-Z]\w*|addEvent)\s*\(/g)].map(x=>x[1]);
 return {name,selector:m[1],startLine:lineAt(m.index),endLine:lineAt(end),calls,hasDelay:calls.includes('addEvent'),hasProjectile:calls.some(n=>/Distance|Shoot|Projectile/i.test(n)),hasArea:calls.some(n=>/Area|Wave/i.test(n)),effectCandidates:rule?.effects||[],reservedCandidates:(rule?.effects||[]).filter(n=>reserved.has(n)),block};
});
const samples=new Set(['absorb','thunder shock','quick attack','thunder wave','iron tail','thunder','agility','tackle','string shot','poison sting','gust','confusion','sleep powder','stun spore','acid','ember','water gun','vine whip']);
const stats={sourceFile:file,sha256:crypto.createHash('sha256').update(source).digest('hex'),sourceBlocks:rows.length,exportedRules:Object.keys(c.moves).length,withDelay:rows.filter(r=>r.hasDelay).length,withProjectile:rows.filter(r=>r.hasProjectile).length,withArea:rows.filter(r=>r.hasArea).length,withReservedCandidates:rows.filter(r=>r.reservedCandidates.length).length};
const dirs=path.join(root,'test-results');fs.mkdirSync(dirs,{recursive:true});
fs.writeFileSync(path.join(dirs,'source-move-audit.json'),JSON.stringify({stats,rows:rows.map(({block,...r})=>r)},null,2));
const sampleRows=rows.filter(r=>samples.has(r.name));
const helpers=[];
for(const [name,script] of Object.entries(c.scripts))if(name.startsWith('lib/'))for(const m of script.matchAll(/\bfunction\s+(doDamageElement\w*|doEffect\w*|doSendMagicEffectArea\w*)\s*\([^)]*\)/g))helpers.push({file:name,signature:m[0]});
const snippets=sampleRows.map(r=>r.name+' (lines '+r.startLine+'-'+r.endLine+')\n'+r.block.slice(0,4500)).join('\n---\n');
fs.writeFileSync(path.join(dirs,'source-move-samples.txt'),JSON.stringify(helpers,null,2)+'\n'+snippets);
const delayed=rows.filter(r=>r.hasDelay);
fs.writeFileSync(path.join(dirs,'source-delayed-moves.txt'),delayed.map(r=>r.name+' (lines '+r.startLine+'-'+r.endLine+')\n'+r.block).join('\n---\n'));
console.log('SOURCE_DELAYED_INDEX '+JSON.stringify(delayed.map(({name,startLine,endLine,calls})=>({name,startLine,endLine,calls:[...new Set(calls)]}))));
for(const r of delayed.filter(r=>r.name!=='gust').sort((a,b)=>a.block.length-b.block.length).slice(0,16))console.log('SOURCE_TIMED_SAMPLE '+r.name+' lines '+r.startLine+'-'+r.endLine+'\n'+r.block);
console.log('SOURCE_MOVE_AUDIT '+JSON.stringify(stats));
console.log('SOURCE_HELPERS '+JSON.stringify(helpers));
for(const name of ['lib/area function.lua','lib/doDamageElement.lua','lib/move effect.lua']){const script=c.scripts[name];if(script)console.log('SOURCE_AREA_HELPER '+name+'\n'+script.slice(0,14000));}
const areaFiles=Object.entries(c.scripts).filter(([name,script])=>(name.startsWith('lib/')||name===file)&&/\barea_(?:3x3|2x2|wave|T|3_dir)\s*=/.test(script));
for(const [name,script] of areaFiles){const matches=[...script.matchAll(/\b(area_(?:3x3|2x2|wave|T|3_dir))\s*=\s*(\{[\s\S]{0,2000}?\}\s*\})/g)];for(const m of matches)console.log('SOURCE_AREA_MATRIX '+name+' '+m[0]);}
for(const r of sampleRows)console.log('SOURCE_MOVE '+r.name+' lines '+r.startLine+'-'+r.endLine+'\n'+r.block.slice(0,1800));
assert(rows.length>=200&&sampleRows.some(r=>r.name==='absorb')&&sampleRows.some(r=>r.name==='thunder shock'),'Expected starter source blocks not found');
console.log('PASS read-only source move evidence inventory; counts are lexical indicators, not runtime parity');
