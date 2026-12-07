/* Personal Pokémon rolls from doAddStart. Old members remain neutral, never rerolled. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,cache=new WeakMap(),keys=['bonus_atk','bonus_def','bonus_hp','bonus_cd'];
 function rules(content){
  if(cache.has(content))return cache.get(content);
  const body=content.scripts['lib/bbtk function.lua']?.split('function doAddStart(item)')[1]?.split('function getBallInfo')[0];
  if(!body)throw Error('Missing original doAddStart');
  const ordinary={},shiny={};for(const [suffix,key]of [['atk',keys[0]],['def',keys[1]],['hp',keys[2]],['cd',keys[3]]]){
   const matches=[...body.matchAll(new RegExp('ran'+suffix+' = math.random\\((\\d+), (\\d+)\\)','g'))];
   if(matches.length!==2)throw Error('Original stat ranges changed');ordinary[key]=matches[0].slice(1).map(Number);shiny[key]=matches[1].slice(1).map(Number);
  }
  if(!body.includes('if math.random(1,100) <= 33 then')||!body.includes('math.random(5,10)')||!body.includes('local res_point = math.random(1, 5)'))throw Error('Original resistance rolls changed');
  const types=[...body.matchAll(/\[\d+\] = '([^']+)'/g)].map(m=>m[1]);if(types.length!==18)throw Error('Original resistance types changed');
  const legend=content.scripts['lib/game rate.lua']?.match(/local legend = \{([^}]+)\}/)?.[1];if(!legend)throw Error('Original legend list missing');
  const result={ordinary,shiny,types,legend:[...legend.matchAll(/'([^']+)'/g)].map(m=>m[1])};cache.set(content,result);return result;
 }
 function clean(value){
  if(!value||!keys.every(k=>Number.isInteger(value[k])))return null;
  const result={};for(const [i,k]of keys.entries())result[k]=Math.max(0,Math.min([25,15,35,10][i],value[k]));
  const type=String(value.restype||'none');result.restype=['fire','water','electric','grass','bug','rock','ground','psychic','ghost','dark','flying','fighting','poison','steel','dragon','normal','ice','all'].includes(type)?type:'none';
  result.respoint=result.restype==='none'?0:Math.max(0,Math.min(10,Math.floor(Number(value.respoint)||0)));return result;
 }
 function roll(content,name,random){
  const r=rules(content),int=(a,b)=>a+Math.floor(Math.max(0,Math.min(1-Number.EPSILON,Number(random())||0))*(b-a+1));
  let value=Object.fromEntries(keys.map(k=>[k,int(...r.ordinary[k])]));if(String(name).toLowerCase().includes('shiny'))value=Object.fromEntries(keys.map(k=>[k,int(...r.shiny[k])]));
  const point=int(1,5);value.restype='none';value.respoint=0;if(int(1,100)<=33){value.restype=r.types[int(1,18)-1];value.respoint=point;}if(r.legend.includes(String(name).toLowerCase())){value.restype='all';value.respoint=int(5,10);}return value;
 }
 W.prototype.sourceTraitValue=function(key,member=this.team[this.active]){const p=this.shinyPower?.(member)||0;return p&&keys.includes(key)?p:clean(member?.sourceTraits)?.[key]||0;};
 W.prototype.sourceCooldownMs=function(seconds,member=this.team[this.active]){const p=this.shinyPower?.(member)||0;return p?seconds*1000*(1-p/100):seconds*1000/(1+this.sourceTraitValue('bonus_cd',member)/100);};
 W.prototype.initializeSourceTraits=function(member,value){if(!this.data.content||!member)return;if(this.shinyPower?.(member)&&!Number.isFinite(member.shinyPower))member.shinyPower=root.BBTKShiny.rollPower(()=>this.shinyRandomValue());if(member.sourceTraits)return;member.sourceTraits=clean(value)||roll(this.data.content,member.key,()=>this.random());};
 const give=W.prototype.givePokemon;W.prototype.givePokemon=function(...args){const full=this.team.length>=6,result=give.apply(this,args);if(result)this.initializeSourceTraits(full?this.storyState().box.at(-1):this.team.at(-1),args[2]);return result;};
 const capture=W.prototype.catchTarget;W.prototype.catchTarget=function(...args){const full=this.team.length>=6,result=capture.apply(this,args);if(result)this.initializeSourceTraits(full?this.storyState().box.at(-1):this.team.at(-1));return result;};
 root.BBTKSourceTraits={rules,clean,roll,keys};if(typeof module!=='undefined')module.exports=root.BBTKSourceTraits;
})(typeof globalThis!=='undefined'?globalThis:this);
