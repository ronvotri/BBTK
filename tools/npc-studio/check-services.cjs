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
