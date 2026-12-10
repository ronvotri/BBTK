/* Source-reviewed natural levels/capture; existing combat budgets remain offline. */
(function(root){
 const W=root.BBTKCore.World;
 W.prototype.sourceWildRange=function(w){const look=this.sourceDefinition?.(w)?.look,low=Number(look?.legs),high=Number(look?.feet);return Number.isInteger(low)&&Number.isInteger(high)&&low>=1&&high>=low&&high<=255?[low,high]:null;};
 W.prototype.rollSourceWildLevel=function(w){const range=this.sourceWildRange(w);if(!range||w.gym||w.arena||w.campaign)return w.level;const [low,high]=range;return low+Math.min(high-low,Math.max(0,Math.floor(this.random()*(high-low+1))));};
 // Offline capture balance v1; source tables preserved. Owner approved Kanto Legend capture in Build 17.
 // Legacy formula and exact Build 16 baseline: docs/CATCH-AUDIT-BUILD16-20261208.md
 W.prototype.sourceCatchPlan=function(t,ball){
  const rules=this.data.sourceRules?.catch;if(!rules)return null;
  const form=this.catalog[t.shinyKey]||this.catalog[t.name];
  const base=(t.shinyKey||form?.shiny)?(form?.dexBase||t.name):t.name;
  if(rules.fossil.includes(base))return {blocked:'Pokémon hóa thạch này chưa thể bắt.'};
  const rates=this.data.content?.catchRates,baseSpecies=this.catalog[base];
  // The packed original table has 250 entries (Farfetch'd is missing).
  // Explicit aliases apply only to the actual base species, not event forms.
  const canonical=baseSpecies?.key===base&&(baseSpecies.dexBase===undefined||baseSpecies.dexBase===base);
  const alias=canonical?({29:'nidoranfe',32:'nidoranma',122:'mr.mime'})[baseSpecies.id]:undefined;
  const fallback=canonical&&Number(baseSpecies.id)===83?45:undefined;
  const level=t.level||this.sourceWildRange(t)?.[0],rate=rates?.[base]??(alias?rates?.[alias]:undefined)??fallback;
  if(!Number.isInteger(level)||level<1||!Number.isFinite(rate)||rate<=0||rate>255)return {blocked:'Pokémon thiếu dữ liệu cấp hoặc tỷ lệ bắt gốc.'};
  const safari=Number(this.storageValue(60003))===1?2:1,catcher=[790,791].includes(this.trainerOutfit?.())?0.15:0;
  return {level,rate,ballRate:ball?.ballRate||0,master:!!ball?.master,safari,catcher,trainerLevel:Math.max(1,this.team[this.active].level)};
 };
 W.prototype.sourceCatchChance=function(plan){
  if(!plan||plan.blocked)return 0;if(plan.master)return 1;
  if(!Number.isFinite(plan.rate)||plan.rate<=0||plan.rate>255||!Number.isFinite(plan.level)||plan.level<1||!Number.isFinite(plan.ballRate)||plan.ballRate<=0)return 0;
  const base=0.25*(plan.rate/255)**1.15+0.004;
  const levelFactor=Math.max(0.65,1-(plan.level-1)*0.0035);
  const companion=1+Math.min(0.20,Math.max(0,(Number.isFinite(plan.trainerLevel)?plan.trainerLevel:1)-plan.level)*0.005);
  const q=Math.min(0.90,base*levelFactor*companion*(1+(plan.catcher||0)));
  return Math.min(0.90,1-(1-q)**(plan.ballRate*(plan.safari||1)));
 };
 W.prototype.rollSourceCatch=function(plan,random){
  const chance=this.sourceCatchChance(plan);return chance===1||(chance>0&&random()<chance);
 };
 W.prototype.readyEvolutions=function(index=this.active){const m=this.team[index];if(!m||index!==this.active||!this.summoned||m.hp<=0||this.gymBattle||this.travelState?.())return [];return this.evolutionOptions(index).filter(r=>this.catalog[r.target]&&(!r.level||m.level>=r.level)&&(!r.trigger||this.itemCount(r.trigger)>0)&&r.items.every(([id,n])=>this.itemCount(id)>=n));};
 W.prototype.exploredMapState=function(){const s=this.storyState();if(!s.exploredMap||typeof s.exploredMap!=='object'||Array.isArray(s.exploredMap))s.exploredMap={};return s.exploredMap;};
 const chunk=(x,y,z)=>Math.floor(x/16)+','+Math.floor(y/16)+','+z;
 const decode=hex=>/^[a-f0-9]{64}$/.test(hex||'')?Uint8Array.from(hex.match(/../g).map(v=>parseInt(v,16))):new Uint8Array(32);
 W.prototype.isMapExplored=function(x,y,z){const hex=this.exploredMapState()[chunk(x,y,z)];if(!/^[a-f0-9]{64}$/.test(hex||''))return false;const index=(y%16)*16+x%16;return !!(parseInt(hex.slice((index>>3)*2,(index>>3)*2+2),16)&(1<<(index%8)));};
 W.prototype.revealMap=function(){const p=this.player,k=[p.x,p.y,p.z].join(',');if(this._explorePosition===k)return;this._explorePosition=k;const state=this.exploredMapState(),changed=new Map();for(let dy=-16;dy<=16;dy++)for(let dx=-16;dx<=16;dx++){if(dx*dx+dy*dy>256)continue;const x=p.x+dx,y=p.y+dy;if(x<0||y<0||x>=4096||y>=4096)continue;const key=chunk(x,y,p.z);if(!changed.has(key))changed.set(key,decode(state[key]));const bits=changed.get(key),index=(y%16)*16+x%16;bits[index>>3]|=1<<(index%8);}for(const [key,bits]of changed)state[key]=Array.from(bits,v=>v.toString(16).padStart(2,'0')).join('');};
 W.prototype.exploredMapChunks=function(floor){return Object.entries(this.exploredMapState()).filter(([k,v])=>/^\d+,\d+,\d+$/.test(k)&&Number(k.split(',')[2])===floor&&/^[a-f0-9]{64}$/.test(v)).map(([k,v])=>({x:Number(k.split(',')[0])*16,y:Number(k.split(',')[1])*16,bits:decode(v)}));};
 const save=W.prototype.save;W.prototype.save=function(){this.revealMap();return save.call(this);};
})(typeof globalThis!=='undefined'?globalThis:this);
