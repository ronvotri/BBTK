const fs=require('fs'),path=require('path'),z=require('zlib'),assert=require('assert/strict'),crypto=require('crypto'),M=require('../src/source-movements.js'),dir=path.resolve(__dirname,'../assets/source-movements-036'),manifest=require('../assets/source-movements-036/manifest.json'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
for(const meta of [manifest.payload,manifest.preview])assert.equal(sha(fs.readFileSync(path.join(dir,meta.file))),meta.sha256);
const pack=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync(path.join(dir,manifest.payload.file),'utf8'),'base64')));assert.equal(Object.keys(pack.images).length,16);assert.equal(pack.rules.healTowns.length,9);assert.equal(Object.keys(pack.rules.valley.destinations).length,2);
for(const entry of Object.values(pack.entries)){assert.equal(entry.sheets.length,entry.meta.layers);for(let i=0;i<entry.sheets.length;i++)assert.equal(sha(Buffer.from(entry.sheets[i].split(',')[1],'base64')),entry.meta.layerSha256[i]);assert.equal(entry.meta.sourceSpriteIds.length,entry.meta.frames*entry.meta.patterns.reduce((a,b)=>a*b,1)*entry.meta.layers*entry.meta.w*entry.meta.h/1024);}
const places=require('../assets/map-places-036/places.json');for(const t of places.towns)assert.deepEqual(M.temple({sourcePlaces:places},t.id),{x:t.pos[0],y:t.pos[1],z:t.pos[2]});assert.equal(M.temple({sourcePlaces:places},99),null);
assert(!fs.readFileSync('dist/index.html','utf8').includes('rawBase64'));assert(fs.readdirSync('dist').some(f=>/^native-ground\./.test(f)));console.log('PASS16 original ground states/pattern dimensions, sheet/source checksums,9 exact town temples and2 literal Valley portals');

const placements=require('../assets/source-movements-036/placements.json');assert.equal(placements.source.sha256,'dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c');assert.equal(placements.placed['snow.lua'].serverIds['670'],6185);assert.equal(placements.placed['tiles.lua'].count,1);assert.deepEqual(placements.valleyLiteralPlacements.map(p=>p.pos),[[936,584,3],[936,586,3]]);assert(Object.values(placements.placed).every(p=>p.aid.length===0));assert.equal(Object.keys(pack.rules.fishing.pools).length,4);assert.equal(pack.rules.closingDoors[1262],1261);assert.equal(pack.rules.levelDoors[1261],1000);assert(!pack.rules.teleport.townIds.includes(2));console.log('PASS strict full-map movement inventory,6185 original snow tiles/no fabricated plate AIDs, source door classes/fishing pools/HM aliases');

const snowPositions=fs.readFileSync(path.join(dir,placements.snowPositions.file));assert.equal(sha(snowPositions),placements.snowPositions.sha256);assert.equal(JSON.parse(z.gunzipSync(Buffer.from(snowPositions.toString('utf8'),'base64'))).length,6185);assert(!fs.readdirSync('dist').some(f=>f.includes('snow-positions')));

const validation=require('../docs/generated/movement-validation-036.json');assert.equal(sha(fs.readFileSync(path.resolve(__dirname,'..',validation.endurance.report))),validation.endurance.sha256);console.log('PASS canonical recorded30-minute endurance report checksum');


// Build 33: owner cooldown policy, preserving remaining save1 time.
assert.equal(M.TOWN_TELEPORT_COOLDOWN_MS,900000);
for(const [before,after] of [[1800000,900000],[900001,900000],[900000,900000],[420250,420250],[1,1],[0,0],[-1,0],[NaN,0],[Infinity,0],[undefined,0]])assert.equal(M.townTeleportRemaining(before),after);
console.log('PASS town Teleport 15 minutes, legacy cap, unchanged shorter remaining time');
