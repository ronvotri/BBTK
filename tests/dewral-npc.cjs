const {validate}=require('../tools/npc-studio/preview.cjs'),assert=require('node:assert/strict');
const iris={x:1020,y:1023,z:7,template:'Professor Oak',look:177,id:'studio-12345678-1234-1234-1234-123456789abc',name:'Iris',colors:[0,1,2,3],faces:{neutral:'',happy:'',sad:''},from:'00:00',to:'00:00',quest:false,shop:false,text:'Xin chào {doi}',mood:'happy',dialogue:[{id:'start',title:'Chào',when:'',choices:[{label:'Tạm biệt',to:'end'}]}]};
const actors=[{...iris,name:iris.template,id:'oak'}],data={schema:1,npcs:[iris]};
assert.equal(validate(data,actors)[0].name,'Iris');
for(const change of [{x:1019},{look:160},{template:'Mark'},{name:'Professor Oak'},{from:'25:00'},{faces:{neutral:'javascript:alert(1)'}},{text:'{secret}'}])
 assert.throws(()=>validate({schema:1,npcs:[{...iris,...change}]},actors));
assert.throws(()=>validate(data,[]));
assert.throws(()=>validate({schema:1,npcs:[iris,iris]},actors));
if(process.argv[2])require('node:fs').writeFileSync(process.argv[2],JSON.stringify(data),{flag:'wx'});
console.log('PASS Dewral NPC coordinates, template, dialogue and stale binding rejection');
