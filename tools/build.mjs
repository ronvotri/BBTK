import fs from 'node:fs';
import path from 'node:path';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import packLighting from './pack-lighting.cjs';
import packShaders from './pack-shaders.cjs';
import mapImport from '../src/map-import.js';
import packOwnedPassives from './pack-owned-passives.cjs';
import packShinyOutfits from './pack-shiny-outfits.cjs';
import packShinyPmd from './pack-shiny-pmd.cjs';
import packAudioPilot from './pack-audio-pilot.cjs';
import packEnvironmentMusic from './pack-environment-music.cjs';
import packPokemonCries from './pack-pokemon-cries.cjs';
import serviceRooms from './pack-service-rooms.cjs';
import campArt from './pack-camp-art.cjs';
import questTestBuild from './quest-test-build.cjs';
import zoneTestBuild from './zone-test-build.cjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const questTestOptions=questTestBuild.options(process.argv.slice(2));
const zoneTestOptions=zoneTestBuild.options(process.argv.slice(2));
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replace(/\r\n/g,'\n');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function unpack(name){
 const manifest=JSON.parse(read('assets/'+name+'-parts.json'));
 const encoded=manifest.parts.map(p=>read('assets/'+name+'-parts/'+p)).join('');
 const bytes=gunzipSync(Buffer.from(encoded,'base64'));
 if(hash(bytes)!==manifest.sha256)throw Error(name+' asset checksum mismatch');
 return {bytes,encoded};
}
const data=unpack('data'),world=unpack('world');let contentEncoded=read('assets/content.json.gz.b64').trim();
const certificatePath=path.join(root,'assets/map-import-lineage.json');
let importCertificate=null,importProofs={};
if(fs.existsSync(certificatePath)){
 importCertificate=JSON.parse(fs.readFileSync(certificatePath,'utf8'));
 for(const name of Object.keys(importCertificate.proofFiles||{})){
  const file=path.resolve(root,name);
  if(!file.startsWith(root+path.sep)||!name.startsWith('assets/')||name.includes('..')||name.includes('\\'))throw Error('Unsafe map import proof path');
  importProofs[name]=hash(fs.readFileSync(file));
 }
 for(const name of Object.keys(importCertificate.adapterProofs||{})){
  if(!['src/world.js','src/campaign.js','src/town-services.js'].includes(name))throw Error('Unsafe map adapter proof path');
  importProofs[name]=hash(read(name));
 }
 mapImport.validate(importCertificate,JSON.parse(world.bytes),hash(world.bytes),importProofs);
}
if(hash(world.bytes)==='17b17f86c86f56de1af2563bc78a393e3cb66d1db8dbb32fc6760b0a3e2fe6b6'&&!importCertificate)throw Error('Approved map lineage is required');
const questTest=questTestOptions?questTestBuild.begin(root,questTestOptions,{worldBytes:world.bytes,dataBytes:data.bytes,itemBytes:fs.readFileSync(path.join(root,'assets/items.json')),certificate:importCertificate,proofs:importProofs}):null;
const zoneTest=zoneTestOptions?zoneTestBuild.begin(root,zoneTestOptions,{worldBytes:world.bytes,certificate:importCertificate,proofs:importProofs}):null;
const localTest=questTest||zoneTest;
const auditDir=localTest?localTest.audit:path.join(root,'test-results');
const browserData=JSON.parse(data.bytes.toString('utf8').trim().replace(/^const GAME_DATA=/,'').replace(/;$/,''));browserData.sourceSpells=JSON.parse(read('assets/source-external-spells.json')).spells;browserData.sourceRelays=JSON.parse(read('assets/source-relays.json'));browserData.clanQuests=JSON.parse(read('assets/clan-quests-036.json'));browserData.sourceColiseum=JSON.parse(read('assets/source-coliseum.json'));const coliseumManifest=JSON.parse(read('assets/coliseum-native-036/manifest.json')),coliseumBytes=fs.readFileSync(path.join(root,'assets/coliseum-native-036',coliseumManifest.payload.file));if(hash(coliseumBytes)!==coliseumManifest.payload.sha256)throw Error('Coliseum native item checksum mismatch');browserData.coliseumItems=JSON.parse(coliseumBytes).items;browserData.sourceRules=JSON.parse(read('assets/source-rules.json'));browserData.services=JSON.parse(read('assets/services.json'));browserData.catchEffects=JSON.parse(read('assets/catch-effects.json'));browserData.itemCatalog=JSON.parse(read('assets/items.json'));browserData.fieldActions=JSON.parse(read('assets/field-actions.json'));Object.assign(browserData.images,browserData.fieldActions.images);for(const [k,v]of Object.entries(browserData.fieldActions.effects))browserData.catchEffects['field:'+k]=v;browserData.tiles={};browserData.spawns=[];browserData.trainerSheet=JSON.parse(read('assets/player-sprites.json')).male;
const chestManifest=JSON.parse(read('assets/map-chests-036/manifest.json')),chestBytes=fs.readFileSync(path.join(root,'assets/map-chests-036',chestManifest.payload.file));
if(hash(chestBytes)!==chestManifest.payload.sha256)throw Error('Source chest checksum mismatch');browserData.mapChestSource=JSON.parse(chestBytes);
const placeManifest=JSON.parse(read('assets/map-places-036/manifest.json')),placeBytes=fs.readFileSync(path.join(root,'assets/map-places-036',placeManifest.payload.file));
if(hash(placeBytes)!==placeManifest.payload.sha256)throw Error('Source place checksum mismatch');browserData.sourcePlaces=JSON.parse(placeBytes);
const proBoxManifest=JSON.parse(read('assets/source-item-actions-036/manifest.json')),proBoxBytes=fs.readFileSync(path.join(root,'assets/source-item-actions-036',proBoxManifest.runtime.file));
if(hash(proBoxBytes)!==proBoxManifest.runtime.sha256)throw Error('Source Pro Box checksum mismatch');browserData.sourceProBox=JSON.parse(proBoxBytes);
const npcRewardsManifest=JSON.parse(read('assets/npc-rewards-036/manifest.json')),npcRewardsBytes=fs.readFileSync(path.join(root,'assets/npc-rewards-036',npcRewardsManifest.payload.file));
if(hash(npcRewardsBytes)!==npcRewardsManifest.payload.sha256)throw Error('NPC reward checksum mismatch');browserData.sourceNpcRewards=JSON.parse(npcRewardsBytes);
const legacyItemManifest=JSON.parse(read('assets/legacy-item-ui-036/manifest.json'));
const legacyItemBytes=fs.readFileSync(path.join(root,'assets/legacy-item-ui-036',legacyItemManifest.payload.file));
if(hash(legacyItemBytes)!==legacyItemManifest.payload.sha256)throw Error('Legacy original item icon checksum mismatch');
const legacyItems=JSON.parse(legacyItemBytes).items;
for(const [id,item]of Object.entries(legacyItems)){const existing=browserData.itemCatalog[id];browserData.itemCatalog[id]={...item,...existing,src:existing?.src||item.src,legacyClientItem:!['rope','evolution'].includes(existing?.kind)};}
browserData.pokemonSizes=JSON.parse(read('assets/pokemon-sizes.json'));
browserData.appVersion=JSON.parse(read('package.json')).version;
const healRepairManifest=JSON.parse(read('assets/source-movements-036/heal-repair-manifest.json')),healRepairBytes=fs.readFileSync(path.join(root,'assets/source-movements-036',healRepairManifest.payload.file));
if(hash(healRepairBytes)!==healRepairManifest.payload.sha256)throw Error('Healer repair checksum mismatch');browserData.sourceHealRepair=JSON.parse(healRepairBytes);
browserData.mapImport=importCertificate;browserData.mapImportProofs=importProofs;
browserData.nativeLighting=packLighting(root);
browserData.serviceRooms=serviceRooms.pack(JSON.parse(world.bytes.toString('utf8')));
fs.mkdirSync(auditDir,{recursive:true});fs.writeFileSync(path.join(auditDir,'service-room-audit.json'),JSON.stringify(browserData.serviceRooms,null,2));
console.log('SERVICE_ROOM_MASKS '+JSON.stringify({rooms:browserData.serviceRooms.rooms.map(r=>({id:r.id,kind:r.kind,pos:r.pos,tiles:r.cells.length})),missing:browserData.serviceRooms.missing}));
const tent=campArt.pack(root);browserData.campArt={...tent.meta,src:tent.src};
fs.writeFileSync(path.join(auditDir,'camp-source-tent.png'),tent.png);
fs.writeFileSync(path.join(auditDir,'camp-source-tent.json'),JSON.stringify(tent.meta,null,2));
console.log('CAMP_TENT_ART '+JSON.stringify(tent.meta));
browserData.nativeShaders=packShaders(root);
const packedContent=JSON.parse(gunzipSync(Buffer.from(contentEncoded,'base64')));
const passiveEvidence=packOwnedPassives.pack(root,packedContent,browserData.species);
browserData.sourceOwnedPassives={schema:passiveEvidence.schema,rules:passiveEvidence.rules};
fs.mkdirSync(auditDir,{recursive:true});fs.writeFileSync(path.join(auditDir,'owned-passive-source-audit.json'),JSON.stringify(passiveEvidence,null,2));
console.log('OWNED_PASSIVE_SOURCE '+JSON.stringify({enabled:passiveEvidence.rules,registeredCandidates:passiveEvidence.audit.registered.length,scriptCandidates:Object.keys(passiveEvidence.audit.scriptCandidates).length,reviewedNames:passiveEvidence.audit.reviewed}));
const shinyPlan=JSON.parse(read('docs/shiny-candidate-plan-20261207.json'));
const shinyEvidence=packShinyOutfits.pack(root,browserData.species,packedContent,{nativeAlternates:shinyPlan,sourcePoses:true});
console.log('SOURCE_SPELL_POSE_ART '+JSON.stringify(shinyEvidence.sourcePoses));
const shinyAlternates=packedContent.shinyAlternateEvidence;
fs.writeFileSync(path.join(auditDir,'shiny-selected-native-variants.json'),JSON.stringify(shinyAlternates,null,2));
console.log('SHINY_SELECTED_NATIVE '+JSON.stringify({named:shinyEvidence.covered.length,projectAlternate:shinyAlternates.rows.length,nativeTotal:shinyEvidence.covered.length+shinyAlternates.rows.length,fallbackPending:shinyPlan.fallbackQueue.length,total:browserData.species.length}));
const shinyResearch=packShinyOutfits.auditUnresolvedSources(root,browserData.species,packedContent,shinyEvidence);
fs.writeFileSync(path.join(auditDir,'shiny-native-source-audit.json'),JSON.stringify(shinyEvidence,null,2));
fs.writeFileSync(path.join(auditDir,'shiny-unresolved-source-evidence.json'),JSON.stringify(shinyResearch,null,2));
console.log('SHINY_UNRESOLVED_SOURCE_RESEARCH '+JSON.stringify({scannedLua:shinyResearch.scannedLua,unresolved:shinyResearch.unresolved,withReferences:shinyResearch.withReferences,withLiteralLookLeads:shinyResearch.withLiteralLookLeads,withoutReferences:shinyResearch.withoutReferences,leads:shinyResearch.rows.filter(r=>r.literalLookIds.length).map(r=>({key:r.key,looks:r.literalLookIds.map(l=>({id:l.id,file:l.file,line:l.line,importedName:l.importedName}))}))}));
console.log('SHINY_NATIVE_SOURCE '+JSON.stringify({covered:shinyEvidence.covered.length,total:browserData.species.length,restored:shinyEvidence.covered.filter(x=>x.restored).length,missing:shinyEvidence.missing.map(x=>({name:x.name,reason:x.reason})),resolvedCanonical:shinyEvidence.covered.filter(x=>['canonical-registered-XML','canonical-archived-XML'].includes(x.method)).map(x=>({key:x.key,look:x.look})),conflicts:shinyEvidence.conflicts.map(x=>({key:x.key,candidates:x.candidates.map(y=>({id:y.id,evidence:y.evidence}))})),complete:shinyEvidence.complete}));
const shinyPmd=packShinyPmd.load(root,browserData,hash(data.bytes));
// Old archive names and alternate evidence remain, but neither old outfit nor
// the previous partial external pack is an ordinary Kanto Shiny art source.
delete packedContent.shinyFallback;
// Divide by immutable dex ranges. Each part is independently gzip-compressed
// and content-addressed, not a multi-megabyte string appended to core content.
const {byBase:shinyForms,...shinyIdentity}=shinyPmd.payload;
const shinyParts=['a','b','c'].map((label,i)=>{
 const min=i*51+1,max=Math.min(151,(i+1)*51);
 const byBase=Object.fromEntries(Object.entries(shinyForms).filter(([,f])=>f.id>=min&&f.id<=max));
 const value={...shinyIdentity,part:label,byBase},encoded=gzipSync(Buffer.from(JSON.stringify(value),'utf8'),{level:9}).toString('base64'),sha256=hash(encoded),name='native-shiny-pmd-'+label+'.'+sha256.slice(0,12)+'.js';
 if(Object.keys(byBase).length!==max-min+1||encoded.length>=24*1024*1024)throw Error('Shiny offline asset budget/coverage '+label);
 return {label,min,max,sha256,name,encoded};
});
packedContent.shinyPmdManifest={...shinyIdentity,species:151,parts:shinyParts.map(({label,min,max,sha256,name})=>({label,min,max,sha256,name}))};
console.log('SHINY_OFFLINE_PARTS '+JSON.stringify(shinyParts.map(({label,name,encoded,min,max})=>({label,name,bytes:encoded.length,species:max-min+1}))));
fs.writeFileSync(path.join(auditDir,'shiny-pmd-runtime-audit.json'),JSON.stringify(shinyPmd.report,null,2));
console.log('SHINY_FULL_ART_PACK '+JSON.stringify({...shinyPmd.report,kantoTotal:151,archiveRuntime:0}));
contentEncoded=gzipSync(Buffer.from(JSON.stringify(packedContent),'utf8'),{level:9}).toString('base64');
if(contentEncoded.length>=24*1024*1024)throw Error('Packed content exceeds offline/web single asset budget');
const browserBytes=Buffer.from('const GAME_DATA='+JSON.stringify(browserData)+';');
if(!localTest)fs.writeFileSync(path.join(root,'assets/data.js'),data.bytes);
const output=localTest?localTest.output:path.join(root,'dist');fs.mkdirSync(output,{recursive:true});
for(const file of fs.readdirSync(output))if(/^native-(items|outfits|projectiles|appearance|ground|npc-actions|shiny-pmd-[abc]|music)\.[a-f0-9]+\.js$/.test(file)||/^(data|world|content)\.[a-f0-9]+\.js$/.test(file)||/^loading\.[a-f0-9]+\.webp$/.test(file)||/\.png$/.test(file)||file==='mobile-browser-tests.json'||file==='qa.html'||file==='controller-check.html')fs.unlinkSync(path.join(output,file));
const splash=fs.readFileSync(path.join(root,'assets/bbtk-loading.webp'));
if(splash.subarray(0,4).toString()!=='RIFF'||splash.subarray(8,12).toString()!=='WEBP'||splash.length>400000)throw Error('Invalid or oversized loading artwork');
const splashName='loading.'+hash(splash).slice(0,12)+'.webp';
fs.writeFileSync(path.join(output,splashName),splash);
const contentName='content.'+hash(contentEncoded).slice(0,12)+'.js';fs.writeFileSync(path.join(output,contentName),'const CONTENT_PACK_GZIP='+JSON.stringify(contentEncoded)+';');
const dataName='data.'+hash(browserBytes).slice(0,12)+'.js',worldName='world.'+hash(world.bytes).slice(0,12)+'.js';
fs.writeFileSync(path.join(output,dataName),browserBytes);
fs.writeFileSync(path.join(output,worldName),'const WORLD_PACK_GZIP='+JSON.stringify(world.encoded)+';');
const vendorName='fengari-web.0.1.4.js';fs.copyFileSync(path.join(root,'vendor/fengari/fengari-web.js'),path.join(output,vendorName));
const nativeManifest=JSON.parse(read('assets/native-v1/manifest.json')),nativeNames=[];
for(const p of shinyParts){nativeNames.push(p.name);fs.writeFileSync(path.join(output,p.name),'const NATIVE_SHINY_PMD_'+p.label.toUpperCase()+'_GZIP='+JSON.stringify(p.encoded)+';');}
const nativePolicyBytes=fs.readFileSync(path.join(root,'assets/native-v1',nativeManifest.animationPolicy.file));if(hash(nativePolicyBytes)!==nativeManifest.animationPolicy.sha256)throw Error('Native animation policy checksum mismatch');
for(const kind of ['items','outfits','projectiles']){const meta=nativeManifest.packs[kind],encoded=fs.readFileSync(path.join(root,'assets/native-v1',meta.file));if(hash(encoded)!==meta.sha256)throw Error('Native '+kind+' checksum mismatch');const name='native-'+kind+'.'+meta.sha256.slice(0,12)+'.js';nativeNames.push(name);fs.writeFileSync(path.join(output,name),'const NATIVE_'+kind.toUpperCase()+'_GZIP='+JSON.stringify(encoded.toString('utf8'))+';');}
const appearanceManifest=JSON.parse(read('assets/native-appearance/manifest.json')),appearanceBytes=fs.readFileSync(path.join(root,'assets/native-appearance',appearanceManifest.pack.file));
if(hash(appearanceBytes)!==appearanceManifest.pack.sha256)throw Error('Native appearance checksum mismatch');
const appearanceName='native-appearance.'+appearanceManifest.pack.sha256.slice(0,12)+'.js';nativeNames.push(appearanceName);fs.writeFileSync(path.join(output,appearanceName),'const NATIVE_APPEARANCE_GZIP='+JSON.stringify(appearanceBytes.toString('utf8'))+';');
const npcActionsManifest=JSON.parse(read('assets/native-npc-actions/manifest.json')),npcActionsBytes=fs.readFileSync(path.join(root,'assets/native-npc-actions',npcActionsManifest.pack.file));
if(hash(npcActionsBytes)!==npcActionsManifest.pack.sha256)throw Error('NPC action checksum mismatch');
const npcActionsName='native-npc-actions.'+npcActionsManifest.pack.sha256.slice(0,12)+'.js';nativeNames.push(npcActionsName);fs.writeFileSync(path.join(output,npcActionsName),'const NATIVE_NPC_ACTIONS_GZIP='+JSON.stringify(npcActionsBytes.toString('utf8'))+';');
const movementManifest=JSON.parse(read('assets/source-movements-036/manifest.json')),movementBytes=fs.readFileSync(path.join(root,'assets/source-movements-036',movementManifest.payload.file));
if(hash(movementBytes)!==movementManifest.payload.sha256)throw Error('Movement asset checksum mismatch');
const movementName='native-ground.'+movementManifest.payload.sha256.slice(0,12)+'.js';nativeNames.push(movementName);fs.writeFileSync(path.join(output,movementName),'const NATIVE_MOVEMENT_GZIP='+JSON.stringify(movementBytes.toString('utf8'))+';');
const nativePolicy='const NATIVE_ANIMATION_POLICY='+nativePolicyBytes.toString('utf8')+';\n';
const restored='const RESTORED_NPCS='+read('assets/restored-npcs.json')+';\n';
const rules='const STORY_RULES='+read('assets/story-rules.json')+';\n';
const depotPlaces='const DEPOT_PLACES='+read('assets/depot-places-036.json')+';\n';
const coreBase=nativePolicy+restored+rules+depotPlaces+['core.js','combat.js','map-import.js','world.js','story.js','items.js','collection.js','automation.js','services.js','field.js','content.js','progression.js','zone-geometry.js','expedition.js','map-actions.js','npc-api.js','balance.js','campaign.js','encounters.js','housing.js','map-chests.js','map-places.js','playability.js','town-services.js','casino.js','motion.js','native-world.js','source-projectiles.js','source-rules.js','source-parity.js','source-relays.js','appearance.js','npc-actions.js','source-traits.js','native-lighting.js','native-shaders.js','game-clock.js','weather.js','calendar-dates.js','pro-box.js','source-movements.js','source-ownership.js','depot.js','pokemon-size.js','gm.js','coliseum.js','arena-zone-runtime.js','practice.js','clans.js','gym-progress.js','shiny.js','shiny-upgrade.js','safari-ditto.js','fossils.js','owned-passives.js','living-world.js','ditto-transform.js','field-tools.js'].map(f=>read('src/'+f)).join('\n');
const core=coreBase+(questTest?'\nconst BBTK_QUEST_TEST_SETTINGS='+JSON.stringify({payloadSha256:questTest.receipt.payloadSha256,worldSha256:questTest.receipt.worldSha256,runtime:questTest.payload.runtime})+';\n'+['custom-quests.js','custom-quest-world.js','custom-quest-boss.js','quest-test-bootstrap.js'].map(f=>read('src/'+f)).join('\n'):'')+(zoneTest?'\nconst BBTK_ZONE_TEST_SETTINGS='+JSON.stringify({payloadSha256:zoneTest.receipt.payloadSha256,worldSha256:zoneTest.receipt.worldSha256,runtime:zoneTest.payload.runtime})+';\n'+read('src/zone-test-bootstrap.js'):'');
const app=['app.js','journey-ui.js','touch-ui.js','compact-ui.js','story-ui.js','bag-ui.js','map-ui.js','platform-ui.js','hud-ui.js','party-ui.js','services-ui.js','brand-ui.js','content-ui.js','native-world-ui.js','playability-ui.js','source-parity-ui.js','appearance-ui.js','owned-info-ui.js','pro-box-ui.js','native-lighting-ui.js','native-shaders-ui.js','characters-ui.js','depot-ui.js','transfer-ui.js','commerce-ui.js','bag-equipment-ui.js','pokemon-size-ui.js','travel-hud-ui.js','skill-info-ui.js','pokedex-ui.js','character-preview-ui.js','keyboard-ui.js','gm-ui.js','coliseum-ui.js','practice-ui.js','clans-ui.js','native-pad-input.js','gamepad-input.js','gamepad-ui.js','gamepad-menu-ui.js','gamepad-quick-ui.js','calendar-ui.js','camp-ui.js','controls-ui.js','gym-progress-ui.js','npc-portrait-ui.js','shiny-ui.js','native-shell-ui.js','settings-layout-ui.js','touch-layout-ui.js','weather-ui.js','field-tools-ui.js'].map(f=>read('src/'+f)).join('\n');
const audioPilot=packAudioPilot.load(root,{required:process.env.BBTK_REQUIRE_AUDIO_PILOT==='1'});
const musicPack=packEnvironmentMusic.load({required:process.env.BBTK_REQUIRE_MUSIC==='1'});
if(musicPack){
 if(!audioPilot)throw Error('Music requires audio foundation');
 const body='const NATIVE_MUSIC_PACK='+JSON.stringify(musicPack.runtime)+';',name='native-music.'+hash(body).slice(0,12)+'.js';
 if(Buffer.byteLength(body)>=15*1024*1024)throw Error('Music offline pack budget');
 nativeNames.push(name);fs.writeFileSync(path.join(output,name),body);
 fs.mkdirSync(auditDir,{recursive:true});fs.writeFileSync(path.join(auditDir,'environment-music-audit.json'),JSON.stringify({tracks:musicPack.records,bytes:musicPack.bytes,file:name},null,2));
 console.log('MUSIC_OFFLINE_PACK '+JSON.stringify({tracks:musicPack.records.length,bytes:musicPack.bytes,file:name}));
}
// Explicit optional local/CI evaluation; never enabled by production workflows.
const pokemonCries=process.env.BBTK_ENABLE_POKEMON_CRIES==='1'?packPokemonCries.load(process.env.BBTK_POKEMON_CRIES_DIR):null;
if(pokemonCries){
 if(!audioPilot)throw Error('Pokémon cries require the verified audio foundation');
 Object.assign(audioPilot.runtime.assets,pokemonCries.assets);audioPilot.runtime.cryByDex=pokemonCries.cryByDex;
 fs.mkdirSync(auditDir,{recursive:true});fs.writeFileSync(path.join(auditDir,'pokemon-cry-audit.json'),JSON.stringify(pokemonCries.report,null,2));
 console.log('POKEMON_CRY_PACK '+JSON.stringify({count:pokemonCries.report.count,bytes:pokemonCries.report.bytes,commit:pokemonCries.report.commit,releaseAuthorized:false}));
}
const appAudio=audioPilot?'\nconst BBTK_AUDIO_PACK='+JSON.stringify(audioPilot.runtime)+';\n'+['audio-foundation.js','audio-events.js','audio-scenes.js','audio-music-scenes.js','audio-ui.js'].map(f=>read('src/'+f)).join('\n'):'';
if(audioPilot)console.log('AUDIO_PILOT_BUNDLE '+JSON.stringify({count:audioPilot.count,bytes:audioPilot.total,sha256:audioPilot.sha256}));
const inline=code=>'<script>\n'+code.replace(/<\/script/gi,'<\\/script')+'\n</script>';
let page=read('src/page.html').replace('</style>',read('src/mobile.css')+'\n'+read('src/compact.css')+'\n'+read('src/expansion.css')+'\n'+read('src/hud.css')+'\n'+read('src/light.css')+'\n'+read('src/brand.css')+'\n'+read('src/loading.css')+'\n'+read('src/appearance.css')+'\n'+read('src/characters.css')+'\n'+read('src/depot.css')+'\n'+read('src/commerce.css')+'\n'+read('src/pokemon-size.css')+'\n'+read('src/keyboard.css')+'\n'+read('src/challenges.css')+'\n'+read('src/gamepad.css')+'\n'+read('src/controls.css')+'\n'+read('src/square.css')+'\n'+read('src/calendar.css')+'\n'+read('src/camp.css')+'\n'+read('src/settings-layout.css')+'\n'+read('src/touch-layout.css')+'\n'+read('src/desktop-hud.css')+'\n'+read('src/weather.css')+'</style>').replaceAll('<!--LOADING_ART-->',splashName);
page=page.replace('<!--DATA-->','<script src="'+dataName+'"></script>').replace('<!--WORLD-->','<script src="'+worldName+'"></script><script src="'+contentName+'"></script>'+nativeNames.map(n=>'<script src="'+n+'"></script>').join('')).replace('<!--CORE-->',()=>'<script src="'+vendorName+'"></script>'+inline(core));
if(questTest)page=questTestBuild.pageSource(page);
if(zoneTest)page=zoneTestBuild.pageSource(page);
function bootstrap(source){return `(async()=>{try{${questTest?'BBTKQuestTest.guard();':zoneTest?'BBTKZoneTest.guard();':''}let saved=null;try{saved=JSON.parse(localStorage.getItem(${JSON.stringify(questTest?questTestBuild.storageKey(questTest.receipt.payloadSha256):zoneTest?zoneTestBuild.storageKey(zoneTest.receipt.payloadSha256):'pokebbtk-standalone-v001')})||'null')}catch{}const content=await BBTKWorld.unzip(CONTENT_PACK_GZIP);content.shinyPmd=BBTKShiny.joinPmdParts(content.shinyPmdManifest,await Promise.all([NATIVE_SHINY_PMD_A_GZIP,NATIVE_SHINY_PMD_B_GZIP,NATIVE_SHINY_PMD_C_GZIP].map(x=>BBTKWorld.unzip(x))));BBTKContent.install(GAME_DATA,content);BBTKNativeWorld.install(GAME_DATA,{items:await BBTKWorld.unzip(NATIVE_ITEMS_GZIP),outfits:await BBTKWorld.unzip(NATIVE_OUTFITS_GZIP),projectiles:await BBTKWorld.unzip(NATIVE_PROJECTILES_GZIP)},NATIVE_ANIMATION_POLICY);BBTKAppearance.install(GAME_DATA,await BBTKWorld.unzip(NATIVE_APPEARANCE_GZIP));BBTKNpcActions.install(GAME_DATA,await BBTKWorld.unzip(NATIVE_NPC_ACTIONS_GZIP));BBTKSourceMovements.install(GAME_DATA,await BBTKWorld.unzip(NATIVE_MOVEMENT_GZIP));await BBTKWorld.prepare(GAME_DATA,WORLD_PACK_GZIP,saved?.player);await BBTKCampaign.prepare(GAME_DATA);await BBTKTownServices.prepare(GAME_DATA);await GAME_DATA.world.around(saved?.player?.x??GAME_DATA.start[0],saved?.player?.y??GAME_DATA.start[1],saved?.player?.z??GAME_DATA.start[2]);const app=document.createElement('script');app.textContent=${JSON.stringify(source)};document.body.append(app);}catch(error){document.getElementById('loading').textContent='Không nạp được game: '+error.message;console.error(error);}})();`;}
const production=app.replace(/\/\* QA_START \*\/[\s\S]*?\/\* QA_END \*\//,'')+appAudio;
const testApp=questTest?questTestBuild.appSource(production+'\n'+read('src/custom-quest-ui.js')):zoneTest?zoneTestBuild.appSource(production):production;
const html=page.replace('<!--APP-->',()=>inline(bootstrap(testApp)));fs.writeFileSync(path.join(output,'index.html'),html);
if(process.argv.includes('--qa'))fs.writeFileSync(path.join(output,'qa.html'),page.replace('<!--APP-->',()=>inline(bootstrap(app+appAudio))));
for(const name of ['CREDITS.md','NOTICE-PKMSVV.txt'])fs.copyFileSync(path.join(root,name),path.join(output,name));
fs.appendFileSync(path.join(output,'CREDITS.md'),shinyPmd.creditText+(audioPilot?.credits||'')+(pokemonCries?.credits||'')+(musicPack?.credits||''),'utf8');
fs.copyFileSync(path.join(root,'vendor/fengari/LICENSE'),path.join(output,'FENGARI-LICENSE.txt'));
fs.copyFileSync(path.join(root,'vendor/otclient/LICENSE'),path.join(output,'OTCLIENT-LICENSE.txt'));
fs.copyFileSync(path.join(root,'assets/app-icon.png'),path.join(output,'app-icon.png'));
const iconNames=[192,512,180,64].map(size=>'app-icon-v012-'+size+'.png');for(const name of iconNames)fs.copyFileSync(path.join(root,'assets',name),path.join(output,name));
if(!localTest){
fs.writeFileSync(path.join(output,'app.webmanifest'),JSON.stringify({id:'./',name:'Bửu Bối Thần Kỳ',short_name:'Bửu Bối Thần Kỳ',start_url:'./',scope:'./',display:'fullscreen',background_color:'#edf6f0',theme_color:'#edf6f0',icons:[{src:iconNames[0],sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:iconNames[1],sizes:'512x512',type:'image/png',purpose:'any maskable'}]}));
const precache=['./','./index.html','./'+dataName,'./'+worldName,'./'+contentName,...nativeNames.map(n=>'./'+n),'./'+vendorName,'./'+splashName,'./app.webmanifest','./app.webmanifest?v=12','./app-icon.png','./CREDITS.md','./NOTICE-PKMSVV.txt',...iconNames.map(n=>'./'+n)];
const workerRuntime=read('src/service-worker.js'),version=hash(html+workerRuntime).slice(0,16);
fs.writeFileSync(path.join(output,'sw.js'),`const CACHE='bbtk-${version}',FILES=${JSON.stringify(precache)};\n${workerRuntime}`);
fs.writeFileSync(path.join(output,'_headers'),'/\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n/data.*.js\n  Cache-Control: public, max-age=31536000, immutable\n/world.*.js\n  Cache-Control: public, max-age=31536000, immutable\n/loading.*.webp\n  Cache-Control: public, max-age=31536000, immutable\n/native-shiny-pmd-*.js\n  Cache-Control: public, max-age=31536000, immutable\n');
}
const files=fs.readdirSync(output).filter(name=>/\.(html|js|webp)$/.test(name));
for(const name of files)if(fs.statSync(path.join(output,name)).size>25*1024*1024)throw Error('Cloudflare 25 MiB limit: '+name);
if(questTest){const record=questTest.finish();console.log('QUEST_TEST_LOCAL '+JSON.stringify({directory:record.directory,payloadSha256:record.payloadSha256,quests:record.quests,releaseAuthorized:false}));}
else if(zoneTest){const record=zoneTest.finish();console.log('ZONE_TEST_LOCAL '+JSON.stringify({directory:record.directory,payloadSha256:record.payloadSha256,zones:record.zones,releaseAuthorized:false}));}
else console.log('Built full-world offline web bundle. '+files.map(f=>f+': '+fs.statSync(path.join(output,f)).size+' bytes').join(', '));
