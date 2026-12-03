/* Source-evidence inventory, not execution of original server Lua. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),assert=require('assert');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function unpack(dir,meta){
 const encoded=read(dir+'/'+meta.file);assert.equal(sha(encoded),meta.sha256,dir+' packed hash');
 const raw=zlib.gunzipSync(Buffer.from(encoded.toString(),'base64'));assert.equal(sha(raw),meta.decodedSha256,dir+' decoded hash');return JSON.parse(raw);
}
const lib=unpack('assets/original-library',json('assets/original-library/manifest.json').sources).files;
const spells=unpack('assets/source-spells',json('assets/source-spells/manifest.json').pack).files;
const appearance=unpack('assets/native-appearance',json('assets/native-appearance/manifest.json').pack);
const content=JSON.parse(zlib.gunzipSync(Buffer.from(read('assets/content.json.gz.b64').toString(),'base64')));
const source=(e,p)=>{const b=Buffer.from(e.rawBase64,'base64');assert.equal(sha(b),e.sha256,p);return b.toString('latin1');};
const rawSources=new Map();for(const [p,e] of Object.entries(lib))rawSources.set(p,source(e,p));for(const [p,e] of Object.entries(spells))rawSources.set('data/'+p,source(e,p));
const xml=rawSources.get('data/XML/outfits.xml'),rows=[...xml.matchAll(/<outfit\s+id="(\d+)"(?:\s+quest="(\d+)")?\s*>([\s\S]*?)<\/outfit>/g)].map(m=>{
 const looks={};for(const v of m[3].matchAll(/gender="([01])"\s+lookType="(\d+)"/g))looks[v[1]]=Number(v[2]);
 return {sourceId:Number(m[1]),storage:Number(m[2]||0),female:looks[0],male:looks[1]};
});
assert.equal(rows.length,44);assert.equal(appearance.wardrobe.length,44);
const vendors=new Map();
for(const name of ['clothes.lua','clothes vip.lua']){
 const p='data/npc/scripts/'+name,s=rawSources.get(p);
 const table=s.match(/local outfit\s*=\s*\{([\s\S]*?)\n\}/);assert(table,p);
 assert(/setPlayerStorageValue\(cid,\s*outfit\[outfit_name\]\.id,\s*1\)/.test(s),p+' storage writer');
 for(const m of table[1].matchAll(/\bid\s*=\s*(\d+),\s*cost\s*=\s*(\d+),\s*male\s*=\s*(\d+),\s*female\s*=\s*(\d+)/g)){const id=Number(m[1]);assert(!vendors.has(id));vendors.set(id,{vendor:name,cost:Number(m[2]),male:Number(m[3]),female:Number(m[4])});}
}
assert.equal(vendors.size,18);assert.deepEqual([...vendors.keys()].sort((a,b)=>a-b),[100,101,102,103,104,105,106,107,108,109,133,134,135,136,138,139,140,141]);
for(const r of rows){const a=appearance.wardrobe.find(v=>v.sourceId===r.sourceId);assert(a);assert.equal(a.female,r.female);assert.equal(a.male,r.male);assert.equal(!!a.free,!r.storage);if(r.storage)assert.equal(a.id,r.storage);const v=vendors.get(r.storage);if(v){assert.equal(a.vendor,v.vendor);assert.equal(a.cost,v.cost);assert.equal(r.male,v.male);assert.equal(r.female,v.female);}else assert(!a.vendor&&a.cost===undefined,'No invented shop '+r.sourceId);}
const pending=rows.filter(r=>r.storage&&!vendors.has(r.storage)),ids=new Set(pending.map(r=>r.storage)),lookIds=new Set(pending.flatMap(r=>[r.male,r.female]));
assert.deepEqual([...ids],[...Array.from({length:23},(_,i)=>110+i),137]);
// Classify source names without inventing a Bill/vocation-to-outfit award.
const clanFamilies=['Seavell','Naturia','Orebound','Raibolt','Psycraft','Wingeon','Malefic','Gardestrike','Volcanic'];
const clanPairs=clanFamilies.map((name,i)=>{
 const base=111+i*2,advanced=base+1,entries=[base,advanced].map(storage=>pending.find(r=>r.storage===storage));
 assert(entries.every(Boolean),'Both source clan gates exist: '+name);
 const xmlBlocks=entries.map(r=>xml.match(new RegExp('<outfit\\s+id="'+r.sourceId+'"[\\s\\S]*?<\\/outfit>'))?.[0]||'');
 // Original source spells the advanced Seavell title "Sealvell".
 assert(xmlBlocks.every(block=>new RegExp(name==='Seavell'?'Sea(?:l)?vell':name).test(block)),name+' source title');
 return {name,storages:[base,advanced],sourceIds:entries.map(r=>r.sourceId),awardRoute:'UNVERIFIED',classification:'CLAN_NAMED_PAIR_NOT_PROVEN_BBTK_TASK'};
});
assert.equal(clanPairs.length*2,18);
const otherPending=pending.filter(r=>!clanPairs.some(c=>c.storages.includes(r.storage))).map(r=>r.storage);
assert.deepEqual(otherPending,[110,129,130,131,132,137]);
const billSource=rawSources.get('data/npc/scripts/bill.lua');
const billPromotions=[...billSource.matchAll(/\['([^']+)'\]\s*=\s*(\d+)/g)].map(m=>({type:m[1],vocation:Number(m[2])}));
assert.equal(new Set(billPromotions.map(p=>p.vocation)).size,17);
assert(billSource.includes('doPlayerSetVocation(cid, promotion[msg])'));
assert(billSource.includes('doPlayerSetStorageValue(cid, 60001, promotion[msg])'));
const wardrobeClassification={clanNamedPairs:clanPairs,otherPendingStorages:otherPending,bill:{promotionTypes:billPromotions,distinctVocations:17,directOutfitOrGateGrantFound:false,scope:'No grant found in this actual Bill script; not proof about unavailable engine callbacks.'},scope:'Names and XML gates only. External clan rank systems are not an entitlement for BBTK.'};
const literalStorage=[],literalOutfit=[],dynamic=[],extra=[];
function scan(p,s){
 const re=/\b(doPlayerSetStorageValue|setPlayerStorageValue|doCreatureSetStorage|setCreatureStorage|doPlayerAddStorageValue|addPlayerStorageValue|doPlayerAddOutfit|doPlayerAddAddons)\s*\(\s*([^,\n]+)\s*,\s*([^,\n)]+)/gi;
 for(const m of s.matchAll(re)){
  const arg=m[3].trim(),number=/^\d+$/.test(arg)?Number(arg):null,record={path:p,line:s.slice(0,m.index).split('\n').length,function:m[1],argument:arg};
  if(number===null)dynamic.push(record);
  else if(/^doPlayerAddOutfit$/i.test(m[1])){if(lookIds.has(number))literalOutfit.push(record);}
  else if(!/^doPlayerAddAddons$/i.test(m[1])&&ids.has(number))literalStorage.push(record);
 }
}
for(const [p,s] of rawSources)if(p.endsWith('.lua'))scan(p,s);
for(const [p,s] of Object.entries(content.scripts))if(!rawSources.has('data/'+p)&&typeof s==='string'){extra.push(p);scan('packed:'+p,s);}
const shiko=rawSources.get('data/npc/scripts/shiko.lua');assert(/getPlayerStorageValue\(cid,\s*50010\)\s*==\s*7[\s\S]*?doPlayerSetStorageValue\(cid,\s*102,\s*1\)[\s\S]*?doPlayerSetStorageValue\(cid,\s*60001,\s*19\)[\s\S]*?doPlayerSetStorageValue\(cid,\s*50010,\s*8\)/.test(shiko),'Shiko source reward');
const audit={ownerApprovedAdapters:[{storage:132,rule:'ALL_CURRENT_VERIFIED_GYM_BADGES',date:'2026-12-03',originalWriterVerified:false}],wardrobeClassification,scope:'Lexical candidates only; no arbitrary execution, no proof of absence outside archive or indirect helpers.',counts:{originalLua:Object.keys(lib).filter(p=>p.endsWith('.lua')).length,spellLua:Object.keys(spells).filter(p=>p.endsWith('.lua')).length,additionalPackedScripts:extra.length,pairs:rows.length,free:2,sold:vendors.size,unverified:pending.length},pending:pending.map(r=>({...r,status:'UNVERIFIED_AWARD_ROUTE',storageCandidates:literalStorage.filter(x=>Number(x.argument)===r.storage),lookCandidates:literalOutfit.filter(x=>[r.male,r.female].includes(Number(x.argument)))})),literalStorage,literalOutfit,dynamic,extra,shiko:{storage:102,stage:7,nextStage:8,rankStorage:60001,rank:19,source:'data/npc/scripts/shiko.lua'}};
fs.mkdirSync(path.join(root,'test-results'),{recursive:true});fs.writeFileSync(path.join(root,'test-results/wardrobe-unlock-audit.json'),JSON.stringify(audit,null,2)+'\n');
console.log('WARDROBE SOURCE AUDIT: '+JSON.stringify(audit.counts)+'; direct storage candidates '+literalStorage.length+', direct look candidates '+literalOutfit.length+', dynamic candidates '+dynamic.length+'; 18 clan-named pairs and6 other gates; 24 original award writers remain uncertified; owner-approved full-GYM adapter grants132 only.');
