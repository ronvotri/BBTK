'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),M=require('../src/map-signs.js'),legacy=require('../assets/legacy-font-map.json');
const hex=t=>Buffer.from(t).toString('hex');
test('exact UTF8, verified legacy byte mapping and invalid data',()=>{
 a.equal(M.decode(hex('ĐẢO HÓA THẠCH !!!\nCẩn thận!'),legacy),'ĐẢO HÓA THẠCH !!!\nCẩn thận!');
 a.equal(M.decode('4384',legacy),'Cạ');
 a.equal(M.decode('80',{}),null);a.equal(M.decode('0001',legacy),null);a.equal(M.decode('abc',legacy),null);
});
test('same SID has independent tile text, floor and removed-object checks',()=>{
 const w={player:{x:1,y:1,z:7},data:{mapImport:{policy:'studio-world-v3'},world:{pack:{studioWorld:{}}},mapSignLegacyFont:legacy,content:{mapItems:{'2,1,7':[{sid:1434,nativeAttributes:{6:hex('First\nLine')}}],'3,1,7':[{sid:1434,nativeAttributes:{6:hex('Second')}}],'2,1,6':[{sid:1434,nativeAttributes:{6:hex('Other floor')}}]}}},story:{},distance:(a,b)=>a.z===b.z?Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)):Infinity,lineOfSight:()=>true};
 const first=M.at(w,2,1,7),second=M.at(w,3,1,7);a.equal(first.rows[0].text,'First\nLine');a.equal(second.rows[0].text,'Second');a(M.reachable(w,first));a(!M.reachable(w,second));a.equal(M.at(w,2,1,6),null);
 w.story.mapRemoved={'2,1,7:1434:0':true};a.equal(M.at(w,2,1,7),null);w.story={};w.data.mapImport.policy='studio-actors-v2';a.equal(M.at(w,3,1,7),null);
});
