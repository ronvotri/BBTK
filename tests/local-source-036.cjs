'use strict';
const path=require('node:path'),fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..');
const L=require('../tools/local-source-036.cjs'),e=L.read(root),r=L.registration(root);
assert.equal(e.map.sha256,'dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c');
assert.equal(Object.values(e.map.nodeKinds).reduce((a,b)=>a+b,0),e.map.nodes);assert.equal((e.map.nodeKinds[5]||0)+(e.map.nodeKinds[14]||0),1153893);
const manifest=require('../assets/world-parts.json'),world=JSON.parse(zlib.gunzipSync(Buffer.from(manifest.parts.map(p=>fs.readFileSync(path.join(root,'assets/world-parts',p),'utf8')).join(''),'base64')));
for(const uid of [55000,55001,55002]){const rows=e.map.questItemCandidates[uid];assert.equal(rows.length,1);const row=rows[0];assert.deepEqual(row.candidateFields,['uid']);assert(Buffer.from(row.rawHex,'hex').includes(Buffer.from([5,uid&255,uid>>8])));assert(world.specials[row.position.join(',')].items.some(item=>item.uid===uid),'Original chest survives export '+uid);}
assert.deepEqual(e.map.questItemCandidates['55003'],[],'Frozen original OTBM has no encoded Venom item UID/AID');assert.equal(e.wardrobe.scannedSourceFiles,1146);assert.deepEqual(e.wardrobe.directQuestStorageSetters,[]);assert.deepEqual(e.engine.files,[]);
assert.deepEqual(r.programs.map(p=>p.name),['map_default','map_rainbow','outfit_default','outfit_rainbow']);assert.deepEqual(r.programs.map(p=>p.kind),['map','map','outfit','outfit']);assert.equal(r.textures.length,2);
const lua=Buffer.from(e.files[r.path].rawBase64,'base64').toString();assert.deepEqual(L.parseRegistration('-- g_shaders.createShader("fake", "/shaders/fake_vertex", "/shaders/fake_fragment")\n'+lua),{programs:r.programs,textures:r.textures});
assert.throws(()=>L.parseRegistration(lua+'\ng_shaders.createShader("map_default", "/shaders/map_default_vertex", "/shaders/map_default_fragment")'),/Duplicate/);
assert.throws(()=>L.parseRegistration('g_shaders.addTexture("missing", "/images/shaders/rainbow.png")'),/without registered/);
const wrapper=Buffer.from(e.files['OTClient/modules/gamelib/creature.lua'].rawBase64,'base64').toString();assert(/function Creature:setOutfitShader\(shader\)[\s\S]*?outfit\.shader\s*=\s*shader[\s\S]*?self:setOutfit\(outfit\)/.test(wrapper));
const globals=Buffer.from(e.files['data/globalevents/globalevents.xml'].rawBase64,'base64').toString();assert(!/name="(?:day|night|light|worldtime)"/i.test(globals));
console.log('PASS original OTBM all-node evidence/three matching exported chests/no Venom placement, local wardrobe scan, four real shader registrations/two texture bindings/module load and outfit wrapper; no invented unlocks or engine schedule');
