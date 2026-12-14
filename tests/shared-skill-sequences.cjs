'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-battle-contract','lan-direct-combat','arena-source-fx'])require('../src/'+f+'.js');
const {createContract}=BBTKLANBattle,{createSkillDuel,extraEffect,directAmount}=BBTKLANDirectCombat;
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('assets/data.js','utf8')+';this.D=GAME_DATA;',ctx);
const base=JSON.parse(JSON.stringify(ctx.D.species)).find(s=>s.key==='pikachu');
const wave=[
 ['Thunder Bolt','electric',[0,300]],['Magical Leaf','grass',[0,200,400]],['Icicle Spear','ice',[0,300]],['Swift','normal',[0,300]],['Rock Slide','rock',[0,300]],['Razor Leaf','grass',[0,200]],['Bubble Beam','water',[0,300]],['Shadow Punch','ghost',[0]],['Double Slap','normal',[0,200]],['Triple Punch','fighting',[0,150,300]],['Fury Swipes','normal',[0,500]],['Shadow Claw','ghost',[0]],['Thunder Punch','electric',[0]],['Psy Pulse','psychic',[100,300]],['Psychic Cut','psychic',[100,250,400]],['Meteor Mash','normal',[100]]
];
const makeMove=(move,type)=>({move,type,lvl:1,distance:4,cd:12,target:true,originalRule:{sourcePower:[10],mechanics:[]}});
const grid={rows:Array(7).fill('.......'),host:{x:2,y:3},guest:{x:3,y:3}},rules='a'.repeat(64),room='b'.repeat(32);
(async()=>{
 const reports=[];
 for(const [name,type,delays] of wave){
  const catalog={attacker:{...base,key:'attacker',moves:[makeMove(name,type)]},target:{...base,key:'target',type1:'water',type2:'none',moves:[makeMove('Quick Attack','normal')]}},profile=BBTKCombat.profile;
  const m=profile(catalog.attacker).active[0],effect=extraEffect(m);assert(effect,name+' should use reviewed fixed timeline');
  const contact=['Shadow Claw','Thunder Punch'].includes(name);if(contact){assert.equal(BBTKBalance.moveDamageClass(m).effective,'physical');assert.equal(extraEffect({...m,_sourceSpec:{...BBTKBalance.sourceSpec(m),unexpected:true}}),null);assert.equal(effect.hits.length,1);}
  const delayed=['Psy Pulse','Psychic Cut','Meteor Mash'].includes(name);if(delayed){assert.equal(BBTKBalance.specialDamage(m),name==='Psy Pulse');if(name==='Meteor Mash'){assert.equal(BBTKBalance.moveDamageClass(m).referenceType,'steel');assert.equal(BBTKBalance.moveDamageClass(m).effective,'physical');assert.equal(BBTKBalance.moveDamageClass(m).basis,'reviewed-source-type-override');assert.equal(extraEffect({...m,type:'steel'}),null);}assert.equal(extraEffect({...m,_sourceSpec:{...BBTKBalance.sourceSpec(m),projectile:999}}),null);}
  assert.deepEqual(effect.hits.map(p=>p.delay),delays,name+' exact source delays');
  assert.equal(extraEffect({...m,balance:{...m.balance,status:'burn'}}),null,'Unreviewed helper must remain blocked');
  const c=createContract({catalog,profile,rules}),h=c.project('Host',[{key:'attacker',level:50}]),g=c.project('Guest',[{key:'target',level:50}]),p=await c.propose(room,h,g),match=await c.lock(room,h,g,{host:p.digest,guest:p.digest}),before=JSON.stringify(match);
  const s=createSkillDuel({match,arena:grid,catalog,profile});
  const f=s.snapshot();assert.equal(s.submit('host',{type:'cast',slot:0,digest:f.digest,member:f.host.member,seq:1}),'queued');
  const visual=BBTKArenaSourceFX.createSequenceFX(),lookup=()=>m,shotTimes=[],magicTimes=[];
  const sample=(rows)=>{const frame=s.snapshot(),v=visual.update(frame,rows,lookup);shotTimes.push(...v.projectiles.map(x=>[frame.clockMs-50,x.id]));magicTimes.push(...v.magic.map(x=>[frame.clockMs-50,x.id]));assert.deepEqual(visual.update(frame,rows,lookup),{magic:[],projectiles:[]});};
  let rows=s.advance(),hits=rows.filter(r=>r.type==='impact');sample(rows);assert(rows.some(r=>r.type==='cast'&&r.accepted),name+' accepted');
  const impactTimes=hits.map(()=>s.snapshot().clockMs-50);
  while(s.snapshot().clockMs<50+delays.at(-1)){const rr=s.advance();sample(rr);const r=rr.filter(x=>x.type==='impact');hits.push(...r);impactTimes.push(...r.map(()=>s.snapshot().clockMs-50));}
  assert.deepEqual(impactTimes,delays,name+' exact impact times');
  const total=directAmount(match.host.team[0],match.guest.team[0],catalog,m);
  assert.equal(Math.round(hits.reduce((n,r)=>n+r.damage,0)*1000),Math.round(total*1000),name+' total damage budget');
  if(delayed){const expected=name==='Psy Pulse'?[[100,2],[300,2]]:name==='Psychic Cut'?[[0,2]]:[[0,25]];assert.deepEqual(shotTimes,expected,name+' original projectile cadence');assert.deepEqual(magicTimes,name==='Psy Pulse'?[[100,136],[300,136]]:name==='Psychic Cut'?[[100,124],[250,124],[400,124]]:[[0,27],[100,152]],name+' original impact/flash timing');}
  if(name==='Thunder Punch')assert.deepEqual(s.snapshot().guest.team[0].statuses.slow,{until:10050,speedFactor:.5});
  assert.equal(s.snapshot().host.timeline,null);assert.equal(JSON.stringify(match),before);s.close();reports.push(name);
 }
 console.log('PASS SHARED_SKILL_SEQUENCES '+JSON.stringify({skills:reports,count:reports.length,sourceTiming:true,damageBudget:true,blockedUnknownStatus:true}));
})().catch(e=>{console.error(e);process.exitCode=1;});
