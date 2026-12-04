const assert=require('assert/strict'),fs=require('fs'),z=require('zlib'),crypto=require('crypto');
const checkBoostMachine=require('./boost-machine-checks.cjs');
for(const f of ['core','combat','story','items','content','progression','map-actions','balance'])require('../src/'+f+'.js');
(async()=>{
 const archive=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync('assets/source-item-actions-036/registered-source.json.gz.b64','utf8'),'base64')));
 const row=archive.files.find(f=>f.path==='data/actions/scripts/boost machine.lua');assert(row);
 const hash='07ec882b10fd66dee04b276209a9390692b6a69c45f3e060f0578bfe14ab54bc',raw=Buffer.from(row.rawBase64,'base64'),source=raw.toString('latin1');
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),hash);assert.equal(row.sha256,hash);
 for(const literal of ['local booststone = 2361','local boostmax = 50','item.itemid ~= 8686','getPlayerStorageValue(cid, 50005) == 5','getPlayerItemCount(cid, booststone) > 0','doItemSetAttribute(ball, "boost", boost+1)','doPlayerRemoveItem(cid, booststone, 1)'])assert(source.includes(literal),literal);
 assert(archive.bindings.some(b=>b.registry==='actions'&&b.value==='boost machine.lua'&&b.itemid==='8684-8686'));
 const content=JSON.parse(z.gunzipSync(Buffer.from(fs.readFileSync('assets/content.json.gz.b64','utf8'),'base64')));
 const binding=content.actions.find(a=>a.value==='boost machine.lua');assert(binding);for(const id of [8684,8685,8686])assert(binding.itemid.includes(id));
 assert(content.effects[29]&&!BBTKContent.captureEffectIds(content).has(29));
 const result=await checkBoostMachine(content);assert.equal(result.checks,40);assert.deepEqual(result.errors,[]);console.log('PASS 40 Boost Machine atomic/source-state regressions and exact Lua source hash');
})().catch(e=>{console.error(e);process.exitCode=1;});
