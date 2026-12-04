/* Source clock/ambient evidence inventory. Never executes Lua or imports the engine. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function unpack(dir,meta){
 const encoded=read(dir+'/'+meta.file);assert.equal(sha(encoded),meta.sha256,dir+' pack');
 const bytes=zlib.gunzipSync(Buffer.from(encoded.toString('ascii'),'base64'));assert.equal(sha(bytes),meta.decodedSha256,dir+' decoded');
 return JSON.parse(bytes);
}
const library=json('assets/original-library/manifest.json'),spells=json('assets/source-spells/manifest.json');
const rawLibrary=unpack('assets/original-library',library.sources).files;
const rawSpells=unpack('assets/source-spells',spells.pack).files;
assert.equal(Object.keys(rawLibrary).length,library.sources.files);
assert.equal(Object.keys(rawSpells).length,spells.scripts);
const contentBytes=zlib.gunzipSync(Buffer.from(read('assets/content.json.gz.b64').toString('ascii'),'base64'));
const content=JSON.parse(contentBytes);assert(content.scripts&&typeof content.scripts==='object');
// Match src/world.js prepare(): data.originalScripts = pack.scripts.
// The base data asset has no originalScripts until this world pack is loaded.
const worldManifest=json('assets/world-parts.json');
const worldBytes=zlib.gunzipSync(Buffer.from(worldManifest.parts.map(p=>read('assets/world-parts/'+p).toString('ascii')).join(''),'base64'));
assert.equal(sha(worldBytes),worldManifest.sha256,'original world pack');
const worldPack=JSON.parse(worldBytes.toString('utf8'));
const npcScripts=worldPack.scripts;
assert(npcScripts&&typeof npcScripts==='object'&&!Array.isArray(npcScripts),'packed world NPC Lua');
assert(typeof npcScripts['time maker.lua']==='string','known Time Maker NPC script missing');
assert(typeof npcScripts['ronny.lua']==='string','known Ronny NPC script missing');
const strong=/\b(?:getWorldTime|getTibiaTime|getFormattedWorldTime|getWorldLight|doSetWorldLight|setWorldLight|doSetCreatureLight|setCreatureLight|doSetItemLight|setItemLight|sendWorldLight|sendWorldTime|Game\.getWorldTime|Game\.getWorldLight|lightHourDelta|lightHour|lightLevel|SUNRISE|SUNSET|LIGHT_LEVEL_DAY|LIGHT_LEVEL_NIGHT|EVENT_LIGHTINTERVAL|checkLight|defaultWorldLight)\b/g;
const related=/\b(?:isNight|isDay|isDaytime|isNighttime|timeOfDay|dayTime|nightTime|lightState|CONDITION_LIGHT|CONDITION_PARAM_LIGHT_LEVEL|CONDITION_PARAM_LIGHT_COLOR)\b/g;
const realtime=/\bos\.(?:time|date|clock)\s*\(/g;
// Broad lexical candidates, not actual registration or unlock evidence.
const shaderSymbol=/\b\w*shader\w*\b|\b(?:map|outfit)_(?:default|rainbow)\b|\b(?:rainbow|brazil|sweden|stars|gold)\.png\b/gi;
function scanShader(text){
 const lines=text.split(/\r?\n/),hits=[];
 for(let i=0;i<lines.length;i++){
  const symbols=[...new Set([...lines[i].matchAll(shaderSymbol)].map(m=>m[0]))];
  if(symbols.length)hits.push({line:i+1,symbols,context:lines.slice(Math.max(0,i-4),i+9).join('\n')});
 }
 return hits;
}
assert.deepEqual(scanShader('g_shaders.createShader("map_rainbow")')[0].symbols,['g_shaders','createShader','map_rainbow']);
assert.equal(scanShader('gold = 10 -- stars').length,0);
function scanText(text){
 const lines=text.split(/\r?\n/),hits=[];
 for(let i=0;i<lines.length;i++){
  const line=lines[i],symbols=[...new Set([...line.matchAll(strong)].map(m=>m[0]))],candidates=[...new Set([...line.matchAll(related)].map(m=>m[0]))];
  if(symbols.length||candidates.length)hits.push({line:i+1,symbols,candidates,context:lines.slice(Math.max(0,i-5),i+18).join('\n')});
 }
 return {hits,realtimeReferences:[...text.matchAll(realtime)].length};
}
assert.deepEqual(scanText('local x = getWorldTime()\nfunction getTibiaTime()').hits.map(h=>h.symbols),[['getWorldTime'],['getTibiaTime']]);
assert.equal(scanText('local time = os.time()\nlocal label = "Time Maker"\ngetWorldTimeExtra()').hits.length,0);
assert.equal(scanText('if isNight() then').hits[0].candidates[0],'isNight');
const docs=[];
function add(origin,file,text,digest){
 if(!/\.(lua|xml|cpp|c|h|hpp|otmod|otui|otml)$/i.test(file)||typeof text!=='string')return;
 const result=scanText(text);docs.push({origin,path:file,sha256:digest,...result,shaderHits:scanShader(text)});
}
for(const [file,e]of Object.entries(rawLibrary)){
 const bytes=Buffer.from(e.rawBase64,'base64');assert.equal(sha(bytes),e.sha256,file);add('original-library',file,bytes.toString('latin1'),e.sha256);
}
for(const [file,e]of Object.entries(rawSpells)){
 const bytes=Buffer.from(e.rawBase64,'base64');assert.equal(sha(bytes),e.sha256,file);add('source-spells',file.startsWith('data/')?file:'data/'+file,bytes.toString('latin1'),e.sha256);
}
for(const [file,text]of Object.entries(content.scripts))if(typeof text==='string')add('packed-gameplay',file.startsWith('data/')?file:'data/'+file,text,sha(Buffer.from(text)));
for(const [file,text]of Object.entries(npcScripts))if(typeof text==='string')add('packed-npc','data/npc/scripts/'+file,text,sha(Buffer.from(text)));
const localEvidence=require('./local-source-036.cjs').read(root);
for(const [file,e]of Object.entries(localEvidence.files)){const bytes=Buffer.from(e.rawBase64,'base64');add('local-source-036',file,bytes.toString('latin1'),e.sha256);}
const hits=docs.flatMap(d=>d.hits.map(h=>({origin:d.origin,path:d.path,sha256:d.sha256,...h})));
const direct=hits.filter(h=>h.symbols.length);
assert(direct.some(h=>h.origin==='original-library'&&h.symbols.includes('getWorldTime')),'known world time API missing');
assert(direct.some(h=>h.origin==='original-library'&&h.symbols.includes('doSetCreatureLight')),'known Flash API missing');
const helper=docs.find(d=>d.origin==='original-library'&&/\/050-function\.lua$/i.test(d.path));
assert(helper,'known source helper missing');
const engineFiles=docs.filter(d=>/\.(cpp|c|h|hpp)$/i.test(d.path)).map(d=>({origin:d.origin,path:d.path}));
const counts={};
for(const d of docs){const c=counts[d.origin]||(counts[d.origin]={files:0,filesWithClockOrLight:0,lexicalHits:0,realtimeReferences:0});c.files++;if(d.hits.length)c.filesWithClockOrLight++;c.lexicalHits+=d.hits.length;c.realtimeReferences+=d.realtimeReferences;}
const report={schema:1,scope:'Lexical source inventory, includes duplicate path variants from separate packs; not a Lua execution trace or proof of absence outside archives.',packs:{originalLibrary:library.sources.sha256,sourceSpells:spells.pack.sha256,packedContent:sha(contentBytes),packedWorld:worldManifest.sha256},counts,engineFiles,directReferences:direct.length,relatedReferences:hits.length-direct.length,helper:helper.hits,npcScriptCount:Object.values(npcScripts).filter(s=>typeof s==='string').length,hits,remaining:['Recover exact original engine clock and light scheduler/constants, plus custom overrides.','Review all getTibiaTime consumers and helper conditions before touching gameplay.','Trace recall/condition removal and actual map-view ambient/floor logic.','Keep real-time os.time/os.date separate from the simulated world clock.'],runtimeChanged:false};
const dir=path.join(root,'test-results');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'world-clock-source-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log('WORLD CLOCK INVENTORY '+JSON.stringify({counts,engineFiles,npcScriptCount:report.npcScriptCount,directReferences:report.directReferences,relatedReferences:report.relatedReferences}));
console.log('WORLD CLOCK HELPER '+JSON.stringify(helper.hits));
const seen=new Set(),unique=direct.filter(h=>{const k=h.path+':'+h.line+':'+h.symbols.join(',');if(seen.has(k))return false;seen.add(k);return true;});
const rank=h=>h.symbols.some(s=>/WorldTime|TibiaTime|WorldLight|lightHour|SUNRISE|SUNSET|checkLight/.test(s))?0:1;
unique.sort((a,b)=>rank(a)-rank(b)||a.path.localeCompare(b.path)||a.line-b.line);
for(const h of unique.slice(0,40))console.log('WORLD CLOCK SOURCE '+JSON.stringify({...h,context:h.context.slice(0,2200)}));
for(const h of hits.filter(h=>!h.symbols.length).slice(0,30))console.log('WORLD CLOCK RELATED '+JSON.stringify({...h,context:h.context.slice(0,2200)}));
console.log('PASS source clock lexical inventory; no gameplay/day-night gating changes');

const shaderHits=docs.flatMap(d=>d.shaderHits.map(h=>({origin:d.origin,path:d.path,sha256:d.sha256,...h})));
const clientPaths=[...new Set([...Object.keys(rawLibrary),...Object.keys(localEvidence.files)].filter(p=>/^OTClient\//i.test(p)))].sort();
const clientModuleSources=clientPaths.filter(p=>/\.(lua|otmod|otui|otml|cpp|c|h|hpp)$/i.test(p));
const shaderReport={schema:1,scope:'Lexical inventory plus recovered local literal registration; no server entitlement or unarchived engine proof.',packs:report.packs,scannedRecords:docs.length,clientPaths,clientModuleSources,hits:shaderHits,confirmedBindings:require('./local-source-036.cjs').registration(root),runtimeChanged:false};
fs.writeFileSync(path.join(dir,'shader-binding-source-audit.json'),JSON.stringify(shaderReport,null,2)+'\n');
console.log('SHADER BINDING INVENTORY '+JSON.stringify({records:shaderReport.scannedRecords,clientPaths,clientModuleSources,candidateLines:shaderHits.length}));
for(const h of shaderHits.slice(0,40))console.log('SHADER BINDING CANDIDATE '+JSON.stringify({...h,context:h.context.slice(0,1800)}));
