'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'assets/original-library'),manifest=require('../assets/original-library/manifest.json');
const L=require('../src/native-lighting.js'),pack=require('../tools/pack-lighting.cjs');
const packed=pack(root),data={nativeLighting:packed,content:{images:{}}};
const encoded=fs.readFileSync(path.join(dir,manifest.things.file),'utf8');
const original=JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64')));
assert.deepEqual(Object.values(packed.categories).map(c=>Object.keys(c).length),[363,176,65,11]);
let checked=0;
for(const [i,kind] of Object.keys(packed.categories).entries()){
 for(const [id,t] of Object.entries(original.categories[i])){
  const raw=t.attrs?.['22'],b=raw?Buffer.from(raw,'base64'):null;
  const expected=b?[b.readUInt16LE(0),b.readUInt16LE(2)]:null;
  assert.deepEqual(L.lookup(data,kind,id),expected,kind+':'+id);
  if(b)checked++;
 }
}
assert.equal(checked,615);
const firstItem=Object.keys(packed.categories.items)[0];
data.content.images[999]={clientId:Number(firstItem)};
assert.deepEqual(L.item(data,'0:'+firstItem+':0:0'),packed.categories.items[firstItem]);
assert.deepEqual(L.item(data,'native:999'),packed.categories.items[firstItem]);
assert.equal(L.item(data,'native:'+firstItem),firstItem==='999'?packed.categories.items[firstItem]:null);
const firstLook=Object.keys(packed.categories.outfits)[0];
assert.deepEqual(L.outfit(data,firstLook),packed.categories.outfits[firstLook]);
for(const [kind,fn] of [['magicEffects',L.magic],['distanceProjectiles',L.projectile]])for(const [id,raw] of Object.entries(packed.categories[kind]))assert.deepEqual(fn(data,Number(id)-1),raw);
assert.equal(L.magic(data,-1),null);assert.equal(L.projectile(data,NaN),null);assert.equal(L.item(data,'1:123:0:0'),null);assert.equal(L.item(data,'native:missing'),null);
assert.deepEqual(L.rgb(215),[255,255,255]);assert.deepEqual(L.rgb(180),[255,0,0]);assert.deepEqual(L.rgb(30),[0,255,0]);assert.deepEqual(L.rgb(5),[0,0,255]);assert.deepEqual(L.rgb(216),[0,0,0]);
assert.deepEqual(L.profile([20,215]),{radiusTiles:8,brightness:1,rgb:[255,255,255]});
assert.deepEqual(L.profile([2,180]),{radiusTiles:2,brightness:.625,rgb:[255,0,0]});
for(const invalid of [null,[0,215],[256,215],[1,216],[1,0],[-1,215]])assert.equal(L.profile(invalid),null);
assert.equal(L.falloff(0),1);assert.equal(L.falloff(.1),1);assert.equal(L.falloff(1),0);assert.equal(L.falloff(2),0);assert(L.falloff(.5)>L.falloff(.8));
// Validate the actual content-hashed bundle, not only the extraction helper.
const output=path.join(root,'dist'),name=fs.readdirSync(output).find(n=>/^data\.[a-f0-9]+\.js$/.test(n));assert(name);
const scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(path.join(output,name),'utf8')+';this.light=GAME_DATA.nativeLighting;',scope);
assert.deepEqual(JSON.parse(JSON.stringify(scope.light)),packed);
assert(!fs.readFileSync(path.join(output,'sw.js'),'utf8').includes('original-library/'));
console.log('PASS all 615 original DAT light attributes in compact browser metadata, ID namespaces and OTClient palette/falloff; no active lighting pass',JSON.stringify({bytes:Buffer.byteLength(JSON.stringify(packed)),counts:Object.fromEntries(Object.entries(packed.categories).map(([k,v])=>[k,Object.keys(v).length]))}));
