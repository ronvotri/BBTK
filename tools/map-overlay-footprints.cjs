/* Read the actual campaign prepare closure; no duplicated mentor coordinates. */
require('../src/core.js');
const C=require('../src/campaign.js');
(async()=>{
 const matches=[...C.prepare.toString().matchAll(/for\(let r=0;r<=(\d+)&&!spot;r\+\+\)/g)];
 if(matches.length!==1||Number(matches[0][1])!==24)throw Error('Campaign search changed; review required');
 const rows=[],radius=Number(matches[0][1])+1;
 const data={content:{terrain:{water:[]},bridgeClients:[],npcSprites:{}},npcs:[],
  tiles:new Proxy({},{get:()=>({walk:true,art:[]})}),
  world:{around:async(x,y,z)=>rows.push([x,y,z,radius]),pack:{transitions:{},gymTeams:{}}}};
 await C.prepare(data);
 if(rows.length!==C.mentors.length+C.tower.length)throw Error('Incomplete campaign footprint census');
 console.log(JSON.stringify(rows));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
