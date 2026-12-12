const {test}=require('node:test'),assert=require('node:assert/strict');
const {SCHEMA,createRuntime}=require('../src/custom-quests.js');
const clone=v=>JSON.parse(JSON.stringify(v));
const k='bbtk.custom.danger-room',nextKey='bbtk.custom.follow-up';
const start={npcName:'Mark',position:[100,200,5]},end={npcName:'Nurse Joy',position:[101,200,5]};
const context=(a=start,extra={})=>({mode:'field',canTalk:true,npc:{name:a.npcName,position:a.position},bagCapacity:10,...extra});
const cat={species:{pikachu:'Pikachu',onix:'Onix'},items:{1294:{kind:'material'},2147:{kind:'ball'},2270:{kind:'potion'},2271:{kind:'potion'},2361:{kind:'boost',unlockStorage:50005}}};
const region={rect:[100,200,110,210],floor:5};
function definition(){
 return {key:k,title:'Thử thách Danger Room',referenceId:null,minimumPartnerLevel:10,prerequisites:[],repeatPolicy:'once',
   start:clone(start),turnIn:clone(end),dialogue:{offer:'Nhận',progress:'Đang làm',complete:'Xong'},objectives:[
    {key:'hunt',type:'hunt',species:'pikachu',count:2,minimumWildLevel:10,region:clone(region)},
    {key:'catch',type:'catch',species:'onix',count:1,minimumWildLevel:5,region:null},
    {key:'collect',type:'collect',itemId:1294,count:5}],
   reward:{trainerXp:5000,coins:100,items:[{itemId:2147,count:5},{itemId:2270,count:1}]}};
}
const bundle=(quests=[definition()])=>({schema:SCHEMA,activation:'REVIEWED_CANDIDATE',quests});
const engine=(quests)=>createRuntime(bundle(quests),cat,{isGridItem:()=>true});
function oldSave(){return {version:1,player:{x:100,y:199,z:5},team:[{key:'pikachu',level:20,xp:0,hp:100}],active:0,
 wins:40,captures:3,coins:200,balls:10,quest:{state:'claimed',baselineWins:0},
 story:{storage:{55000:1,50005:4},inventory:{1294:5},trainerXp:1000,clan:{id:'naturia',rank:2},mapEdits:{example:1},box:[]}};}
function event(runtime,save,type,species='pikachu',extra={},ctx=context()){
 const count=type==='hunt'?'wins':'captures';
 const next={...save,[count]:save[count]+1};
 const evidence={type,species,level:20,position:[105,205,5],naturalWild:true,success:true,before:save[count],after:next[count],...extra};
 return {input:next,evidence,result:runtime.credit(next,evidence,ctx)};
}
function step(r,s,type,species,extra={},ctx){const e=event(r,s,type,species,extra,ctx);assert(e.result.ok,e.result.code);return e.result.save;}
function ready(r,s=oldSave()){
 let a=r.accept(s,k,context()).save;
 a=step(r,a,'hunt','pikachu');a=step(r,a,'hunt','pikachu');a=step(r,a,'catch','onix');
 const b=r.advanceCollection(a,k,context());assert(b.ok);return b.save;
}
test('reviewed definitions only; reject draft, boss, special reward and cycles',()=>{
 const draft=bundle();draft.schema='bbtk-quest-drafts-v1';draft.activation='NONE';
 assert.throws(()=>createRuntime(draft,cat,{isGridItem:()=>true}),/Reviewed runtime/);
 const boss=definition();boss.objectives.push({key:'boss',type:'boss'});
 assert.throws(()=>engine([boss]),/not implemented/);
 const special=definition();special.reward.items=[{itemId:2361,count:1}];
 assert.throws(()=>engine([special]),/Unsupported custom quest item/);
 const a=definition(),b=definition();b.key=nextKey;a.prerequisites=[nextKey];b.prerequisites=[k];
 assert.throws(()=>engine([a,b]),/cycle/);
});
test('old save untouched on acceptance; exact NPC, level and mode required',()=>{
 const r=engine(),s=oldSave(),before=clone(s);
 assert.equal(r.inspect(s,k).status,'new');
 assert.equal(r.accept(s,k,context(end)).code,'START_NPC_REQUIRED');
 assert.equal(r.accept(s,k,context(start,{canTalk:false})).ok,false);
 assert.equal(r.accept(s,k,context(start,{mode:'practice'})).ok,false);
 const low=clone(s);low.team[0].level=9;
 assert.equal(r.accept(low,k,context()).code,'PARTNER_LEVEL_REQUIRED');
 const a=r.accept(s,k,context());
 assert(a.ok);assert.deepEqual(s,before);assert.deepEqual(a.save.story.storage,before.story.storage);
 assert.deepEqual(a.save.story.clan,before.story.clan);assert.deepEqual(a.save.quest,before.quest);
 assert.equal(r.accept(a.save,k,context()).code,'QUEST_NOT_NEW');
 assert.equal(a.save.story.customQuests.entries[k].lastWins,40);
});
test('ordered new wild credits, region and level restrictions, replay and practice exclusion',()=>{
 const r=engine();let s=r.accept(oldSave(),k,context()).save;
 const early=event(r,s,'catch','onix');assert(early.result.ok);s=early.result.save;
 assert.equal(r.inspect(s,k).step,0);
 s=step(r,s,'hunt','pikachu',{level:9});
 s=step(r,s,'hunt','pikachu',{position:[105,205,6]});
 s=step(r,s,'hunt','onix');
 assert.equal(r.inspect(s,k).progress,0);
 const practice=event(r,s,'hunt','pikachu',{},context(start,{mode:'practice'}));
 assert.equal(practice.result.code,'INELIGIBLE_EVENT');
 const fake=event(r,s,'hunt','pikachu',{naturalWild:false});
 assert.equal(fake.result.code,'INELIGIBLE_EVENT');
 const failCatch=event(r,s,'catch','onix',{success:false});assert.equal(failCatch.result.ok,false);
 const first=event(r,s,'hunt','pikachu');assert(first.result.ok);s=first.result.save;
 assert.equal(r.inspect(s,k).progress,1);
 s=clone(s);assert.equal(r.credit(s,first.evidence,context()).code,'NO_NEW_EVENT');
 s=step(r,s,'hunt','pikachu');assert.equal(r.inspect(s,k).step,1);
 assert.equal(r.credit(s,early.evidence,context()).code,'NO_NEW_EVENT');
 s=step(r,s,'catch','onix');assert.equal(r.inspect(s,k).step,2);
 assert.equal(r.advanceCollection(s,k,context()).save.story.inventory[1294],5);
});
test('claim is an atomic detached save transition, rechecks stock and capacity',()=>{
 const r=engine(),s=ready(r),before=clone(s);
 assert.equal(r.inspect(s,k).readyToClaim,true);
 assert.equal(r.claim(s,k,context()).code,'RETURN_NPC_REQUIRED');
 const missing=clone(s);missing.story.inventory[1294]=4;
 assert.equal(r.claim(missing,k,context(end)).code,'COLLECTION_REQUIRED');
 const full=clone(s);full.story.inventory[2271]=1;
 const fullBefore=clone(full);
 assert.equal(r.claim(full,k,context(end,{bagCapacity:2})).code,'BAG_FULL');
 assert.deepEqual(full,fullBefore);
 const rich=clone(s);rich.coins=999950;assert.equal(r.claim(rich,k,context(end)).code,'REWARD_LIMIT');
 const capped=clone(s);capped.balls=9998;assert.equal(r.claim(capped,k,context(end)).code,'REWARD_LIMIT');
 const bound=clone(s);bound.story.boundBalls={2147:{count:2,owner:'original'}};
 assert.equal(r.claim(bound,k,context(end)).code,'BOUND_ITEM_REVIEW');
 const claimed=r.claim(s,k,context(end,{bagCapacity:2}));
 assert(claimed.ok,claimed.code);assert.deepEqual(s,before);
 const saved=clone(claimed.save);
 assert.equal(saved.story.inventory[1294],0);assert.equal(saved.balls,15);
 assert.equal(saved.story.inventory[2270],1);assert.equal(saved.coins,300);
 assert.equal(saved.story.trainerXp,6000);assert.deepEqual(saved.story.storage,before.story.storage);
 assert.deepEqual(saved.team,before.team);assert.deepEqual(saved.quest,before.quest);
 assert.equal(r.inspect(saved,k).status,'claimed');
 assert.equal(r.claim(saved,k,context(end)).ok,false);assert.equal(r.accept(saved,k,context()).ok,false);
});
test('prerequisites, changed active definition, completed identity and malformed save fail closed',()=>{
 const q=definition(),b=definition();b.key=nextKey;b.prerequisites=[k];
 const r=engine([q,b]);const s=oldSave();
 assert.equal(r.accept(s,nextKey,context()).code,'PREREQUISITES_REQUIRED');
 const active=ready(r,s),changed=definition();changed.reward.coins=200;
 const newer=engine([changed,b]);
 assert.equal(newer.inspect(active,k).status,'revision-review');
 assert.equal(newer.claim(active,k,context(end)).ok,false);
 const done=r.claim(active,k,context(end)).save;
 assert.equal(newer.inspect(done,k).status,'claimed');assert.equal(newer.accept(done,k,context()).ok,false);
 assert(newer.accept(done,nextKey,context()).ok);
 const bad=clone(active);bad.story.customQuests.entries[k].step=17;
 assert.equal(r.claim(bad,k,context(end)).code,'INVALID_SAVE');
 const unknown=clone(active);unknown.story.customQuests.schema=2;
 assert.equal(r.accept(unknown,nextKey,context()).code,'INVALID_SAVE');
 const noStory=oldSave();delete noStory.story;
 const accepted=r.accept(noStory,k,context());assert(accepted.ok);assert.equal(noStory.story,undefined);
});
test('actual BBTK World save v1 preserves candidate claim identity on reload',()=>{
 const {World}=require('../src/core.js');require('../src/story.js');
 const data={species:[{key:'pikachu',name:'Pikachu',id:25,moves:[]}],start:[100,200,5],
   tiles:{'100,200,5':{walk:true,solid:false,safe:false,art:[]}},spawns:[],npcs:[],images:{}};
 const r=engine(),original=ready(r),reward=r.claim(original,k,context(end));
 assert(reward.ok);
 const world=new World(data,clone(reward.save)),saved=world.save();
 assert.equal(saved.version,1);assert.equal(saved.story.customQuests.entries[k].status,'claimed');
 assert.equal(saved.story.storage[55000],1);assert.equal(saved.coins,300);assert.equal(saved.balls,15);
 assert.equal(r.claim(saved,k,context(end)).ok,false);
});
