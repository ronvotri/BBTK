/* Source-only evidence for owned auto-cast migration. Never run archived Lua. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function loadSpells(root){
 const dir=path.join(root,'assets/source-spells'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')),enc=fs.readFileSync(path.join(dir,manifest.pack.file));
 assert.equal(sha(enc),manifest.pack.sha256,'Original spell archive integrity');
 const raw=z.gunzipSync(Buffer.from(enc.toString('ascii'),'base64'));assert.equal(sha(raw),manifest.pack.decodedSha256);
 return JSON.parse(raw).files;
}
// Exact reviewed spell bodies, including source condition and callback.
const reviewed=Object.freeze({
 sleeptalk:{sha256:'af39b6986c7fd8d52bf0d601b989b7fd911de6e71e7c7f6e2c022aa8da6cd2bb',condition:'sleep',dispatch:'special',innerChance:50},
 skystorm:{sha256:'7befbf70c870e40b05299d353cf5029a287882dfee147917ef12737dba599a9d',condition:'awake',dispatch:'timed',innerChance:35,helper:'dragon'},
 rage:{sha256:'075808588499276074d37d670abc7d8919d5b0f397e2adfc5108afaf48568bf3',condition:'awake',dispatch:'buff',innerChance:25,helper:'dragon'},
 defensecurl:{sha256:'8036683adfdc1af7fb3c5496f965409641eb985dfbe8f01663e707e9b1186f6d',condition:'awake',dispatch:'buff',innerChance:30,helper:'normal'},
 harden:{sha256:'0d75489f1e0efdb42ed6103141fc5ca182e35d4be77effd1308dc66793af478e',condition:'awake',dispatch:'buff',innerChance:30,helper:'normal'},
 calmmind:{sha256:'2117a246412661364227a4ad5ddda858acc10811d5682c0a016cdf6f273c491b',condition:'awake',dispatch:'buff',innerChance:25,helper:'psychic'},
 focus:{sha256:'cc7623392c61228f62008a277281af1263ab3da8575ece476bd84c58a5fa3d6e',condition:'awake',dispatch:'buff',innerChance:35,helper:'normal'},
 protect:{sha256:'7005330f8052b2da363addccba56dc9fbd6a2c80bc85af95887e92851b51a2b7',condition:'awake',dispatch:'buff',innerChance:40,helper:'normal'},
 reflect:{sha256:'a05bb9061b47ee586d45f3a41a311713d86a2b78fc4034f06a5d02597934cf4d',condition:'awake',dispatch:'buff',innerChance:50,helper:'psychic'},
 recover:{sha256:'f0e999098f86b742d5a887f70e310a6312e5f5eef1f417d05aeba5fa115e9798',condition:'injured',dispatch:'heal',innerChance:35,helper:'normal'},
 // Exact onCastSpell RNG gates; runtime shares existing active timeline/status implementation.
 furycutter:{sha256:'8f098a15be6e6d435913411fe4639eb573c862e43256bc6fdcd58956181165a6',condition:'awake',dispatch:'timed',innerChance:40,helper:'bug'},
 pinmissile:{sha256:'9d1b7fce0216be8c2e64e6f03188b95ac95e9578233ada092842c988b32f271f',condition:'awake',dispatch:'timed',innerChance:40,helper:'bug'},
 twister:{sha256:'1b3691e5a242baabc09f8a70cf38597959323b02891ec65b6bb21c2596b299e8',condition:'awake',dispatch:'timed',innerChance:30,helper:'dragon'},
 fireblast:{sha256:'498f7d8eab6eddf41e80719aa8191e5b56ca06a9fb58cf32ac214766a85a8eb9',condition:'awake',dispatch:'timed',innerChance:35,helper:'fire'},
 whirlwind:{sha256:'3aa1ccb9b8cc0c96d846bf304ccabeb971b00afa0445f5f086556f275eed3e50',condition:'awake',dispatch:'timed',innerChance:35,helper:'flying'},
 petaldance:{sha256:'098bf6d2182f5875f91280c051efe74513ef5676877adbb5bb862c97768cba71',condition:'awake',dispatch:'timed',innerChance:45,helper:'grass'},
 solarbeam:{sha256:'397cd5cae104567d322dc308e01bc10f9346a2b9b5eacb2f2c3c61eb29d4d323',condition:'awake',dispatch:'timed',innerChance:35,helper:'grass'},
 earthquake:{sha256:'1630a58221ab681c7fd24e148ed6c9117447cd89558decb55cbb86dc678e15ef',condition:'awake',dispatch:'timed',innerChance:30,helper:'ground'},
 blizzard:{sha256:'5e5defd633152152cc439d3b9e2998293a185a7676c6730549ff1b458ce54278',condition:'awake',dispatch:'timed',innerChance:35,helper:'ice'},
 poisongas:{sha256:'3f5e33cd1645b23164aca2131184dd84a9aa78aae036edbbf6939c9549e974d9',condition:'awake',dispatch:'timed',innerChance:30,helper:'poison'},
 rockslide:{sha256:'dc0545b46b4c925ceca0d581e4dbd178e97c0a5d4107dd68e1aef15adecb5417',condition:'awake',dispatch:'timed',innerChance:40,helper:'rock'},
 roar:{sha256:'9067d2f139f4a494d5152682678f5420791cd251ec3ee0d7af738ece09de5e01',condition:'awake',dispatch:'status',innerChance:35,helper:'normal'},
 poisonpowder:{sha256:'b3ccde2ff0ead3038659405cca7f6da697786a2850bab422f5e68a264805b008',condition:'awake',dispatch:'status',innerChance:30,helper:'poison'},
 // Fourth source-reviewed batch: existing timed/sequence active dispatch only.
 darkpulse:{sha256:'22bed4c9b6752c45beb66a0f8e611cf8d4d37473076a2d7f608426ea7ba54eae',condition:'awake',dispatch:'timed',innerChance:40,helper:'dark'},
 thunderbolt:{sha256:'9cd12834dbe7effb591c6fa10ba0255bb779b7a67c8127e551b7b341f1254c52',condition:'awake',dispatch:'timed',innerChance:40,helper:'electric'},
 flameburst:{sha256:'2d52f8bff31a3f9bc51b853fda52de33ff478c4e5481a79d67939ce272be18d8',condition:'awake',dispatch:'timed',innerChance:40,helper:'fire'},
 overheat:{sha256:'b9974d57ad97504ddc11555f9787490e3e56421242e75609a99f6afa3eebb1d8',condition:'awake',dispatch:'timed',innerChance:40,helper:'fire'},
 aeroblast:{sha256:'c4dcdc373b6ed2ed8c947d44f5227174372eac31d4efede3c9025ad8eb58c6ae',condition:'awake',dispatch:'timed',innerChance:35,helper:'flying'},
 gust:{sha256:'adfbfce53fb06d0cce5982ba59871f74245f46c47c61a8d00ecee3a39a7c1608',condition:'awake',dispatch:'timed',innerChance:40,helper:'flying'},
 bulletseed:{sha256:'94db54ba19805f9a0d658cd240d74703cae6b7132618e569e03fcf0251843f22',condition:'awake',dispatch:'timed',innerChance:40,helper:'grass'},
 bulldoze:{sha256:'de7dd12ff5876ca43dafcfa9543537c43991af8de80de302c609387b48aba455',condition:'awake',dispatch:'timed',innerChance:35,helper:'ground'},
 swift:{sha256:'183d198f29c038f98b8b63b229d9eed3a56fa0407b0c999d81fbb2396417bb63',condition:'awake',dispatch:'timed',innerChance:50,helper:'normal'},
 ancientpower:{sha256:'1f6206b715cae7d1f92c6482c77a2e609854ea7d55e042173a8477bf7ca468af',condition:'awake',dispatch:'timed',innerChance:45,helper:'rock'},
 rockblast:{sha256:'37d5dd0559a6ef9ee98cc0fa1ac6073a9195b9a9efa1620a56fb08fef2adacfc',condition:'awake',dispatch:'timed',innerChance:35,helper:'rock'},
 rocktomb:{sha256:'bd366182efc12315192f817c03348a3ae9632250f6991b876283ac0861afd8b7',condition:'awake',dispatch:'timed',innerChance:30,helper:'rock'},
 brine:{sha256:'78dbfab263d49c8a2ebe9cd05815615e072f63972461e9a2c2c0fad48f878871',condition:'awake',dispatch:'timed',innerChance:40,helper:'water'},
 bubblebeam:{sha256:'ae8f715aa4a43b629e49846799ed294a0d2b87145c746495fe45f4b30fd0b504',condition:'awake',dispatch:'timed',innerChance:50,helper:'water'},
 hydrocannon:{sha256:'21d9050a1a87a87001d990454492fefa77cff1e4b8da8eb39637ca95cd663e53',condition:'awake',dispatch:'timed',innerChance:45,helper:'water'},
 waterpulse:{sha256:'7dd8679cd47a2785844a5e42ca8ef7709c34b77d8537a2209041072e88cc7a6c',condition:'awake',dispatch:'timed',innerChance:50,helper:'water'}
});
function helperEvidence(root){
 const dir=path.join(root,'assets/original-library'),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).sources,enc=fs.readFileSync(path.join(dir,m.file));assert.equal(sha(enc),m.sha256);
 const raw=z.gunzipSync(Buffer.from(enc.toString('ascii'),'base64'));assert.equal(sha(raw),m.decodedSha256);
 const entry=JSON.parse(raw).files['data/lib/vocation.lua'],bytes=Buffer.from(entry.rawBase64,'base64'),body=bytes.toString('latin1');
 assert.equal(sha(bytes),'563a8897f6f37fa81bdeed982dc9e6f6dfb6b7eade2685c6fbcc14c279c4d792');
 assert(/if getPokeMoves\(getPokeName\(cid, 1\)\) then\s+per = 0/.test(body)&&/else\s+per = 1/.test(body),'original companion learned-move gate');
 return {source:'data/lib/vocation.lua',sha256:entry.sha256,originalLearnedMoveMultiplier:0,offlineDesignatedPassiveMultiplier:1};
}
function attrs(text){return Object.fromEntries([...String(text).matchAll(/([a-zA-Z][\w]*)\s*=\s*(["'])(.*?)\2/g)].map(m=>[m[1].toLowerCase(),m[3]]));}
function attackRows(content,species){
 const def=content.monsterDefinitions?.[species];if(!def)return [];
 const path='monster/'+def.source.replace(/^monster\//i,''),raw=Object.entries(content.monsterArchive||{}).find(([p])=>p.toLowerCase()===path.toLowerCase())?.[1];
 if(!raw)return [];
 const block=raw.match(/<attacks\b[^>]*>([\s\S]*?)<\/attacks>/i)?.[1]||'';
 return [...block.matchAll(/<attack\b([^>]*?)(?:\/?>)/gi)].map(m=>({...attrs(m[1]),source:path}));
}
function pack(root,content,species){
 const files=loadSpells(root),scriptCandidates={};
 for(const [source,row] of Object.entries(files)){
  if(!/\.lua$/i.test(source))continue;
  const raw=Buffer.from(row.rawBase64,'base64');assert.equal(sha(raw),row.sha256,source);
  const body=raw.toString('latin1'),name=norm(source.split('/').at(-1).replace(/\.lua$/i,''));
  const helper=body.match(/math\.random\(\s*1\s*,\s*100\s*\)\s*<=\s*(\d+)\s*\*\s*getChanceCast\(\s*cid\s*,\s*['"]([^'"]+)['"]\s*\)/i);
  const simple=body.match(/math\.random\(\s*1\s*,\s*100\s*\)\s*<=\s*(\d+)/i);
  if(helper||simple){const info={source,sha256:row.sha256,innerChance:Number((helper||simple)[1]),helper:helper?.[2]||null,conditionLine:body.split(/\r?\n/).find(s=>s.includes((helper||simple)[0]))?.trim()||''};(scriptCandidates[name]||(scriptCandidates[name]=[])).push(info);}
 }
 const verified={};
 for(const [name,rule] of Object.entries(reviewed)){
  const script=scriptCandidates[name]?.find(s=>s.sha256===rule.sha256);
  assert(script&&script.innerChance===rule.innerChance&&(script.helper||null)===(rule.helper||null),'Reviewed Lua gate mismatch '+name);
  if(rule.condition==='sleep')assert(/isSleep\(cid\)/.test(script.conditionLine)&&/isFreeze\(cid\) or isSilence\(cid\)/.test(script.conditionLine));
  verified[name]={...rule,script:script.source};
 }
 const result={schema:1,rules:{},audit:{scriptCandidates,registered:[],reviewed:Object.keys(verified),helper:helperEvidence(root)}};
 for(const s of species){
  const attacks=attackRows(content,s.key);
  for(const row of attacks){
   const name=norm(row.name),script=scriptCandidates[name];
   if(!script?.length)continue;
   const chance=row.chance===undefined?100:Number(row.chance),interval=Number(row.speed??row.interval??2000);
   if(!Number.isFinite(chance)||chance<0||chance>100||!Number.isFinite(interval)||interval<=0)continue;
   result.audit.registered.push({species:s.key,move:row.name,source:row.source,chance,interval,script});
   const rule=verified[name];
   if(rule&&chance>0)(result.rules[s.key]||(result.rules[s.key]={}))[name]={...rule,chance,interval,source:row.source};
  }
 }
 assert(result.rules.snorlax?.sleeptalk,'Registered Snorlax Sleep Talk XML row missing');
 assert(result.rules.dragonite?.skystorm,'Registered Dragonite Sky Storm XML row missing');
 return result;
}
module.exports={pack,attackRows,reviewed};
