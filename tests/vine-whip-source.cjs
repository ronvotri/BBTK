'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),zlib=require('node:zlib'),vm=require('node:vm'),crypto=require('node:crypto');
for(const f of ['core','combat','content','balance','source-traits','lan-duel-movement','lan-battle-contract','lan-direct-combat'])require('../src/'+f+'.js');
const read=p=>JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(p,'utf8'),'base64')));
const archive=read('assets/source-spells/spells.100f70da904e.json.gz.b64'),original=archive.files['spells/scripts/Grass/vine whip.lua'];
a.equal(crypto.createHash('sha256').update(Buffer.from(original.rawBase64,'base64')).digest('hex'),'401434e22349b2b45b6ac7d495b71934d96affe822e53da13d338376905e196c');
a(original.source.includes("getAreaForDir(area_3_dir, getCreatureLookDir(cid))"));
a(original.source.includes("'grass', 'none', 8"));
const things=read('assets/original-library/things.5e8df5cde744.json.gz.b64'),content=read('assets/content.json.gz.b64');
for(const id of [79,80,81,82]){const t=things.categories[2][id+1],m=content.effects[id];a.deepEqual([m.w,m.h,m.frames],[t.w*32,t.h*32,9]);a(!BBTKContent.captureEffectIds(content).has(id));}
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('assets/data.js','utf8')+';this.D=GAME_DATA;',ctx);const base=JSON.parse(JSON.stringify(ctx.D.species)).find(s=>s.key==='bulbasaur');
const catalog={attacker:{...base,key:'attacker',moves:[{move:'Vine Whip',type:'grass',lvl:1,cd:12,distance:4,target:true,originalRule:{sourcePower:[8],mechanics:[]}}]},target:{...base,key:'target',type1:'water',type2:'none',moves:[]}};
const profile=BBTKCombat.profile,m=profile(catalog.attacker).active[0],spec=BBTKBalance.sourceSpec(m);
a.equal(spec.area.impact,null);a.deepEqual(BBTKLANDirectCombat.extraEffect(m),{kind:'area-damage'});
const center={x:3,y:3,z:0,dir:2},directions=[[0,-1,79,1,-1],[1,0,80,2,1],[0,1,81,1,2],[-1,0,82,-1,1]],rules='a'.repeat(64),room='b'.repeat(32);
(async()=>{const c=BBTKLANBattle.createContract({catalog,profile,rules}),h=c.project('Host',[{key:'attacker',level:50}]),g=c.project('Guest',[{key:'target',level:50}]),p=await c.propose(room,h,g),match=await c.lock(room,h,g,{host:p.digest,guest:p.digest});
 for(const [dx,dy,id,ox,oy] of directions){
  const t={x:3+dx,y:3+dy,z:0};a.deepEqual(BBTKBalance.sourceVisualPlan(m,{...center,dir:BBTKBalance.facingFor(center,t)},t),[{id,x:3+ox,y:3+oy,z:0,delay:0}]);
  const s=BBTKLANDirectCombat.createSkillDuel({match,arena:{rows:Array(7).fill('.......'),host:{x:3,y:3},guest:{x:t.x,y:t.y}},catalog,profile});
  const f=s.snapshot();a.equal(s.submit('host',{type:'cast',slot:0,digest:f.digest,member:f.host.member,seq:1}),'queued');const r=s.advance().find(x=>x.type==='cast');a(r.accepted&&r.damage>0);a(s.snapshot().guest.hp<100);s.close();
 }
 console.log('PASS VINE_WHIP_SOURCE original Lua hash, DAT dimensions, 4 directional anchors, no invented impact, shared duel damage');
})().catch(e=>{console.error(e);process.exitCode=1;});
