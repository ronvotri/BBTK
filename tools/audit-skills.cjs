const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),sandbox={};vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root,'assets/data.js'),'utf8')+';globalThis.catalog=GAME_DATA;',sandbox);
const normalize=name=>name.trim().toLowerCase().replace(/\s+/g,' ');
const support=new Set(['agility','acid armor','calm mind','defense curl','focus','harden','iron defenses','magic coat','protect','protection','recover','reflect','rest','roost','softboiled','substitute','sunny day','rain dance','water sport','healarea','sleep talk','follow me','invisible','great love','emergency call']);
const control=new Set(['thunder wave','sleep powder','poison powder','poison gas','toxic','toxic spikes','stun spore','hypnosis','sing','lovely kiss','confuse ray','super sonic','mean look','taunt','charm','sand attack','smoke screen','string shot','leech seed','roar','whirlwind','bind','wrap']);
const review=new Set(['ultimate champion','war dog','shredder team','team slice','dark accurate','mimic wall','psyusion','super vines','rock n\'roll','elemental hands','miracle eye','metronome','selfdestruction','guillotine','horn drill','mortal gas']);
const moves=new Map(),learnsetSizes={};
for(const species of sandbox.catalog.species){
 learnsetSizes[species.moves.length]=(learnsetSizes[species.moves.length]||0)+1;
 for(const move of species.moves){
  const id=normalize(move.move),category=support.has(id)?'support':control.has(id)?'control':review.has(id)?'manual-review':'damage-candidate';
  if(!moves.has(id))moves.set(id,{id,names:[],category,species:[],originalCooldowns:[],originalRanges:[],hasPowerCoefficient:false});
  const row=moves.get(id);if(!row.names.includes(move.move))row.names.push(move.move);row.species.push(species.key);
  if(!row.originalCooldowns.includes(move.cd))row.originalCooldowns.push(move.cd);
  if(!row.originalRanges.includes(move.distance))row.originalRanges.push(move.distance);
 }
}
const rows=[...moves.values()].sort((a,b)=>a.id.localeCompare(b.id)),counts={};for(const row of rows)counts[row.category]=(counts[row.category]||0)+1;
const result={status:'design-audit-not-runtime-balance',liveGameChanged:false,species:sandbox.catalog.species.length,uniqueNormalizedMoves:rows.length,learnsetSizes,categoryCounts:counts,knownLimitations:['The prototype currently applies one damage formula to support/control moves.','No original move power coefficient was extracted.','Changing Pokemon currently clears active cooldowns.','Enemy skill sets and level ranges are not ported.','Categories are a review aid, not an approved conversion table.'],moves:rows};
const output=path.join(root,'docs/generated');fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'skill-audit.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({species:result.species,uniqueNormalizedMoves:rows.length,categoryCounts:counts,liveGameChanged:false}));
