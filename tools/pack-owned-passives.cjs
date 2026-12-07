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
 waterpulse:{sha256:'7dd8679cd47a2785844a5e42ca8ef7709c34b77d8537a2209041072e88cc7a6c',condition:'awake',dispatch:'timed',innerChance:50,helper:'water'},
 // Fifth source-reviewed batch: reuse existing timed/sequence and status dispatch only.
 discharge:{sha256:'0560a1e735fe215f7b31c088e65f2dcec52a52fc9c5490be17d942cdd3019b46',condition:'awake',dispatch:'timed',innerChance:35,helper:'electric'},
 focusblast:{sha256:'40a6672ad857299a77bc42ecb4f50557fd3277b30676435427882f759e16fd2b',condition:'awake',dispatch:'timed',innerChance:40,helper:'fighting'},
 multipunch:{sha256:'3f245b535b7dabacb6e8c456459ecf64ba366b8fd4e80e69dd583e34ad6a5a2e',condition:'awake',dispatch:'timed',innerChance:30,helper:'fighting'},
 triplekick:{sha256:'4007196f5bb07eea5af8f30dd98eff6af749f858ac31a34e33a600b549d85509',condition:'awake',dispatch:'timed',innerChance:45,helper:'fighting'},
 triplepunch:{sha256:'0790741cc9185aaccba694c04d6c5f8a9dd0dc2af516c9b08bc21b081826a5ef',condition:'awake',dispatch:'timed',innerChance:45,helper:'fighting'},
 vitalthrow:{sha256:'5e2543f7cb545d1780d383de2e8c7d1f7f3b767d5c4d2a2b87902ffba64edcc5',condition:'awake',dispatch:'timed',innerChance:35,helper:'fighting'},
 drillrun:{sha256:'5bf59918c34ce4f455f0164e971bc1f635a4d11c36f125f05e12d106b3edb988',condition:'awake',dispatch:'timed',innerChance:40,helper:'ground'},
 sandattack:{sha256:'0ad1c6e24722a2f7b68c43d01363567769eb15436506fa6e142989b780d92e21',condition:'awake',dispatch:'timed',innerChance:30,helper:'ground'},
 smokescreen:{sha256:'e84fb94cbf2baad13ee55676385fe6efebf705d4d7597f6e4d5e12de928be3fa',condition:'awake',dispatch:'timed',innerChance:50,helper:'ground'},
 doubleslap:{sha256:'60378f9d852968bdc2db6b19a669f24210c565e1262e07064dde5df23bfa6a75',condition:'awake',dispatch:'timed',innerChance:50,helper:'normal'},
 furyswipes:{sha256:'c44d2859db5220d2963b64dc3bdfbc306b8eb9e5b87d11b395a0cb0c960ec3ab',condition:'awake',dispatch:'timed',innerChance:50,helper:'normal'},
 venoshock:{sha256:'83d37e665d3030a37354e8ca2aa0013d3e3077438c76a607f98244b26279e9e8',condition:'awake',dispatch:'timed',innerChance:25,helper:'poison'},
 sing:{sha256:'cfdb35fd1865f4c07bbe2140a44e6a7a2e2c38ba1592d88a87345b707c81e389',condition:'awake',dispatch:'status',innerChance:35,helper:'normal'},
 hypnosis:{sha256:'f65d4c3f5a2f9f2edbee27d032075dc207872acb61b49504ea636a7a06bce7b7',condition:'awake',dispatch:'status',innerChance:30,helper:'psychic'},
 supersonic:{sha256:'271eb904b60bf6f3d3c7b50a21e1441349f601c3849f39e67a4df6ddafe50de0',condition:'awake',dispatch:'status',innerChance:30,helper:'normal'},
 lovelykiss:{sha256:'4410315832cea4a3055c838533e13dfaa7aafa9535a39ba4ca38139b56e05abb',condition:'awake',dispatch:'status',innerChance:30,helper:'normal'},
 // Sixth batch: explicit reviewed direct-damage source gates only.
 thundershock:{sha256:'0b7a0ad55182e3601e4627ebf8742c2629d697f735639bf33bf68dc246f39fb7',condition:'awake',dispatch:'direct',innerChance:50,helper:'electric'},
 quickattack:{sha256:'1edc349ded25f7c3e405531e219f010e770535f13e8574ab83454c09457e9a1d',condition:'awake',dispatch:'direct',innerChance:45,helper:'normal'},
 tackle:{sha256:'0e83f5f43d179e15d368af6ffca36773386125b52ae62256dd184164626715b4',condition:'awake',dispatch:'direct',innerChance:45,helper:'normal'},
 irontail:{sha256:'849293bd9cfa83daa5b1d68d4d554877d368ec1f142fbeed70abce9bbc570894',condition:'awake',dispatch:'direct',innerChance:45,helper:'normal'},
 metalclaw:{sha256:'618dde20292e66c903826e66eb8b1a599d6bffcee5adc7da9e07548e9785eb09',condition:'awake',dispatch:'direct',innerChance:50,helper:'steel'},
 crabhammer:{sha256:'b889e3c8def49d9402fb2515223da279e7123a006d84c494b516195d28318edf',condition:'awake',dispatch:'direct',innerChance:45,helper:'water'},
 watergun:{sha256:'6eeb66a15eb01e371d1492cce41a54d5c84cc800001ced93a339262277f3fca3',condition:'awake',dispatch:'direct',innerChance:40,helper:'water'},
 vinewhip:{sha256:'401434e22349b2b45b6ac7d495b71934d96affe822e53da13d338376905e196c',condition:'awake',dispatch:'direct',innerChance:45,helper:'grass'},
 supervines:{sha256:'2c7b08538f0f28cb1477be00ba6ee5f91bb64f5246d1afe17cae1119d89a51d3',condition:'awake',dispatch:'direct',innerChance:45,helper:'grass'},
 eggbomb:{sha256:'1a5fd55c0b30c77d0bbe135092a383f042ed3b145a2d5e0739ba197d26abf74e',condition:'awake',dispatch:'direct',innerChance:50,helper:'normal'},
 waterball:{sha256:'2a6c68f1392b8b252be0251da571355badbd4d5379db33a38d15d07ce4bb65fe',condition:'awake',dispatch:'direct',innerChance:45,helper:'water'},
 magnetbomb:{sha256:'f93a6d4cf796f833582da4eb388c44d4214824dd3fcec57fcc39a87084db5d19',condition:'awake',dispatch:'direct',innerChance:35,helper:'steel'},
 bulletpunch:{sha256:'ae60355103d0288a8e4fa2f2819b5b2c0594bd49ce53633d2f206585033054d5',condition:'awake',dispatch:'direct',innerChance:45,helper:'steel'},
 earthpower:{sha256:'b66c9ff87a5093d190261a4701ea7d190513f1fd09cfb94a359987e6b22fc008',condition:'awake',dispatch:'direct',innerChance:40,helper:'ground'},
 electroball:{sha256:'75b029a22da8ef2cd44048ed510f25aaf340480494039c91651737808efc589f',condition:'awake',dispatch:'direct',innerChance:35,helper:'electric'},
 fireball:{sha256:'a3fb2ca31b511aa63c5063c2da37e443ede8c6a7f0eb552b3dea55238adfc971',condition:'awake',dispatch:'direct',innerChance:45,helper:'fire'},
 flamethrower:{sha256:'a51d984a05b14eaebff4bc74432a1869f4a149aee8c872d767f6385821b57fa1',condition:'awake',dispatch:'direct',innerChance:45,helper:'fire'},
 icebeam:{sha256:'cd25b86638c30fe90364ec175683219b44c38931dbadb2f333d029a540090d41',condition:'awake',dispatch:'direct',innerChance:40,helper:'ice'},
 psybeam:{sha256:'20f98157035d241df9c03f7994e9882b9e5805eeb3078b115e0e5e6bddfd57c3',condition:'awake',dispatch:'direct',innerChance:40,helper:'psychic'},
 chargebeam:{sha256:'67c3b08cd37cbca5453358a9df2b5f0a35261ec96af8edf8c924b5f88161e1a1',condition:'awake',dispatch:'direct',innerChance:30,helper:'electric'},
 zapcannon:{sha256:'34df86f95bf8b2dbba6476d33daf73ec61bc3aae4dc2849816d66ae6d6b00235',condition:'awake',dispatch:'direct',innerChance:30,helper:'electric'},
 aurorabeam:{sha256:'a2ea7f308b9cec245e08e2b1283d6521a6fb1377f6ebe95ebdb5af97002a4516',condition:'awake',dispatch:'direct',innerChance:40,helper:'ice'},
 round:{sha256:'e10148545a076355b7ff16b5aaa9a5ab7615eeef6122fcd3ddc636cac2e6b54c',condition:'awake',dispatch:'direct',innerChance:40,helper:'normal'},
 dizzypunch:{sha256:'4cde5dbf120f2b2bf197167888eb3a073f59fff6cefd94a02c992cac29ca225a',condition:'awake',dispatch:'direct',innerChance:45,helper:'normal'},
 mudbomb:{sha256:'4ef846d70fe513364511e3a16eb6c603e4328eb68276f2364119fd3676ab3447',condition:'awake',dispatch:'direct',innerChance:35,helper:'ground'}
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
