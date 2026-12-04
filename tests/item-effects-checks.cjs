/* Shared logic/browser regression for source item effects and existing offline rules. */
function runItemEffects(data){
 data=data||D;
 const {World}=globalThis.BBTKCore;
 let checks=0,errors=[];
 const check=(v,m)=>{checks++;if(!v)errors.push(m);};
 const world=()=>{const w=new World(data);w.team.push({key:'bulbasaur',level:20,hp:55,statuses:{}});w.pet.x=w.player.x+1;w.pet.y=w.player.y;w.pet.z=w.player.z;return w;};
 const fxAt=(w,id,pos)=>w.nativeEffects?.length===1&&w.nativeEffects[0].id===id&&w.nativeEffects[0].x===pos.x&&w.nativeEffects[0].y===pos.y&&w.nativeEffects[0].z===pos.z;
 for(const id of [2270,2271,2272,2273,2274]){
  const w=world();w.team[0].hp=15;w.addItem(id,2);const count=w.itemCount(id),target=w.wild[0]?.id??null;w.target=target;
  check(w.useBagItem(id),'use '+id);
  check(w.team[0].hp===Math.min(100,15+data.itemCatalog[id].heal),'balanced HP '+id);
  check(w.itemCount(id)===count-1&&w.potionReadyAt===8000,'cost and cooldown '+id);
  check(fxAt(w,23,w.pet),'source effect '+id);
  check(w.team[1].hp===55&&w.target===target,'reserve and target unchanged '+id);
  const n=w.nativeEffects?.length||0;
  check(!w.useBagItem(id)&&w.itemCount(id)===count-1&&(w.nativeEffects?.length||0)===n,'rejected cooldown no spend/FX '+id);
 }
 for(const condition of ['gym','full','fainted','unsummoned','empty']){
  const w=world();w.team[0].hp=50;if(condition!=='empty')w.addItem(2274,1);else w.storyState().inventory[2274]=0;
  if(condition==='gym')w.gymBattle={};if(condition==='full')w.team[0].hp=100;if(condition==='fainted')w.team[0].hp=0;if(condition==='unsummoned')w.summoned=false;
  const hp=w.team[0].hp,count=w.itemCount(2274);
  check(!w.useBagItem(2274)&&w.team[0].hp===hp&&w.itemCount(2274)===count&&!w.nativeEffects?.length,'rejected '+condition);
 }
 {const w=world();w.addItem(2274,1);check(w.useBagItem(2274,1)&&w.team[1].hp===75&&w.team[0].hp===100&&!w.nativeEffects?.length,'reserve potion no wrong actor FX');}
 for(const [index,summoned,hp] of [[0,true,50],[0,false,50],[0,true,0],[1,true,50]]){
  const w=world(),m=w.team[index];m.hp=hp;m.statuses={sleep:{remaining:3000,tick:1000},poison:{remaining:3000,tick:1000}};w.summoned=summoned;w.addItem(2275,2);const count=w.itemCount(2275),target=w.wild[0]?.id??null;w.target=target;
  const pos=index===0&&summoned&&hp>0?w.pet:w.player;
  check(w.useBagItem(2275,index),'medicine used '+index+'/'+summoned+'/'+hp);
  check(Object.keys(m.statuses).length===0&&m.hp===hp&&w.itemCount(2275)===count-1&&w.target===target,'medicine clears only status/cost');
  check(fxAt(w,25,pos),'medicine correct visible anchor '+index+'/'+summoned+'/'+hp);
  check(!w.useBagItem(2275,index)&&w.itemCount(2275)===count-1&&(w.nativeEffects?.length||0)===1,'clean medicine no waste');
 }
 return {checks,errors};
}
module.exports=runItemEffects;
