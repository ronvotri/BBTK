const fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {World}=require('../src/core.js');
for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance'])require('../src/'+f+'.js');
const scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync('assets/data.js','utf8')+';this.D=GAME_DATA',scope);
const D=JSON.parse(JSON.stringify(scope.D));D.itemCatalog=require('../assets/items.json');D.services=require('../assets/services.json');
BBTKContent.install(D,JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync('assets/content.json.gz.b64','utf8'),'base64'))));
const w=new World(D),rest=[],area=[];
for(const s of Object.values(w.catalog)){
 const before=JSON.stringify(s.moves),p=BBTKCombat.profile(s),hasRest=s.moves.some(m=>m.move==='Rest');
 assert(p.active.length<=6&&p.reserve.length===0,s.key);if((s.dexBase||s.key)!=='ditto')assert.equal(p.active.length+p.passive.length,s.moves.length,s.key+' complete learnset');assert.equal(new Set([...p.active,...p.passive].map(m=>m.index)).size,p.active.length+p.passive.length);
 if(hasRest){assert.equal(p.active.at(-1)?.move,'Rest',s.key+' Rest last active slot');if(p.active.length===6)assert.equal(p.active[5]?.move,'Rest',s.key+' Rest slot6');rest.push(s.key);}
 const tail=hasRest?p.active.slice(0,-1):p.active;let seenArea=false;
 for(const m of tail){const aoe=BBTKCombat.isAreaMove(m);if(aoe)seenArea=true;else assert(!seenArea,s.key+' single-target after AOE');if(s.key==='ditto'){assert.equal(m.move,'Transform');assert.equal(m.index,0);}else assert.equal(s.moves[m.index].move,m.move,'Original cooldown identity');}
 if(seenArea){assert(BBTKCombat.isAreaMove(tail.at(-1)));area.push(s.key);}
 assert.equal(JSON.stringify(s.moves),before,'Profiles never mutate original source learnsets');
}
const sn=BBTKCombat.profile(w.catalog.snorlax);assert.equal(sn.active[5].move,'Rest');assert(sn.passive.some(m=>m.move==='Sleep Talk'));
// Reordering visual slots never reassigns old recharge entries to a new move.
w.team[0].key='dragonite';w.team[0].level=100;const moves=w.activeMoves(),m=moves.find(m=>m.move==='Hyper Beam'),slot=moves.indexOf(m);w.combatBank()[m.index]=w.clock+12345;assert.equal(w.cooldownLeft(slot),12345);const saved=w.save(),loaded=new World(D,JSON.parse(JSON.stringify(saved)));const restored=loaded.activeMoves().findIndex(m=>m.move==='Hyper Beam');assert.equal(loaded.cooldownLeft(restored),12345);
assert(rest.length>5&&area.length>50);console.log('PASS Rest slot6, stable AOE tail, original complete learnsets, six active and recharge save1:',JSON.stringify({rest,areaSpecies:area.length,checked:Object.keys(w.catalog).length}));
