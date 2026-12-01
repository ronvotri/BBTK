/* Rebuild only lexical move metadata from the unchanged packed original Lua. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),assert=require('assert');
const file=path.resolve(__dirname,'../assets/content.json.gz.b64'),c=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(file,'utf8'),'base64'))),source=c.scripts['actions/scripts/moves.lua'];
const starts=[...source.matchAll(/(?:if|elseif)\s+moves\s*==\s*(['"])(.*?)\1\s+then/g)],moves={};
for(const [i,m]of starts.entries()){
 const block=source.slice(m.index+m[0].length,starts[i+1]?.index??source.length),numbers=re=>[...block.matchAll(re)].map(x=>Number(x[1]));
 const effects=[...new Set([...numbers(/do(?:SendMagicEffect|Effect|SendMagicEffectArea)\([^\n]*?,\s*(\d+)\s*[,)]/g),...numbers(/doDamageElement\w*\([^\n]*?['"]\w+['"],\s*(\d+)/g)])].sort((a,b)=>a-b);
 const mechanics=[...new Set([...block.matchAll(/\b(do(?:Sleep|Freeze|Poison|Fire|Slow|Confusion|Leech|Silence|Scare|Protect|Reflect|IncreasesATK|IncreasesDEF|IncreasesSpeed|Invisible|Focus|Wrap)\w*)\s*\(/g)].map(x=>x[1]))].sort();
 const sourcePower=[...numbers(/doDamageElement\w*\([^\n]*?['"]\w+['"],\s*\d+,\s*(\d+(?:\.\d+)?)/g),...numbers(/(?:damage|dano)\s*=\s*(\d+(?:\.\d+)?)/gi)].slice(0,3);
 assert(!moves[m[2].toLowerCase()]);moves[m[2].toLowerCase()]={effects,mechanics,sourcePower};
}
assert(moves["rock n'rock"]&&moves.roar.mechanics.includes('doScareArea')&&!moves.roar.mechanics.includes('doConfusionArea'));
c.moves=moves;fs.writeFileSync(file,zlib.gzipSync(Buffer.from(JSON.stringify(c)),{level:9}).toString('base64'));console.log('Rebuilt',starts.length,'source move records; original scripts/art unchanged');
