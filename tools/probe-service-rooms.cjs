'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p)),m=JSON.parse(read('assets/world-parts.json')),raw=zlib.gunzipSync(Buffer.from(m.parts.map(p=>read('assets/world-parts/'+p).toString('ascii')).join(''),'base64'));assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),m.sha256);
const pack=JSON.parse(raw),cache=new Map(),key=(x,y,z)=>[x,y,z].join(',');
function tile(x,y,z){if(x<0||y<0||z<0||z>15)return null;const k=key(Math.floor(x/32),Math.floor(y/32),z);if(!cache.has(k)){const rows=pack.chunks[k]?JSON.parse(zlib.gunzipSync(Buffer.from(pack.chunks[k],'base64'))):[],map=new Map();for(let i=0;i<rows.length;i+=2)map.set(rows[i],rows[i+1]);cache.set(k,map);}const i=cache.get(k).get((y%32)*32+x%32);return i===undefined?null:pack.palette[i];}
const list=pack.npcs.filter(n=>n.name==='Mark'||/^Nurse\b/i.test(n.name)||n.name==='Delia Ketchum'||n.script==='heal.lua'||n.script==='buy pkm.lua');
for(const n of list){const candidates=[];for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){const x=n.x+dx,y=n.y+dy,z=n.z,t=tile(x,y,z),roof=tile(x,y,z-1);if(t)candidates.push({dx,dy,flags:t[1],roof:!!roof,ground:t[0][0]});}
 const counts={safe:candidates.filter(a=>a.flags&2).length,walkSafe:candidates.filter(a=>(a.flags&3)===3).length,roofSafe:candidates.filter(a=>a.roof&&(a.flags&3)===3).length};
 const floors=[];for(let dy=-6;dy<=6;dy++){let line='';for(let dx=-6;dx<=6;dx++){const a=candidates.find(a=>a.dx===dx&&a.dy===dy);line+=dx===0&&dy===0?'@':!a?' ':!(a.flags&2)?'.':!(a.flags&1)?'#':a.roof?'R':'s';}floors.push(line);}
 console.log('SERVICE_ROOM_PROBE '+JSON.stringify({id:n.id,name:n.name,script:n.script,pos:[n.x,n.y,n.z],counts,seed:tile(n.x,n.y,n.z),roofSeed:!!tile(n.x,n.y,n.z-1),rows:floors}));
}
