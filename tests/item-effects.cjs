const assert=require('assert/strict'),fs=require('fs'),z=require('zlib'),crypto=require('crypto');
const run=require('./item-effects-checks.cjs');
for(const f of ['core','combat','story','items','content','progression','balance'])require('../src/'+f+'.js');
const archive=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync('assets/source-item-actions-036/registered-source.json.gz.b64','utf8'),'base64')));
for(const [name,hash,id] of [['potion','8d9006b499d3c0f4e037ea600738fa5a9475d0bc22deae7785044167c68c8ce6',23],['medicine','8daa9115f8b3001d1bdc92532dcbaed8e17c5a488821298552812a1fe48c8bdc',25]]){
 const row=archive.files.find(f=>f.path==='data/actions/scripts/item/'+name+'.lua');assert(row);
 const raw=Buffer.from(row.rawBase64,'base64');assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),hash);assert.equal(row.sha256,hash);
 assert(raw.toString('latin1').includes('doSendMagicEffect(getThingPos(item2.uid), '+id+')'),name+' exact source effect');
}
const content=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync('assets/content.json.gz.b64','utf8'),'base64')));
assert(content.effects[23]&&content.effects[25]);const reserved=BBTKContent.captureEffectIds(content);assert(!reserved.has(23)&&!reserved.has(25));
const {key}=BBTKCore,tiles={};for(let x=0;x<20;x++)for(let y=0;y<20;y++)tiles[key(x,y,7)]={walk:true};
const data={tiles,start:[7,7,7],itemCatalog:{...require('../assets/items.json'),2275:{id:2275,name:'Medicine',kind:'medicine'}},species:[{key:'pikachu',name:'Pikachu',atk:55,def:40,hp:35,moves:[]},{key:'bulbasaur',name:'Bulbasaur',atk:49,def:49,hp:45,moves:[]}],spawns:[],npcs:[],content};
const result=run(data);assert.equal(result.checks,52);assert.deepEqual(result.errors,[]);console.log('PASS 52 item-effect regressions, exact source hashes and native non-capture art');
