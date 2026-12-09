'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict'),{execFileSync:run,spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),selection=require('../docs/environment-music-selection.json'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const blob=b=>crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const out=path.join(root,'assets/music-runtime'),MAX_TRACKS=17,MAX_SOURCE=60*1024*1024;
function sourceFile(dir,t){
 const f=path.join(dir,t.file);
 if(t.download){
  const url=new URL(t.download);a.equal(url.origin,'https://opengameart.org');a(url.pathname.startsWith('/sites/default/files/'));
  fs.mkdirSync(path.dirname(f),{recursive:true});
  // Author-hosted files are not pinned Git blobs. Record first acquisition
  // SHA256 for review, never claim a previously verified checksum.
  const final=run('curl',['--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--max-redirs','3','--connect-timeout','20','--max-time','180','--retry','2','--max-filesize',String(MAX_SOURCE),'--output',f,'--write-out','%{url_effective}',t.download],{encoding:'utf8'}).trim();
  a.equal(new URL(final).origin,url.origin,'Unexpected download origin');
  a(fs.statSync(f).size>1000&&fs.statSync(f).size<=MAX_SOURCE);
 }
 return f;
}
function probe(file){return JSON.parse(run('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name,sample_rate,channels:format=duration','-of','json',file],{encoding:'utf8'}));}
const gainFor=id=>id==='pyramid'?.30:['arena','battle'].includes(id)?.35:.45;
const targetFor=id=>['arena','battle','pyramid','underground'].includes(id)?-23:-21;
const MONO='aformat=sample_rates=24000:channel_layouts=mono';
function measure(file,seconds){
 const r=spawnSync('ffmpeg',['-hide_banner','-nostats','-nostdin','-v','info','-t',String(seconds),'-i',file,'-map','0:a:0','-vn','-af',MONO+',loudnorm=I=-23:TP=-4:LRA=7:print_format=json','-f','null','-'],{encoding:'utf8',maxBuffer:4*1024*1024});
 a.equal(r.status,0,'Loudness analysis failed '+path.basename(file));
 const match=r.stderr.match(/\{\s*"input_i"\s*:[\s\S]*?\}/g)?.at(-1);
 a(match,'Missing loudness measurement');const m=JSON.parse(match),i=Number(m.input_i),tp=Number(m.input_tp);
 a(Number.isFinite(i)&&Number.isFinite(tp),'Invalid/silent music loudness');return {i,tp};
}
function sourcePins(){
 const file=process.env.BBTK_MUSIC_SOURCE_AUDIT;
 if(!file){a.notEqual(process.env.BBTK_REQUIRE_MUSIC_SOURCE_PIN,'1','Release requires source proof from successful prior QA');return null;}
 const proof=JSON.parse(fs.readFileSync(file,'utf8'));a.equal(proof.tracks.length,MAX_TRACKS);
 const map=new Map(proof.tracks.map(t=>[t.sourceId,t]));a.equal(map.size,MAX_TRACKS);
 for(const t of selection.tracks){const p=map.get(t.id);a(p&&p.file===t.file&&p.license===t.license&&p.author===t.author&&p.download===t.download&&/^[a-f0-9]{64}$/.test(p.sourceSha256)&&Number.isInteger(p.sourceBytes));}
 return map;
}
function verifySource(pins,t,digest,bytes){
 if(!pins)return;const p=pins.get(t.id);a.equal(digest,p.sourceSha256,'Previously QA-tested source changed '+t.id);a.equal(bytes,p.sourceBytes,'Previously QA-tested source size changed '+t.id);
}
function prepare(dir){
 a(dir,'Pass pinned source checkout');a.equal(run('git',['-C',dir,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),selection.source.commit);
 const license=fs.readFileSync(path.join(dir,selection.source.licenseFile));a.equal(blob(license),selection.source.licenseBlob);a(license.toString().includes('CC0'));
 fs.mkdirSync(out,{recursive:true});const records=[],assets={},maxDuration=95,pins=sourcePins();
 for(const track of selection.tracks){
  const input=sourceFile(dir,track),raw=fs.readFileSync(input);
  if(!track.download){a.equal(raw.length,track.bytes);a.equal(blob(raw),track.gitBlob,'Pinned source bytes '+track.id);}
  else{a(track.license==='CC0-1.0');a(raw.length<=MAX_SOURCE);}
  const sourceSha256=hash(raw);verifySource(pins,track,sourceSha256,raw.length);
  const duration=Number(probe(input).format.duration);a(duration>5&&duration<=600);
  const cap=track.download?75:maxDuration,seconds=Math.min(duration,cap),edited=duration>cap||!track.sourceLoop;
  const file=path.join(out,track.id+'.ogg'),sourceLoudness=measure(input,seconds),targetLUFS=targetFor(track.id);
  // Static attenuation only: never boost an intentionally quiet track. Keep
  // 5 dBTP headroom before lossy encode and re-measure the actual output.
  const attenuationDb=Math.min(0,targetLUFS-sourceLoudness.i,-5-sourceLoudness.tp),filters=[MONO,'volume='+attenuationDb.toFixed(3)+'dB'];
  // Preserve the verified source loop when its entire length fits. Other
  // tracks use short gentle endpoint fades; do not claim sample-perfect loops.
  if(edited)filters.push('afade=t=in:st=0:d=1.5','afade=t=out:st='+Math.max(0,seconds-1.5).toFixed(3)+':d=1.5');
  run('ffmpeg',['-v','error','-nostdin','-y','-i',input,'-map','0:a:0','-vn','-t',String(seconds),'-ac','1','-ar','24000','-af',filters.join(','),'-c:a','libvorbis','-q:a','3','-map_metadata','-1',file],{stdio:'pipe'});
  const b=fs.readFileSync(file),meta=probe(file),audio=meta.streams[0],length=Number(meta.format.duration);
  a.equal(audio.codec_name,'vorbis');a.equal(audio.channels,1);a.equal(Number(audio.sample_rate),24000);a(length>5&&length<=95.1&&b.length<=1000000);
  const loudness=measure(file,length);a(loudness.i<=targetLUFS+1&&loudness.tp<=-3,'Encoded music exceeds calm loudness ceiling '+track.id+': '+JSON.stringify(loudness));
  const id='music-'+track.id;assets[id]={bus:'music',base64:b.toString('base64'),gain:gainFor(track.id)};
  records.push({...track,id,sourceId:track.id,sourceBytes:raw.length,sourceSha256,sourceProof:track.download?(pins?'primary-verified-qa-sha256':'primary-first-acquisition'):'pinned-git-blob',sourceLoudness,targetLUFS,attenuationDb,loudness,gain:gainFor(track.id),sha256:hash(b),encodedBytes:b.length,duration:length,sourceDuration:duration,excerpt:duration>seconds,endpointFades:edited,rate:24000,channels:1});
  fs.unlinkSync(file);
 }
 const value={schema:1,source:selection.source,records,assets};
 fs.writeFileSync(path.join(out,'pack.json'),JSON.stringify(value));
 console.log('MUSIC_SOURCE_PREPARED '+JSON.stringify(records.map(({id,encodedBytes,duration,excerpt,sha256,sourceSha256,sourceBytes,loudness,targetLUFS,attenuationDb,gain})=>({id,encodedBytes,duration,excerpt,sha256,sourceSha256,sourceBytes,loudness,targetLUFS,attenuationDb,gain}))));
 return value;
}
function load({required=false}={}){
 const file=path.join(out,'pack.json');if(!fs.existsSync(file)){if(required)throw Error('Required verified environment music pack missing');return null;}
 const p=JSON.parse(fs.readFileSync(file,'utf8'));a.equal(p.schema,1);a.deepEqual(p.source,selection.source);a.equal(p.records.length,MAX_TRACKS);a.equal(selection.tracks.length,MAX_TRACKS);
 a.deepEqual(Object.keys(p.assets).sort(),selection.tracks.map(t=>'music-'+t.id).sort());
 let bytes=0;const pins=sourcePins();
 for(const t of selection.tracks){
  const id='music-'+t.id,r=p.records.find(x=>x.id===id),v=p.assets[id];a(r);for(const k of ['title','author','license','page','file','bytes','gitBlob','download','sourceLoop'])a.deepEqual(r[k],t[k]);a.equal(r.sourceId,t.id);a.equal(r.rate,24000);a.equal(r.channels,1);a(r.duration>5&&r.duration<=95.1&&r.sourceDuration>=r.duration-.1&&/^[a-f0-9]{64}$/.test(r.sourceSha256));
  a.equal(v.bus,'music');a.equal(v.gain,gainFor(t.id));a.equal(r.gain,v.gain);a.equal(r.targetLUFS,targetFor(t.id));a(Number.isFinite(r.attenuationDb)&&r.attenuationDb<=0);a(Number.isFinite(r.loudness?.i)&&r.loudness.i<=r.targetLUFS+1&&Number.isFinite(r.loudness?.tp)&&r.loudness.tp<=-3);a.equal(r.sourceProof,t.download?(pins?'primary-verified-qa-sha256':'primary-first-acquisition'):'pinned-git-blob');verifySource(pins,t,r.sourceSha256,r.sourceBytes);a(Number.isInteger(r.sourceBytes)&&r.sourceBytes>0&&r.sourceBytes<=MAX_SOURCE);if(!t.download)a.equal(r.sourceBytes,t.bytes);const b=Buffer.from(v.base64,'base64');a.equal(b.toString('base64'),v.base64);a.equal(b.subarray(0,4).toString(),'OggS');a.equal(b.length,r.encodedBytes);a.equal(hash(b),r.sha256);a(b.length<=1000000);bytes+=b.length;
 }
 a(bytes<=10500000);
 const titles=Object.fromEntries(p.records.map(r=>[r.id,r.title+' — '+r.author]));
 const credits='\n## Environment music (CC0-1.0)\n'+p.records.map(r=>'- '+r.title+' — '+r.author+' — '+r.page+' — CC0; source: '+(r.download||selection.source.repository+'/blob/'+selection.source.commit+'/'+r.file)+'; mono Vorbis for offline playback'+(r.excerpt?', excerpt '+Math.round(r.duration)+' seconds':'')+(r.endpointFades?', endpoint fades':'')+', loudness ceiling and gentle playback gain'+'.').join('\n')+'\nLicense: https://creativecommons.org/publicdomain/zero/1.0/ . Original credits retained; no Pokémon or Stardew Valley OST.\n';
 return {runtime:{schema:1,titles,assets:p.assets},records:p.records,bytes,credits};
}
module.exports={prepare,load};
if(require.main===module){if(process.argv[2]!=='prepare')throw Error('Use prepare SOURCE_DIR');prepare(path.resolve(process.argv[3]||''));load({required:true});}
