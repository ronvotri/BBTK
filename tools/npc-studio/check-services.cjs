'use strict';
const {items,species}=require('./catalog.json');
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
module.exports=function checkServices(n){
 const c=n.services;
 const link=k=>n.dialogue?.some(d=>d.choices.some(a=>a.to===k));
 function requireValue(ok,problem){if(!ok)throw Error(n.name+' — '+problem)}
 if(!c){requireValue(!link('mission'),'Thiếu nhiệm vụ');return}
 requireValue(typeof c.title==='string'&&c.title.length<=75&&['give','defeat','catch','battle','dex'].includes(c.kind)&&
  int(c.count,1,c.kind==='dex'?151:c.kind==='give'&&c.item===2147?9999:99999)&&items.includes(c.item)&&species.includes(c.species),'Sai mục tiêu');
 requireValue(!n.quest||c.title.trim()&&link('mission'),'Thiếu tên hoặc liên kết nhiệm vụ');
 requireValue(!link('mission')||n.quest,'Nhiệm vụ chưa bật');
 requireValue(int(c.gold,0,999999)&&int(c.xp,0,9999999)&&(c.bonus===''||species.includes(c.bonus))&&int(c.level,1,100),'Sai phần thưởng');
 for(const key of ['stock','gifts']){
  const seen=new Set();
  requireValue(Array.isArray(c[key]),'Thiếu danh sách '+key);
  for(const row of c[key]){
   requireValue(items.includes(row?.id)&&!seen.has(row.id),'Vật phẩm lạ hoặc trùng');seen.add(row.id);
   if(key==='gifts')requireValue(int(row.count,1,9999),'Sai số lượng thưởng');
   else requireValue(n.shop&&link('shop')&&int(row.buy,0,999999)&&int(row.sell,0,999999)&&(row.buy||row.sell)&&
    (!row.buy||row.sell<=row.buy)&&typeof row.lock==='boolean'&&(!row.lock||n.quest),'Kiểm tra giá, liên kết và điều kiện mở hàng');
  }
 }
 requireValue(Array.isArray(c.team)&&c.team.length<=6&&c.team.every(m=>species.includes(m?.name)&&int(m.level,1,100))&&
  (!c.team.length||link('practice'))&&(!n.quest||c.kind!=='battle'||c.team.length),'Đội hình hoặc liên kết đấu không hợp lệ');
};

module.exports.links=function links(rows){
 const quests=new Map(rows.filter(n=>n.quest&&n.services).map(n=>[n.id,n]));
 for(const n of rows){
  const c=n.services;
  if(!c)continue;
  function check(ok,msg){if(!ok)throw Error(n.name+' — '+msg)}
  check((c.after===undefined||typeof c.after==='string')&&(c.daily===undefined||typeof c.daily==='boolean')&&
    (c.outfit===undefined||c.outfit===0||int(c.outfit,100,141)),'Sai cấu hình chuỗi hoặc trang phục');
  check(n.quest||!(c.after||c.area||c.daily||c.outfit),'Cần bật nhiệm vụ');
  const a=c.area;
  if(a!=null)check(typeof a.name==='string'&&a.name.trim()&&a.name.length<=48&&int(a.x1,0,4095)&&int(a.y1,0,4095)&&
    int(a.x2,a.x1,4095)&&int(a.y2,a.y1,4095)&&int(a.z,0,15),'Sai tên hoặc tọa độ khu vực');
  const visited=new Set();
  for(let r=n;r;){
   check(!visited.has(r.id),'Chuỗi có vòng lặp');visited.add(r.id);
   const prior=r.services.after;
   check(!prior||quests.has(prior),'Không tìm thấy nhiệm vụ trước');
   r=quests.get(prior);
  }
  // A gate cannot enclose its owner or any earlier step.
  if(a)for(const id of visited){
   const r=quests.get(id);
   check(r.z!==a.z||r.x<a.x1||r.x>a.x2||r.y<a.y1||r.y>a.y2,'Khu khóa chứa NPC bắt buộc '+r.name);
  }
 }

 // Include physical location dependencies, not just explicit quest links.
 const done=new Set(),pending=new Set();
 function visit(n){
  if(done.has(n.id))return;
  if(pending.has(n.id))throw Error('Các khu khóa chặn đường nhận nhiệm vụ của '+n.name);
  pending.add(n.id);
  if(n.services.after)visit(quests.get(n.services.after));
  for(const gate of quests.values()){
   const a=gate.services.area;
   if(a&&n.z===a.z&&n.x>=a.x1&&n.x<=a.x2&&n.y>=a.y1&&n.y<=a.y2)visit(gate);
  }
  pending.delete(n.id);done.add(n.id);
 }
 for(const n of quests.values())visit(n);
};
