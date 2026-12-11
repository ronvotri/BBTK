/* Pokédex habitat guide: current canonical authored spawn rows, never live actor guesses.
 * Keep map fog and existing encounter/quest gates. No new coordinates or save fields. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World;
 const validPoint=p=>Number.isInteger(p?.x)&&Number.isInteger(p?.y)&&Number.isInteger(p?.z)&&p.x>=0&&p.y>=0&&p.x<4096&&p.y<4096&&p.z>=0&&p.z<16;
 const pointKey=p=>p.x+','+p.y+','+p.z;
 W.prototype.dexHabitat=function(key){
  const s=this.catalog[key],base=this.dexBaseKey(key),empty={kind:'locked',total:0,explored:0,sites:[],levels:null};
  if(!s||!base||!this.dexUnlocked(base))return empty;
  const fossil=root.BBTKFossils?.source(base);
  if(fossil)return {...empty,kind:'fossil'};
  if(base==='ditto')return {...empty,kind:'safari'};
  // Canonical rows are installed by BBTKWorld.prepare, including source-backed
  // Studio actor variants. Never inspect the mutable wild array (Shiny, GM, gym,
  // temporary encounters, Ditto disguises or summoned actors).
  const rows=new Map();
  for(const p of this.data.spawns||[]){
   if(p.name!==base||typeof p.sourceName!=='string'||!p.sourceName.trim()||!validPoint(p))continue;
   const range=this.sourceWildRange?.(p),k=pointKey(p);
   const known=Array.isArray(range)&&range.length===2&&range.every(Number.isInteger)&&range[0]>=1&&range[1]>=range[0]&&range[1]<=255;
   let row=rows.get(k);
   if(!row){row={x:p.x,y:p.y,z:p.z,levels:null,count:0};rows.set(k,row);}
   row.count++;
   if(known)row.levels=row.levels?[Math.min(row.levels[0],range[0]),Math.max(row.levels[1],range[1])]:[...range];
  }
  const all=[...rows.values()],ranges=all.filter(p=>p.levels).map(p=>p.levels);
  const levels=ranges.length?[Math.min(...ranges.map(r=>r[0])),Math.max(...ranges.map(r=>r[1]))]:null;
  // Read existing exploration data only. Do not reveal distant spawn tiles.
  const fog=this.story?.exploredMap,sites=fog&&typeof fog==='object'&&!Array.isArray(fog)?all.filter(p=>this.isMapExplored(p.x,p.y,p.z)):[];
  const distance=p=>Math.hypot(p.x-this.player.x,p.y-this.player.y);
  sites.sort((a,b)=>Math.abs(a.z-this.player.z)-Math.abs(b.z-this.player.z)||distance(a)-distance(b)||a.z-b.z||a.y-b.y||a.x-b.x);
  return {kind:all.length?'wild':'unplaced',total:all.length,explored:sites.length,levels,sites};
 };
 W.prototype.dexHabitatPoint=function(key,point){
  if(!validPoint(point))return null;
  const habitat=this.dexHabitat(key),site=habitat.sites.find(p=>pointKey(p)===pointKey(point));
  return site?{x:site.x,y:site.y,z:site.z,name:'Nơi xuất hiện · '+this.catalog[this.dexBaseKey(key)].name}:null;
 };
})(typeof globalThis!=='undefined'?globalThis:this);
