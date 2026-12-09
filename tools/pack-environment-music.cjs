'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict'),{execFileSync:run}=require('node:child_process');
const root=path.resolve(__dirname,'..'),selection=require('../docs/environment-music-selection.json'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const blob=b=>crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const out=path.join(root,'assets/music-runtime');
function probe(file){return JSON.parse(run('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name,sample_rate,channels:format=duration','-of','json',file],{encoding:'utf8'}));}
function prepare(dir){
 a(dir,'Pass pinned source checkout');a.equal(run('git',['-C',dir,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),selection.source.commit);
 const license=fs.readFileSync(path.join(dir,selection.source.licenseFile));a.equal(blob(license),selection.source.licenseBlob);a(license.toString().includes('CC0'));
 fs.mkdirSync(out,{recursive:true});const records=[],assets={},maxDuration=95;
 for(const track of selection.tracks){
  const input=path.join(dir,track.file),raw=fs.readFileSync(input);a.equal(raw.length,track.bytes);a.equal(blob(raw),track.gitBlob,'Pinned source bytes '+track.id);
  const duration=Number(probe(input).format.duration);a(duration>5&&duration<=600);
  const seconds=Math.min(duration,maxDuration),edited=duration>maxDuration||!track.sourceLoop;
  const file=path.join(out,track.id+'.ogg'),filters=['aresample=24000'];
  // Preserve the verified source loop when its entire length fits. Other
  // tracks use short gentle endpoint fades; do not claim sample-perfect loops.
  if(edited)filters.push('afade=t=in:st=0:d=0.25','afade=t=out:st='+Math.max(0,seconds-.8).toFixed(3)+':d=0.8');
  run('ffmpeg',['-v','error','-nostdin','-y','-i',input,'-map','0:a:0','-vn','-t',String(seconds),'-ac','1','-ar','24000','-af',filters.join(','),'-c:a','libvorbis','-q:a','4','-map_metadata','-1',file],{stdio:'pipe'});
  const b=fs.readFileSync(file),meta=probe(file),audio=meta.streams[0],length=Number(meta.format.duration);
  a.equal(audio.codec_name,'vorbis');a.equal(audio.channels,1);a.equal(Number(audio.sample_rate),24000);a(length>5&&length<=95.1&&b.length<=1000000);
  const id='music-'+track.id;assets[id]={bus:'music',base64:b.toString('base64'),gain:.50};
  records.push({...track,id,sourceId:track.id,sourceSha256:hash(raw),sha256:hash(b),encodedBytes:b.length,duration:length,sourceDuration:duration,excerpt:duration>maxDuration,endpointFades:edited,rate:24000,channels:1});
  fs.unlinkSync(file);
 }
 const value={schema:1,source:selection.source,records,assets};
 fs.writeFileSync(path.join(out,'pack.json'),JSON.stringify(value));
 console.log('MUSIC_SOURCE_PREPARED '+JSON.stringify(records.map(({id,encodedBytes,duration,excerpt,sha256})=>({id,encodedBytes,duration,excerpt,sha256}))));
 return value;
}
function load({required=false}={}){
 const file=path.join(out,'pack.json');if(!fs.existsSync(file)){if(required)throw Error('Required verified environment music pack missing');return null;}
 const p=JSON.parse(fs.readFileSync(file,'utf8'));a.equal(p.schema,1);a.deepEqual(p.source,selection.source);a.equal(p.records.length,6);
 a.deepEqual(Object.keys(p.assets).sort(),selection.tracks.map(t=>'music-'+t.id).sort());
 let bytes=0;
 for(const t of selection.tracks){
  const id='music-'+t.id,r=p.records.find(x=>x.id===id),v=p.assets[id];a(r);for(const k of ['title','author','license','page','file','bytes','gitBlob','sourceLoop'])a.deepEqual(r[k],t[k]);a.equal(r.sourceId,t.id);a.equal(r.rate,24000);a.equal(r.channels,1);a(r.duration>5&&r.duration<=95.1&&r.sourceDuration>=r.duration-.1&&/^[a-f0-9]{64}$/.test(r.sourceSha256));
  a.equal(v.bus,'music');a.equal(v.gain,.5);const b=Buffer.from(v.base64,'base64');a.equal(b.toString('base64'),v.base64);a.equal(b.subarray(0,4).toString(),'OggS');a.equal(b.length,r.encodedBytes);a.equal(hash(b),r.sha256);a(b.length<=1000000);bytes+=b.length;
 }
 a(bytes<=6000000);
 const titles=Object.fromEntries(p.records.map(r=>[r.id,r.title+' — '+r.author]));
 const credits='\n## Environment music (CC0-1.0)\n'+p.records.map(r=>'- '+r.title+' — '+r.author+' — '+r.page+' — CC0; source: '+selection.source.repository+'/blob/'+selection.source.commit+'/'+r.file+'; mono Vorbis for offline playback'+(r.excerpt?', first 95 seconds':'')+(r.endpointFades?', endpoint fades':'')+'.').join('\n')+'\nLicense: https://creativecommons.org/publicdomain/zero/1.0/ . Original credits retained; no Pokémon or Stardew Valley OST.\n';
 return {runtime:{schema:1,titles,assets:p.assets},records:p.records,bytes,credits};
}
module.exports={prepare,load};
if(require.main===module){if(process.argv[2]!=='prepare')throw Error('Use prepare SOURCE_DIR');prepare(path.resolve(process.argv[3]||''));load({required:true});}
