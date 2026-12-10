'use strict';
// Original short, non-vocal sound effects. No sampled voices, melodies,
// third-party audio, runtime synthesis or game RNG. Generate PCM once at build.
const crypto=require('node:crypto');
const RATE=22050,TAU=2*Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const types=['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','steel','dark','fairy'];
// sec, attack sec, decay shape, low-noise filter, high-noise filter,
// low/high noise amounts, tone amount, sweep start/end Hz, pulse Hz, texture.
const specs={
 normal:[.18,.006,3,.035,.28,.58,.12,.28,210,72,0,'thud'],
 fire:[.39,.035,1.5,.085,.65,.62,.26,.1,100,52,32,'crackle'],
 water:[.36,.018,1.8,.06,.4,.32,.4,.28,390,155,9,'bubbles'],
 grass:[.25,.012,2,.08,.55,.22,.62,.06,650,300,18,'rustle'],
 electric:[.29,.003,1.3,.14,.85,.15,.63,.36,1260,260,39,'zap'],
 ice:[.37,.005,1.8,.10,.6,.1,.33,.55,1780,780,17,'glass'],
 fighting:[.2,.004,3,.04,.34,.68,.2,.3,165,53,0,'thud'],
 poison:[.36,.025,2,.04,.4,.38,.23,.28,270,92,12,'bubbles'],
 ground:[.4,.01,2.4,.018,.16,.86,.14,.23,93,36,17,'rumble'],
 flying:[.32,.04,1.8,.035,.32,.3,.6,.05,330,110,0,'whoosh'],
 psychic:[.44,.025,1.4,.035,.25,.1,.12,.72,380,1050,7,'harmonic'],
 bug:[.25,.007,2,.1,.7,.16,.63,.15,540,260,25,'rustle'],
 rock:[.3,.004,2.7,.025,.37,.65,.35,.2,130,43,14,'rumble'],
 ghost:[.46,.035,1.5,.035,.22,.24,.12,.55,420,185,5,'hollow'],
 dragon:[.46,.02,1.6,.03,.45,.66,.18,.28,180,74,13,'rumble'],
 steel:[.3,.003,2.2,.09,.75,.12,.4,.5,1060,670,0,'metal'],
 dark:[.3,.012,2.1,.04,.37,.52,.23,.28,190,82,8,'hollow'],
 fairy:[.43,.012,1.4,.04,.35,.07,.11,.7,920,1420,9,'harmonic'],
 basic:[.15,.006,3.1,.04,.44,.46,.34,.22,190,62,0,'thud'],
 generic:[.28,.02,2,.06,.42,.3,.34,.28,480,190,7,'whoosh'],
 slash:[.18,.006,2,.09,.77,.18,.75,.10,940,350,0,'whoosh'],
 bite:[.16,.003,3,.09,.58,.38,.56,.1,250,65,18,'crackle'],
 powder:[.37,.04,1.4,.065,.48,.22,.57,.18,730,340,13,'rustle'],
 buff:[.35,.025,1.5,.035,.28,.1,.12,.68,360,690,6,'harmonic'],
 heal:[.46,.02,1.8,.035,.24,.07,.1,.74,550,840,5,'harmonic'],
 impact:[.11,.004,3.6,.05,.28,.73,.15,.14,180,60,0,'thud'],
 fly:[.53,.10,1.4,.025,.27,.37,.47,.035,110,75,2.8,'whoosh'],
 surf:[.29,.013,2,.055,.52,.29,.55,.10,430,140,10,'bubbles'],
 dive:[.35,.035,1.8,.025,.20,.39,.12,.31,220,80,8,'bubbles'],
 ride:[.18,.004,3,.035,.28,.6,.24,.13,120,50,10,'thud'],
 bike:[.23,.02,1.5,.09,.52,.18,.58,.08,280,240,28,'metal'],
 ski:[.26,.025,1.7,.05,.48,.29,.57,.04,500,270,0,'rustle']
};
function wav(samples,peak){
 let max=0;for(const n of samples)max=Math.max(max,Math.abs(n));
 if(!Number.isFinite(max)||max<.0001)throw Error('Empty audio');
 const b=Buffer.alloc(44+samples.length*2);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(RATE,24);b.writeUInt32LE(RATE*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(samples.length*2,40);
 for(let i=0;i<samples.length;i++)b.writeInt16LE(Math.round(clamp(samples[i]/max*peak,-1,1)*32767),44+i*2);
 return b;
}
function effect(name,s){
 const [duration,attack,decay,fl,fh,lo,hi,tone,f0,f1,pulse,texture]=s,n=Math.ceil(duration*RATE),out=new Float64Array(n);
 let seed=0x51c7029f;for(const c of name)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
 let low=0,high=0,phase=0,partial=0;
 for(let i=0;i<n;i++){
  const t=i/RATE,u=t/duration,edge=clamp(t/attack,0,1)*Math.pow(Math.max(0,1-u),decay)*Math.min(1,(duration-t)/.008);
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const noise=(seed>>>0)/2147483648-1;
  low+=(noise-low)*fl;high+=(noise-high)*fh;
  const f=f0*Math.pow(f1/f0,u);phase+=TAU*f/RATE;partial+=TAU*f*(texture==='metal'?2.71:texture==='glass'?2.18:1.51)/RATE;
  const cycle=pulse?Math.sin(TAU*pulse*t):0,mod=pulse?.65+.35*cycle:1;
  let wave=Math.sin(phase);
  if(['metal','glass','harmonic'].includes(texture))wave=.72*wave+.22*Math.sin(partial)+.06*Math.sin(phase*3);
  if(texture==='bubbles')wave=Math.sin(phase+2*Math.sin(TAU*(pulse||8)*t))*.7;
  if(texture==='zap')wave=Math.tanh(Math.sin(phase)*2.4)*(.65+.35*Math.sin(partial));
  if(texture==='hollow')wave=Math.sin(phase+.7*Math.sin(TAU*3*t))*.7;
  const crack=texture==='crackle'?(Math.abs(noise)>.89?noise*.33:0):0;
  out[i]=edge*(lo*low+hi*(high-low)*mod+tone*wave*mod+crack);
 }
 return wav(out,name==='impact'?.37:name==='fly'||name==='surf'||name==='dive'?.42:.58);
}
function sparkle(){
 // Three brief overlapping bell transients, not a copied Pokémon cue.
 const out=new Float64Array(Math.ceil(.67*RATE));
 for(const [at,f,amp] of [[0,1320,.8],[.09,1965,.64],[.20,2470,.47]])for(let i=Math.floor(at*RATE);i<out.length;i++){
  const t=i/RATE-at;if(t<0)continue;const env=Math.min(t/.008,1)*Math.exp(-t*10)*Math.min(1,(out.length-i)/250);
  out[i]+=amp*env*(.72*Math.sin(TAU*f*t)+.2*Math.sin(TAU*f*2.13*t)+.08*Math.sin(TAU*f*3.67*t));
 }
 return wav(out,.72);
}
function load(){
 const assets={},routes={},records=[];
 function add(id,event,b,bus,gain){
  if(b.length>100000||assets[id])throw Error('Design asset budget '+id);
  assets[id]={bus,base64:b.toString('base64'),gain};routes[event]=[id];records.push({id,event,bytes:b.length,sha256:hash(b),duration:(b.length-44)/(RATE*2),rate:RATE,channels:1});
 }
 for(const name of [...types,'basic','generic','slash','bite','powder','buff','heal'])add('design-cast-'+name,'cast.'+name,effect(name,specs[name]),'combat',.65);
 add('design-impact','hit',effect('impact',specs.impact),'combat',.55);
 for(const name of ['fly','surf','dive','ride','bike','ski'])add('design-travel-'+name,'travel.'+name,effect(name,specs[name]),'combat',name==='fly'?.48:.52);
 add('design-shiny','shiny.appear',sparkle(),'creature',.95);
 const total=records.reduce((sum,r)=>sum+r.bytes,0);if(total>1000000)throw Error('Design pack exceeds budget');
 return{assets,routes,records,total,credits:'\n## BBTK original procedural sound effects\nGenerated at build by tools/pack-sound-design.cjs: non-vocal percussion, filtered noise, synthetic textures and short sparkle chimes. No samples from Pokémon or other games, no external music. Sound design is a first listening candidate.\n'};
}
module.exports={load,types};
