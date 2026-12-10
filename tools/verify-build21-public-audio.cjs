'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function appSource(html){
 const marker="const app=document.createElement('script');app.textContent=",endMarker=';document.body.append(app);';
 const i=html.indexOf(marker);a(i>=0&&html.indexOf(marker,i+marker.length)<0,'Unique game bootstrap required');
 const start=i+marker.length,end=html.indexOf(endMarker,start);a(end>start,'Missing bootstrap end');
 const source=JSON.parse(html.slice(start,end));a.equal(typeof source,'string');return source;
}
function audioPack(html){
 const source=appSource(html),anchor='const BBTK_AUDIO_PACK=',start=source.indexOf(anchor);a(start>=0,'Missing audio pack');
 const i=start+anchor.length,end=source.indexOf(';\n',i);a(end>i,'Missing audio declaration end');return JSON.parse(source.slice(i,end));
}
function validateAudio(p){
 a.equal(p.designCount,33);a.deepEqual(Object.keys(p.cryByDex),[]);a.equal(Object.keys(p.assets).length,49);
 a.equal(p.assets['step-1'].gain,.4);a.equal(p.routes.hit[0],'design-impact');a(!p.assets['hurt-1']&&!p.assets['summon-1']);
 a(!Object.keys(p.assets).some(id=>/^cry-/i.test(id)));
}
function validate(dir='dist',auditFile='test-results/environment-music-audit.json'){
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');validateAudio(audioPack(html));
 a(!fs.existsSync('test-results/pokemon-cry-audit.json'),'Optional cry evaluation data must not enter public build');
 const audit=JSON.parse(fs.readFileSync(auditFile)),names=fs.readdirSync(dir).filter(n=>/^native-music\.[a-f0-9]{12}\.js$/.test(n));
 a.equal(names.length,1);const name=names[0];a.equal(name,audit.file);const body=fs.readFileSync(path.join(dir,name),'utf8'),anchor='const NATIVE_MUSIC_PACK=';
 a.equal(name,'native-music.'+sha(body).slice(0,12)+'.js');a(body.startsWith(anchor)&&body.endsWith(';'));
 const p=JSON.parse(body.slice(anchor.length,-1));a.equal(p.schema,1);a.equal(audit.tracks.length,17);
 a.deepEqual(Object.keys(p.assets).sort(),audit.tracks.map(t=>t.id).sort());a.deepEqual(Object.keys(p.titles).sort(),Object.keys(p.assets).sort());
 const credits=fs.readFileSync(path.join(dir,'CREDITS.md'),'utf8');
 a(credits.includes('## Environment music (CC0-1.0)'));a(html.includes('src="'+name+'"'));a(fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes('./'+name));
 let bytes=0;
 for(const t of audit.tracks){
  const asset=p.assets[t.id],raw=Buffer.from(asset.base64,'base64'),gain=['music-arena','music-battle'].includes(t.id)?.35:t.id==='music-pyramid'?.30:.45;
  a.equal(asset.bus,'music');a.equal(asset.gain,gain);a.equal(t.gain,gain);a.equal(raw.length,t.encodedBytes);a.equal(sha(raw),t.sha256);a.equal(raw.subarray(0,4).toString(),'OggS');
  a(t.attenuationDb<=0&&Number.isFinite(t.loudness.i)&&t.loudness.i<=t.targetLUFS+1&&t.loudness.tp<=-3);
  a.equal(t.sourceProof,t.download?'primary-verified-qa-sha256':'pinned-git-blob');
  a(credits.includes(t.title)&&credits.includes(t.author)&&credits.includes(t.page));bytes+=raw.length;
 }
 a.equal(bytes,audit.bytes);console.log('PASS actual decoded public app: 33 original SFX, 49 active assets, zero optional Legacy cries; 17 pinned CC0 tracks with loudness and peak ceilings, credits and offline hash verified');
}
module.exports={appSource,audioPack,validateAudio,validate};
if(require.main===module)validate();
