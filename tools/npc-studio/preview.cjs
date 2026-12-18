'use strict';
const fs=require('node:fs'),dialogue=require('./dialogue.js');
const at=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
function validate(data,actors){
 if(data?.schema!==1||!Array.isArray(data.npcs)||data.npcs.length>200)throw Error('Sai định dạng NPC Dewral.');
 const ids=new Set(),used=new Set();
 for(const n of data.npcs){
  const where=[n.x,n.y,n.z].join(',');
  const found=actors.filter(a=>at(a,n));
  if(found.length!==1||found[0].name!==n.template||found[0].look!==n.look||used.has(where))
   throw Error('NPC đã bị dời, xóa hoặc đổi mẫu tại '+where+'. Kiểm tra lại trước khi chơi thử.');
  used.add(where);
  if(typeof n.id!=='string'||!/^studio-[a-f0-9-]{36}$/.test(n.id)||ids.has(n.id)||actors.some(a=>a.id===n.id))throw Error('Lỗi ID NPC '+where);
  ids.add(n.id);
  if(typeof n.name!=='string'||!/^[A-Za-z][A-Za-z .'-]{0,43}$/.test(n.name)||actors.some(a=>a.name===n.name))throw Error('Tên NPC trống, sai hoặc trùng khóa gốc: '+where);
  if(![n.from,n.to].every(t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||
     !Array.isArray(n.colors)||n.colors.length!==4||!n.colors.every(i=>Number.isInteger(i)&&i>=0&&i<133)||
     typeof n.shop!=='boolean'||typeof n.quest!=='boolean')throw Error('Sai màu, giờ hoặc vai trò '+where);
  for(const k of ['happy','sad','neutral']){
   const v=n.faces?.[k];
   if(typeof v!=='string'||v&&(!/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(v)||v.length>500000))throw Error('Ảnh không hợp lệ '+where);
  }
  dialogue.validate(n);
  require('./check-services.cjs')(n);
 }
 require('./check-services.cjs').links(data.npcs);
 return data.npcs;
}
function install(rows){
 // Sandbox only. Never reinterpret names as legacy service or campaign keys.
 for(const r of rows){
  const a=r.services?.area,[x,y,z]=GAME_DATA.start;
  if(a&&a.z===z&&x>=a.x1&&x<=a.x2&&y>=a.y1&&y<=a.y2)throw Error('Khu khóa chứa điểm bắt đầu: '+a.name);
  const i=GAME_DATA.npcs.findIndex(a=>a.x===r.x&&a.y===r.y&&a.z===r.z&&a.name===r.template&&a.look===r.look);
  if(i<0)throw Error('NPC không còn ở vị trí đã lưu: '+r.name);
  const {w,h,src,dir}=GAME_DATA.npcs[i];
  GAME_DATA.npcs[i]={w,h,src,dir,x:r.x,y:r.y,z:r.z,id:r.id,look:r.look,role:'studio',name:r.name,studio:r};
 }
}
module.exports=function prepare(path,actors,start){
 if(!path||fs.statSync(path).size>5000000)throw Error('Thiếu hoặc quá dung lượng tệp NPC');
 const rows=validate(JSON.parse(fs.readFileSync(path,'utf8')),actors);
 if(start)for(const {services} of rows){
  const a=services?.area,[x,y,z]=start;
  if(a&&a.z===z&&x>=a.x1&&x<=a.x2&&y>=a.y1&&y<=a.y2)throw Error('Khu khóa chứa điểm bắt đầu: '+a.name);
 }
 return "'use strict';\n("+install.toString()+")(JSON.parse("+JSON.stringify(JSON.stringify(rows))+"));\n";
};
module.exports.validate=validate;
