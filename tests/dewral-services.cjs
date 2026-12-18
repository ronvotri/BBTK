const assert=require('node:assert/strict'),{validate}=require('../tools/npc-studio/preview.cjs');
const row={x:1020,y:1023,z:7,template:'Professor Oak',look:177,id:'studio-12345678-1234-1234-1234-123456789abc',name:'Iris',colors:[0,1,2,3],faces:{neutral:'',happy:'',sad:''},from:'00:00',to:'00:00',quest:true,shop:true,text:'Xin chào {doi}',mood:'happy',dialogue:[{id:'start',title:'Chào',when:'',choices:[{label:'Việc cần làm',to:'mission'},{label:'Mua bán',to:'shop'},{label:'So tài',to:'practice'},{label:'Tạm biệt',to:'end'}]}]};
const services={title:'Tiếp tế cho Iris',kind:'give',count:2,item:2147,species:'pikachu',gold:15,xp:50,bonus:'eevee',level:12,gifts:[{id:2274,count:3}],stock:[{id:2147,buy:4,sell:2,lock:false},{id:2274,buy:15,sell:3,lock:true}],team:[{name:'pikachu',level:9},{name:'onix',level:20}]};
const actors=[{...row,name:row.template,id:'oak'}];
const data={schema:1,npcs:[{...row,services}]};
assert.equal(validate(data,actors).length,1);
for(const patch of [{title:''},{count:-1},{kind:'dex',count:152},{team:Array(7).fill(services.team[0])},{kind:'battle',team:[]},{team:[{name:'x',level:3}]},{gold:1e15},{bonus:'unknown'},{level:101},{gifts:[{id:13504,count:1}]},{gifts:[...services.gifts,...services.gifts]},{stock:[{id:2147,buy:1,sell:3,lock:true}]}]){
 assert.throws(()=>validate({schema:1,npcs:[{...row,services:{...services,...patch}}]},actors));
}
if(process.argv[2])require('fs').writeFileSync(process.argv[2],JSON.stringify(data),{flag:'wx'});
console.log('PASS NPC service validation');
