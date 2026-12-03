/* Focused source-boost tests. Synthetic positions are fixtures only. */
async function checkBoostMachine(content){
 const {World,key}=BBTKCore,tiles={},mapItems={};
 for(let x=0;x<20;x++)for(let y=0;y<20;y++)tiles[key(x,y,7)]={walk:true,art:[]};
 for(const [x,sid] of [[6,8684],[7,8685],[8,8686]])mapItems[key(x,6,7)]=[{sid}];
 const sourceBinding=content.actions.find(a=>a.value==='boost machine.lua');if(!sourceBinding)throw Error('missing source Boost Machine registration');
 const data={tiles,start:[7,7,7],itemCatalog:{2361:{id:2361,name:'Boost Stone',kind:'boost'}},species:[{key:'pikachu',name:'Pikachu',atk:55,def:40,hp:35,moves:[]},{key:'bulbasaur',name:'Bulbasaur',atk:49,def:49,hp:45,moves:[]}],spawns:[],npcs:[],content:{...content,mapItems,peace:[],actions:[sourceBinding]}};
 const fixture=()=>{const w=new World(data);w.storyState().storage[50005]=5;w.team[0].boost=0;w.team.push({key:'bulbasaur',level:20,hp:60,boost:7,statuses:{}});w.addItem(2361,2);return w;};
 let checks=0,errors=[];const check=(v,m)=>{checks++;if(!v)errors.push(m);};
 const snap=w=>JSON.stringify({team:w.team,story:w.storyState(),fx:w.nativeEffects||[],target:w.target});
 const attempt=(w,x=8)=>w.useMapAction(w.mapActionAt(x,6,7));
 for(const [x,sid] of [[6,8684],[7,8685]]){const w=fixture(),before=snap(w);check(!await attempt(w,x),'inactive SID '+sid);check(snap(w)===before,'inactive machine atomic '+sid);}
 {const w=fixture(),ref=w.mapActionAt(6,6,7),before=snap(w);check(!await w.useMapAction({...ref,item:{...ref.item,sid:8686}}),'forged item cannot activate inactive machine');check(snap(w)===before,'forged ref no mutation');}
 for(const stage of [-1,0,1,2,3,4,6]){const w=fixture();w.storyState().storage[50005]=stage;const before=snap(w);check(!await attempt(w)&&snap(w)===before,'exact research stage '+stage);}
 for(const guard of ['gym','travel','missing','cap','distance','floor','travelling','stale','remove-failed']){
  const w=fixture(),ref=w.mapActionAt(8,6,7);
  if(guard==='gym')w.gymBattle={};
  if(guard==='travel')w.travelState=()=>({mode:'fly'});
  if(guard==='missing')w.storyState().inventory[2361]=0;
  if(guard==='cap')w.team[0].boost=50;
  if(guard==='distance')w.player.x=12;
  if(guard==='floor')w.player.z=8;
  if(guard==='travelling')w.travelling=true;
  if(guard==='stale')w.editMap(ref,0);
  if(guard==='remove-failed')w.removeItem=()=>false;
  const before=snap(w);
  check(!await w.useMapAction(ref),'reject '+guard);
  check(snap(w)===before,'atomic '+guard);
 }
 {const w=fixture(),ref=w.mapActionAt(8,6,7),target={id:99};w.target=target;w.team[0].boost=49;w.team[0].unique='source-owner';w.team[0].hp=37;w.team[0].statuses={poison:{remaining:2000,tick:1000}};const before=JSON.stringify(w.team[1]);
  check(await w.useMapAction(ref),'real handler upgrades from 49 to 50');
  check(w.team[0].boost===50&&w.itemCount(2361)===1,'exactly one stone and +1');
  check(w.team[0].hp===37&&w.team[0].unique==='source-owner'&&w.team[0].statuses.poison.remaining===2000,'HP identity status retained');
  check(JSON.stringify(w.team[1])===before&&w.target===target,'other party member and target retained');
  check(w.nativeEffects?.length===1&&w.nativeEffects[0].id===29,'existing offline effect preserved');
  const saved=JSON.parse(JSON.stringify(w.save())),reload=new World(data,saved);
  check(saved.version===1&&reload.team[0].boost===50&&reload.team[1].boost===7&&reload.itemCount(2361)===1,'save1 round trip');
  const after=snap(w);check(!await w.useMapAction(ref)&&snap(w)===after,'cap cannot spend again');
 }
 {const w=fixture(),ref=w.mapActionAt(8,6,7);const result=await Promise.all([w.useMapAction(ref),w.useMapAction(ref),w.useMapAction(ref)]);check(result.filter(Boolean).length===2&&w.itemCount(2361)===0&&w.team[0].boost===2,'consecutive machine uses cannot overspend');}
 {const w=fixture(),before=snap(w);check(!w.useBagItem(2361)&&snap(w)===before,'bag use cannot bypass machine');}
 return {checks,errors};
}
module.exports=checkBoostMachine;
