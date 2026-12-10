/* Owner experimental Shiny balance; use actual mapped art, preserve save v1. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World,MIN=10,MAX=30,CHANCE=.01;
 const norm=v=>String(v||'').toLowerCase().replace(/♀/g,'f').replace(/♂/g,'m').replace(/[^a-z0-9]/g,'');
 const power=v=>Number.isFinite(v)?Math.max(MIN,Math.min(MAX,Math.round(v))):MIN;
 // Draft owner balance: high-quality Shiny is rarer. Each integer
 // quality has weight (MAX+1-quality): 21,20,...,1; total 231.
 // One random draw, independent of the existing Shiny appearance roll.
 const qualityWeights=Object.freeze(Array.from({length:MAX-MIN+1},(_,i)=>MAX-MIN+1-i));
 const qualityWeightTotal=qualityWeights.reduce((sum,w)=>sum+w,0);
 function rollPower(random){
  const value=random();
  if(!Number.isFinite(value))return MIN;
  let ticket=Math.max(0,Math.min(qualityWeightTotal-1,Math.floor(value*qualityWeightTotal)));
  for(let i=0;i<qualityWeights.length;i++){if(ticket<qualityWeights[i])return MIN+i;ticket-=qualityWeights[i];}
  return MAX;
 }
 const shinyName=k=>/^shiny[ _-]/i.test(String(k||''));
 function joinPmdParts(manifest,parts){
  const valid=m=>m?.schema===1&&m.source?.repo==='PMDCollab/SpriteCollab'&&m.source.commit==='4492902b5df3232a4be51b1f1bfef91a422e2361'&&/^[a-f0-9]{64}$/.test(m.normalDataSha256);
  if(!valid(manifest)||manifest.species!==151||manifest.parts?.length!==3||parts?.length!==3)throw Error('Incomplete Shiny offline packs');
  const byBase={},ids=new Set();
  for(let i=0;i<3;i++){
   const p=parts[i],m=manifest.parts[i],label=['a','b','c'][i],min=i*51+1,max=Math.min(151,(i+1)*51);
   if(!valid(p)||p.normalDataSha256!==manifest.normalDataSha256||p.part!==label||m.label!==label||m.min!==min||m.max!==max||Object.keys(p.byBase||{}).length!==max-min+1||!(/^[a-f0-9]{64}$/.test(m.sha256))||m.name!=='native-shiny-pmd-'+label+'.'+m.sha256.slice(0,12)+'.js')throw Error('Shiny pack identity '+label);
   for(const [key,form]of Object.entries(p.byBase)){
    if(!form||form.key!==key||!Number.isInteger(form.id)||form.id<min||form.id>max||ids.has(form.id)||Object.hasOwn(byBase,key)||key==='__proto__')throw Error('Shiny pack species collision '+key);
    byBase[key]=form;ids.add(form.id);
   }
  }
  if(ids.size!==151)throw Error('Incomplete Shiny offline coverage');
  return {schema:1,source:manifest.source,normalDataSha256:manifest.normalDataSha256,byBase};
 }
 function install(data,content){
  const byBase=Object.create(null),missing=[],covered=[],forms=data.extraSpecies||(data.extraSpecies=[]);
  const validLook=id=>{const s=content.outfits?.[id];return !!(s?.src&&s.w>0&&s.h>0&&s.n>0);};
  const names=new Map();
  for(const [id,name]of Object.entries(content.outfitNames||{}))if(shinyName(name)&&validLook(id)){const k=norm(name);if(!names.has(k))names.set(k,Number(id));}
  for(const [key,def]of Object.entries(content.monsterDefinitions||{}))if(shinyName(key)&&validLook(def.look?.type)&&!names.has(norm(key)))names.set(norm(key),Number(def.look.type));
  for(const base of [...data.species,...forms.filter(s=>s.key==='tyrogue')]){
   const key='shiny '+base.key,existing=forms.find(s=>shinyName(s.key)&&s.dexBase===base.key&&norm(s.name)===norm('Shiny '+base.name)&&validLook(s.sourceLook));
   // The new release pack is authoritative for ordinary Kanto Shiny.
   // Keep historical archive evidence for research; never choose it for these forms.
   if(content.shinyPmd!==undefined&&base.id>=1&&base.id<=151){
    const art=content.shinyPmd?.byBase?.[base.key],normal=data.pkmsvvSprites?.[base.id];
    if(content.shinyPmd.schema!==1||!normal||art?.id!==base.id||art.key!==base.key||!art.portrait||Object.keys(normal).sort().join(',')!==Object.keys(art.animations||{}).sort().join(','))throw Error('Missing verified PMD Shiny '+base.key);
    for(const [name,m]of Object.entries(normal)){const s=art.animations[name];if(!s?.src||['w','h','n','r','ax','ay'].some(k=>m[k]!==s[k])||JSON.stringify(m.d)!==JSON.stringify(s.d))throw Error('PMD Shiny animation mismatch '+base.key+'/'+name);}
    let form=existing||forms.find(s=>s.key===key);if(!form){form={...base,key,name:'Shiny '+base.name,dexBase:base.key,moves:base.moves.map(m=>({...m}))};forms.push(form);}
    Object.assign(form,{shiny:true,sourceLook:null,dexBase:base.key,shinyArtSource:'spritecollab-pmd',shinyPmdKey:base.key});delete form.shinyFallbackKey;
    byBase[base.key]=form.key;covered.push({id:base.id,key:base.key,shiny:form.key,look:null,artSource:'spritecollab-pmd'});continue;
   }
   const verified=content.shinyLookEvidence?.schema===1&&base.id<=151;
   const named=verified?content.shinyLookEvidence.byBase[base.key]:null,alternate=verified&&content.shinyAlternateEvidence?.schema===1?content.shinyAlternateEvidence.byBase[base.key]:null;
   const fallback=verified&&!named&&!alternate&&content.shinyFallback?.schema===1?content.shinyFallback.byBase[base.key]:null;
   const hasFallback=!!(fallback?.id===base.id&&fallback.portrait&&['Idle','Walk','Attack','Hurt'].every(k=>fallback.animations?.[k]?.src));
   const look=verified?(named||alternate):(existing?.sourceLook||names.get(norm(key))||names.get(norm('Shiny '+base.name)));
   if(!(look&&validLook(look))&&!hasFallback){missing.push({id:base.id,key:base.key,name:base.name});continue;}
   let form=existing||forms.find(s=>s.key===key);
   if(!form){form={...base,key,name:'Shiny '+base.name,dexBase:base.key,moves:base.moves.map(m=>({...m}))};forms.push(form);}
   const artSource=hasFallback?'spritecollab':alternate?'archive-alternate':named?'archive-named':'legacy-named';
   Object.assign(form,{shiny:true,sourceLook:hasFallback?null:look,dexBase:base.key,shinyArtSource:artSource});
   if(hasFallback)form.shinyFallbackKey=base.key;else delete form.shinyFallbackKey;
   byBase[base.key]=form.key;covered.push({id:base.id,key:base.key,shiny:form.key,look:hasFallback?null:look,artSource});
  }
  data.shinyRules={chance:CHANCE,min:MIN,max:MAX,byBase,covered,missing,complete:missing.length===0,kantoComplete:!missing.some(s=>s.id<=151)};
  return data.shinyRules;
 }
 function isMember(world,m){return !!(m&&(world.catalog[m.key]?.shiny===true||world.catalog[m.key]&&shinyName(m.key)));}
 W.prototype.shinyPower=function(m=this.team[this.active]){return isMember(this,m)?power(m.shinyPower):0;};
 W.prototype.wildShinyPower=function(w){return w?.shinyKey&&this.catalog[w.shinyKey]?.shiny?power(w.shinyPower):w&&this.catalog[w.name]?.shiny?power(w.shinyPower):0;};
 W.prototype.wildShinyCooldown=function(w,ms){return ms*(1-this.wildShinyPower(w)/100);};
 W.prototype.shinyRandomValue=function(){return (this.shinyRandom||root.BBTKShiny.random)();};
 W.prototype.initializeOwnedShiny=function(){
  for(const m of [...this.team,...(Array.isArray(this.story?.box)?this.story.box:[])])if(isMember(this,m)){
   const legacy=m.sourceTraits;const old=legacy?(['bonus_atk','bonus_def','bonus_hp','bonus_cd'].reduce((sum,k)=>sum+(Number(legacy[k])||0),0)/4):MIN;
   m.shinyPower=power(Number.isFinite(m.shinyPower)?m.shinyPower:old);
  }
 };
 W.prototype.refreshWildShinyHp=function(w,base=w._shinyBaseHp??w.maxHp){
  if(!w.shinyKey&&!this.catalog[w.name]?.shiny&&w._shinyBaseHp===undefined)return;
  w._shinyBaseHp=base;w.maxHp=Math.max(1,Math.round(base*(1+this.wildShinyPower(w)/100)));w.hp=w.maxHp;
 };
 W.prototype.rollWildShiny=function(w){
  const rules=this.data.shinyRules;
  if(!rules||!w||w.gym||w.arena||w.campaign||w.gmSpawn||w.practice||w.noShiny)return false;
  const authored=this.catalog[w.name]?.shiny,variant=authored?w.name:rules.byBase[w.name];
  if(!variant)return false;
  if(this.safariDittoHidden?.(w)){delete w.shiny;delete w.shinyKey;delete w.shinyPower;w._shinyRolled=true;if(Number.isFinite(w._shinyBaseHp))this.refreshWildShinyHp(w,w._shinyBaseHp);return false;}
  const wasShiny=!!w.shinyKey,base=w._shinyBaseHp??w.maxHp;
  delete w.shinyKey;delete w.shinyPower;
  if(w._shinyRolled)delete w.shiny;
  w._shinyRolled=true;
  if(authored||this.shinyRandomValue()<rules.chance){
   w.shiny=true;w.shinyKey=variant;w.shinyPower=rollPower(()=>this.shinyRandomValue());
  }
  if(w.shinyKey||wasShiny||w._shinyBaseHp!==undefined)this.refreshWildShinyHp(w,base);
  return !!w.shinyKey;
 };
 W.prototype.initializeWildShiny=function(){if(this.data.shinyRules)for(const w of this.wild)this.rollWildShiny(w);};
 W.prototype.wildSpecies=function(w){return this.catalog[w?.shinyKey]||this.catalog[w?.name];};
 W.prototype.shinyEvolutionKey=function(member,target){return this.shinyPower(member)?this.data.shinyRules?.byBase[this.catalog[target]?.dexBase||target]||null:target;};
 const spawn=W.prototype.spawnLocal;if(spawn)W.prototype.spawnLocal=function(...args){const w=spawn.apply(this,args);if(w)this.rollWildShiny(w);return w;};
 root.BBTKShiny={install,joinPmdParts,power,rollPower,qualityWeights,qualityWeightTotal,MIN,MAX,CHANCE,random:()=>Math.random()};
 if(typeof module!=='undefined')module.exports=root.BBTKShiny;
})(typeof globalThis!=='undefined'?globalThis:this);
