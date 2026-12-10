'use strict';
// Optional developer QA/local build only. Source copyright is retained.
// The public release path never downloads or includes this source by default.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const pin='b3a9044bb839b5e3152aaa536c7b463a0fcf0140',source='https://github.com/PokeAPI/cries',count=251;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const blob=b=>crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
function load(dir){
 if(!dir)throw Error('BBTK_POKEMON_CRIES_DIR must point to the pinned source checkout');
 const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8'}).trim();
 assert.equal(git('rev-parse','HEAD'),pin);
 const notice=fs.readFileSync(path.join(dir,'LICENSE'));
 assert.equal(blob(notice),'4e3f8426deb7b78c4abeec8ab8f548e4ea0524cc');
 assert(notice.toString('utf8').includes('All audio files contents within are Copyright The Pokémon Company.'));
 const rows=git('ls-tree','-r','HEAD','--','cries/pokemon/legacy').split('\n').map(line=>line.match(/^100644 blob ([a-f0-9]{40})\t(cries\/pokemon\/legacy\/([0-9]+)\.ogg)$/)).filter(Boolean);
 const byId=new Map(rows.map(m=>[Number(m[3]),{blob:m[1],file:m[2]}]));
 const assets={},cryByDex={},records=[];let bytes=0;
 for(let id=1;id<=count;id++){
  const entry=byId.get(id);assert(entry,'Missing Legacy cry '+id);
  const b=fs.readFileSync(path.join(dir,entry.file));assert(b.length>0&&b.length<100000&&b.subarray(0,4).toString()==='OggS','Invalid OGG '+id);assert(b.includes(Buffer.from([1,118,111,114,98,105,115])),'Not Vorbis '+id);
  assert.equal(blob(b),entry.blob,'Source blob mismatch '+id);bytes+=b.length;const key='cry-'+id;
  assets[key]={bus:'creature',base64:b.toString('base64')};cryByDex[id]=key;records.push({id,file:entry.file,bytes:b.length,sha256:sha(b),gitBlob:entry.blob});
 }
 assert.equal(bytes,1480441,'Pinned source total');assert.equal(Object.keys(assets).length,count);
 const report={source,commit:pin,variant:'legacy',count,bytes,records,copyright:'The Pokémon Company',releaseAuthorized:false};
 return {assets,cryByDex,report,credits:'\n## Optional Pokémon Legacy cry QA pack\nSource: '+source+'/tree/'+pin+'; IDs 1–251. The audio contents are copyrighted by The Pokémon Company; repository CC0 does not grant rights to underlying recordings. Local/private evaluation only; no public release authorization implied.\n'};
}
module.exports={load,pin};
