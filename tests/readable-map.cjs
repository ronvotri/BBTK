const assert=require('node:assert/strict');
const {World}=require('../src/core.js');
require('../src/map-actions.js');

(async()=>{
 const text='ĐẢO HÓA THẠCH!!!\nCẩn thận, Pokémon rất mạnh.';
 const encode=value=>Buffer.from(value).toString('hex');
 const sign=(sid, text)=>({sid,nativeAttributes:{6:encode(text),7:encode('Description')}})
 const items={'1,2,7':[sign(1434,text)],'2,2,7':[sign(1429,'Bảng mới')],'2,3,7':[sign(1429,'Bảng khác')],'1,3,7':[{sid:1429,nativeAttributes:{7:encode('Description')}}]};
 const world=Object.create(World.prototype);
 Object.assign(world,{player:{x:1,y:2,z:7},clock:0,events:[],message(value){this.events.push(value);},data:{content:{actions:[],mapItems:items},world:{pack:{studioWorld:{}}}}});
 assert.equal(world.mapActionAt(1,3),null);
 assert.equal(await world.useMapAction(world.mapActionAt(1,2)),true);
 assert.equal(world.events.at(-1),'[Biển báo]\n'+text);
 assert.equal(await world.useMapAction(world.mapActionAt(1,2)),false);
 assert.equal(await world.useMapAction(world.mapActionAt(2,2)),true);
 assert.equal(world.events.at(-1),'[Biển báo]\nBảng mới');
 assert.equal(await world.useMapAction(world.mapActionAt(2,3)),true);
 assert.equal(world.events.at(-1),'[Biển báo]\nBảng khác');
 world.player.z=8;
 assert.equal(await world.useMapAction(world.mapActionAt(2,3,7)),false);
 world.player.z=7;
 world.data.content.mapItems={};
 world.data.world.pack={specials:{'1,2,7':{items:items['1,2,7']}}};
 assert.equal(await world.useMapAction(world.mapActionAt(1,2)),true);
 console.log('PASS original and authored readable objects, Unicode, line breaks, Description separation and repeated interaction');
})().catch(error=>{console.error(error);process.exitCode=1});
