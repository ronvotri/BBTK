'use strict';
const a=require('node:assert/strict');
const W=require('../src/core.js').World;
require('../src/collection.js');
const species=[{id:1,key:'bulbasaur'},{id:25,key:'pikachu'},{id:25,key:'shiny-pikachu',shiny:true,dexBase:'pikachu'},{id:132,key:'ditto'},{id:151,key:'mew'},{id:152,key:'chikorita'},{id:25,key:'duplicate'},{id:0,key:'invalid'}];
const w=Object.create(W.prototype);w.data={species};w.catalog=Object.fromEntries(species.map(s=>[s.key,s]));w.story={defeated:{bulbasaur:true},counts:{pikachu:1},dexCaptured:{},box:[]};w.storyState=()=>w.story;
const before=JSON.stringify(w.story);
a.deepEqual(w.dexCollectionSummary(),{total:4,captured:0,discovered:2,uncaptured:4,undiscovered:2,discoveredUncaptured:2});a.equal(JSON.stringify(w.story),before);
a(w.recordDexCapture('shiny-pikachu'));a(w.recordDexCapture('pikachu'));a(w.recordDexCapture('mew'));a(w.recordDexCapture('chikorita'));
a.deepEqual(w.dexCollectionSummary(),{total:4,captured:2,discovered:3,uncaptured:2,undiscovered:1,discoveredUncaptured:1});
a.deepEqual(w.dexCollectionRows().map(r=>[r.id,r.captured,r.discovered]),[[1,false,true],[25,true,true],[132,false,false],[151,true,true]]);
w.team=[];w.story.box=[];w.story=JSON.parse(JSON.stringify(w.story));a.equal(w.dexCollectionSummary().captured,2,'capture history survives sale/reload');
w.story.dexCaptured.mew='true';a.equal(w.dexCollectionSummary().captured,1,'truthy invalid capture does not count');
console.log('PASS distinct Kanto capture ledger, no Shiny duplicates, no KO/gift credit from discovery alone, no save mutation, persisted history');

// Real World constructor + successful evolution/owned grants. Keep the
// existing read-only filter/ledger assertions above unchanged.
require('../src/combat.js');
require('../src/story.js');
require('../src/progression.js');
const forms=[
 {id:1,key:'bulbasaur',name:'Bulbasaur',moves:[]},
 {id:2,key:'ivysaur',name:'Ivysaur',moves:[]},
 {id:3,key:'venusaur',name:'Venusaur',moves:[]},
 {id:25,key:'pikachu',name:'Pikachu',moves:[]},
 {id:26,key:'raichu',name:'Raichu',moves:[]},
 {id:25,key:'shiny pikachu',name:'Shiny Pikachu',moves:[],shiny:true,dexBase:'pikachu'},
 {id:26,key:'shiny raichu',name:'Shiny Raichu',moves:[],shiny:true,dexBase:'raichu'},
 {id:129,key:'magikarp',name:'Magikarp',moves:[]},
 {id:132,key:'ditto',name:'Ditto',moves:[]},
 {id:151,key:'mew',name:'Mew',moves:[]}
];
function fixture(){return {species:forms,tiles:{'1,1,7':{walk:true}},start:[1,1,7],spawns:[],npcs:[],content:{peace:[],evolution:{level:{bulbasaur:{evolution:'ivysaur',level:16},ivysaur:{evolution:'venusaur',level:32}},stone:{pikachu:{evolution:'raichu',item1:2270,count:1}}}}};}
const create=save=>{const v=new W(fixture(),save);v.nativeEffect=()=>true;return v;};
const starter=create();
a(starter.dexUnlocked('pikachu'));a(starter.dexHasCaptured('pikachu'));a.equal(starter.dexCollectionSummary().captured,1);a.equal(starter.captures,0);
const seed={version:1,team:[{key:'bulbasaur',level:16,hp:100}],seen:['mew'],story:{counts:{mew:10},defeated:{mew:true},box:[{key:'magikarp'}],inventory:{13097:1},dexCaptured:{ditto:true}}};
const seedText=JSON.stringify(seed),alt=create(seed);
a(alt.dexHasCaptured('bulbasaur'));a(alt.dexHasCaptured('magikarp'));a(alt.dexHasCaptured('ditto'));a(!alt.dexHasCaptured('pikachu'));a(!alt.dexHasCaptured('mew'));a(alt.dexUnlocked('mew'));a.equal(JSON.stringify(seed),seedText);
a(!alt.dexHasCaptured('ivysaur'));a(!alt.evolveMember(2270));a(!alt.dexHasCaptured('ivysaur'));
a(alt.evolveMember(13097));a.equal(alt.team[0].key,'ivysaur');a(alt.dexHasCaptured('bulbasaur'));a(alt.dexHasCaptured('ivysaur'));a(alt.dexUnlocked('ivysaur'));
a.equal(alt.captures,0);a(!alt.evolveMember(13097));a(!alt.dexHasCaptured('venusaur'));
alt.team[0].level=32;a(alt.evolveMember(13097));a(alt.dexHasCaptured('venusaur'));a(alt.dexHasCaptured('ivysaur'));
const reload=create(JSON.parse(JSON.stringify(alt.save())));a(reload.dexHasCaptured('bulbasaur'));a(reload.dexHasCaptured('ivysaur'));a(reload.dexHasCaptured('venusaur'));
const prior=reload.storyState().dexCaptured;a(reload.givePokemon('raichu',5));a(reload.dexHasCaptured('raichu'));a(!Object.hasOwn(prior,'raichu'),'copy-on-write grant');
for(let i=reload.team.length;i<6;i++)reload.givePokemon('bulbasaur');a(reload.givePokemon('shiny pikachu'));a(reload.dexHasCaptured('pikachu'));a.equal(reload.storyState().box.at(-1).key,'shiny pikachu');
const old=create({version:1,team:[{key:'shiny pikachu'}],story:{dexCaptured:[],box:[{key:'bad'},{key:'shiny raichu'}]}});
a(old.dexHasCaptured('pikachu'));a(old.dexHasCaptured('raichu'));a.equal(old.dexCollectionSummary().captured,2);a(!old.recordDexCapture('__proto__'));
const transformed=create({version:1,team:[{key:'ditto'}],seen:['mew']});transformed.transform='mew';a(transformed.dexHasCaptured('ditto'));a(!transformed.dexHasCaptured('mew'));
console.log('PASS new and alternate starters, owned PC migration with existing ledger, successful evolution chain, gifts, Shiny canonical history and no false unlock from Ditto/KO/sightings');
