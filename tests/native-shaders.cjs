'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),pack=require('../tools/pack-shaders.cjs')(root),S=require('../src/native-shaders.js');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.deepEqual(Object.keys(pack.programs),S.modes);
for(const [mode,pair] of Object.entries(pack.programs)){
 for(const stage of ['vertex','fragment']){
  assert.equal(sha(Buffer.from(pair[stage].source)),pair[stage].sha256,mode+' '+stage);
  const output=S.translate(pair[stage].source,stage);
  assert(output.startsWith('#version 300 es\n'));assert(output.includes('void main()'));assert(!/\b(?:attribute|varying|texture2D|gl_FragColor)\b/.test(output));
 }
}
for(const name of ['map_rainbow','outfit_rainbow']){
 const src=pack.programs[name].vertex.source;
 assert(src.includes('466.0, 342.0'));assert(src.includes('200.0'));assert(src.includes('vec2(1.0,0.2)'));
}
assert.deepEqual([pack.rainbow.width,pack.rainbow.height],[456,342]);
assert.equal(sha(Buffer.from(pack.rainbow.src.split(',')[1],'base64')),pack.rainbow.sha256);
assert.equal(pack.rainbow.sha256,'d2d60df57fc9286f2d7b0cd6e3f5293be763bd2dbaaa940bfdde4a47a1258430');
assert.throws(()=>S.translate('#version 300 es\nvoid main(){}','fragment'));
const dir=path.join(root,'dist'),name=fs.readdirSync(dir).find(n=>/^data\.[a-f0-9]+\.js$/.test(n));assert(name);
const scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(path.join(dir,name),'utf8')+';this.shaders=GAME_DATA.nativeShaders;',scope);
assert.deepEqual(JSON.parse(JSON.stringify(scope.shaders)),pack);
assert(!fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes('original-library/'));
console.log('PASS exact 8 archived GLSL files, original Rainbow PNG, preserved shader constants, compact offline payload',JSON.stringify({bytes:Buffer.byteLength(JSON.stringify(pack)),texture:[pack.rainbow.width,pack.rainbow.height]}));

const appearance=require('../src/appearance.js');
const paletteIds=[1,80,100,132],matrix=S.outfitColorMatrix(paletteIds,appearance.color);
assert.deepEqual(matrix,paletteIds.flatMap(id=>[...appearance.color(id).map(v=>v/255),1]));
assert.deepEqual(S.outfitColorMatrix([0,0,0,0],appearance.color),Array(16).fill(1));
assert.throws(()=>S.outfitColorMatrix([0],appearance.color));
assert.throws(()=>S.outfitColorMatrix([0,0,0,0],()=>[256,0,0]));
console.log('PASS actual outfit palette to original GLSL column mapping');
