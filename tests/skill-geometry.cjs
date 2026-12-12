'use strict';
const a=require('node:assert/strict');
require('../src/core.js');require('../src/combat.js');require('../src/content.js');require('../src/balance.js');
const B=BBTKBalance,W=BBTKCore.World.prototype;
const move={move:'Earthquake',type:'ground',kind:'damage',distance:4,originalRule:{sourcePower:[10],mechanics:[]},balance:{power:10}};
const sizes={skillGeometryVersion:1,species:{1:{weightKg:10},2:{weightKg:80},3:{weightKg:300}}};
const small={id:1,key:'small',name:'Small',atk:50,spatk:100},normal={id:2,key:'normal',name:'Normal',atk:100,spatk:100},large={id:3,key:'large',name:'Large',atk:140,spatk:100};
const m={sizeScale:1,nature:'hardy',boost:0,shinyPower:0},p={x:10,y:10,z:7};
for(const [s,t,n] of [[small,'compact',12],[normal,'standard',20],[large,'wide',28]]){
 const g=B.quakeGeometry(move,s,m,sizes);a.equal(g.tier,t);a.equal(B.quakeAreaCells(move,p,t).length,n);
 a.equal(B.quakeGeometry(move,s,m,{...sizes,skillGeometryVersion:0}).tier,'standard');
}
a.equal(B.quakeGeometry(move,small,m,sizes,'Big Onix').tier,'big');
a.equal(B.quakeAreaCells(move,p,'big').length,36);
const cells=t=>new Set(B.quakeAreaCells(move,p,t).map(x=>x.x+','+x.y));
for(const [x,y]of [['compact','standard'],['standard','wide'],['wide','big']])for(const c of cells(x))a(cells(y).has(c),x+' subset of '+y);
a(B.skillAreaScale('physical',{...m,sizeScale:1.1},normal,sizes)>B.skillAreaScale('physical',{...m,sizeScale:.9},normal,sizes));
a(B.skillAreaScale('physical',{...m,nature:'adamant'},normal,sizes)>B.skillAreaScale('physical',{...m,nature:'modest'},normal,sizes));
a(B.skillAreaScale('physical',{...m,shinyPower:30},normal,sizes)>B.skillAreaScale('physical',m,normal,sizes));
a.equal(B.skillAreaScale('special',{...m,sizeScale:.9},small,sizes),B.skillAreaScale('special',{...m,sizeScale:1.1},large,sizes));
a(B.skillAreaScale('special',{...m,nature:'modest'},normal,sizes)>B.skillAreaScale('special',{...m,nature:'adamant'},normal,sizes));
a.equal(B.skillAreaScale('physical',m,{...normal,id:999},sizes),1);
a.equal(B.quakeGeometry({...move,_sourceRelayAlly:true},large,m,sizes).tier,'standard');
a.equal(B.quakeGeometry(move,large,m,sizes,'Big Onix').tier,'big');
const pet={...p},world=Object.create(W),member={...m,hp:100},fx=[],victim={name:'normal',x:13,y:10,z:7,alive:true,hp:100};
Object.assign(world,{data:{pokemonSizes:sizes},team:[member],active:0,pet,player:{x:10,y:11,z:7,hp:100},form:()=>large,catalog:{normal},wild:[victim],summoned:true,clock:0,random:()=>.99,storyState:()=>({}),safe:()=>false,travelState:()=>null,lineOfSight:()=>true,isShiny:()=>false,sourceTraitValue:()=>0,dittoCombatStat:(k,v)=>v,sequenceEffect:(id,q)=>{if(id===154)fx.push(q.x+','+q.y);return id;},effects:[],balancedMoveAmount:()=>38,actorStatuses:()=>({}),hitBalancedMove:(m,t,primary,amount)=>{t.hp-=amount;}});
a(world.sourceCastPosition(move,pet,victim));
a(world.startTimedMove(move,pet,victim));a.equal(world._timedMoves[0].quakeTier,'wide');a.equal(fx.length,28);a(victim.hp<100);
const count=world._timedMoves[0].pulses.length;a(count>=17&&count<=19);
member.sizeScale=.9;world.form=()=>({...large,key:large.key,atk:10}); // keep same form identity; change projected stat
for(let i=1;i<count;i++){world.clock=i*500;world.advanceTimedMoves();}
a.equal(fx.length,28*count);a.equal(victim.hp,62);a.equal(world._timedMoves.length,0);
console.log('PASS SKILL_GEOMETRY authored 12/20/28/36 masks, nested cells, Nature/size/shiny physical scaling, size-independent special scale, frozen live PvE pulses and unchanged damage budget');
