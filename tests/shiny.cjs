'use strict';
const assert=require('assert/strict'),fs=require('fs'),vm=require('vm'),z=require('zlib');
const {World,key}=require('../src/core.js');require('../src/story.js');require('../src/source-traits.js');const S=require('../src/shiny.js');
const context={};vm.createContext(context);vm.runInContext(fs.readFileSync('assets/data.js','utf8')+';globalThis.data=GAME_DATA;',context);
const contentFile=fs.readdirSync('dist').find(n=>/^content\.[a-f0-9]+\.js$/.test(n));assert(contentFile,'built content');
const encoded=JSON.parse(fs.readFileSync('dist/'+contentFile,'utf8').trim().replace(/^const CONTENT_PACK_GZIP=/,'').replace(/;$/,''));
const packed=JSON.parse(z.gunzipSync(Buffer.from(encoded,'base64')));
const manifest=packed.shinyPmdManifest,crypto=require('node:crypto'),parts=manifest.parts.map(p=>{
 const file=fs.readFileSync('dist/'+p.name,'utf8').trim(),prefix='const NATIVE_SHINY_PMD_'+p.label.toUpperCase()+'_GZIP=';
 assert(file.startsWith(prefix)&&file.endsWith(';'));const b=JSON.parse(file.slice(prefix.length,-1));
 assert.equal(crypto.createHash('sha256').update(b).digest('hex'),p.sha256);assert(file.length<24*1024*1024);
 assert(fs.readFileSync('dist/index.html','utf8').includes('src="'+p.name+'"'));assert(fs.readFileSync('dist/sw.js','utf8').includes('./'+p.name));
 return JSON.parse(z.gunzipSync(Buffer.from(b,'base64')));
});
assert.equal(packed.shinyPmd,undefined,'Core content must not contain a duplicate full Shiny bundle');
packed.shinyPmd=S.joinPmdParts(manifest,parts);
assert.throws(()=>S.joinPmdParts(manifest,parts.slice(0,2)),/Incomplete Shiny/);
assert.throws(()=>S.joinPmdParts(manifest,[parts[1],parts[0],parts[2]]),/Shiny pack identity/);
const brokenParts=[...parts];brokenParts[0]={...parts[0],normalDataSha256:'0'.repeat(64)};assert.throws(()=>S.joinPmdParts(manifest,brokenParts),/Shiny pack identity/);
const evidence=JSON.parse(fs.readFileSync('test-results/shiny-native-source-audit.json','utf8'));
const P=require('../tools/pack-shiny-outfits.cjs'),pixels=Buffer.from([20,30,40,255,0,0,0,0]);
const lookChoices=[{id:31,evidence:['lib/poke name.lua:31']},{id:32,evidence:['lib/poke name.lua:32']}],lookBase={key:'pidgey',name:'Pidgey'},lookBoth={outfits:{31:{},32:{}}};assert.equal(P.chooseLook(lookChoices,lookBoth,lookBase),null);assert.equal(P.chooseLook(lookChoices,{...lookBoth,monsterDefinitions:{'shiny pidgey':{name:'Shiny Pidgey',look:{type:32}}}},lookBase).row.id,32);assert.equal(P.chooseLook(lookChoices,{...lookBoth,monsterDefinitions:{'shiny pidgey':{name:'Shiny Pidgey',look:{type:99}}}},lookBase),null);assert.deepEqual(P.decodeRGBA(P.encodeRGBA(2,1,pixels)).pixels,pixels);assert.equal(evidence.covered.length+evidence.missing.length,151);assert.deepEqual(packed.shinyLookEvidence.byBase,evidence.byBase);
// Exact archived species XML + explicit named form/lookup agree; NPC/pose
// aliases alone cannot select a look. Crystal Onix is not a natural Shiny.
const canonicalPath='monster/pokemon/shiny/Pidgey.xml',canonicalFixture={...lookBoth,outfitNames:{31:'Shiny Pidgey',32:'Shiny Pidgey'},forms:{'shiny pidgey':{name:'Shiny Pidgey',look:32,source:canonicalPath}},monsterArchive:{[canonicalPath]:'<monster name="Pidgey"><look type="32"/></monster>','monster/pokemon/npc/shiny/Pidgey.xml':'<monster name="Pidgey"><look type="31"/></monster>'}};
assert.equal(P.chooseLook(lookChoices,canonicalFixture,lookBase).method,'canonical-archived-XML');assert.equal(P.chooseLook(lookChoices,canonicalFixture,lookBase).row.id,32);
assert.equal(P.chooseLook(lookChoices,{...canonicalFixture,forms:{'shiny pidgey':{name:'Shiny Pidgey',look:31,source:canonicalPath}}},lookBase),null);
assert.equal(P.chooseLook(lookChoices,{...canonicalFixture,outfitNames:{31:'Shiny Pidgey',32:'Other form'}},lookBase),null);
assert.equal(P.chooseLook(lookChoices,{...canonicalFixture,monsterArchive:{...canonicalFixture.monsterArchive,'monster/pokemon/shiny/pidgey.xml':'<monster name="Pidgey"><look type="31"/></monster>'}},lookBase),null);
const crystalFixture={outfitNames:{292:'Crystal Onix'},forms:{'crystal onix':{name:'Crystal Onix',look:292,source:'monster/pokemon/shiny/Onix.xml'}},monsterArchive:{'monster/pokemon/shiny/Onix.xml':'<monster name="Onix"><look type="292"/></monster>'}};
assert(!P.collect(crystalFixture,[{key:'onix',name:'Onix'}]).has('onix'));
const expectedCanonical={blastoise:495,sandshrew:886,sandslash:784,alakazam:767,tentacruel:489,golem:745,gengar:763,hypno:756,voltorb:518,electrode:516,marowak:770,scyther:525,electabuzz:497,magmar:817};
for(const [key,look] of Object.entries(expectedCanonical)){assert.equal(evidence.byBase[key],look,'verified canonical archived outfit '+key);assert(evidence.covered.find(x=>x.key===key)?.source.some(x=>x.startsWith('form:monster/pokemon/shiny/')));}
assert.notEqual(evidence.byBase.onix,292,'Crystal Onix must not enter the natural Shiny pool');
for(const row of evidence.covered){const art=packed.outfits[row.look],im=P.decodeRGBA(Buffer.from(art.src.split(',')[1],'base64'));assert.equal(im.width,art.w*art.n);assert.equal(im.height,art.h*4);assert.equal(require('crypto').createHash('sha256').update(im.pixels).digest('hex'),row.pixelSha256);}
const data=context.data;data.extraSpecies=[];const report=S.install(data,packed);
console.log('SHINY_ASSET_COVERAGE '+JSON.stringify({covered:report.covered.length,total:report.covered.length+report.missing.length,missing:report.missing.map(s=>s.name),complete:report.complete}));
fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/shiny-asset-coverage.json',JSON.stringify(report,null,2));
assert.equal(report.covered.length+report.missing.length,151);
const alternates=JSON.parse(fs.readFileSync('test-results/shiny-selected-native-variants.json','utf8')),plan=JSON.parse(fs.readFileSync('docs/shiny-candidate-plan-20261207.json','utf8'));
assert.deepEqual(packed.shinyAlternateEvidence,alternates);assert.equal(alternates.rows.length,44);assert.equal(evidence.covered.length,58);assert.equal(report.covered.length,151);assert.equal(report.missing.length,0);assert(report.complete&&report.kantoComplete);
assert.equal(packed.shinyFallback,undefined,'Do not ship obsolete partial Shiny pack');
assert(report.covered.every(r=>r.artSource==='spritecollab-pmd'&&r.look===null));
for(const row of alternates.rows){assert(!Object.hasOwn(evidence.byBase,row.key));const art=packed.outfits[row.look],im=P.decodeRGBA(Buffer.from(art.src.split(',')[1],'base64'));assert.equal(im.width,art.w*art.n);assert.equal(im.height,art.h*4);assert.equal(require('crypto').createHash('sha256').update(im.pixels).digest('hex'),row.pixelSha256);}
assert.equal(alternates.byBase.onix,1066);assert.notEqual(alternates.byBase.onix,292);
const dataHash=JSON.parse(fs.readFileSync('assets/data-parts.json','utf8')).sha256;
const F=require('../tools/pack-shiny-pmd.cjs').load(require('node:path').resolve(__dirname,'..'),data,dataHash);
assert.deepEqual(packed.shinyPmd,F.payload);
for(const r of report.covered){const form=data.extraSpecies.find(s=>s.key===r.shiny);assert(form&&form.shiny&&form.dexBase===r.key);assert.equal(form.sourceLook,null);assert.equal(form.shinyPmdKey,r.key);assert.equal(form.shinyFallbackKey,undefined);assert.equal(packed.shinyPmd.byBase[r.key].id,r.id);}
for(const key of ['oddish','gloom','vileplume','clefairy','clefable','pikachu','charizard','abra','ditto','mewtwo'])assert.equal(packed.shinyPmd.byBase[key].sourcePath,'sprite/'+String(data.species.find(s=>s.key===key).id).padStart(4,'0')+'/0000/0001');
const broken={...packed,shinyPmd:{...packed.shinyPmd,byBase:{...packed.shinyPmd.byBase}}};delete broken.shinyPmd.byBase.oddish;
assert.throws(()=>S.install({...data,extraSpecies:[]},broken),/Missing verified PMD Shiny oddish/,'Incomplete pack cannot fall back to Tibia');
const credits=fs.readFileSync('dist/CREDITS.md','utf8');assert(credits.includes('Shiny PMD sprites')&&credits.includes('4492902b5df3232a4be51b1f1bfef91a422e2361')&&credits.includes('Attribution-NonCommercial 4.0'));
console.log('SHINY_FULL_RUNTIME '+JSON.stringify({legacyNamedReserved:58,legacyAlternatesReserved:44,spritecollab:151,archiveRuntime:0,available:151,pending:0,actions:F.report.actions,cells:F.report.cells,complete:true}));
// Exercise the exact packed source rates against every built normal/Shiny Kanto
// form, rather than just seven sample species. No art or catch-data mocks.
require('../src/source-rules.js');
const captureAudit=Object.create(World.prototype);
captureAudit.catalog=Object.fromEntries([...data.species,...data.extraSpecies].map(s=>[s.key,s]));
captureAudit.data={content:packed,sourceRules:require('../assets/source-rules.json')};
captureAudit.team=[{level:74}];captureAudit.active=0;captureAudit.storageValue=()=>0;captureAudit.trainerOutfit=()=>0;
const captureRows=[],captureBalls=[2147,2642,2645,2146,12645,2644,12646].map(id=>({id,ballRate:packed.ballRules[id].ballrate,master:id===12646}));
const excluded=new Set(captureAudit.data.sourceRules.catch.fossil),legends=new Set(captureAudit.data.sourceRules.catch.legend);assert.equal(legends.size,5);
for(const s of data.species.filter(s=>s.id>=1&&s.id<=151)){
 const shinyKey=report.byBase[s.key];assert(shinyKey,'Missing actual Shiny form '+s.key);
 const variants=[{name:s.key,level:70},{name:s.key,shinyKey,level:70},{name:shinyKey,level:70}];
 const rows=variants.map(target=>captureBalls.map(ball=>captureAudit.sourceCatchPlan(target,ball)));
 const chances=rows.map(row=>row.map(plan=>captureAudit.sourceCatchChance(plan)));
 assert.deepStrictEqual(chances[1],chances[0],s.key+' Shiny parity');
 assert.deepStrictEqual(chances[2],chances[0],s.key+' direct Shiny parity');
 if(excluded.has(s.key)){assert(rows.every(row=>row.every(plan=>plan.blocked)),s.key+' source restriction');assert(chances.every(row=>row.every(p=>p===0)));}
 else{
  assert(rows.every(row=>row.every(plan=>!plan.blocked&&plan.rate>0&&plan.rate<=255)),s.key+' missing capture rate');
  const p=chances[0];assert(p.slice(0,5).every((n,i)=>n>0&&n<=.9&&(!i||n>=p[i-1])),s.key+' Ball progression');assert.equal(p[5],p[0]);assert.equal(p[6],1);
  if(s.id===83)assert.equal(rows[0][0].rate,45);
  if(s.id===63)assert.equal(rows[0][0].rate,200);
  if(legends.has(s.key)){assert.equal(rows[0][0].rate,3,s.key+' Legend catch rate');assert(p[0]>0&&p[4]>p[0]&&p[6]===1,s.key+' Legend Ball odds');}
  // Monotonic level penalty, same Shiny odds, trainer advantage and Safari/Catcher.
  for(const level of [1,5,20,70,106,255]){
   const target={name:s.key,level},base=captureAudit.sourceCatchPlan(target,captureBalls[0]);
   assert(captureAudit.sourceCatchChance(base)>0);
   assert(captureAudit.sourceCatchChance({...base,level:level+1})<=captureAudit.sourceCatchChance(base));
   assert(captureAudit.sourceCatchChance({...base,trainerLevel:Math.max(level+40,74)})>=captureAudit.sourceCatchChance(base));
   assert(captureAudit.sourceCatchChance({...base,safari:2})>=captureAudit.sourceCatchChance(base));
   assert(captureAudit.sourceCatchChance({...base,catcher:.15})>=captureAudit.sourceCatchChance(base));
   assert(captureAudit.sourceCatchChance({...base,safari:2,catcher:.15,ballRate:5})<=.90);
  }
 }
 captureRows.push({dex:s.id,key:s.key,name:s.name,shinyKey,blocked:!!rows[0][0].blocked,rate:rows[0][0].rate??null,level70Trainer74:chances[0]});
}
assert.equal(new Set(captureRows.map(r=>r.dex)).size,151);assert.equal(captureRows.length,151);
assert.equal(captureRows.filter(r=>r.blocked).length,5);
assert.equal(captureRows.filter(r=>!r.blocked).length,146);
assert.equal(Object.keys(packed.catchRates).length,250);
assert.equal(captureRows.filter(r=>legends.has(r.key)&&!r.blocked&&r.rate===3).length,5);
for(const [name,rate] of Object.entries(packed.catchRates)){
 const plan=captureAudit.sourceCatchPlan({name,level:70},captureBalls[0]);
 if(excluded.has(name))assert(plan.blocked,name);
 else {assert.equal(plan.rate,rate,name);assert(captureAudit.sourceCatchChance(plan)>0,name);}
}
assert(captureAudit.sourceCatchPlan({name:'not-a-pokemon',level:70},captureBalls[6]).blocked);
fs.writeFileSync('test-results/catch-coverage.json',JSON.stringify({species:151,shiny:151,eligible:146,blocked:5,sourceRates:250,balls:captureBalls.map(b=>b.id),rows:captureRows},null,2));
console.log('CATCH_FULL_RUNTIME '+JSON.stringify({species:151,shiny:151,eligible:146,blocked:5,sourceRates:250}));
assert.equal(S.CHANCE,.01);assert.equal(S.rollPower(()=>0),10);assert.equal(S.rollPower(()=>.999999),30);
{
 // Exhaust every equal-width RNG ticket, not an unstable Monte Carlo sample.
 const weights=Array.from({length:21},(_,i)=>21-i),counts=Array(21).fill(0);
 assert.deepEqual(S.qualityWeights,weights);assert.equal(S.qualityWeightTotal,231);
 for(let ticket=0;ticket<231;ticket++){
  let draws=0;const quality=S.rollPower(()=>{draws++;return (ticket+.5)/231;});
  assert.equal(draws,1);assert(Number.isInteger(quality)&&quality>=10&&quality<=30);counts[quality-10]++;
 }
 assert.deepEqual(counts,weights);
 let lower=0;
 for(let i=0;i<weights.length;i++){
  const upper=lower+weights[i];
  assert.equal(S.rollPower(()=>(lower+.00001)/231),10+i);
  assert.equal(S.rollPower(()=>(upper-.00001)/231),10+i);
  if(i<weights.length-1)assert.equal(S.rollPower(()=>(upper+.00001)/231),11+i);
  lower=upper;
 }
 assert.equal(S.rollPower(()=>NaN),10);assert.equal(S.rollPower(()=>-1),10);assert.equal(S.rollPower(()=>1),30);
 const rows=counts.map((weight,i)=>({quality:10+i,weight,probability:weight/231,wildEncounterProbability:S.CHANCE*weight/231}));
 fs.writeFileSync('test-results/shiny-quality-distribution.json',JSON.stringify({scheme:'descending-linear-v1',total:231,rows},null,2));
 console.log('PASS Shiny quality rarity: 231 deterministic tickets, all 21 qualities, monotonic weights, exact boundary sides, one RNG draw');
}
const tiles={};for(let x=0;x<20;x++)for(let y=0;y<20;y++)tiles[key(x,y,7)]={walk:true,art:[]};
const pikachu={key:'pikachu',id:25,name:'Pikachu',hp:35,atk:55,def:40,moves:[],dex:{}},pidgey={key:'pidgey',id:16,name:'Pidgey',hp:40,atk:45,def:40,moves:[],dex:{}};
const fixture={species:[pikachu,pidgey],spawns:[{name:'pidgey',x:9,y:7,z:7}],tiles,npcs:[],start:[7,7,7],itemCatalog:{}};
S.install(fixture,{outfitNames:{7:'Shiny Pidgey'},outfits:{7:{src:'test-only-fixture',w:32,h:32,n:1}}});assert.equal(fixture.shinyRules.missing.length,1);
S.random=()=>.5;const w=new World(fixture),a=w.wild[0],base=a.maxHp;assert(!a.shinyKey);
let seq=[.00999,.999999];w.shinyRandom=()=>seq.shift();assert(w.rollWildShiny(a));assert.equal(a.shinyPower,30);assert.equal(a.maxHp,Math.round(base*1.3));assert.equal(w.wildSpecies(a).key,'shiny pidgey');
w.shinyRandom=()=>.01;assert(!w.rollWildShiny(a));assert.equal(a.maxHp,base);assert(!a.shinyKey);
w.shinyRandom=()=>0;assert(w.rollWildShiny(a));assert.equal(a.shinyPower,10);w.damage(a,1e6);w.target=a;assert(w.catchTarget(()=>0));const m=w.team.at(-1);assert.equal(m.key,'shiny pidgey');assert.equal(m.shinyPower,10);assert.equal(w.sourceTraitValue('bonus_atk',m),10);assert.equal(w.sourceTraitValue('bonus_def',m),10);assert.equal(w.sourceCooldownMs(10,m),9000);
const restored=new World(fixture,JSON.parse(JSON.stringify(w.save())));assert.equal(restored.team.at(-1).shinyPower,10);assert.equal(restored.save().version,1);
// Existing owned quality values never enter the new random distribution.
for(let quality=10;quality<=30;quality++){const prior=JSON.parse(JSON.stringify(restored.save()));prior.team.at(-1).shinyPower=quality;const loaded=new World(fixture,prior);assert.equal(loaded.team.at(-1).shinyPower,quality);assert.equal(loaded.save().team.at(-1).shinyPower,quality);}
// Real external Shiny art uses the same saved form key and capture identity.
const mixed={species:[pikachu,pidgey],spawns:[{name:'pikachu',x:9,y:7,z:7}],tiles,npcs:[],start:[7,7,7],itemCatalog:{}};
mixed.pkmsvvSprites=data.pkmsvvSprites;S.install(mixed,{shinyLookEvidence:{schema:1,byBase:{pidgey:7}},outfits:{7:{src:'test-only-fixture',w:32,h:32,n:1}},shinyPmd:{schema:1,byBase:{pikachu:packed.shinyPmd.byBase.pikachu,pidgey:packed.shinyPmd.byBase.pidgey}}});
assert(mixed.shinyRules.kantoComplete);const mixedWorld=new World(mixed);mixedWorld.shinyRandom=()=>.0001;const external=mixedWorld.wild[0];assert(mixedWorld.rollWildShiny(external));assert.equal(mixedWorld.wildSpecies(external).shinyPmdKey,'pikachu');mixedWorld.damage(external,1e6);mixedWorld.target=external;assert(mixedWorld.catchTarget(()=>0));const externalMember=mixedWorld.team.at(-1);assert.equal(externalMember.key,'shiny pikachu');assert.equal(externalMember.shinyPower,10);assert.equal(mixedWorld.shinyEvolutionKey(externalMember,'pidgey'),'shiny pidgey');assert.equal(new World(mixed,JSON.parse(JSON.stringify(mixedWorld.save()))).team.at(-1).key,'shiny pikachu');
const gym={name:'pidgey',gym:true,maxHp:100,hp:100};assert(!w.rollWildShiny(gym));assert.equal(gym.maxHp,100);
console.log('PASS Shiny boundary, shared power, native-look audit, HP reset, capture/save1, cooldown, scripted exclusion.');

// Research output cannot silently enable unresolved sprites. Only explicit names are considered; action/mount references remain leads.
const research=JSON.parse(fs.readFileSync('test-results/shiny-unresolved-source-evidence.json','utf8'));assert.equal(research.unresolved,evidence.missing.length);assert.equal(research.rows.length,research.unresolved);assert.equal(research.withReferences+research.withoutReferences,research.unresolved);assert(research.scannedLua>0);assert(research.rows.every(r=>!Object.hasOwn(evidence.byBase,r.key)));const mkSource=s=>({rawBase64:Buffer.from(s).toString('base64'),sha256:require('node:crypto').createHash('sha256').update(s).digest('hex')});const fakeResearch=P.auditSourceReferences({'data/lib/poke name.lua':mkSource('[999] = "Shiny Pidgey",\n[998] = "Shiny Pidgey Ride",\n[997] = "Pidgey",'),'data/actions/scripts/pose.lua':mkSource('if getPokeName(cid) == "Shiny Pidgey" then\nlocal look = 996\nend')},[{key:'pidgey',id:16,name:'Pidgey'}],{outfitNames:{}},{missing:[{key:'pidgey',reason:'unresolved'}]});assert.equal(fakeResearch.withReferences,1);assert.equal(fakeResearch.rows[0].referenceCount,2);assert.deepEqual(fakeResearch.rows[0].literalLookIds.map(x=>x.id),[999]);assert(!fakeResearch.rows[0].literalLookIds.some(x=>x.id===996||x.id===998));console.log('PASS Shiny unresolved-source research remains separate from verified runtime mappings');

 // Fossil restoration: use the actual verified packed catalog and real World grant/save.
 require('../src/collection.js');const fossils=require('../src/fossils.js');assert.equal(fossils.chance,.05);assert.equal(S.CHANCE,.01);
 const fossilData={species:data.species,extraSpecies:data.extraSpecies,shinyRules:report,spawns:[],tiles,npcs:[{id:'eltie-test',name:'Eltie',script:'eltie.lua',x:8,y:7,z:7},{id:'other',name:'Mark',x:6,y:7,z:7}],start:[7,7,7],itemCatalog:Object.fromEntries(fossils.rows.map(r=>[r.id,{id:r.id,kind:'material'}]))};
 const fossilWorld=()=>new World(fossilData);
 for(const row of fossils.rows){
  const f=fossilWorld();f.shinyRandom=()=>.05;f.addItem(row.id,2);const coins=f.coins,party=f.team.length;
  assert(!f.dexUnlocked(row.key));assert(f.restoreFossil('eltie-test',row.id));assert.equal(f.team.length,party+1);assert.equal(f.team.at(-1).key,row.key);assert.equal(f.team.at(-1).level,5);assert.equal(f.itemCount(row.id),1);assert.equal(f.coins,coins);assert(f.dexUnlocked(row.key));assert(!f.storyState().defeated?.[row.key]);
  const restored=new World(fossilData,JSON.parse(JSON.stringify(f.save())));assert(restored.dexUnlocked(row.key));assert.equal(restored.itemCount(row.id),1);
  f.shinyRandom=()=>.049999;assert(f.restoreFossil('eltie-test',row.id));assert.equal(f.team.at(-1).key,report.byBase[row.key]);assert(f.team.at(-1).shinyPower>=10&&f.team.at(-1).shinyPower<=30);assert.equal(f.itemCount(row.id),0);
  const state=JSON.stringify(f.save());assert(!f.restoreFossil('eltie-test',row.id));assert.equal(JSON.stringify(f.save()),state);
 }
 {
  const f=fossilWorld();while(f.team.length<6)f.givePokemon('pikachu',5);f.addItem(2177,2);f.shinyRandom=()=>0;
  assert(f.restoreFossil('eltie-test',2177));assert.equal(f.team.length,6);assert.equal(f.storyState().box.length,1);assert.equal(f.story.box[0].key,report.byBase.aerodactyl);assert.equal(f.story.box[0].shinyPower,10);
  const reloaded=new World(fossilData,JSON.parse(JSON.stringify(f.save())));assert.equal(reloaded.story.box[0].shinyPower,10);assert(reloaded.dexUnlocked('aerodactyl'));assert.equal(reloaded.save().version,1);
  const before=JSON.stringify(f.save());assert(!f.restoreFossil('other',2177));assert(!f.restoreFossil('eltie-test',8853));assert.equal(JSON.stringify(f.save()),before);
  f.player.z=6;assert(!f.restoreFossil('eltie-test',2177));f.player.z=7;assert.equal(JSON.stringify(f.save()),before);
  f.gymBattle={};assert(!f.restoreFossil('eltie-test',2177));f.gymBattle=null;assert.equal(JSON.stringify(f.save()),before);
  const give=f.givePokemon;f.givePokemon=function(...args){give.apply(this,args);throw Error('fixture: grant failed');};assert(!f.restoreFossil('eltie-test',2177));assert.equal(JSON.stringify(f.save()),before);f.givePokemon=give;
 }
 console.log('PASS Fossil restoration: three real Kanto forms, 5% boundary, free Lv.5, boxed Shiny power, dex exception, save1, failed grant rollback');

 {
 // Build19: exercise actual Kanto Shiny keys and independent quality-only economy.
 const upgrade=require('../src/shiny-upgrade.js');
 const qualityData={...fossilData,itemCatalog:{...fossilData.itemCatalog,2145:{id:2145,name:'Diamond',kind:'material'}}};
 upgrade.install(qualityData,{});assert.equal(upgrade.ID,65000);assert.equal(upgrade.chance(30),0);assert.equal(S.CHANCE,.01);assert.equal(fossils.chance,.05);
 assert.throws(()=>upgrade.install({...qualityData,itemCatalog:{...qualityData.itemCatalog,65000:{id:65000}}},{}),/collision/);
 const q=new World(qualityData);q.wild=[];q.givePokemon(report.byBase.pikachu,5);const m=q.team.at(-1);m.shinyPower=10;
 const crystal=upgrade.ID,diamonds=upgrade.DIAMOND;
 assert(!q.exchangeShinyCrystal());q.addItem(diamonds,2);
 assert(q.exchangeShinyCrystal());assert.equal(q.itemCount(diamonds),1);assert.equal(q.itemCount(crystal),1);
 q.canReceiveBagStack=()=>false;q.bagFullMessage=()=> 'bag full';const exchangeBefore=JSON.stringify(q.save());assert(!q.exchangeShinyCrystal());assert.equal(JSON.stringify(q.save()),exchangeBefore);delete q.canReceiveBagStack;
 for(const [power,rate] of [[10,100],[14,100],[15,80],[19,80],[20,50],[24,50],[25,30],[26,30],[27,20],[28,10],[29,5]]){
  assert.equal(upgrade.chance(power),rate);
  m.shinyPower=power;q.addItem(crystal,2);q.shinyRandom=()=>rate/100-1e-6;const stock=q.itemCount(crystal);const accepted=q.upgradeShinyQuality(m,power);assert(accepted.accepted&&accepted.success);assert.equal(m.shinyPower,power+1);assert.equal(q.itemCount(crystal),stock-1);
  if(rate<100){m.shinyPower=power;q.shinyRandom=()=>rate/100;const failed=q.upgradeShinyQuality(m,power);assert(failed.accepted&&!failed.success);assert.equal(m.shinyPower,power);assert.equal(q.itemCount(crystal),stock-2);}
 }
 m.shinyPower=29;q.shinyRandom=()=>0;q.addItem(crystal,2);assert(q.upgradeShinyQuality(m,29).success);const max=JSON.stringify(q.save());assert(!q.upgradeShinyQuality(m,30).accepted);assert.equal(JSON.stringify(q.save()),max);
 assert(!q.upgradeShinyQuality(q.team[0],30).accepted);assert(!q.upgradeShinyQuality({...m},30).accepted);assert.equal(JSON.stringify(q.save()),max);
 m.shinyPower=20;const before=JSON.stringify(q.save());assert(!q.upgradeShinyQuality(m,19).accepted);q.gymBattle={};assert(!q.exchangeShinyCrystal());assert(!q.upgradeShinyQuality(m,20).accepted);q.gymBattle=null;assert.equal(JSON.stringify(q.save()),before);
 q.shinyRandom=()=>NaN;assert(!q.upgradeShinyQuality(m,20).accepted);assert.equal(JSON.stringify(q.save()),before);
 q.shinyRandom=()=>0;assert(q.upgradeShinyQuality(m,20).success);const q2=new World(qualityData,JSON.parse(JSON.stringify(q.save())));assert.equal(q2.shinyPower(q2.team.at(-1)),21);assert.equal(q2.itemCount(crystal),q.itemCount(crystal));assert.equal(q2.save().version,1);
 console.log('PASS Shiny quality: all bands, exact roll boundaries, one material per attempt, no downgrade, max cap, invalid targets, rollback and save1');
 }
{
// Safari Ditto: actual Kanto catalog and source catch rates, controlled map fixtures.
 const Safari=require('../src/safari-ditto.js');
 assert.equal(Safari.CHANCE,.01);assert.equal(Safari.SHINY_CHANCE,.01);assert.equal(S.CHANCE,.01);
 const localTiles={};for(let x=970;x<=985;x++)for(let y=750;y<=765;y++)localTiles[key(x,y,7)]={walk:true,art:[]};
 const safariData={...fossilData,tiles:localTiles,start:[975,756,7],npcs:[],sourcePlaces:require('../assets/map-places-036/places.json'),sourceRules:require('../assets/source-rules.json'),content:{...packed,peace:[]},itemCatalog:{2644:{id:2644,kind:'ball',ballRate:packed.ballRules[2644].ballrate},2147:{id:2147,kind:'ball',ballRate:1}},spawns:[{name:'pidgey',sourceName:'Pidgey',x:977,y:756,z:7},{name:'pidgey',sourceName:'Pidgey',x:1200,y:756,z:7},{name:'articuno',sourceName:'Articuno',x:978,y:756,z:7}]};
 const safariWorld=()=>{const w=new World(safariData);w.wild.forEach(a=>a.level=45);w.storyState().storage[60003]=1;w.story.safariOrigin={x:976,y:759,z:7};w.addItem(2644,4);return w;};
 {
  const w=safariWorld(),a=w.wild[0];let sequence=[.009999,.01],rolls=0;w.safariDittoRandom=()=>{rolls++;return sequence.shift();};
  w.beginSafariDittoSession();assert(w.safariDittoHidden(a));assert.equal(rolls,2);assert.equal(w.wildSpecies(a).key,'pidgey');assert(!a.shinyKey);assert.equal(w._safariDittoSlots.size,1);
  w.beginSafariDittoSession();assert.equal(rolls,2,'Do not reroll on a second ticket/refresh');
  w.target=a;w.damage(a,1e6);assert.equal(a.name,'ditto');assert.equal(w.wildSpecies(a).key,'ditto');assert(w.dexUnlocked('ditto'));assert(!w.dexUnlocked('pidgey'));
  assert.equal(w.storyState().counts.ditto,1);assert.equal(w.storyState().counts.pidgey,undefined);
  const stock=w.itemCount(2644);assert(!w.catchTarget(()=>0,2147));assert.equal(w.itemCount(2644),stock);assert(w.catchTarget(()=>0,2644));assert.equal(w.team.at(-1).key,'ditto');assert.equal(w.itemCount(2644),stock-1);
  w.resetSafariDittoLife(a);assert.equal(a.name,'pidgey');assert.equal(a.sourceName,'Pidgey');
  a.alive=true;w.safariDittoRandom=()=>.01;assert(!w.rollSafariDittoLife(a,true));assert(!w.safariDittoHidden(a));
 }
 {
  const w=safariWorld(),a=w.wild[0];let sequence=[0,.009999,.999999];w.safariDittoRandom=()=>sequence.shift();w.beginSafariDittoSession();
  assert(w.safariDittoHidden(a));assert.equal(w.wildSpecies(a).key,'pidgey');assert(!w.rollWildShiny(a));assert(!a.shinyKey);
  w.target=a;w.damage(a,1e6);assert.equal(w.wildSpecies(a).key,report.byBase.ditto);assert.equal(w.wildShinyPower(a),30);
  w.story.storage[60003]=-1;assert(!w.isCatchable(a));assert(!w.catchTarget(()=>0,2644));w.story.storage[60003]=1;assert(w.catchTarget(()=>0,2644));assert.equal(w.team.at(-1).shinyPower,30);assert.equal(w.team.at(-1).key,report.byBase.ditto);
  const restored=new World(safariData,JSON.parse(JSON.stringify(w.save())));assert.equal(restored.team.at(-1).key,report.byBase.ditto);assert.equal(restored.team.at(-1).shinyPower,30);assert.equal(restored.save().version,1);
 }
 {
  const w=safariWorld(),a=w.wild[0];w.story.storage[60003]=-1;w.safariDittoRandom=()=>0;w.beginSafariDittoSession();assert(!w.safariDittoHidden(a));
  w.story.storage[60003]=1;w.beginSafariDittoSession();assert(w.safariDittoHidden(a));w.story.storage[60003]=-1;w.damage(a,1e6);assert.equal(a.name,'pidgey');assert(!w.dexUnlocked('ditto'));
 }
 console.log('PASS Safari Ditto: 1% and independent 1% Shiny boundaries, original host appearance until KO, correct reward/Dex/capture identity, Safari-only, respawn and save1');

 // Cross-feature: actual captured Shiny Ditto retains its identity and quality.
 const U=require('../src/shiny-upgrade.js');
 const jointData={...safariData,itemCatalog:{...safariData.itemCatalog,2145:{id:2145,kind:'material',name:'Diamond'}}};
 U.install(jointData,{});
 const joint=new World(jointData);joint.wild.forEach(a=>a.level=45);joint.storyState().storage[60003]=1;joint.story.safariOrigin={x:976,y:759,z:7};
 joint.addItem(2644,1);joint.addItem(2145,2);let jointRolls=[0,0,229/231];joint.safariDittoRandom=()=>jointRolls.shift();joint.beginSafariDittoSession();
 const host=joint.wild[0];assert(joint.safariDittoHidden(host));joint.target=host;joint.damage(host,1e6);assert(joint.catchTarget(()=>0,2644));
 const ditto=joint.team.at(-1);assert.equal(ditto.key,report.byBase.ditto);assert.equal(joint.shinyPower(ditto),29);
 const before=JSON.stringify(joint.save());assert(!joint.exchangeShinyCrystal());assert(!joint.upgradeShinyQuality(ditto,29).accepted);assert.equal(JSON.stringify(joint.save()),before);
 // Unit fixture ends session; real Lua travel and return are covered in the browser.
 joint.story.storage[60003]=-1;joint.story.safariOrigin=null;joint.target=null;joint.pendingCast=null;joint.wild=[];
 assert(joint.exchangeShinyCrystal());joint.shinyRandom=()=>.05;assert(!joint.upgradeShinyQuality(ditto,29).success);assert.equal(joint.shinyPower(ditto),29);assert.equal(joint.itemCount(U.ID),0);
 assert(joint.exchangeShinyCrystal());joint.shinyRandom=()=>0;assert(joint.upgradeShinyQuality(ditto,29).success);assert.equal(joint.itemCount(U.DIAMOND),0);assert.equal(joint.itemCount(U.ID),0);
 const reloaded=new World(jointData,JSON.parse(JSON.stringify(joint.save())));assert.equal(reloaded.team.at(-1).key,report.byBase.ditto);assert.equal(reloaded.shinyPower(reloaded.team.at(-1)),30);assert.equal(reloaded.save().version,1);
 console.log('PASS integrated Safari Shiny Ditto: catch, session guard, crystal economy, failure, MAX, save1');
}
