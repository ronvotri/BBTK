const assert=require('node:assert/strict'),{validate}=require('../tools/npc-studio/preview.cjs');
const data=JSON.parse(require('fs').readFileSync(process.argv[2],'utf8'));
const first=data.npcs[0],second=structuredClone(first);
Object.assign(second,{id:'studio-12345678-1234-1234-1234-123456789def',template:'Mark',name:'Mira',x:1006,y:1029,look:255});
Object.assign(first.services,{daily:true,outfit:106,area:{name:'Đường thử',x1:1022,y1:1024,x2:1023,y2:1024,z:7}});
Object.assign(second.services,{daily:true,after:first.id,kind:'dex',count:1});
data.npcs.push(second);
const actors=data.npcs.map(r=>({...r,name:r.template,id:r.template}));
validate(data,actors);
for(const patch of [{daily:'yes'},{after:'bad'},{after:second.id},{outfit:999},{area:{...first.services.area,x2:1021}},{area:{...first.services.area,x1:1020,y1:1023}}]){
 const bad=structuredClone(data);Object.assign(bad.npcs[0].services,patch);
 assert.throws(()=>validate(bad,actors));
}
const circular=structuredClone(data);
circular.npcs[1].services.area={name:'Portal',x1:first.x,y1:first.y,x2:first.x,y2:first.y,z:first.z};
assert.throws(()=>validate(circular,actors),/Khu khóa chứa NPC/);
circular.npcs[1].services.after='';
circular.npcs[0].services.area={name:'Gate',x1:second.x,y1:second.y,x2:second.x,y2:second.y,z:second.z};
assert.throws(()=>validate(circular,actors),/chặn đường/);
require('fs').writeFileSync(process.argv[3],JSON.stringify(data),{flag:'wx'});
assert.throws(()=>require('../tools/npc-studio/preview.cjs')(process.argv[3],actors,[1022,1024,7]),/điểm bắt đầu/);
console.log('PASS validation for dangling links, loops, outfit and area');
