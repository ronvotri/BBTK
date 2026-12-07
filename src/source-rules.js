/* Source-reviewed natural levels/capture; existing combat budgets remain offline. */
(function(root){
 const W=root.BBTKCore.World;
 W.prototype.sourceWildRange=function(w){const look=this.sourceDefinition?.(w)?.look,low=Number(look?.legs),high=Number(look?.feet);return Number.isInteger(low)&&Number.isInteger(high)&&low>=1&&high>=low&&high<=255?[low,high]:null;};
 W.prototype.rollSourceWildLevel=function(w){const range=this.sourceWildRange(w);if(!range||w.gym||w.arena||w.campaign)return w.level;const [low,high]=range;return low+Math.min(high-low,Math.max(0,Math.floor(this.random()*(high-low+1))));};
 W.prototype.sourceCatchPlan=function(t,ball){
  const rules=this.data.sourceRules?.catch;if(!rules)return null;
  const base=t.shinyKey?(this.catalog[t.shinyKey]?.dexBase||t.name):t.name;
  if([...rules.legend,...rules.fossil].includes(base))return {blocked:'Pokémon huyền thoại hoặc hóa thạch này không thể bắt theo luật gốc.'};
  const level=t.level||this.sourceWildRange(t)?.[0],c=this.data.content;let key=base,rate=c.catchRates[key];
  for(let i=0;i<2;i++){const e=c.evolution.level[key];if(!e||e.level>=level)break;key=e.evolution;rate=c.catchRates[key];}
  if(!Number.isInteger(level)||level<1||!Number.isFinite(rate)||rate<=0)return {blocked:'Pokémon thiếu dữ liệu cấp hoặc tỷ lệ bắt gốc.'};
  const safari=Number(this.storageValue(60003))===1?2:1,catcher=[790,791].includes(this.trainerOutfit?.())?0.02:0;
  return {level,rate,ballRate:ball?.ballRate||0,master:!!ball?.master,safari,catcher,trainerLevel:Math.max(1,this.team[this.active].level)};
 };
 W.prototype.rollSourceCatch=function(plan,random){
  if(plan.master)return true;const roll=n=>1+Math.min(n-1,Math.max(0,Math.floor(random()*n)));
  let max=Math.max(1,Math.floor(2*plan.level*255));if(roll(10)===1)max=Math.max(1,Math.floor(max*10/plan.trainerLevel));
  return roll(max)<=(plan.ballRate*plan.safari+max*plan.catcher)*plan.rate;
 };
 W.prototype.readyEvolutions=function(index=this.active){const m=this.team[index];if(!m||m.hp<=0||this.gymBattle||this.travelState?.())return [];return this.evolutionOptions(index).filter(r=>this.catalog[r.target]&&(!r.level||m.level>=r.level)&&(!r.trigger||this.itemCount(r.trigger)>0)&&r.items.every(([id,n])=>this.itemCount(id)>=n));};
 W.prototype.exploredMapState=function(){const s=this.storyState();if(!s.exploredMap||typeof s.exploredMap!=='object'||Array.isArray(s.exploredMap))s.exploredMap={};return s.exploredMap;};
 const chunk=(x,y,z)=>Math.floor(x/16)+','+Math.floor(y/16)+','+z;
 const decode=hex=>/^[a-f0-9]{64}$/.test(hex||'')?Uint8Array.from(hex.match(/../g).map(v=>parseInt(v,16))):new Uint8Array(32);
 W.prototype.isMapExplored=function(x,y,z){const hex=this.exploredMapState()[chunk(x,y,z)];if(!/^[a-f0-9]{64}$/.test(hex||''))return false;const index=(y%16)*16+x%16;return !!(parseInt(hex.slice((index>>3)*2,(index>>3)*2+2),16)&(1<<(index%8)));};
 W.prototype.revealMap=function(){const p=this.player,k=[p.x,p.y,p.z].join(',');if(this._explorePosition===k)return;this._explorePosition=k;const state=this.exploredMapState(),changed=new Map();for(let dy=-16;dy<=16;dy++)for(let dx=-16;dx<=16;dx++){if(dx*dx+dy*dy>256)continue;const x=p.x+dx,y=p.y+dy;if(x<0||y<0||x>=4096||y>=4096)continue;const key=chunk(x,y,p.z);if(!changed.has(key))changed.set(key,decode(state[key]));const bits=changed.get(key),index=(y%16)*16+x%16;bits[index>>3]|=1<<(index%8);}for(const [key,bits]of changed)state[key]=Array.from(bits,v=>v.toString(16).padStart(2,'0')).join('');};
 W.prototype.exploredMapChunks=function(floor){return Object.entries(this.exploredMapState()).filter(([k,v])=>/^\d+,\d+,\d+$/.test(k)&&Number(k.split(',')[2])===floor&&/^[a-f0-9]{64}$/.test(v)).map(([k,v])=>({x:Number(k.split(',')[0])*16,y:Number(k.split(',')[1])*16,bits:decode(v)}));};
 const save=W.prototype.save;W.prototype.save=function(){this.revealMap();return save.call(this);};
})(typeof globalThis!=='undefined'?globalThis:this);
