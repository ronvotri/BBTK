/* Installed Kanto FX inventory. Read original archived Lua without running it.
 * Counts are evidence categories, not claims of visual parity. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
const load=p=>JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(p,'utf8'),'base64'))),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const norm=s=>{const n=s.toLowerCase().replace(/[^a-z]/g,'');return n==='sleeppower'?'sleeppowder':n;};
const content=load('assets/content.json.gz.b64'),source=content.scripts['actions/scripts/moves.lua'],manifest=JSON.parse(fs.readFileSync('assets/source-spells/manifest.json','utf8')),archivePath=path.join('assets/source-spells',manifest.pack.file);
a.equal(sha(fs.readFileSync(archivePath)),manifest.pack.sha256);
const archive=load(archivePath),blocks=[...source.matchAll(/(?:if|elseif)\s+moves\s*==\s*(['"])(.*?)\1\s+then/g)],evidence={};
function add(name,origin,text,hash){
 const key=norm(name),row=evidence[key]??={sources:[],flags:{projectile:false,area:false,delay:false,magic:false,special:false},literalMagic:[],literalProjectile:[]};
 row.sources.push({origin,sha256:hash});
 for(const [k,re] of Object.entries({projectile:/\bdoSendDistanceShoot\s*\(/,area:/\b(?:doDamageElementArea|doSendMagicEffectArea|getAreaForDir)\s*\(/,delay:/\baddEvent\s*\(/,magic:/\b(?:doSendMagicEffect|doSendMagicEffectArea)\s*\(/,special:/\b(?:doSetCreatureOutfit|doInvisible|doTeleportThing|doCreateMonster|doCreatureAddHealth)\s*\(/}))row.flags[k]||=re.test(text);
 // Explicit numeric literals only. Helpers, variables and delayed function
 // references require human review; do not claim all source FX extracted.
 for(const [kind,re] of [['literalMagic',/\bdoSendMagicEffect\([^\n;]*?,\s*(\d+)\s*\)/g],['literalProjectile',/\bdoSendDistanceShoot\([^\n;]*?,\s*(\d+)\s*\)/g]])for(const m of text.matchAll(re))row[kind].push(Number(m[1]));
}
for(const [i,b] of blocks.entries()){const t=source.slice(b.index,blocks[i+1]?.index??source.length);add(b[2],'actions/scripts/moves.lua:'+source.slice(0,b.index).split('\n').length,t,sha(t));}
for(const r of manifest.registered){const f=archive.files[r.path];if(!f||!r.name)continue;add(r.name,r.path,f.source,f.sha256);}
for(const row of Object.values(evidence)){row.literalMagic=[...new Set(row.literalMagic)].sort((a,b)=>a-b);row.literalProjectile=[...new Set(row.literalProjectile)].sort((a,b)=>a-b);}
(async()=>{
 const {bundle}=pack(),b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
  await p.addScriptTag({content:bundle});
  const report=await p.evaluate(async evidence=>{
   paused=true;world.tick=()=>{};const before=JSON.stringify(world.save());
   const check=(ok,n)=>{if(!ok)throw Error(n);},norm=s=>{const n=BBTKCombat.norm(s);return n==='sleeppower'?'sleeppowder':n;},catalog=world.catalog,profile=BBTKCombat.profile,pokemonSizes=D.pokemonSizes;
   const species=Object.values(catalog).filter(s=>Number.isInteger(s.id)&&s.id>=1&&s.id<=151&&(!s.dexBase||s.dexBase===s.key)&&!s.shiny&&!/^shiny[ _-]/i.test(s.key));
   check(new Set(species.map(s=>s.id)).size===151&&species.length===151,'All canonical Kanto species');
   const baseKeys=new Set(species.map(s=>s.key)),allSpecies=Object.values(catalog).sort((a,b)=>a.id-b.id||a.key.localeCompare(b.key)),rows=[],unique=new Map(),positions=[[0,-1],[1,0],[0,1],[-1,0]];
   function inspect(s,slot,m,kind,k){
    const ownedRule=kind==='passive'?world.ownedSourcePassiveRule(s,m):null;
    const reviewed=ownedRule?world.reviewedOwnedPassiveMove(m,ownedRule):kind==='passive'&&m.originalRule?world.reviewedOwnedMove(m):m,spec=BBTKBalance.sourceSpec(reviewed),name=norm(m.move),src=evidence[name]??null;
    // Explicit adapter refs are grounded in the real production dispatcher.
    // A reference proves availability, not that every cast emitted it.
    const extraMagic=name==='transform'?[199]:spec?.special==='boneRush'?[155]:spec?.special==='teamSlice'?[128,22]:[];
    const extraShots=spec?.special==='boneRush'?[5]:spec?.special==='teamSlice'?[18]:[];
    const ids=[...new Set([...world.moveEffectIds(reviewed),...extraMagic,...[spec?.supportAreaEffect,spec?.hitStatus?.effect,...(spec?.hitStatuses??[]).map(x=>x.effect),...(spec?.extraAreaEffects??[])].filter(Number.isInteger)])];
    const poseIds=[...new Set([spec?.outfit,...Object.values(spec?.specialOutfits??{}),...(spec?.special==='teamSlice'?[383]:[])].filter(Number.isInteger))];
    const transform=m.kind==='transform'&&typeof world.beginDittoTransform==='function';
    const route=kind==='passive'?(ownedRule?'source-passive':'passive-disabled'):transform?'transform-adapter':spec?.special?'special-adapter':spec?'source-plan':'fallback-unreviewed';
    const projectileIds=[...new Set([...(Array.isArray(spec?.projectile)?spec.projectile:[spec?.projectile]),...(spec?.projectiles??[]).map(p=>p.id),...(spec?.timed?.layers??[]).map(p=>p.projectile),...extraShots].filter(Number.isInteger))];
    const expectedIds=new Set(ids);
    for(const v of [spec?.target,spec?.variantTarget,spec?.caster,spec?.sweep,spec?.area?.effect,spec?.area?.impact,...(spec?.directions??[]).map(d=>d[0]),...(spec?.events??[]).map(e=>e.id),...(spec?.sequence??[]).map(e=>e.effect)])if(Number.isInteger(v))expectedIds.add(v);
    const missingMagic=[...expectedIds].filter(id=>!D.content.effects[id]),reservedMagic=[...expectedIds].filter(id=>world.isCaptureEffect(id));
    const missingProjectile=projectileIds.filter(id=>!D.nativeWorld.projectiles[id]),missingPose=poseIds.filter(id=>!D.nativeWorld.outfits[id]&&!D.content.outfits[id]&&!D.appearance?.entries[id]&&!D.npcActions?.entries[id]);
    const plans=kind==='active'&&k.supported?positions.map(([dx,dy])=>BBTKArenaSourceFX.plan(m,{x:4,y:4,z:0},{x:4+dx,y:4+dy,z:0})).filter(Boolean):[];
    const timedPassive=kind==='passive'&&k.supported&&ownedRule?.dispatch==='timed'?BBTKLANDirectCombat.fixedAreaPlan(reviewed,{x:4,y:4,z:0},{x:5,y:4,z:0},{species:s}):null;
    const venomPassive=kind==='passive'&&k.supported?BBTKLANDirectCombat.venoshockSpec(reviewed):null,shootPassive=kind==='passive'&&k.supported?BBTKLANDirectCombat.shootSpec(reviewed):null,beamRule=k.supported?BBTKLANDirectCombat.sourceBeamSpec(reviewed):null,groundPoisonRule=k.supported?(BBTKLANDirectCombat.parsedPrioritySpec(reviewed)||BBTKLANDirectCombat.sourceBombSpec(reviewed)||BBTKLANDirectCombat.sourceImpactHelperSpec(reviewed)||BBTKLANDirectCombat.sourceConfusionAreaSpec(reviewed)||BBTKLANDirectCombat.iceFangSpec(reviewed)):null;
    const nativeStormPassive=kind==='passive'&&k.supported?BBTKLANDirectCombat.stormSpec(reviewed):null;
    const nativeBeamPassive=kind==='passive'&&k.supported?BBTKLANDirectCombat.nativeBeamSpec(reviewed):null;
    const smokePassive=kind==='passive'&&k.supported?BBTKLANDirectCombat.smokeScreenSpec(reviewed):null;
    const nativeQuakePassive=kind==='passive'&&k.supported?BBTKLANDirectCombat.quakeSpec(reviewed):null;
    const nativeTwisterPassive=kind==='passive'&&k.supported?BBTKLANDirectCombat.twisterSpec(reviewed):null;
    const gasPassive=kind==='passive'&&k.supported?BBTKLANDirectCombat.poisonGasSpec(reviewed):null;
    const electricPassive=kind==='passive'&&k.supported?BBTKLANDirectCombat.electricStormSpec(reviewed):null;
    const passiveSequence=kind==='passive'&&k.supported?BBTKArenaSourceFX.sequencePlan(reviewed,{x:4,y:4,z:0},{x:5,y:4,z:0}):null;
    // Immediate directional passive art must be audited across the same four
    // cardinal launch facings as active art, not only the east-facing sample.
    const chargedPassive=kind==='passive'&&k.supported&&BBTKLANDirectCombat.chargedAreaSpec(reviewed)?positions.flatMap(([dx,dy])=>BBTKLANDirectCombat.chargedAreaPlan(reviewed,{x:4,y:4,z:0},{x:4+dx,y:4+dy,z:0})??[]):[];
    const passiveDirectionalPlans=kind==='passive'&&k.supported&&spec?.directions?positions.map(([dx,dy])=>BBTKArenaSourceFX.plan(reviewed,{x:4,y:4,z:0},{x:4+dx,y:4+dy,z:0})):null;
    if(name==='bulletpunch'&&passiveDirectionalPlans){
     const expected=[[87,4,3],[88,6,4],[89,5,7],[90,3,4]];
     for(const [i,[id,x,y]] of expected.entries())check(passiveDirectionalPlans[i]?.magic.some(e=>e.id===id&&e.x===x&&e.y===y&&e.z===0&&e.delay===0),'Bullet Punch passive direction '+i+' '+s.key);
    }
    const passivePlan=kind==='passive'&&k.supported?((passiveSequence?{magic:[...passiveSequence.hits,...passiveSequence.flashes].map(v=>v.effect).filter(Number.isInteger).map(id=>({id})),projectiles:Number.isInteger(passiveSequence.projectile)?[{id:passiveSequence.projectile}]:[]}:null)||(nativeBeamPassive?{magic:[201,202].map(id=>({id})),projectiles:[]}:null)||(smokePassive?{magic:[141].map(id=>({id})),projectiles:[]}:null)||(nativeQuakePassive?{magic:[154,141].map(id=>({id})),projectiles:[]}:null)||(nativeTwisterPassive?{magic:[171,172].map(id=>({id})),projectiles:[8,3].map(id=>({id}))}:null)||(nativeStormPassive&&['rocktomb','blizzard'].includes(name)?{magic:[nativeStormPassive.art,nativeStormPassive.impact,...(nativeStormPassive.helper?[nativeStormPassive.helper.fx]:[])].map(id=>({id})),projectiles:[{id:nativeStormPassive.projectile}]}:null)||(gasPassive?{magic:[161,141,143].map(id=>({id})),projectiles:[]}:null)||(electricPassive?{magic:[125].map(id=>({id})),projectiles:[{id:33}]}:null)||(venomPassive?{magic:[144,141,143].map(id=>({id})),projectiles:[{id:4}]}:null)||(shootPassive?{magic:[shootPassive.art,shootPassive.impact,shootPassive.caster,...(shootPassive.launchHelpers??[]).map(h=>h.fx)].filter(Number.isInteger).map(id=>({id})),projectiles:Number.isInteger(shootPassive.projectile)?[{id:shootPassive.projectile}]:[]}:null)||(chargedPassive.length?{magic:chargedPassive.flatMap(p=>[p.effect,p.impact].filter(Number.isInteger).map(id=>({id}))),projectiles:[]}:null)||(passiveDirectionalPlans?.every(Boolean)?{magic:passiveDirectionalPlans.flatMap(p=>p.magic),projectiles:passiveDirectionalPlans.flatMap(p=>p.projectiles)}:null)||BBTKArenaSourceFX.plan(reviewed,{x:4,y:4,z:0},{x:5,y:4,z:0})||(timedPassive?.length?{magic:timedPassive.flatMap(p=>[p.effect,p.impact].filter(Number.isInteger).map(id=>({id}))).concat(BBTKBalance.muddyWaterGeometry(reviewed)?[{id:141}]:(BBTKBalance.sludgeWaveGeometry(reviewed)||BBTKLANDirectCombat.fireAreaSpec(reviewed)?.cellHelper)?[{id:145}]:[]),projectiles:[]}:null)):null;
    const sequence=kind==='active'&&k.supported?BBTKArenaSourceFX.sequencePlan(m,{x:4,y:4,z:0},{x:5,y:4,z:0}):null;
    const variableArt=(sequence?.multi||passiveSequence?.multi)?[2,3,4,5].flatMap(n=>{const p=BBTKArenaSourceFX.sequencePlan(reviewed,{x:4,y:4,z:0},{x:5,y:4,z:0},n);return [...p.hits,...p.flashes].map(x=>x.effect).filter(Number.isInteger);}):[];
    const timed=kind==='active'&&k.supported?positions.flatMap(([dx,dy])=>BBTKLANDirectCombat.fixedAreaPlan(m,{x:4,y:4,z:0},{x:4+dx,y:4+dy,z:0})??[]):[];
    const charged=kind==='active'&&k.supported?positions.flatMap(([dx,dy])=>BBTKLANDirectCombat.chargedAreaPlan(m,{x:4,y:4,z:0},{x:4+dx,y:4+dy,z:0})??[]):[];
    const recurrent=kind==='active'&&k.supported&&BBTKLANDirectCombat.recurrentCells(m,{x:4,y:4,z:0},s.name),spin=kind==='active'&&k.supported&&BBTKLANDirectCombat.spinSpec(m);
    const compositeRule=k.supported?BBTKLANDirectCombat.compositeSpec(reviewed):null,rainRule=k.supported?BBTKLANDirectCombat.rainDanceSpec(reviewed):null;
    const snapshotRule=kind==='active'&&k.supported?BBTKLANDirectCombat.snapshotAreaSpec(m):null;
    const storm=kind==='active'&&k.supported&&BBTKLANDirectCombat.stormCells(m,{x:4,y:4,z:0}),stormRule=storm?.length?BBTKLANDirectCombat.stormSpec(m):null,shootRule=kind==='active'&&k.supported?BBTKLANDirectCombat.shootSpec(m):null;
    const arenaMagic=[...new Set([...plans.flatMap(p=>p.magic.map(x=>x.id)),...(passivePlan?.magic??[]).map(x=>x.id),...[...timed,...charged].flatMap(x=>[x.effect,x.impact]).filter(Number.isInteger),...(recurrent?.length?(spin?(spin.impact===null?[]:[spin.impact]):BBTKLANDirectCombat.smokeScreenSpec(m)?[141]:BBTKLANDirectCombat.poisonGasSpec(m)?[161,141,143]:[154,141]):[]),...(kind==='active'&&k.supported&&(BBTKBalance.sludgeWaveGeometry(m)||BBTKLANDirectCombat.fireAreaSpec(m)?.cellHelper)?[145]:[]),...(kind==='active'&&k.supported&&(BBTKBalance.muddyWaterGeometry(m)||BBTKLANDirectCombat.sandAttackSpec(m))?[141]:[]),...(k.supported&&BBTKLANDirectCombat.statusLineSpec(reviewed)?.landedHelper?[BBTKLANDirectCombat.statusLineSpec(reviewed).landedHelper.fx]:[]),...(snapshotRule?[snapshotRule.art,snapshotRule.impact].filter(Number.isInteger):[]),...(compositeRule?compositeRule.layers.flatMap(l=>[l.art,l.impact]).concat(compositeRule.helper?.fx).filter(Number.isInteger):[]),...(rainRule?[rainRule.art]:[]),...(k.supported?[BBTKLANDirectCombat.livePhaseSpec(reviewed)?.helper?.fx,BBTKLANDirectCombat.crusherStompSpec(m)?.landedHelper?.fx].filter(Number.isInteger):[]),...(stormRule?[stormRule.art,stormRule.impact,...(stormRule.helper?[stormRule.helper.fx]:[]),...(stormRule.acquireHelper?[stormRule.acquireHelper.fx]:[]),...(stormRule.helpers??[]).map(h=>h.fx)]:[]),...(shootRule?[shootRule.art,shootRule.impact,shootRule.caster,shootRule.launchHelper?.fx,...(shootRule.launchHelpers??[]).map(h=>h.fx)].filter(Number.isInteger):[]),...(shootPassive?.launchHelper?.fx?[shootPassive.launchHelper.fx]:[]),...([shootPassive?.impactHelper?.fx,shootRule?.impactHelper?.fx].filter(Number.isInteger)),...(k.supported&&BBTKLANDirectCombat.meanLookSpec(reviewed)?[129]:[]),...(k.supported&&(BBTKLANDirectCombat.stringShotSpec(reviewed)||BBTKLANDirectCombat.lickSpec(reviewed))?[141]:[]),...(k.supported&&BBTKLANDirectCombat.chopSpikeSpec(reviewed)?.helper?.fx?[BBTKLANDirectCombat.chopSpikeSpec(reviewed).helper.fx]:[]),...(k.supported&&BBTKLANDirectCombat.wavePunchSpec(reviewed)?.helper?.fx?[BBTKLANDirectCombat.wavePunchSpec(reviewed).helper.fx]:[]),...(k.supported&&BBTKLANDirectCombat.roarSpec(reviewed)?[191]:[]),...(k.supported?(BBTKLANDirectCombat.pluckSludgeSparkSpec(reviewed)?.helpers??[]).map(h=>h.fx):[]),...(beamRule?.helper.fx?[beamRule.helper.fx]:[]),...(groundPoisonRule?.helper?.fx?[groundPoisonRule.helper.fx]:[]),...(k.supported?[BBTKLANDirectCombat.remainingAreaSpec(reviewed)?.helper?.fx,BBTKLANDirectCombat.remainingAreaSpec(reviewed)?.castHelper?.fx].filter(Number.isInteger):[]),...(sequence?[...sequence.hits,...sequence.flashes].map(x=>x.effect).filter(Number.isInteger):[]),...variableArt,...(k.supported&&BBTKLANDirectCombat.batchDirectSpec(reviewed)?.helper?.fx?[BBTKLANDirectCombat.batchDirectSpec(reviewed).helper.fx]:[])])],arenaProjectile=[...new Set([...plans.flatMap(p=>p.projectiles.map(x=>x.id)),...(passivePlan?.projectiles??[]).map(x=>x.id),...(Number.isInteger(sequence?.projectile)?[sequence.projectile]:[]),...(snapshotRule?[snapshotRule.projectile]:[]),...(compositeRule?[compositeRule.projectile].flat():[]),...(rainRule?[rainRule.projectile]:[]),...(stormRule?[stormRule.projectile]:[]),...(Number.isInteger(shootRule?.projectile)?[shootRule.projectile]:[]),...(kind==='active'&&k.supported&&BBTKLANDirectCombat.twisterSpec(m)?[8,3]:[]),...(k.supported&&BBTKLANDirectCombat.pluckSludgeSparkSpec(reviewed)?.skySludge?[4]:[])])];
    const flags=[];
    if(!src&&!ownedRule&&!transform)flags.push('source-name-unmatched');
    if(route==='fallback-unreviewed')flags.push('no-reviewed-pve-spec');
    if(route==='passive-disabled')flags.push('pve-passive-trigger-pending');
    if(missingMagic.length||missingProjectile.length||missingPose.length)flags.push('referenced-asset-missing');
    if(reservedMagic.length)flags.push('reserved-magic-reference-review');
    if(src?.flags.projectile&&!spec?.projectileReviewed&&!extraShots.length)flags.push('source-projectile-path-review');
    if(src?.flags.magic&&!ids.length)flags.push('source-magic-path-review');
    if(spec?.helpers?.length)flags.push('helper-review');
    if(!k.supported)flags.push('shared-engine-unsupported');
    else if(!plans.length&&!sequence&&!passivePlan&&!timed.length&&!charged.length&&!recurrent?.length&&!storm?.length)flags.push('shared-fx-adapter-pending');
    if(plans.length&&!arenaMagic.length&&!arenaProjectile.length)flags.push('shared-immediate-plan-empty');
    const row={species:s.key,base:s.dexBase??s.key,baseKanto:baseKeys.has(s.key),dex:s.id,slot,index:m.index,kind,name:m.move,normalized:name,level:m.lvl,pveRoute:route,ownedPassive:ownedRule?{dispatch:ownedRule.dispatch,variant:ownedRule.variant??null,source:ownedRule.script??null}:null,poseIds,missingPose,source:src,sourcePlan:spec?{timed:spec.timed?.pattern??null,sequence:spec.sequence?.length??0,area:!!spec.area,special:spec.special??null,helpers:spec.helpers??[],projectileReviewed:!!spec.projectileReviewed}:null,magic:ids,missingMagic,reservedMagic,projectiles:projectileIds,missingProjectile,sharedEngine:k.supported,sharedImmediatePlan:!!plans.length,sharedSequencePlan:!!sequence,sharedTimedPlan:!!timed.length,sharedChargedPlan:!!charged.length,sharedRecurrentPlan:!!recurrent?.length,sharedStormPlan:!!storm?.length,sharedPassivePlan:!!passivePlan,sharedRepeat:!!spec?.supportRepeat&&!!(passivePlan||plans.some(p=>p.kind==='buff')),arenaMagic,arenaProjectile,flags};
    rows.push(row);
    const u=unique.get(name)??{name:m.move,slots:0,active:0,passive:0,sharedEngineSlots:0,sharedImmediatePlanSlots:0,flags:new Set(),species:new Set()};
    u.slots++;u[kind]++;u.sharedEngineSlots+=Number(k.supported);u.sharedImmediatePlanSlots+=Number(!!plans.length);row.flags.forEach(f=>u.flags.add(f));u.species.add(s.key);unique.set(name,u);
   }
   for(const s of allSpecies){const p=profile(s),kit=BBTKLANDirectCombat.describeCombatKit(s,{profile,sourceOwnedPassives:D.sourceOwnedPassives,level:255});for(const kind of ['active','passive'])p[kind].forEach((m,i)=>inspect(s,i,m,kind,kit[kind][i]));}
   const uniqueRows=[...unique.values()].map(r=>({...r,flags:[...r.flags].sort(),species:[...r.species].sort()})).sort((a,b)=>b.slots-a.slots||a.name.localeCompare(b.name));
   const summarize=(rr,count)=>{const n={species:count,slots:rr.length,active:rr.filter(r=>r.kind==='active').length,passive:rr.filter(r=>r.kind==='passive').length,uniqueNames:new Set(rr.map(r=>r.normalized)).size,sourceMatchedSlots:rr.filter(r=>!!r.source||!!r.ownedPassive||r.pveRoute==='transform-adapter').length,pveSpecSlots:rr.filter(r=>!!r.sourcePlan||r.pveRoute==='transform-adapter').length,pvePassiveEnabled:rr.filter(r=>r.pveRoute==='source-passive').length,sharedActive:rr.filter(r=>r.kind==='active'&&r.sharedEngine).length,sharedPassive:rr.filter(r=>r.kind==='passive'&&r.sharedEngine).length,sharedImmediatePlan:rr.filter(r=>r.sharedImmediatePlan).length,sharedSequencePlan:rr.filter(r=>r.sharedSequencePlan).length,sharedTimedPlan:rr.filter(r=>r.sharedTimedPlan).length,sharedChargedPlan:rr.filter(r=>r.sharedChargedPlan).length,sharedRecurrentPlan:rr.filter(r=>r.sharedRecurrentPlan).length,sharedStormPlan:rr.filter(r=>r.sharedStormPlan).length,sharedPassivePlan:rr.filter(r=>r.sharedPassivePlan).length,sharedRepeat:rr.filter(r=>r.sharedRepeat).length,flags:{}};for(const row of rr)for(const flag of row.flags)n.flags[flag]=(n.flags[flag]??0)+1;return n;};
   const counts=summarize(rows.filter(r=>r.baseKanto),species.length),allCounts=summarize(rows,allSpecies.length);
   check(new Set(rows.map(r=>r.species)).size===allSpecies.length,'Every installed pet must have a skill row');
   // Decode only referenced source art, independently of production LRU.
   // Verify dimensions and at least one opaque/nontransparent pixel across
   // the whole animation, not just the usually empty first frame.
   const assets=[],probe=document.createElement('canvas'),pg=probe.getContext('2d',{willReadFrequently:true});
   async function decode(kind,id,src,w,h){
    try{if(!src)throw Error('no asset source');const im=new Image();im.src=src;await im.decode();
     if(im.naturalWidth!==w||im.naturalHeight!==h)throw Error('dimensions '+im.naturalWidth+'x'+im.naturalHeight+' expected '+w+'x'+h);
     probe.width=w;probe.height=h;pg.drawImage(im,0,0);const data=pg.getImageData(0,0,w,h).data;let visible=false;
     for(let i=3;i<data.length;i+=4)if(data[i]){visible=true;break;}
     assets.push({kind,id,width:w,height:h,ok:visible,reason:visible?null:'transparent sheet'});im.src='';
    }catch(e){assets.push({kind,id,ok:false,reason:String(e.message??e)});}
   }
   for(const id of [...new Set(rows.flatMap(r=>r.magic))].sort((a,b)=>a-b)){const m=D.content.effects[id];if(m&&!world.isCaptureEffect(id))await decode('magic',id,m.src,m.w*m.frames,m.h);}
   for(const id of [...new Set(rows.flatMap(r=>r.projectiles))].sort((a,b)=>a-b)){const e=D.nativeWorld.projectiles[id];if(e)for(const [i,src] of e.sheets.entries())await decode('projectile',id,src,e.meta.sheet[0],e.meta.sheet[1]);}
   probe.width=probe.height=0;
   const badMagic=new Set(assets.filter(a=>a.kind==='magic'&&!a.ok).map(a=>a.id)),badShots=new Set(assets.filter(a=>a.kind==='projectile'&&!a.ok).map(a=>a.id));
   for(const r of rows){if(r.magic.some(id=>badMagic.has(id))||r.projectiles.some(id=>badShots.has(id)))r.flags.push('asset-decode-or-empty-review');}
   const perPet=allSpecies.map(s=>{const rr=rows.filter(r=>r.species===s.key),active=rr.filter(r=>r.kind==='active');return {species:s.key,dex:s.id,base:s.dexBase??s.key,baseKanto:baseKeys.has(s.key),active:active.length,passive:rr.length-active.length,activeWithArt:active.filter(r=>r.magic.length||r.projectiles.length||r.poseIds.length).length,activeFallback:active.filter(r=>r.pveRoute==='fallback-unreviewed').map(r=>r.name),pendingPassive:rr.filter(r=>r.pveRoute==='passive-disabled').map(r=>r.name),sharedActive:active.filter(r=>r.sharedEngine).length,sharedImmediatePlan:active.filter(r=>r.sharedImmediatePlan).length,sharedSequencePlan:active.filter(r=>r.sharedSequencePlan).length,sharedTimedPlan:active.filter(r=>r.sharedTimedPlan).length,sharedChargedPlan:active.filter(r=>r.sharedChargedPlan).length,sharedRecurrentPlan:active.filter(r=>r.sharedRecurrentPlan).length,sharedStormPlan:active.filter(r=>r.sharedStormPlan).length,sharedPassivePlan:rr.filter(r=>r.sharedPassivePlan).length,sharedRepeat:rr.filter(r=>r.sharedRepeat).length,assetReview:rr.filter(r=>r.flags.some(f=>f==='referenced-asset-missing'||f==='asset-decode-or-empty-review')).map(r=>r.name)};});
   const excludedUnregistered=rows.filter(r=>r.pveRoute==='passive-disabled');
   check(excludedUnregistered.length===0,'No installed passive may remain disabled: '+JSON.stringify(excludedUnregistered.map(r=>({species:r.species,name:r.name}))));
   check(allCounts.slots===2530&&allCounts.sharedActive===allCounts.active&&allCounts.sharedPassive===allCounts.passive,'Full installed skill coverage '+(allCounts.sharedActive+allCounts.sharedPassive)+'/'+allCounts.slots);
   const ownerFrostRows=rows.filter(r=>r.ownedPassive?.variant==='jynxFrost');
   check(ownerFrostRows.length===2&&ownerFrostRows.every(r=>['jynx','shiny jynx'].includes(r.species)&&r.normalized==='frostbreath'&&r.sharedEngine&&r.pveRoute==='source-passive'),'Both owner Frost Breath variants supported');
   const basePending=rows.filter(r=>r.baseKanto&&r.pveRoute==='passive-disabled');check(basePending.length===0,'No base Kanto passive pending');
   const mortal=rows.filter(r=>r.normalized==='mortalgas'&&r.kind==='passive');check(mortal.length===2&&mortal.every(r=>r.pveRoute==='source-passive'&&r.ownedPassive?.dispatch==='timed'),'Mortal Gas normal/Shiny actual PvE source registration');
   check(rows.filter(r=>r.normalized==='selfdestruction').every(r=>r.kind==='active'),'Every installed Selfdestruction slot is active');
   check(rows.some(r=>r.normalized==='rocknroll'&&r.ownedPassive?.variant==='nativeRockRoll')&&rows.some(r=>r.normalized==='substitute'&&r.ownedPassive?.variant==='nativeSubstitute'),'Special passive adapters are recognized');
   check(allCounts.species>=151&&assets.length>0,'Installed forms and actual art decoded');
   check(counts.active===844&&counts.passive===377,'Kanto roster coverage regression');
   check(counts.sharedActive>=132,'Shared engine baseline after deliberate learnset redistribution');
   check(counts.sharedImmediatePlan>0&&counts.sharedImmediatePlan<counts.sharedActive,'Immediate visuals are a subset, not complete parity');
   check(rows.some(r=>norm(r.name)==='vinewhip'&&r.sharedImmediatePlan&&r.arenaMagic.length===4),'Vine Whip four source directions');
   // Test real engine-confirmed immediate cast and actual original pixels
   // in the shared arena renderer; do not count mapped plans as rendered.
   const field={rows:Array(7).fill('.......'),host:{x:2,y:3},guest:{x:4,y:3}},contract=BBTKLANBattle.createContract({rules:'a'.repeat(64),catalog,profile});
   const local=contract.project('Player',[{key:'pikachu',level:100}]),remote=contract.project('Opponent',[{key:'rattata',level:100}]),room='b'.repeat(32),proposal=await contract.propose(room,local,remote),match=await contract.lock(room,local,remote,{host:proposal.digest,guest:proposal.digest});
   const engine=BBTKLANDirectCombat.createSkillDuel({match,arena:field,catalog,profile,sourceOwnedPassives:D.sourceOwnedPassives,pokemonSizes:D.pokemonSizes});
   const describe=r=>r.team.map(m=>BBTKLANDirectCombat.describeCombatKit(catalog[m.key],{profile,sourceOwnedPassives:D.sourceOwnedPassives,level:m.level}));
   const localKit=describe(local),remoteKit=describe(remote),slot=localKit[0].active.findIndex(m=>norm(m.name)==='thundershock');check(slot>=0,'Actual Pikachu Thunder Shock');
   const move=profile(catalog.pikachu).active[slot],plan=BBTKArenaSourceFX.plan(move,{x:2,y:3,z:0},{x:4,y:3,z:0});
   check(plan.magic.some(e=>e.id===125)&&plan.projectiles.some(e=>e.id===33),'Source magic125 and projectile33');
   await magicSheet(125).decode();const pe=D.nativeWorld.projectiles[33],from={x:2,y:3,z:0},to={x:4,y:3,z:0},[px,py]=BBTKProjectiles.pattern(from,to);
   for(let layer=0;layer<pe.sheets.length;layer++)await worldNativeSheet('projectiles','33',pe,layer).decode();
   const container=document.createElement('section');document.body.append(container);
   const panel=BBTKLANArenaUI.mount({container,arena:field,catalog,send:()=>false,sprite:()=>'',sheet:()=>null,moveFor:(key,index)=>profile(catalog[key]).active.find(m=>m.index===index),fxSheet:id=>world.isCaptureEffect(id)?null:{meta:D.content.effects[id],image:magicSheet(id)},projectileCell:(id,a,b)=>{const entry=D.nativeWorld.projectiles[id];if(!entry)return null;const [x,y]=BBTKProjectiles.pattern(a,b);return {meta:entry.meta,image:worldNativeCell('projectiles',String(id),entry,BBTKNativeWorld.rect(entry.meta,0,x,y))};}});
   const view=()=>({state:'locked',phase:'active',role:'host',closed:false,local,remote,localKit,remoteKit,frame:engine.snapshot(),terminal:null});
   try{
    panel.update(view());const c=container.querySelector('.lan-magic');
    check(c.dataset.effect===''&&c.dataset.projectile==='','No fabricated idle FX');
    const f=engine.snapshot();check(engine.submit('host',{type:'cast',slot,digest:f.digest,member:f.host.member,seq:1})==='queued','Actual cast intent');
    const events=engine.advance();check(events.some(r=>r.type==='cast'&&r.accepted),'Actual accepted cast');
    panel.update(view(),events);
    check(c.dataset.effect.split(',').includes('125')&&c.dataset.projectile.split(',').includes('33'),'Original source IDs drawn from confirmed cast');
    panel.update(view(),events); // replay exactly the same confirmed tick.
    check(c.dataset.effect.split(',').filter(x=>x==='125').length===1&&c.dataset.projectile.split(',').filter(x=>x==='33').length===1,'No duplicate render');
    let visible=c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((n,i)=>i%4===3&&n>0);
    for(let i=0;i<5&&!visible;i++){panel.update(view(),engine.advance());visible=c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((n,i)=>i%4===3&&n>0);}
    check(visible,'Original source sprite pixels rendered');
    for(let i=0;i<100;i++)panel.update(view(),engine.advance());
    check(!c.dataset.effect&&!c.dataset.projectile,'Transient original FX expire');
   }finally{panel.destroy();container.remove();engine.close();}

   // Confirmed multi-hit source FX, not speculative time-based damage.
   const controlWave=[['sleeppowder',28,28],['stunspore',8,27],['sing',12,147],['thunderwave',24,125]],controlCoverage=[];
   for(const [name,min,fx] of controlWave){const installed=rows.filter(r=>r.kind==='active'&&r.normalized===name);check(installed.length>=min&&installed.every(r=>r.sharedEngine&&r.sharedImmediatePlan&&r.arenaMagic.includes(fx)),'Installed source control coverage '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,supported:r.sharedEngine,fx:r.arenaMagic}))));controlCoverage.push({name,active:installed.length});}
   const confusionWave=[['supersonic',28,null,25],['confusion',24,135,null],['confuseray',11,178,14]],confusionCoverage=[];
   for(const [name,min,magic,shot]of confusionWave){const installed=rows.filter(r=>r.kind==='active'&&r.normalized===name);check(installed.length>=min&&installed.every(r=>r.sharedEngine&&r.sharedImmediatePlan&&(magic===null||r.arenaMagic.includes(magic))&&(shot===null||r.arenaProjectile.includes(shot))),'Installed confusion source '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));confusionCoverage.push({name,active:installed.length});}
   const statusPassiveCoverage=[];
   for(const [name,min,kind,ms]of [['poisonpowder',16,'poison',15000],['stunspore',16,'slow',10000],['supersonic',2,'confusion',3000]]){
    const installed=rows.filter(r=>r.kind==='passive'&&r.normalized===name);
    check(installed.length>=min&&installed.every(r=>r.sharedEngine&&r.sharedPassivePlan),'Installed source passive status '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,engine:r.sharedEngine,owned:r.ownedPassive}))));
    const C=BBTKLANDirectCombat,pet=catalog[installed[0].species],entry=C.reviewedPassivePlan(pet,profile(pet).passive,D.sourceOwnedPassives).find(p=>norm(p.move.move)===name);
    check(entry&&C.reviewedStatusPassive(entry.move,entry.rule)&&!C.reviewedStatusPassive(entry.move,{...entry.rule,sha256:'0'.repeat(64)}),'Pinned passive script '+name);
    const local=contract.project('Status passive',[{key:pet.key,level:100}]),remote=contract.project('Opponent',[{key:'rattata',level:100}]),proposal=await contract.propose(room,local,remote),locked=await contract.lock(room,local,remote,{host:proposal.digest,guest:proposal.digest});
    const at=50+entry.rule.interval;let digest=null;for(let i=0;i<10000;i++){const d=i.toString(16).padStart(64,'0');if(C.passiveRoll(d,'host:0',entry.move.index,at,0)<=entry.rule.chance&&C.passiveRoll(d,'host:0',entry.move.index,at,1)<=entry.rule.innerChance){digest=d;break;}}
    check(digest,'Deterministic source proc '+name);
    const isolated={...locked,digest,host:{...locked.host,team:locked.host.team.map(m=>({...m,passiveMoves:[entry.move.index]}))},guest:{...locked.guest,team:locked.guest.team.map(m=>({...m,passiveMoves:[]}))}},exactProfile=s=>{const p=profile(s);return {...p,passive:s.key===pet.key?p.passive.filter(m=>m.index===entry.move.index):[]};},arena={rows:Array(12).fill('.'.repeat(12)),host:{x:5,y:5},guest:{x:6,y:5}},make=()=>C.createSkillDuel({match:isolated,arena,catalog,profile:exactProfile,sourceOwnedPassives:D.sourceOwnedPassives,pokemonSizes}),a=make(),b=make();
    try{let fired=0;for(let i=0;i<at/50;i++){const rr=a.advance(),ss=b.advance();check(JSON.stringify(rr)===JSON.stringify(ss)&&JSON.stringify(a.snapshot())===JSON.stringify(b.snapshot()),'Passive status replay '+name);for(const result of rr.filter(x=>x.type==='passive'&&x.role==='host')){check(result.accepted&&result.reason==='ok'&&!result.damage&&a.snapshot().clockMs===at,'Pure source passive proc '+name);fired++;}}
     const target=a.snapshot().guest.team[0];check(fired===1&&target.hp===100&&target.statuses[kind]?.until===at+ms,'No direct damage, exact source duration '+name+' '+JSON.stringify(target));statusPassiveCoverage.push({name,slots:installed.length,owner:pet.key,proc:at,duration:ms});
    }finally{a.close();b.close();}
   }
   const strafeRows=rows.filter(r=>r.normalized==='strafe'&&r.kind==='passive');
   check(strafeRows.length>=12&&strafeRows.every(r=>r.sharedEngine&&r.sharedPassivePlan&&r.sharedRepeat),'Actual Strafe passive coverage '+JSON.stringify(strafeRows.map(r=>({species:r.species,engine:r.sharedEngine}))));
   const C=BBTKLANDirectCombat,strafePet=catalog[strafeRows[0].species],strafeEntry=C.reviewedPassivePlan(strafePet,profile(strafePet).passive,D.sourceOwnedPassives).find(x=>norm(x.move.move)==='strafe');
   check(strafeEntry&&strafeEntry.rule.sha256==='314fd6c67a712c972466ee8311c5437dee35a45bed3a7d3dc618c4d26867c645'&&C.buffSpec(strafeEntry.move).values.defense===.2&&C.buffSpec(strafeEntry.move).ms===10000,'Pinned original Strafe defense buff');
   const healingCoverage=[];
   for(const [name,minActive,minPassive,fx]of [['rest',17,0,146],['recover',9,4,139]]){
    const installed=rows.filter(r=>r.normalized===name),active=installed.filter(r=>r.kind==='active'),passive=installed.filter(r=>r.kind==='passive');
    check(active.length>=minActive&&passive.length>=minPassive&&active.every(r=>r.sharedEngine&&r.sharedImmediatePlan&&r.arenaMagic.includes(fx))&&passive.every(r=>r.sharedEngine&&r.sharedPassivePlan),'Installed recovery '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,supported:r.sharedEngine}))));
    healingCoverage.push({name,active:active.length,passive:passive.length});
   }
   const seedStompCoverage=[];
   for(const [name,minA,minP,fx]of [['leechseed',16,0,176],['stomp',12,4,154]]){
    const installed=rows.filter(r=>r.normalized===name),active=installed.filter(r=>r.kind==='active'),passive=installed.filter(r=>r.kind==='passive');
    check(active.length>=minA&&passive.length>=minP&&active.every(r=>r.sharedEngine&&r.sharedImmediatePlan)&&passive.every(r=>r.sharedEngine&&r.sharedPassivePlan),'Installed original '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine}))));
    check(D.content.effects[fx]&&!world.isCaptureEffect(fx),'Original helper '+name);
    for(const row of active){const m=profile(catalog[row.species]).active[row.slot];check(name==='leechseed'?C.leechSeedSpec(m):C.stompSpec(m)&&BBTKBalance.moveDamageClass(m).effective==='physical','Exact source mechanic '+row.species+' '+name);if(name==='leechseed'){const s=BBTKBalance.sourceSpec(m);check(s.projectiles.every(p=>D.nativeWorld.projectiles[p.id])&&s.events.every(e=>D.content.effects[e.id]),'Native seed artwork');}}
    seedStompCoverage.push({name,active:active.length,passive:passive.length});
   }
   const flyingCoverage=[];
   for(const [name,minA,minP,cls]of [['wingattack',2,13,'physical'],['gust',12,2,'special']]){
    const installed=rows.filter(r=>r.normalized===name),active=installed.filter(r=>r.kind==='active'),passive=installed.filter(r=>r.kind==='passive');
    check(active.length>=minA&&passive.length>=minP&&active.every(r=>r.sharedEngine&&r.sharedTimedPlan)&&passive.every(r=>r.sharedEngine&&r.sharedPassivePlan),'Installed flying sweep '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine}))));
    for(const row of active){const m=profile(catalog[row.species]).active[row.slot];check(C.flyingSweepSpec(m)&&BBTKBalance.moveDamageClass(m).effective===cls,'Native flying category '+row.species+' '+name);}
    flyingCoverage.push({name,active:active.length,passive:passive.length});
   }
   const slamRows=rows.filter(r=>r.normalized==='bodyslam'),slamActive=slamRows.filter(r=>r.kind==='active'),slamPassive=slamRows.filter(r=>r.kind==='passive');
   check(slamActive.length>=4&&slamPassive.length>=23&&slamActive.every(r=>r.sharedEngine&&r.sharedImmediatePlan&&r.arenaMagic.includes(154))&&slamPassive.every(r=>r.sharedEngine&&r.sharedPassivePlan),'Installed Body Slam '+JSON.stringify(slamRows.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine}))));
   const bodySlamCoverage={active:slamActive.length,passive:slamPassive.length};
   const lookBladeCoverage=[];
   for(const name of ['horndrill','bulldoze','meanlook','furycutter']){
    const installed=rows.filter(r=>r.normalized===name),active=installed.filter(r=>r.kind==='active'),passive=installed.filter(r=>r.kind==='passive');
    const immediate=name==='meanlook'||name==='horndrill';
    const hasArt=r=>name==='meanlook'?r.arenaMagic.includes(129):name==='horndrill'?r.arenaProjectile.includes(26):r.arenaMagic.some(id=>name==='bulldoze'?id>=45&&id<=48:id>=91&&id<=94);
    const valid=r=>r.sharedEngine&&hasArt(r)&&(r.kind==='passive'?r.sharedPassivePlan:immediate?r.sharedImmediatePlan:r.sharedTimedPlan);
    const verifiedActive=active.filter(valid),verifiedPassive=passive.filter(valid);
    check(verifiedActive.length+verifiedPassive.length>0,'Installed source mechanic '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine}))));
    for(const r of [...verifiedActive,...verifiedPassive]){
     const species=catalog[r.species],raw=profile(species)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(species,raw)):raw;
     const exactSpec=name==='meanlook'?C.meanLookSpec(m):name==='horndrill'?C.parsedPrioritySpec(m):name==='bulldoze'?C.fixedAreaSpec(m):C.furyCutterSpec(m);
     check(exactSpec&&(name==='meanlook'||BBTKBalance.moveDamageClass(m).effective==='physical'),'Reviewed '+name+' '+r.species);
    }
    lookBladeCoverage.push({name,active:verifiedActive.length,passive:verifiedPassive.length,pending:installed.length-verifiedActive.length-verifiedPassive.length});
   }
   const stoneBurstFocusCoverage=[];
   for(const [name,category,magic,shot,kind]of [['stoneedge','physical',186,36,'immediate'],['flameburst','special',145,2,'timed'],['focusblast','special',200,null,'timed']]){
    const installed=rows.filter(r=>r.normalized===name);
    const verified=installed.filter(r=>r.sharedEngine&&r.arenaMagic.includes(magic)&&(shot===null||r.arenaProjectile.includes(shot))&&(r.kind==='passive'?r.sharedPassivePlan:kind==='immediate'?r.sharedImmediatePlan:r.sharedTimedPlan));
    check(verified.length>0,'Installed '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shot:r.arenaProjectile}))));
    for(const r of verified){const s=catalog[r.species],raw=profile(s)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(s,raw)):raw;check(BBTKBalance.moveDamageClass(m).effective===category,'Source class '+name+' '+r.species);}
    stoneBurstFocusCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const manualSlowCoverage=[];
   for(const [name,min,magic,shot]of [['selfdestruction',12,165,null],['stringshot',12,141,24]]){
    const installed=rows.filter(r=>r.normalized===name),active=installed.filter(r=>r.kind==='active');
    check(active.length>=min&&active.every(r=>r.sharedEngine&&r.sharedImmediatePlan&&r.arenaMagic.includes(magic)&&(shot===null||r.arenaProjectile.includes(shot)))&&installed.every(r=>r.kind==='active'),'Installed '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine}))));
    for(const r of active){const m=profile(catalog[r.species]).active[r.slot];check(name==='selfdestruction'?m.manualOnly&&C.selfDestructionSpec(m)&&BBTKBalance.moveDamageClass(m).effective==='physical':C.stringShotSpec(m),'Reviewed '+name+' '+r.species);}
    manualSlowCoverage.push({name,active:active.length,passive:0});
   }
   const pumpWindIceFangCoverage=[];
   for(const [name,category,magic,kind]of [['hydropump','special',173,'timed'],['whirlwind','special',171,'timed'],['icebeam','special',67,'immediate'],['superfang','physical',131,'sequence']]){
    const installed=rows.filter(r=>r.normalized===name);
    const verified=installed.filter(r=>r.sharedEngine&&(r.arenaMagic.includes(magic)||name==='icebeam'&&r.arenaMagic.includes(68))&&(r.kind==='passive'?r.sharedPassivePlan:kind==='timed'?r.sharedTimedPlan:kind==='sequence'?r.sharedSequencePlan:r.sharedImmediatePlan));
    check(verified.length>0,'Installed '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic}))));
    for(const r of verified){const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;check(BBTKBalance.moveDamageClass(m).effective===category,'Source class '+name+' '+r.species);}
    pumpWindIceFangCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const airCrunchDizzyVoiceCoverage=[];
   for(const [name,category,arts,kind]of [['aircutter','special',[91,92,93,94],'timed'],['crunch','physical',[132],'timed'],['dizzypunch','physical',[152],'immediate'],['hypervoice','special',[147],'immediate']]){
    const installed=rows.filter(r=>r.normalized===name);
    const verified=installed.filter(r=>r.sharedEngine&&arts.some(id=>r.arenaMagic.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:kind==='timed'?r.sharedTimedPlan:r.sharedImmediatePlan));
    check(verified.length>0,'Installed '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic}))));
    for(const r of verified){const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;check(BBTKBalance.moveDamageClass(m).effective===category,'Source class '+name+' '+r.species);if(name==='hypervoice'||name==='dizzypunch')check(r.arenaMagic.includes(name==='hypervoice'?141:149),'Helper FX '+name+' '+r.species);}
    airCrunchDizzyVoiceCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const fangShadeDrainBashCoverage=[];
   for(const [name,category,art,kind]of [['icefang','physical',169,'sequence'],['nightshade','special',135,'immediate'],['gigadrain','special',139,'immediate'],['skullbash','physical',154,'timed']]){
    const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&r.arenaMagic.includes(art)&&(r.kind==='passive'?r.sharedPassivePlan:kind==='sequence'?r.sharedSequencePlan:kind==='timed'?r.sharedTimedPlan:r.sharedImmediatePlan));
    // Ice Fang has an archived source and Node runtime fixture, but no installed learnset slot in the current roster. Do not count it as a covered slot.
    if(name==='icefang'&&!installed.length){fangShadeDrainBashCoverage.push({name,active:0,passive:0,pending:0,archiveOnly:true});continue;}
    check(verified.length>0,'Installed '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic}))));
    for(const r of verified){const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;check(BBTKBalance.moveDamageClass(m).effective===category,'Source class '+name+' '+r.species);if(name==='gigadrain')check(r.arenaProjectile.includes(15),'Drain shot '+r.species);else check(r.arenaMagic.includes(name==='icefang'?142:149),'Helper FX '+name+' '+r.species);}
    fangShadeDrainBashCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const sequencePassiveCoverage=[];
   for(const name of ["superfang","doubleslap","furyswipes","triplepunch","triplekick","firefang","thunderfang","thunderpunch","icepunch","shadowpunch","thunderbolt","rockslide","swift","bubblebeam"]){
    const installed=rows.filter(r=>r.kind==='passive'&&r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&r.sharedPassivePlan);
    for(const r of verified){const pet=catalog[r.species],m=profile(pet).passive[r.slot],rule=world.ownedSourcePassiveRule(pet,m),reviewed=world.reviewedOwnedPassiveMove(m,rule);check(C.reviewedSequencePassive(reviewed,rule),'Pinned passive '+name+' '+r.species);}
    sequencePassiveCoverage.push({name,active:0,passive:verified.length,pending:installed.length-verified.length});
   }
   check(sequencePassiveCoverage.find(r=>r.name==='superfang').passive===8,'Super Fang installed passive coverage');
   const projectileSequenceCoverage=[];
   for(const [name,category,projectile,magic]of [["thunderbolt","special",33,125],["rockslide","physical",7,172],["swift","special",28,null],["bubblebeam","special",1,null]]){
    const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&r.arenaProjectile.includes(projectile)&&(magic===null||r.arenaMagic.includes(magic))&&(r.kind==='passive'?r.sharedPassivePlan:r.sharedSequencePlan));
    check(verified.length>0,'Installed projectile sequence '+name);
    for(const row of verified){
     const pet=catalog[row.species],raw=profile(pet)[row.kind][row.slot],m=row.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;
     check(BBTKBalance.moveDamageClass(m).effective===category,'Projectile sequence category '+name+' '+row.species);
    }
    const active=verified.filter(r=>r.kind==='active').length,passive=verified.filter(r=>r.kind==='passive').length;
    check(passive===sequencePassiveCoverage.find(r=>r.name===name).passive,'Confirmed passive projectile plan '+name);
    projectileSequenceCoverage.push({name,active,passive,pending:installed.length-verified.length});
   }
   const shootLinePassiveCoverage=[];
   for(const [name,category,shot,art,impact]of [["bulletseed","physical",0,176,null],["aeroblast","special",30,171,null],["multipunch",null,31,152,153],["megahorn","physical",26,null,null],["stickmerang",null,null,157,null],["psyshock","special",null,198,null],["ancientpower","special",null,134,null]]){
    const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&(art===null||r.arenaMagic.includes(art))&&(impact===null||r.arenaMagic.includes(impact))&&(shot===null||r.arenaProjectile.includes(shot))&&(r.kind==='passive'?r.sharedPassivePlan:r.sharedTimedPlan));
    if(!installed.length){shootLinePassiveCoverage.push({name,active:0,passive:0,pending:0,archiveOnly:true});continue;}
    check(verified.length>0,'Installed shoot/line '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
    for(const r of verified){
     const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;
     if(category)check(BBTKBalance.moveDamageClass(m).effective===category,'Shoot/line class '+name+' '+r.species);
     if(r.kind==='passive'&&shot!==null)check(C.reviewedShootPassive(m,world.ownedSourcePassiveRule(pet,raw)),'Pinned shoot passive '+name+' '+r.species);
    }
    shootLinePassiveCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const triangleStatusCrossCoverage=[];
   for(const [name,category,art,shot,helperFx]of [["rockblast","physical",186,36,null],["darkpulse","special",178,null,149],["overheat","special",163,null,145],["xscissor","physical",103,null,null]]){
    const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&(name==='xscissor'?r.arenaMagic.some(id=>id>=103&&id<=106):r.arenaMagic.includes(art))&&(shot===null||r.arenaProjectile.includes(shot))&&(helperFx===null||r.arenaMagic.includes(helperFx))&&(r.kind==='passive'?r.sharedPassivePlan:r.sharedTimedPlan));
    if(!installed.length){triangleStatusCrossCoverage.push({name,active:0,passive:0,pending:0,archiveOnly:true});continue;}
    check(verified.length>0,'Installed triangle/status/cross '+name+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
    for(const row of verified){const pet=catalog[row.species],raw=profile(pet)[row.kind][row.slot],m=row.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;check(BBTKBalance.moveDamageClass(m).effective===category,'Source class '+name+' '+row.species);}
    triangleStatusCrossCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const ringFocusStormGasCoverage=[];
   for(const v of [{"key":"darkwheel","name":"Dark Wheel","type":"dark","hash":"e3c202135750e9aea382a6305c3735e8a4ee9aee50292a31d4a1bfb73f3cec0c","path":"spells/scripts/Dark/dark wheel.lua","art":[113],"mode":"timed","helper":[]},{"key":"focuspunch","name":"Focus Punch","type":"fighting","hash":"307537d80d7da7ed7e5b3126dc1e7163ad937eed1deeae6d97a15795e9309608","path":"spells/scripts/Fight/focus punch.lua","art":[132,186,152],"mode":"sequence","helper":[]},{"key":"electricstorm","name":"Electric Storm","type":"electric","hash":"5df8a9c6abbf399482b6c56e0a3479fb6d2cff1c510f060517ad456c2538ff87","path":"spells/scripts/Electric/electric storm.lua","art":[125],"projectile":33,"mode":"storm","helper":["doSlowArea"]},{"key":"mortalgas","name":"Mortal Gas","type":"poison","hash":"cb62c731b943b918ded6cc4d28e29c3cd8096a9b021d649f25c367bc5d482575","path":"spells/scripts/Poison/mortal gas.lua","art":[161,143,141],"projectile":11,"mode":"timed","helper":["doSlowArea","doPoisonArea"]}]){
    const installed=rows.filter(r=>r.normalized===v.key),verified=installed.filter(r=>r.sharedEngine&&v.art.every(id=>r.arenaMagic.includes(id))&&(v.projectile===undefined||r.arenaProjectile.includes(v.projectile))&&(r.kind==='passive'?r.sharedPassivePlan:v.mode==='sequence'?r.sharedSequencePlan:v.mode==='storm'?r.sharedStormPlan:r.sharedTimedPlan));
    if(!installed.length){ringFocusStormGasCoverage.push({name:v.key,active:0,passive:0,pending:0,archiveOnly:true});continue;}
    check(verified.length>0,'Installed ring/focus/storm/gas '+v.key+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
    ringFocusStormGasCoverage.push({name:v.key,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const fireTakeToxicGasCoverage=[];
   for(const v of [{"key":"firepunch","name":"Fire Punch","type":"fire","hash":"67fbbcb74c4e064e189814ceeb9dcbcde4a112b24bf9ec6c0ace1ccb3859e64f","path":"spells/scripts/Fire/fire punch.lua","mode":"sequence","art":[145,152],"helper":["doFire"],"category":"physical"},{"key":"takedown","name":"Take Down","type":"normal","hash":"533519bd2b8aa9c3e37543c9f43f0590e6d016777f9d9e6e1673bd4ad569c63f","path":"spells/scripts/Normal/take down.lua","mode":"timed","art":[153],"helper":[],"category":"physical"},{"key":"toxic","name":"Toxic","type":"poison","hash":"f716948a27c1b7bcf5eb793b61c4826607ef8f4f4d94c322d6ec2a252cfd7f48","path":"spells/scripts/Poison/toxic.lua","mode":"timed","art":[161,143],"helper":["doPoisonArea"]},{"key":"poisongas","name":"Poison Gas","type":"poison","hash":"3f5e33cd1645b23164aca2131184dd84a9aa78aae036edbbf6939c9549e974d9","path":"spells/scripts/Poison/poison gas.lua","mode":"recurrent","art":[161,141,143],"helper":["doSlowArea","doPoisonArea"]}]){
    const installed=rows.filter(r=>r.normalized===v.key),verified=installed.filter(r=>r.sharedEngine&&v.art.every(id=>r.arenaMagic.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:v.mode==='sequence'?r.sharedSequencePlan:v.mode==='recurrent'?r.sharedRecurrentPlan:r.sharedTimedPlan));
    if(!installed.length){fireTakeToxicGasCoverage.push({name:v.key,active:0,passive:0,pending:0,archiveOnly:true});continue;}
    check(verified.length>0,'Installed fire/take/toxic/gas '+v.key+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic}))));
    for(const r of verified){const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;if(v.category)check(BBTKBalance.moveDamageClass(m).effective===v.category,'Source class '+v.key+' '+r.species);}
    fireTakeToxicGasCoverage.push({name:v.key,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const nativeAreaPassiveCoverage=[];
   for(const v of [{"key":"rocktomb","name":"Rock Tomb","type":"rock","hash":"bd366182efc12315192f817c03348a3ae9632250f6991b876283ac0861afd8b7","path":"spells/scripts/Rock/rock tomb.lua","mode":"storm","art":[172],"shots":[7]},{"key":"blizzard","name":"Blizzard","type":"ice","hash":"5e5defd633152152cc439d3b9e2998293a185a7676c6730549ff1b458ce54278","path":"spells/scripts/Ice/blizzard.lua","mode":"storm","art":[170,169,142],"shots":[8]},{"key":"earthquake","name":"Earthquake","type":"ground","hash":"1630a58221ab681c7fd24e148ed6c9117447cd89558decb55cbb86dc678e15ef","path":"spells/scripts/Ground/earthquake.lua","mode":"recurrent","art":[154,141],"shots":[]},{"key":"twister","name":"Twister","type":"dragon","hash":"1b3691e5a242baabc09f8a70cf38597959323b02891ec65b6bb21c2596b299e8","path":"spells/scripts/Dragon/twister.lua","mode":"timed","art":[171,172],"shots":[8,3]}]){
    const installed=rows.filter(r=>r.kind==='passive'&&r.normalized===v.key),verified=installed.filter(r=>r.sharedEngine&&r.sharedPassivePlan&&v.art.every(id=>r.arenaMagic.includes(id))&&v.shots.every(id=>r.arenaProjectile.includes(id)));
    if(installed.length)check(verified.length===installed.length,'Installed native area passive '+v.key+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
    nativeAreaPassiveCoverage.push({name:v.key,passive:verified.length,pending:installed.length-verified.length});
   }
   const lickChopSpikesCoverage=[];
   for(const v of [{"key":"lick","name":"Lick","type":"normal","hash":"5ea5caa1f55ac9dc549d30d5696fcbaa1d9131f8b7c534a08766aee2d2a088f6","path":"spells/scripts/Normal/lick.lua","mode":"status","art":[181,141],"helper":["doSlow"],"shots":[]},{"key":"karatechop","name":"Karate Chop","type":"fighting","hash":"c04ae65b76c2a1127aeaa197b6280eee828e52f2a331f2c1043d4ff8b6ebcf69","path":"spells/scripts/Fight/karate chop.lua","mode":"damage","art":[153],"helper":[],"shots":[],"category":"physical"},{"key":"toxicspikes","name":"Toxic Spikes","type":"poison","hash":"48a18fd62325e0296e7fccfdc78c46507c9b2e8e3b3aa02e9baef1b3c841542b","path":"spells/scripts/Poison/toxic spikes.lua","mode":"damage","art":[191,143],"helper":["doPoison"],"shots":[10]},{"key":"crosschop","name":"Cross Chop","type":"fighting","hash":"2479f7e3b7892e3e3038b8cbaa99d6615e88752e32a577c8faf412712d70a162","path":"spells/scripts/Fight/cross chop.lua","mode":"area-damage","art":[154],"helper":[],"shots":[],"category":"physical"}]){
    const installed=rows.filter(r=>r.normalized===v.key),verified=installed.filter(r=>r.sharedEngine&&v.art.every(id=>r.arenaMagic.includes(id))&&v.shots.every(id=>r.arenaProjectile.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:r.sharedImmediatePlan));
    if(installed.length)check(verified.length>0,'Installed lick/chop/spikes '+v.key+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
    for(const r of verified){const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;if(v.category)check(BBTKBalance.moveDamageClass(m).effective===v.category,'Source class '+v.key+' '+r.species);}
    lickChopSpikesCoverage.push({name:v.key,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const wavePunchSlashCoverage=[];
   for(const v of [{"key":"psywave","name":"Psywave","type":"psychic","hash":"b6cf7445da8e41437971fc081cdcc7aee320edf6df2d8e7a83c1bf8146a19b93","path":"spells/scripts/Psychic/psywave.lua","mode":"area","art":[136],"helper":[],"shots":[],"category":"special","power":6,"passive":true},{"key":"dynamicpunch","name":"Dynamic Punch","type":"fighting","hash":"89e6be9c5596179da91e9e06a6efae25ec2ff6d459c3d5ab64c1c38f77302d79","path":"spells/scripts/Fight/dynamic punch.lua","mode":"damage","art":[200,149],"helper":["doConfusion"],"shots":[27],"category":"physical","power":14,"passive":true},{"key":"airslash","name":"Air Slash","type":"flying","hash":"fc9dae936b88dd09b745f83d02efe29c4f443dbfaa53cef3e76506284be4ddf2","path":"spells/scripts/Fly/air slash.lua","mode":"timed","art":[103,104,105,106],"helper":[],"shots":[],"category":"special","power":9,"passive":false},{"key":"dragonbreath","name":"Dragon Breath","type":"dragon","hash":"dec6a31f78584ad88098c368d5403b870783ee3f05044fbc09858240798860ba","path":"spells/scripts/Dragon/dragon breath.lua","mode":"area","art":[182],"helper":[],"shots":[],"category":"special","power":12,"passive":true}]){
    const installed=rows.filter(r=>r.normalized===v.key),verified=installed.filter(r=>r.sharedEngine&&v.art.every(id=>r.arenaMagic.includes(id))&&v.shots.every(id=>r.arenaProjectile.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:v.mode==='timed'?r.sharedTimedPlan:r.sharedImmediatePlan));
    if(installed.length)check(verified.length>0,'Installed wave/punch/slash '+v.key+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
    for(const r of verified){const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;check(BBTKBalance.moveDamageClass(m).effective===v.category,'Source class '+v.key+' '+r.species);}
    wavePunchSlashCoverage.push({name:v.key,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const pluckRoarSludgeSparkCoverage=[];
   for(const v of [{"key":"pluck","name":"Pluck","type":"flying","hash":"dff23691a92e8239dc3235bb9e1a46a302cec7ec1dc9d0322c8c8a8dd6114529","path":"spells/scripts/Fly/pluck.lua","art":[121],"helper":[],"shots":[],"category":"physical","power":12},{"key":"roar","name":"Roar","type":"normal","hash":"9067d2f139f4a494d5152682678f5420791cd251ec3ee0d7af738ece09de5e01","path":"spells/scripts/Normal/roar.lua","art":[191],"helper":["doScareArea"],"shots":[],"power":0},{"key":"sludge","name":"Sludge","type":"poison","hash":"6e4170ed645f7e91e5a49b569766dfce453232db3e126f6c9f7152639d8f5601","path":"spells/scripts/Poison/sludge.lua","art":[144,141,143],"helper":["doSlow","doPoison"],"shots":[4],"category":"special","power":6},{"key":"spark","name":"Spark","type":"electric","hash":"b562f4cef688f23cabfd299342461e52c5d76b429360695fa81fd801565d490b","path":"spells/scripts/Electric/spark.lua","art":[125],"helper":[],"shots":[32],"category":"physical","power":7}]){
    const installed=rows.filter(r=>r.normalized===v.key),verified=installed.filter(r=>r.sharedEngine&&v.art.every(id=>r.arenaMagic.includes(id))&&v.shots.every(id=>r.arenaProjectile.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:r.sharedImmediatePlan));
    if(installed.length)check(verified.length===installed.length,'Installed pluck/roar/sludge/spark '+v.key+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
    for(const r of verified){const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;if(v.category)check(BBTKBalance.moveDamageClass(m).effective===v.category,'Source class '+v.key+' '+r.species);}
    pluckRoarSludgeSparkCoverage.push({name:v.key,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const smokeSlamThunderBeamCoverage=[];
   for(const v of [{"key":"smokescreen","name":"Smoke Screen","type":"ground","hash":"e84fb94cbf2baad13ee55676385fe6efebf705d4d7597f6e4d5e12de928be3fa","path":"spells/scripts/Ground/smoke screen.lua","art":[141],"helper":["doSlowArea"],"mode":"smoke","power":0},{"key":"slam","name":"Slam","type":"normal","hash":"147d9f615f93529968875bc38dd2930deebc77c18e45f87a7e3b9999ea29e8bb","path":"spells/scripts/Normal/slam.lua","art":[154],"helper":[],"category":"physical","mode":"damage","power":11},{"key":"thunder","name":"Thunder","type":"electric","hash":"2ebe10c02c66277f1e1c91dc5921dd5fbe7ac865270d0a7546ba733f3b69a286","path":"spells/scripts/Electric/thunder.lua","art":[125],"helper":["doSlowArea"],"category":"special","mode":"area","power":14},{"key":"hyperbeam","name":"Hyper Beam","type":"normal","hash":"9ddcb56e500464cd0e39b03625d6e07e47e02d5c1c0f57fd48f2e3cfdf1fd2d5","path":"spells/scripts/Normal/hyper beam.lua","art":[201,202],"helper":[],"mode":"nativeBeam","power":20}]){
    const installed=rows.filter(r=>r.normalized===v.key&&(v.mode!=='nativeBeam'||r.kind==='passive')),verified=installed.filter(r=>r.sharedEngine&&v.art.every(id=>r.arenaMagic.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:v.mode==='smoke'?r.sharedRecurrentPlan:r.sharedImmediatePlan));
    if(installed.length)check(verified.length>0,'Installed smoke/slam/thunder/beam '+v.key+' '+JSON.stringify(installed.map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic}))));
    for(const r of verified){const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;if(v.category)check(BBTKBalance.moveDamageClass(m).effective===v.category,'Source class '+v.key+' '+r.species);}
    smokeSlamThunderBeamCoverage.push({name:v.key,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const integratedBatchCoverage=[];
   for(const v of [{"key":"guillotine","name":"Guillotine","type":"normal","hash":"ef2ae3d4e4a277ea732a9417f8d90cf115eb4f00512444403374aeba0c768947","path":"spells/scripts/Normal/guillotine.lua","art":[132],"power":13,"category":"physical","passive":true,"shots":[],"mode":"direct"},{"key":"dragonclaw","name":"Dragon Claw","type":"dragon","hash":"ddff9ba484c8c2d4053f409de96f4b225fd38d432cf73d7190f40fdf1a5bd278","path":"spells/scripts/Dragon/dragon claw.lua","art":[123],"power":8,"category":"physical","passive":true,"shots":[],"mode":"direct"},{"key":"boneclub","name":"Bone Club","type":"ground","hash":"1aafe9aca19bd92ffa52cf7efbbdd749753025719bca68ee2f333e792dbab3f2","path":"spells/scripts/Ground/bone club.lua","art":[155],"power":7,"category":"physical","passive":false,"shots":[],"mode":"direct"},{"key":"hyperfang","name":"Hyper Fang","type":"normal","hash":"b961fecde817235ad9748f4be20e2679a440d1c3405dd02624ccde518e389e0e","path":"spells/scripts/Normal/hyper fang.lua","art":[191],"power":10,"category":"physical","passive":false,"shots":[],"mode":"direct"},{"key":"sonicboom","name":"Sonicboom","type":"normal","hash":"762987f6b82b1b7b5afecf3d87223136a4adb10c82877bb4e20139ade162525a","path":"spells/scripts/Normal/sonicboom.lua","art":[126],"power":9,"category":"special","shot":29,"passive":false,"shots":[29],"mode":"direct"},{"key":"stickthrow","name":"Stick Throw","type":"flying","hash":"7ffa81452d7593a384efce2c30816aa2314614f83f9d257b8c83745712faa9ca","path":"spells/scripts/Fly/stick throw.lua","art":[157],"power":7,"shot":22,"passive":false,"shots":[22],"mode":"direct"},{"key":"leafblade","name":"Leaf Blade","type":"grass","hash":"2170fe67e756a7f9675d36586131e57207c6b3fa24c9810c71d563d561ee3e42","path":"spells/scripts/Grass/leaf blade.lua","art":[162],"power":7,"shot":11,"offset":true,"category":"physical","passive":true,"shots":[11],"mode":"direct"},{"key":"gunkshot","name":"Gunk Shot","type":"poison","hash":"f3a5c3cb8d023cd82915683b1bf28c721052f2167c1cc16ea911de0f38a5a5a9","path":"spells/scripts/Poison/gunk shot.lua","art":[143,143],"power":13,"shot":11,"category":"physical","helper":{"kind":"poison","seconds":10,"chance":1,"effect":143},"call":"doPoison","passive":true,"shots":[11],"mode":"direct"},{"key":"iceshards","name":"Ice Shards","type":"ice","hash":"7b613bd002b579040948fdf2ffa13ba00d7b67d3ef3db56c0dddb4633338095b","path":"spells/scripts/Ice/ice shards.lua","art":[169,142],"power":7,"shot":8,"category":"physical","helper":{"kind":"freeze","seconds":5,"chance":0.2,"effect":142},"call":"doFreeze","passive":false,"shots":[8],"mode":"direct"},{"key":"eggbomb","name":"Egg Bomb","type":"normal","hash":"1a5fd55c0b30c77d0bbe135092a383f042ed3b145a2d5e0739ba197d26abf74e","path":"spells/scripts/Normal/egg bomb.lua","power":8,"category":"physical","art":[165],"shots":[9],"mask":[[1,1,1],[1,3,1],[1,1,1]],"passive":true,"mode":"area"},{"key":"bulletpunch","name":"Bullet Punch","type":"steel","hash":"ae60355103d0288a8e4fa2f2819b5b2c0594bd49ce53633d2f206585033054d5","path":"spells/scripts/Steel/bullet punch.lua","power":16,"category":"physical","art":[87,88,89,90],"shots":[],"mask":[[1,1,1],[1,1,1],[1,1,1],[0,2,0]],"passive":true,"mode":"area"},{"key":"electroball","name":"Electro Ball","type":"electric","hash":"75b029a22da8ef2cd44048ed510f25aaf340480494039c91651737808efc589f","path":"spells/scripts/Electric/electro ball.lua","power":9,"category":"special","art":[198],"shots":[],"mask":[[1,1,1],[1,2,1],[1,1,1]],"passive":true,"mode":"area"},{"key":"leafstorm","name":"Leaf Storm","type":"grass","hash":"94c9081d37918a09f3a5f62bf6e7e62bded84f7a7a3c33b34b4c468f68fb2736","path":"spells/scripts/Grass/leaf storm.lua","power":17,"category":"special","art":[175],"shots":[6],"passive":false,"mode":"shoot"},{"key":"furyattack","name":"Fury Attack","type":"normal","hash":"ab1ef2c40f855f5e713dd5cea7a6ebd1ecc39d5578b1964ea6ffc544ec0698c5","path":"spells/scripts/Normal/fury attack.lua","power":3,"art":[120,121],"shots":[12],"passive":true,"mode":"multi"},{"key":"volttackle","name":"Volt Tackle","type":"electric","hash":"ce67c60b99ba8a290a579a4ed1e6dc216b92a1ae0c09004ea938315a1a77d684","path":"spells/scripts/Electric/volt tackle.lua","power":12,"category":"physical","art":[114,125,153],"shots":[],"passive":true,"mode":"sequence","call":"doSlow"},{"key":"softboiled","name":"Softboiled","type":"normal","hash":"a79871a2e4406c3c020537d16d494bceb9a82b9033d6ee67eb36f228f32bf4f6","path":"spells/scripts/Normal/softboiled.lua","power":0,"art":[139],"shots":[],"passive":true,"mode":"heal"}]){
    const installed=rows.filter(r=>r.normalized===v.key&&(v.mode!=='multi'||r.kind==='passive')),verified=installed.filter(r=>r.sharedEngine&&(v.mode==='heal'&&r.kind==='active'?[132]:v.art).every(id=>r.arenaMagic.includes(id))&&v.shots.every(id=>r.arenaProjectile.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:v.mode==='shoot'?r.sharedTimedPlan:v.mode==='sequence'?r.sharedSequencePlan:r.sharedImmediatePlan));
    if(installed.length)check(verified.length===installed.length,'Integrated batch '+v.key+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
    for(const r of verified){const pet=catalog[r.species],raw=profile(pet)[r.kind][r.slot],m=r.kind==='passive'?world.reviewedOwnedPassiveMove(raw,world.ownedSourcePassiveRule(pet,raw)):raw;if(v.category)check(BBTKBalance.moveDamageClass(m).effective===v.category,'Source class '+v.key+' '+r.species);}
    integratedBatchCoverage.push({name:v.key,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
   }
   const wallCoverage=rows.filter(r=>r.normalized==='mimicwall');
   check(wallCoverage.length>0&&wallCoverage.every(r=>r.kind==='passive'&&r.sharedEngine&&r.sharedPassivePlan),'Native Mimic Wall roster '+JSON.stringify(wallCoverage.map(r=>({species:r.species,engine:r.sharedEngine,passive:r.sharedPassivePlan}))));
   for(const id of [2128,2129]){
    const entry=D.nativeWorld.items[id];check(!!entry,'Native wall item '+id);
    for(let layer=0;layer<entry.sheets.length;layer++){const im=worldNativeSheet('items',String(id),entry,layer);await im.decode();check(im.naturalWidth>0,'Native wall sheet '+id);}
    const cell=worldNativeCell('items',String(id),entry,BBTKNativeWorld.rect(entry.meta,0,0,0,0));
    check(!!cell&&cell.getContext('2d').getImageData(0,0,cell.width,cell.height).data.some((v,i)=>i%4===3&&v>0),'Actual native wall artwork '+id);
   }

   const cloneCoverage=rows.filter(r=>['shredderteam','teamslice'].includes(r.normalized));
   check(cloneCoverage.length===4&&cloneCoverage.every(r=>r.sharedEngine&&(r.normalized==='shredderteam'?r.kind==='passive'&&r.sharedPassivePlan&&r.arenaMagic.includes(128):r.kind==='active'&&r.sharedImmediatePlan&&[128,22].every(id=>r.arenaMagic.includes(id))&&r.arenaProjectile.includes(18))),'Installed Normal/Shiny clone slots '+JSON.stringify(cloneCoverage.map(r=>({species:r.species,name:r.name,engine:r.sharedEngine,art:r.arenaMagic,shots:r.arenaProjectile}))));
   // Actual browser kernel + arena UI. Only the test fixture forces the
   // archived registered passive poll/chance. Use installed skill rows,
   // native clone sprites, magic and projectile sheets.
   const cloneSmoke=await(async()=>{
    const C=BBTKLANDirectCombat,pet=catalog.scyther,pp=profile(pet),slice=pp.active.find(m=>norm(m.move)==='teamslice'),shredder=pp.passive.find(m=>norm(m.move)==='shredderteam'),pin=world.ownedSourcePassiveRule(pet,shredder);
    check(slice&&pin?.variant==='nativeShredder','Real Scyther clone pair');
    const rival=catalog.rattata,attack=profile(rival).active.find(m=>C.reviewed(m)&&m.kind==='damage');check(attack,'Actual rival attack');
    const p=s=>s.key===pet.key?{active:[slice],passive:[shredder],reserve:[]}:s.key===rival.key?{active:[attack],passive:[],reserve:[]}:profile(s);
    const rules={schema:1,rules:{scyther:{shredderteam:{...pin,chance:100,innerChance:100,interval:2000}}}};
    const field={rows:Array(9).fill('.........'),host:{x:4,y:4},guest:{x:5,y:4}};
    const contract=BBTKLANBattle.createContract({rules:'a'.repeat(64),catalog,profile:p});
    const local=contract.project('Scyther',[{key:pet.key,level:100},{key:pet.key,level:100}]),remote=contract.project('Rattata',[{key:rival.key,level:100}]),room='c'.repeat(32),proposal=await contract.propose(room,local,remote),match=await contract.lock(room,local,remote,{host:proposal.digest,guest:proposal.digest});
    const engine=C.createSkillDuel({match,arena:field,catalog,profile:p,sourceOwnedPassives:rules,pokemonSizes:D.pokemonSizes});
    const describe=r=>r.team.map(m=>C.describeCombatKit(catalog[m.key],{profile:p,sourceOwnedPassives:rules,level:m.level}));
    const localKit=describe(local),remoteKit=describe(remote),container=document.createElement('section');document.body.append(container);
    await Promise.all([magicSheet(128).decode(),magicSheet(22).decode()]);
    const projectile=D.nativeWorld.projectiles[18];for(let i=0;i<projectile.sheets.length;i++)await worldNativeSheet('projectiles','18',projectile,i).decode();
    // Decode and use the actual installed normal PMD sprite, not a
    // synthetic silhouette or a placeholder image.
    const idle=pmdImage(pet.id,'Idle');await idle.decode();
    const panel=BBTKLANArenaUI.mount({container,arena:field,catalog,send:()=>false,sprite:s=>pokemonBodySprite(s)||'',sheet:(s,name)=>({meta:D.pkmsvvSprites?.[s.id]?.[name],image:pmdImage(s.id,name),variant:'normal'}),moveFor:(key,index)=>p(catalog[key]).active.find(m=>m.index===index),passiveMoveFor:(key,index)=>C.reviewedPassivePlan(catalog[key],p(catalog[key]).passive,rules).find(x=>x.move.index===index)?.move,fxSheet:id=>({meta:D.content.effects[id],image:magicSheet(id)}),projectileCell:(id,a,b)=>{const entry=D.nativeWorld.projectiles[id];if(!entry)return null;const [x,y]=BBTKProjectiles.pattern(a,b);return {meta:entry.meta,image:worldNativeCell('projectiles',String(id),entry,BBTKNativeWorld.rect(entry.meta,0,x,y))};}});
    const view=()=>({state:'locked',phase:'active',role:'host',closed:false,local,remote,localKit,remoteKit,frame:engine.snapshot(),terminal:null});
    const tick=()=>{const r=engine.advance();panel.update(view(),r);return r;},send=(role,type,args)=>{const f=engine.snapshot();check(engine.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args})==='queued','Clone smoke intent');};
    try{
     panel.update(view());const skill=container.querySelector('[data-skill="0"]'),board=container.querySelector('.lan-arena-board'),magic=container.querySelector('.lan-magic');
     check(skill.disabled&&skill.textContent.includes('Cần 2 bản sao'),'Team Slice UI blocked before clones');
     while(engine.snapshot().clockMs<2050)tick();
     check(board.dataset.cloneCount==='2'&&container.querySelectorAll('.lan-clone').length===2,'Two confirmed clone nodes');
     check([...container.querySelectorAll('.lan-clone')].every(n=>n.dataset.spriteVariant==='normal'&&n.querySelector('canvas').getContext('2d').getImageData(0,0,64,64).data.some((v,i)=>i%4===3&&v>0)),'Actual clone sprite pixels');
     check(magic.dataset.effect.split(',').includes('128'),'Original clone summon FX');
     while(engine.snapshot().clockMs<2500)tick();
     check(!skill.disabled,'Two living clones enable Team Slice');
     send('host','cast',{slot:0});const result=tick().find(r=>r.type==='cast');
     check(result?.accepted&&result.damage>0&&result.teamSlice,'Real Team Slice accepted');
     check(magic.dataset.effect.split(',').includes('22')&&magic.dataset.projectile.split(',').includes('18'),'Original Team Slice impact and shot');
     send('host','switch',{slot:1});tick();
     check(board.dataset.cloneCount==='0'&&!container.querySelector('.lan-clone'),'Switch removes clone nodes');
     return {actualCast:true,twoCloneGate:true,cloneNodes:true,magic:22,projectile:18,switchCleanup:true,physicalController:false};
    }finally{panel.destroy();container.remove();engine.close();}
   })();

   const metronomeCoverage=rows.filter(r=>r.normalized==='metronome');
   check(metronomeCoverage.length===8&&metronomeCoverage.every(r=>r.kind==='active'&&r.sharedEngine&&r.sharedImmediatePlan&&r.arenaMagic.includes(192)),'Installed eight Metronome slots');
   const metronomeSmoke=await(async()=>{
    const C=BBTKLANDirectCombat,owner=catalog.clefairy,rival=catalog.squirtle,skill=profile(owner).active.find(m=>norm(m.move)==='metronome'),matrices=BBTKContent.compileSourceVisuals(D.content).matrices;
    check(skill&&C.metronomeSpec(skill),'Actual Metronome source');
    const origin={x:5,y:5,z:0},magicIds=new Set([192]),projectileIds=new Set(),patterns=[];
    for(let branch=0;branch<14;branch++){
     const plan=BBTKSourceSpecial.metronomePlan(matrices,branch),schedule=C.metronomeSchedule(plan,origin,1,'a'.repeat(64),'host:0',skill.index,250);
     check(schedule&&schedule.duration<=3000,'Bounded source plan '+branch);
     patterns.push(schedule.pattern);
     for(const p of schedule.art){if(p.magic)magicIds.add(p.magic.id);if(p.shot)projectileIds.add(p.shot.id);}
     for(const p of BBTKBalance.sourceTimedPlan({_sourceSpec:plan},origin)){if(Number.isInteger(p.effect))magicIds.add(p.effect);if(Number.isInteger(p.impact))magicIds.add(p.impact);}
     for(const h of plan.hitStatuses??(plan.hitStatus?[plan.hitStatus]:[]))magicIds.add(h.effect);
     for(const id of plan.timed.extraEffects||[])if(Number.isInteger(id))magicIds.add(id);
    }
    for(const id of magicIds){check(D.content.effects[id]&&!world.isCaptureEffect(id),'Metronome native magic '+id);await magicSheet(id).decode();}
    for(const id of projectileIds){const entry=D.nativeWorld.projectiles[id];check(entry,'Metronome native projectile '+id);for(let i=0;i<entry.sheets.length;i++)await worldNativeSheet('projectiles',String(id),entry,i).decode();}
    const p=s=>s.key===owner.key?{active:[skill],passive:[],reserve:[]}:s.key===rival.key?{active:[profile(s).active[0]],passive:[],reserve:[]}:profile(s);
    const contract=BBTKLANBattle.createContract({rules:'a'.repeat(64),catalog,profile:p}),local=contract.project('Clefairy',[{key:owner.key,level:100}]),remote=contract.project('Squirtle',[{key:rival.key,level:100}]);
    let match;
    // Select a real contract digest that rolls the ice storm, not an
    // injected RNG result. Runtime and presentation independently replay it.
    for(let n=0;n<400&&!match;n++){const room=n.toString(16).padStart(32,'0'),proposal=await contract.propose(room,local,remote);
     if(C.metronomeSelection(skill,proposal.digest,'host:0',50,matrices)?.branch===2)match=await contract.lock(room,local,remote,{host:proposal.digest,guest:proposal.digest});
    }
    check(match,'Actual ice Metronome contract');
    const field={rows:Array(11).fill('.'.repeat(11)),host:{x:5,y:5},guest:{x:6,y:5}},rules={schema:1,rules:{}},engine=C.createSkillDuel({match,arena:field,catalog,profile:p,sourceOwnedPassives:rules,pokemonSizes:D.pokemonSizes,metronomeMatrices:matrices});
    const describe=r=>r.team.map(m=>C.describeCombatKit(catalog[m.key],{profile:p,sourceOwnedPassives:rules,level:m.level})),localKit=describe(local),remoteKit=describe(remote),container=document.createElement('section');document.body.append(container);
    const panel=BBTKLANArenaUI.mount({container,arena:field,catalog,send:()=>false,sprite:()=>'',sheet:()=>null,metronomeMatrices:matrices,moveFor:(key,index)=>p(catalog[key]).active.find(m=>m.index===index),fxSheet:id=>({meta:D.content.effects[id],image:magicSheet(id)}),projectileCell:(id,a,b)=>{const entry=D.nativeWorld.projectiles[id];if(!entry)return null;const [x,y]=BBTKProjectiles.pattern(a,b);return {meta:entry.meta,image:worldNativeCell('projectiles',String(id),entry,BBTKNativeWorld.rect(entry.meta,0,x,y))};}});
    const view=()=>({state:'locked',phase:'active',role:'host',closed:false,local,remote,localKit,remoteKit,frame:engine.snapshot(),terminal:null});
    try{
     panel.update(view());const f=engine.snapshot(),canvas=container.querySelector('.lan-magic');
     check(engine.submit('host',{type:'cast',slot:0,digest:f.digest,member:f.host.member,seq:1})==='queued','Real Metronome intent');
     let launch=false,hit=false,art=false,shot=false,pixels=false;
     for(let i=0;i<50;i++){
      const r=engine.advance();panel.update(view(),r);
      launch||=r.some(x=>x.metronomeLaunch?.branch===2);hit||=r.some(x=>x.element==='ice'&&x.damage>0);
      art||=canvas.dataset.effect.split(',').includes('170');shot||=canvas.dataset.projectile.split(',').includes('8');
      if(art)pixels||=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some((v,i)=>i%4===3&&v>0);
     }
     check(launch&&hit&&art&&shot&&pixels,'Actual ice branch native magic/projectile pixels '+JSON.stringify({launch,hit,art,shot,pixels}));
     return {slots:metronomeCoverage.length,branches:patterns.length,patterns,magic:magicIds.size,projectiles:projectileIds.size,actualIceBranch:true};
    }finally{panel.destroy();container.remove();engine.close();}
   })();
   const literalFinalCoverage=[];
    for(const [name,art,shots]of [['clamp',[173],[2]],['multislap',[120],[]],['crosspoison',[143],[]],['ironhead',[117],[]],['payday',[27],[31]],['superpower',[186],[]]]){
     const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&art.every(id=>r.arenaMagic.includes(id))&&shots.every(id=>r.arenaProjectile.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:r.sharedImmediatePlan));
     check(installed.length>0&&verified.length===installed.length,'Literal final aggregate '+name+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
     literalFinalCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
    }
   const compositeRainCoverage=[];
    for(const [name,art,shots]of [['drillrun',[186],[26]],['firetornado',[163,145,171],[2,30]],['skystorm',[158,171,172],[8,1]],['raindance',[166],[1]],['followme',[192],[]]]){
     const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&art.every(id=>r.arenaMagic.includes(id))&&shots.every(id=>r.arenaProjectile.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:name==='followme'?r.sharedImmediatePlan:r.sharedTimedPlan));
     check(installed.length>0&&verified.length===installed.length,'Composite/rain aggregate '+name+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
     compositeRainCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
    }
    const specialStateCoverage=[];
    for(const [name,art,mode]of [['charm',[149],'immediate'],['elementalhands',[152,163,169,125,113],'immediate'],['elementalpunch',[145,127,125,169,153,152,142],'immediate'],['sleeptalk',[132,152,154,122,149],'passive'],['sunnyday',[190,31],'immediate'],['triflames',[164,145],'passive'],['rocknroll',[166,148],'passive']]){
     const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&art.every(id=>r.arenaMagic.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:r.sharedImmediatePlan));
     check(installed.length>0&&verified.length===installed.length,'Special state aggregate '+name+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic}))));
     specialStateCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
    }
    const livePhaseCoverage=[];
    for(const [name,art]of [['nightslash',[115,95,96,97,98]],['magmastorm',[165,163,164,145]],['psyusion',[135,134,136,149]],['squishylicking',[181,141]],['crusherstomp',[154,185,141]]]){
     const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&r.sharedTimedPlan&&art.every(id=>r.arenaMagic.includes(id)));
     check(installed.length>0&&verified.length===installed.length,'Live phase aggregate '+name+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic}))));
     livePhaseCoverage.push({name,active:verified.length,pending:installed.length-verified.length});
    }
    const typedSnapshotCoverage=[];
    for(const [name,mode,art,shot]of [['triattack','sequence',[184],14],['watersport','timed',[173,174],1],['seedbomb','timed',[176],0]]){
     const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&art.every(id=>r.arenaMagic.includes(id))&&r.arenaProjectile.includes(shot)&&(r.kind==='passive'?r.sharedPassivePlan:mode==='sequence'?r.sharedSequencePlan:r.sharedTimedPlan));
     check(installed.length>0&&verified.length===installed.length,'Typed/snapshot aggregate '+name+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
     typedSnapshotCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
    }
    const supportAreaAggregateCoverage=[];
    for(const [name,art,pose,mode]of [['icywind',[169,142],null,'immediate'],['frostbreath',[29,142],null,'passive'],['round',[147,148],null,'immediate'],['supervines',[79,80,81,82,175],null,'immediate'],['healarea',[23],null,'immediate'],['protection',[180,25],null,'immediate'],['emergencycall',[24],null,'immediate'],['powergem',[115,172],null,'timed'],['acidarmor',[],997,'passive'],['substitute',[],1019,'passive']]){
     const installed=rows.filter(r=>r.normalized===name&&(name!=='frostbreath'||r.pveRoute==='source-passive')&&(mode!=='passive'||r.kind==='passive'));
     const verified=installed.filter(r=>r.sharedEngine&&art.every(id=>r.arenaMagic.includes(id))&&(pose===null||r.poseIds.includes(pose))&&(r.kind==='passive'?r.sharedPassivePlan:mode==='timed'?r.sharedTimedPlan:r.sharedImmediatePlan));
     if(installed.length)check(verified.length===installed.length,'Support/area aggregate '+name+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,pose:r.poseIds}))));
     supportAreaAggregateCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
    }
    check(ownerFrostRows.every(r=>r.sharedPassivePlan&&[29,142].every(id=>r.arenaMagic.includes(id))),'Owner Frost Breath effect plan');
    const areaAttackBatchCoverage=[];
    for(const [name,mode,art,shots]of [
     ['thrash','shoot',[186],[36]],['multikick','shoot',[151,153],[21]],['vitalthrow','shoot',[153],[27]],
     ['epicenter','shoot',[185],[]],['inferno','shoot',[159,145],[]],['greatlove','shoot',[150],[13]],
     ['eggrain','storm',[165],[9]],['shadowstorm','storm',[127],[14]],['silverwind','timed',[105,106,103,104],[]],
     ['sacredfire','immediate',[182,145],[2]],['boneslash','sequence',[155],[5]]]){
     const installed=rows.filter(r=>r.normalized===name),verified=installed.filter(r=>r.sharedEngine&&art.every(id=>r.arenaMagic.includes(id))&&shots.every(id=>r.arenaProjectile.includes(id))&&(r.kind==='passive'?r.sharedPassivePlan:mode==='sequence'?r.sharedSequencePlan:mode==='storm'?r.sharedStormPlan:mode==='immediate'?r.sharedImmediatePlan:r.sharedTimedPlan));
     if(installed.length)check(verified.length===installed.length,'Area/sequence aggregate '+name+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile,type:D.species.find(s=>s.key===r.species)?.moves.find(m=>norm(m.move)===r.normalized)?.type,source:r.sourcePlan}))));
     areaAttackBatchCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
    }
    const statefulBuffCoverage=[];
    for(const [name,fx] of [['focus',139],['miracleeye',138],['darkaccurate',126],['invisible',128],['irondefenses',180],['furiouslegs',24],['ultimatechampion',23],['magiccoat',126]]){
     const installed=rows.filter(r=>r.normalized===name);
     const verified=installed.filter(r=>r.sharedEngine&&r.arenaMagic.includes(fx)&&(r.kind==='passive'?r.sharedPassivePlan:r.sharedImmediatePlan));
     if(installed.length)check(verified.length===installed.length,'Stateful buff '+name+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic}))));
     statefulBuffCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
    }
    const sleepRecoveryReflectCoverage=[];
    for(const [name,art,shot,onlyPassive] of [['reflect',[137],null,true],['roost',[28],null,false],['wakeupslap',[121],null,false],['lovelykiss',[],13,false],['dreameater',[131],null,false],['nightmare',[131],null,false],['solarbeam',[189,175],null,true]]){
     const installed=rows.filter(r=>r.normalized===name&&(!onlyPassive||r.kind==='passive'));
     const verified=installed.filter(r=>r.sharedEngine&&art.every(id=>r.arenaMagic.includes(id))&&(shot===null||r.arenaProjectile.includes(shot))&&(r.kind==='passive'?r.sharedPassivePlan:r.sharedImmediatePlan));
     if(installed.length)check(verified.length===installed.length,'Sleep/recovery/reflect/solar '+name+' '+JSON.stringify(installed.filter(r=>!verified.includes(r)).map(r=>({species:r.species,kind:r.kind,engine:r.sharedEngine,magic:r.arenaMagic,shots:r.arenaProjectile}))));
     sleepRecoveryReflectCoverage.push({name,active:verified.filter(r=>r.kind==='active').length,passive:verified.filter(r=>r.kind==='passive').length,pending:installed.length-verified.length});
    }
    const seqNames=[...new Set(rows.filter(r=>r.sharedSequencePlan).map(r=>r.normalized))];
   check(seqNames.length>0&&seqNames.includes('thunderbolt')&&seqNames.includes('razorleaf'),'Reviewed fixed target sequence coverage');
   const seqSpecies=Object.values(catalog).find(s=>profile(s).active.some(m=>norm(m.move)==='thunderbolt'&&BBTKLANDirectCombat.extraEffect(m)?.kind==='sequence'));
   check(seqSpecies,'Real Thunderbolt species');
   const local2=contract.project('Sequence',[{key:seqSpecies.key,level:100}]),remote2=contract.project('Opponent',[{key:'rattata',level:100}]);
   const plan2=await contract.propose(room,local2,remote2),match2=await contract.lock(room,local2,remote2,{host:plan2.digest,guest:plan2.digest});
   const duel=BBTKLANDirectCombat.createSkillDuel({match:match2,arena:field,catalog,profile,sourceOwnedPassives:D.sourceOwnedPassives,pokemonSizes:D.pokemonSizes});
   const slot2=profile(seqSpecies).active.findIndex(m=>norm(m.move)==='thunderbolt'),move2=profile(seqSpecies).active[slot2],moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index);
   const fx=BBTKArenaSourceFX.createSequenceFX();let accepted=0,magicCount=0,shotCount=0;
   const first=duel.snapshot();check(duel.submit('host',{type:'cast',slot:slot2,digest:first.digest,member:first.host.member,seq:1})==='queued','Actual sequence intent');
   for(let i=0;i<12;i++){
    const events=duel.advance(),f=duel.snapshot(),visual=fx.update(f,events,moveFor);
    accepted+=events.filter(e=>e.role==='host'&&e.type==='impact'&&e.accepted).length;
    magicCount+=visual.magic.filter(e=>e.id===125).length;shotCount+=visual.projectiles.filter(e=>e.id===33).length;
    for(const e of visual.magic)check(e.x===f.guest.x&&e.y===f.guest.y,'Confirmed live impact anchor');
    for(const e of visual.projectiles)if(e.delay===200)check(e.from.x===f.guest.x-10&&e.to.x===f.guest.x,'Original sky return geometry');
    check(!fx.update(f,events,moveFor).magic.length,'Duplicate confirmed tick suppressed');
   }
   check(accepted===2&&magicCount===2&&shotCount===4,'Actual two Thunderbolt impacts and two original sky legs per hit');
   duel.close();
   const delayedSpecs=[['psypulse',[100,300],[[100,2],[300,2]],[[100,136],[300,136]]],['psychiccut',[100,250,400],[[0,2]],[[100,124],[250,124],[400,124]]],['meteormash',[100],[[0,25]],[[0,27],[100,152]]]],delayedSmoke=[];
   for(const [name,times,shots,magic] of delayedSpecs){const owner=Object.values(catalog).find(s=>profile(s).active.some(m=>norm(m.move)===name&&BBTKLANDirectCombat.extraEffect(m)?.kind==='sequence'));check(owner,'Installed delayed sequence '+name+' '+JSON.stringify(Object.values(catalog).flatMap(s=>profile(s).active.filter(m=>norm(m.move)===name).map(m=>({owner:s.key,type:m.type,kind:m.kind,balance:m.balance,spec:BBTKBalance.sourceSpec(m)})))));const skillSlot=profile(owner).active.findIndex(m=>norm(m.move)===name),skill=profile(owner).active[skillSlot];if(name==='meteormash')check(skill.type==='normal'&&BBTKBalance.moveDamageClass(skill).effective==='physical','Preserve installed Normal Meteor Mash');const h=contract.project('Delayed',[{key:owner.key,level:100}]),g=contract.project('Target',[{key:'rattata',level:100}]),p=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:p.digest,guest:p.digest}),game=BBTKLANDirectCombat.createSkillDuel({match,arena:field,catalog,profile,pokemonSizes:D.pokemonSizes}),track=BBTKArenaSourceFX.createSequenceFX(),first=game.snapshot(),hitTimes=[],shotTimes=[],magicTimes=[];let damage=0;
    check(game.submit('host',{type:'cast',slot:skillSlot,digest:first.digest,member:first.host.member,seq:1})==='queued','Delayed cast '+name);
    for(let i=0;i<12;i++){const events=game.advance(),frame=game.snapshot(),art=track.update(frame,events,moveFor),t=frame.clockMs-50;for(const x of events.filter(e=>e.role==='host'&&e.type==='impact'&&e.accepted)){hitTimes.push(t);damage+=x.damage;}for(const x of art.projectiles)shotTimes.push([t,x.id]);for(const x of art.magic)magicTimes.push([t,x.id]);}
    check(JSON.stringify(hitTimes)===JSON.stringify(times)&&JSON.stringify(shotTimes)===JSON.stringify(shots)&&JSON.stringify(magicTimes)===JSON.stringify(magic),'Installed delayed timing and native FX '+name+': '+JSON.stringify({hitTimes,shotTimes,magicTimes}));check(Math.abs(damage-BBTKLANDirectCombat.directAmount(match.host.team[0],match.guest.team[0],catalog,skill))<.002,'One total damage budget '+name);game.close();delayedSmoke.push({name,owner:owner.key,hitTimes,shotTimes,magicTimes});}
   // Evaded first hit consumes the ordinal: Double Slap's second hit has
   // no explicit magic, and must not replay the first-hit sprite.
   const slap=Object.values(catalog).flatMap(s=>profile(s).active).find(m=>norm(m.move)==='doubleslap'&&BBTKLANDirectCombat.extraEffect(m)?.kind==='sequence');
   check(slap,'Actual Double Slap source');
   const model={digest:'fx-test',tick:1,clockMs:50,host:{member:'a',key:'a',x:1,y:1,hp:100},guest:{member:'b',key:'b',x:2,y:1,hp:100}},tracker=BBTKArenaSourceFX.createSequenceFX(),lookup=()=>slap;
   const ev={role:'host',type:'impact',moveIndex:slap.index,target:'b'};
   check(!tracker.update(model,[{...ev,type:'cast',accepted:true},{...ev,accepted:false}],lookup).magic.length,'Evaded impact does not draw');
   check(!tracker.update({...model,tick:5,clockMs:250},[{...ev,accepted:true}],lookup).magic.length,'Null second hit does not replay first sprite');
   const swapTracker=BBTKArenaSourceFX.createSequenceFX(),cast={role:'host',type:'cast',accepted:true,moveIndex:move2.index,target:'b'},impact={...cast,type:'impact'};
   swapTracker.update(model,[cast,impact],()=>move2);
   check(!swapTracker.update({...model,tick:7,clockMs:350,guest:{...model.guest,member:'c'}},[impact],()=>move2).magic.length,'No ghost impact after switch');

   // All source-reviewed arena buff passives now have an initial plan.
   const passiveRows=rows.filter(r=>r.baseKanto&&r.kind==='passive'&&r.sharedEngine);
   check(passiveRows.length>0&&passiveRows.every(r=>r.sharedPassivePlan),'All supported Kanto passive slots have source visuals');
   const areaNames=['poisonpowder','taunt'];
   const supportSmoke={passiveSlots:passiveRows.length,area:[],repeat:false};
   for(const skill of areaNames){
    const pet=Object.values(catalog).find(s=>profile(s).active.some(m=>norm(m.move)===skill&&BBTKLANDirectCombat.extraEffect(m)?.kind==='area-status'));
    check(pet,'Actual area status '+skill);
    const m=profile(pet).active.find(m=>norm(m.move)===skill),origin={x:4,y:4,z:0},victim={x:5,y:4,z:0},p=BBTKArenaSourceFX.plan(m,origin,victim),spec=BBTKBalance.sourceSpec(m);
    check(p?.kind==='area-status'&&p.magic.length>0,'Area source plan '+skill);
    if(skill==='taunt')check(p.magic.length===1&&p.magic[0].id===192&&p.magic[0].x===origin.x&&p.magic[0].y===origin.y,'Taunt source caster anchor');
    if(skill==='poisonpowder')check(p.magic.every(e=>e.id===26)&&p.magic.length===BBTKBalance.sourceAreaCells(m,origin,victim).length,'Poison Powder source cells');
    const helper=spec.hitStatuses[0],frame={digest:'status-test',tick:1,clockMs:50,host:{key:pet.key,member:'a',x:4,y:4,hp:100,slot:0,team:[{buffs:{},statuses:{}}]},guest:{key:'rattata',member:'b',x:5,y:4,hp:100,slot:0,team:[{buffs:{},statuses:{[helper.kind]:{until:50+helper.seconds*1000}}}]}};
    const event={role:'host',type:'cast',accepted:true,reason:'ok',target:'b',moveIndex:m.index},support=BBTKArenaSourceFX.createSupportFX();
    check(support.update(frame,[event],()=>m).magic.some(e=>e.id===helper.effect&&e.x===5),'Confirmed victim helper art');
    check(!support.update(frame,[event],()=>m).magic.length,'Replay is idempotent');
    support.reset();check(!support.update(frame,[{...event,reason:'status-immune'}],()=>m).magic.length,'No immune victim helper art');
    supportSmoke.area.push(skill);
   }
   // Use an actual catalog passive and engine-approved rule. Confirm the
   // display follows the real bank and replays at the original 1000ms cadence.
   const choice=passiveRows.find(r=>r.sharedRepeat);check(choice,'Real repeated passive source buff');
   const s=catalog[choice.species],passive=BBTKLANDirectCombat.reviewedPassivePlan(s,profile(s).passive,D.sourceOwnedPassives).find(p=>p.move.index===choice.index);
   check(passive,'Same reviewed passive resolver as the engine');
   const m=passive.move,spec=BBTKBalance.sourceSpec(m),buff=passive.effect,bank=Object.fromEntries(Object.entries(buff.values).map(([k,value])=>[k,{value,until:50+buff.ms}]));
   const host={key:s.key,member:'a',x:2,y:3,hp:100,slot:0,team:[{buffs:bank,statuses:{}}]},guest={key:'rattata',member:'b',x:4,y:3,hp:100,slot:0,team:[{buffs:{},statuses:{}}]};
   const frame={digest:'passive-test',tick:1,clockMs:50,host,guest},event={role:'host',type:'passive',accepted:true,reason:'ok',target:'a',moveIndex:m.index};
   const support=BBTKArenaSourceFX.createSupportFX(),passiveLookup=(key,index)=>key===s.key&&index===m.index?m:null;
   check(support.update(frame,[event],()=>null,passiveLookup).magic.some(e=>e.id===spec.caster),'Confirmed passive initial art');
   check(!support.update({...frame,tick:20,clockMs:1000},[],()=>null,passiveLookup).magic.length,'No early repeat');
   const moved={...host,x:3};check(support.update({...frame,tick:21,clockMs:1050,host:moved},[],()=>null,passiveLookup).magic.some(e=>e.id===spec.caster&&e.x===3),'Repeat follows current confirmed position');
   check(!support.update({...frame,tick:41,clockMs:2050,host:{...moved,member:'c'}},[],()=>null,passiveLookup).magic.length,'No repeat after member switch');
   support.reset();support.update(frame,[event],()=>null,passiveLookup);
   check(!support.update({...frame,tick:21,clockMs:1050,host:{...host,hp:0}},[],()=>null,passiveLookup).magic.length,'No repeat after KO');
   support.reset();support.update(frame,[event],()=>null,passiveLookup);
   check(!support.update({...frame,tick:Math.ceil((50+buff.ms)/50),clockMs:50+buff.ms},[],()=>null,passiveLookup).magic.length,'No repeat at expiry');
   supportSmoke.repeat=true;supportSmoke.passive=choice.name;

   const beamSmoke=[],offensivePassiveSmoke={};
   {
    const beamNames=['hyperbeam','watergun','flamethrower','chargebeam'];
    for(const name of beamNames){
     const owner=Object.values(catalog).find(s=>profile(s).active.some(m=>norm(m.move)===name&&BBTKLANDirectCombat.extraEffect(m)?.kind==='area-damage'));
     check(owner,'Installed active area damage '+name);
     const slot=profile(owner).active.findIndex(m=>norm(m.move)===name),m=profile(owner).active[slot],spec=BBTKBalance.sourceSpec(m);
     for(const [dx,dy] of positions){
      const origin={x:4,y:4,z:0},victim={x:4+dx,y:4+dy,z:0},p=BBTKArenaSourceFX.plan(m,origin,victim),[id,ox,oy]=spec.directions[BBTKBalance.facingFor(origin,victim)];
      check(p?.kind==='area-damage'&&p.magic.some(e=>e.id===id&&e.x===origin.x+ox&&e.y===origin.y+oy),'Source beam anchor '+name);
      if(Number.isInteger(spec.area.impact))check(p.magic.filter(e=>e.id===spec.area.impact&&e.x===victim.x&&e.y===victim.y).length===1,'One creature impact '+name);
     }
     const h=contract.project('Beam',[{key:owner.key,level:100}]),g=contract.project('Opponent',[{key:'rattata',level:100}]),p=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:p.digest,guest:p.digest});
     const fire=grid=>{const e=BBTKLANDirectCombat.createSkillDuel({match,arena:grid,catalog,profile,pokemonSizes}),f=e.snapshot();check(e.submit('host',{type:'cast',slot,digest:f.digest,member:f.host.member,seq:1})==='queued','Beam intent');const events=e.advance(),after=e.snapshot();e.close();return {r:events.find(r=>r.role==='host'&&r.type==='cast'),after};};
     const near={rows:Array(7).fill('.......'),host:{x:2,y:3},guest:{x:3,y:3}},result=fire(near);
     check(result.r.accepted&&result.r.damage>0&&result.after.guest.hp<100,'Actual source beam damage '+name);
     if(name==='flamethrower')check(result.after.guest.team[0].statuses.burn?.until===10050,'Source burn duration');
     if(name==='chargebeam')check(result.after.guest.team[0].statuses.slow?.until===5050,'Source slow duration');
     const wall={...near,rows:['.......','.......','.......','...#...','.......','.......','.......'],guest:{x:4,y:3}};
     const blocked=fire(wall);check(!blocked.r.accepted&&blocked.after.guest.hp===100&&['line-of-sight','out-of-range'].includes(blocked.r.reason),'Wall or range guard '+name);
     const diagonal=fire({...near,guest:{x:3,y:4}});
     if(name!=='flamethrower')check(!diagonal.r.accepted&&diagonal.after.guest.hp===100,'Narrow beam must not hit off-axis '+name);
     beamSmoke.push({name,owner:owner.key,damage:result.r.damage});
    }
    const directRows=passiveRows.filter(r=>r.ownedPassive?.dispatch==='direct');check(directRows.length>0,'Installed direct passive coverage');
    const candidate=directRows.find(r=>r.normalized==='tackle'||r.normalized==='quickattack'||r.normalized==='thundershock')??directRows[0],pet=catalog[candidate.species];
    const entry=BBTKLANDirectCombat.reviewedPassivePlan(pet,profile(pet).passive,D.sourceOwnedPassives).find(p=>p.move.index===candidate.index);
    check(entry&&['damage','area-damage'].includes(entry.effect.kind),'Reviewed direct passive adapter');
    const dataKey=pet.dexBase||pet.key,only={schema:1,rules:{[dataKey]:{[candidate.normalized]:entry.rule}}};
    const h=contract.project('Passive',[{key:pet.key,level:100}]),g=contract.project('Opponent',[{key:'rattata',level:100}]);
    let match=null;const at=50+Math.ceil(entry.rule.interval/50)*50;
    for(let n=0;n<1024&&!match;n++){
     const room2=n.toString(16).padStart(32,'0'),p=await contract.propose(room2,h,g);
     if(BBTKLANDirectCombat.passiveRoll(p.digest,'host:0',entry.move.index,at,0)>entry.rule.chance||BBTKLANDirectCombat.passiveRoll(p.digest,'host:0',entry.move.index,at,1)>entry.rule.innerChance)continue;
     match=await contract.lock(room2,h,g,{host:p.digest,guest:p.digest});
    }
    check(match,'Deterministic room for exact registered passive gates');
    const arena={rows:Array(7).fill('.......'),host:{x:2,y:3},guest:{x:3,y:3}},params={match,arena,catalog,profile,pokemonSizes,sourceOwnedPassives:only};
    const e1=BBTKLANDirectCombat.createSkillDuel(params),e2=BBTKLANDirectCombat.createSkillDuel(params);let proc=null;
    while(e1.snapshot().clockMs<at){const a=e1.advance(),b=e2.advance();check(JSON.stringify(a)===JSON.stringify(b)&&JSON.stringify(e1.snapshot())===JSON.stringify(e2.snapshot()),'Deterministic passive replay');proc=a.find(r=>r.role==='host'&&r.type==='passive')??proc;}
    check(proc?.accepted&&proc.damage>0&&e1.snapshot().guest.hp<100&&proc.target===e1.snapshot().guest.member,'Real registered offensive passive hits opponent');
    check(e1.snapshot().host.team[0].recharge[entry.move.index]>at,'Passive consumes its own cooldown');
    Object.assign(offensivePassiveSmoke,{slots:directRows.length,pet:pet.key,skill:candidate.name,damage:proc.damage,replay:true});
    e1.close();e2.close();
   }

   const timedAreaSmoke=[];
   {
    // Exact production plan for every admitted source slot. The installed
    // source catalog, not the list of names, determines actual support.
    const choices=[...new Map(rows.filter(r=>r.baseKanto&&r.sharedTimedPlan).map(r=>[r.normalized,r])).values()];
    for(const row of choices){
     const owner=catalog[row.species],m=profile(owner).active[row.slot],spec=BBTKBalance.sourceSpec(m),a={x:2,y:4,z:0},b={x:4,y:4,z:0};
     const expected=BBTKBalance.sourceTimedPlan(m,a,b),p=BBTKLANDirectCombat.fixedAreaPlan(m,a,b);
     check(JSON.stringify(p)===JSON.stringify(expected),'Exact installed source sweep '+row.name);
     // Shoot-area has its own randomized acquisition/FX regression below;
     // do not impose the single-impact invariant of fixed sweeps on it.
     if(BBTKLANDirectCombat.shootSpec(m)||BBTKLANDirectCombat.sandAttackSpec(m)||BBTKLANDirectCombat.compositeSpec(m)||BBTKLANDirectCombat.rainDanceSpec(m))continue; // multi-layer and live rain have dedicated replay/FX checks
     const h=contract.project('Wave',[{key:owner.key,level:100}]),g=contract.project('Opponent',[{key:'rattata',level:100}]),proposal=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:proposal.digest,guest:proposal.digest});
     const grid={rows:Array(12).fill('.'.repeat(12)),host:{x:2,y:4},guest:{x:4,y:4}};
     const geometry=BBTKBalance.reviewedLineGeometry(m,owner,match.host.team[0],pokemonSizes);
     const factory=(arena=grid)=>BBTKLANDirectCombat.createSkillDuel({match,arena,catalog,profile,pokemonSizes});
     const submit=(duel,role,type,args)=>{const f=duel.snapshot();check(duel.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args})==='queued','Sweep intent');};
     // Respect actual source range; test from one tile when a species is
     // explicitly limited to melee range.
     const liveBlade=BBTKLANDirectCombat.furyCutterSpec(m),live=BBTKLANDirectCombat.livePhaseSpec(m),snapshot=BBTKLANDirectCombat.snapshotAreaSpec(m),crusher=BBTKLANDirectCombat.crusherStompSpec(m);
     if(world.combatMoveRange(m)<2||BBTKLANDirectCombat.twisterSpec(m)||BBTKLANDirectCombat.fireAreaSpec(m)||['wingattack','xscissor','darkwheel'].includes(row.normalized)||liveBlade||live||crusher)grid.guest={x:3,y:4};
     const duel=factory();submit(duel,'host','cast',{slot:row.slot});
     const phases=[],hitAt=[],snapshotMagic=[],snapshotShots=[],tracker=snapshot?BBTKArenaSourceFX.createStormFX(grid.rows):null;
     const collect=events=>{
      const f=duel.snapshot();
      for(const r of events.filter(q=>q.type==='area-phase'&&q.role==='host')){
       check(!r.magic||r.magic.length<=40,'Bounded phase artwork '+row.name);
       phases.push(r);if(r.damage>0)hitAt.push(f.clockMs);
      }
      if(tracker){
       const fx=tracker.update(f,events,(key,index)=>profile(catalog[key]).active.find(q=>q.index===index));
       snapshotMagic.push(...fx.magic);snapshotShots.push(...fx.projectiles);
      }
     };
     let events=duel.advance(),cast=events.find(r=>r.type==='cast');check(cast?.accepted,'Accepted installed sweep '+row.name+' '+JSON.stringify({owner:row.species,guest:grid.guest,reason:cast?.reason}));
     collect(events);
     for(let n=0;n<(live?44:32)&&duel.snapshot().host.timeline;n++)collect(duel.advance());
     check(!duel.snapshot().host.timeline,'Sweep expires '+row.name);
     const hits=phases.filter(r=>r.damage>0);
     // Fury Cutter is not a fixed one-hit sweep: the archived two live
     // strikes share one budget. Adjacent targets must receive both.
     if(liveBlade){
      const full=BBTKLANDirectCombat.directAmount(match.host.team[0],match.guest.team[0],catalog,m),shares=BBTKBalance.splitDamageBudget(Math.round(full*1000),[1,1]).map(x=>x/1000);
      check(hits.length===2&&JSON.stringify(hits.map(r=>r.damage))===JSON.stringify(shares)&&duel.snapshot().guest.hp<100,'Two bounded live strikes '+row.name+' '+JSON.stringify({hits,shares}));
      check(phases.length===2&&phases.every(r=>r.magic.some(e=>e.id===92)),'Two native east-facing Fury Cutter flashes');
     }else if(live?.repeat){
      const budget=BBTKLANDirectCombat.directAmount(match.host.team[0],match.guest.team[0],catalog,m),shares=BBTKBalance.splitDamageBudget(Math.round(budget*1000),live.phases.map(p=>p.weight));
      check(hits.length>0&&hits.length<=live.phases.length&&hits.every((r,i)=>{const j=live.phases.findIndex(p=>50+p.delay===hitAt[i]);return j>=0&&r.damage===shares[j]/1000;})&&hits.reduce((n,r)=>n+r.damage,0)<=budget+.001,'Exact live weighted phase shares '+row.name+' '+JSON.stringify({hitAt,shares,hits:hits.map(r=>r.damage)}));
     }else check(hits.length===1&&duel.snapshot().guest.hp<100,'One hit per target '+row.name);
     if(snapshot){
      const budget=BBTKLANDirectCombat.directAmount(match.host.team[0],match.guest.team[0],catalog,m);
      check(JSON.stringify(hitAt)===JSON.stringify([50+snapshot.delay])&&hits.length===1,'Exact delayed snapshot impact '+row.name);
      check(snapshot.mode==='seed'?[Math.round(budget*500)/1000,budget].includes(hits[0].damage):hits[0].damage===budget,'Snapshot damage budget '+row.name);
      check(snapshotMagic.length>0&&snapshotMagic.every(e=>e.id===snapshot.art),'Real tracked snapshot art '+row.name);
      check(snapshotShots.length>0&&snapshotShots.every(e=>e.id===snapshot.projectile&&!!D.nativeWorld.projectiles[e.id]),'Real tracked native projectile '+row.name);
     }
     const magic=[...BBTKArenaSourceFX.confirmedAreaFX(phases).magic,...snapshotMagic];
     check(magic.length>0&&magic.every(e=>!!D.content.effects[e.id]&&!world.isCaptureEffect(e.id)),'Source-only phase art '+row.name);
     if(geometry){const area=spec.timed.areaEffect,flash=spec.timed.flash,flashIds=Array.isArray(flash)?flash:[flash];check(magic.filter(x=>x.id===area).length===geometry.width*geometry.length&&magic.filter(x=>flashIds.includes(x.id)).length===geometry.length*(flash===null?0:geometry.tier==='twin'?2:spec.timed.flashEach?geometry.width:1),'Exact installed individual width '+row.name);}
     timedAreaSmoke.push({name:row.name,owner:row.species,phases:phases.length,damage:phases.reduce((a,r)=>a+r.damage,0),magic:magic.length,...(geometry?{width:geometry.width,cells:geometry.width*geometry.length,tier:geometry.tier}:{})});
     duel.close();
    }
    check(choices.length>0,'At least one installed fixed sweep');
   }

   const solarSmoke={};
   {
    const row=rows.find(r=>r.baseKanto&&r.sharedChargedPlan);
    check(row&&row.normalized==='solarbeam','Installed Solar Beam');
    const owner=catalog[row.species],m=profile(owner).active[row.slot],grid={rows:Array(12).fill('.'.repeat(12)),host:{x:4,y:4},guest:{x:5,y:4}};
    const h=contract.project('Solar',[{key:owner.key,level:100},{key:owner.key,level:100}]),g=contract.project('Opponent',[{key:'rattata',level:100},{key:'rattata',level:100}]),p=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:p.digest,guest:p.digest});
    const make=()=>BBTKLANDirectCombat.createSkillDuel({match,arena:grid,catalog,profile,pokemonSizes});
    const send=(e,role,type,args)=>{const f=e.snapshot();check(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args})==='queued','Solar intent '+type);};
    const launch=e=>{send(e,'host','cast',{slot:row.slot});const r=e.advance();check(r.some(x=>x.type==='cast'&&x.accepted),'Solar charge accepted');check(r.some(x=>x.type==='area-phase'&&x.magic.length===1&&x.magic[0].id===189&&x.damage===0),'Charge art only');check(e.snapshot().guest.hp===100&&e.snapshot().host.timeline.at===1050,'No instant damage');};
    const finish=e=>{let release=[];while(e.snapshot().clockMs<1050){const r=e.advance();if(e.snapshot().clockMs<1050)check(e.snapshot().guest.hp===100,'No early solar impact');else release=r.filter(x=>x.type==='area-phase');}return release;};
    const steady=make();launch(steady);const release=finish(steady);
    check(release.length===1&&release[0].damage>0&&release[0].magic.some(x=>x.id===175),'One release and impact at 1000ms');
    check(!steady.snapshot().host.timeline,'Solar phase ends');
    const turning=make();launch(turning);send(turning,'host','move',{dx:0,dy:-1});check(turning.advance().some(x=>x.type==='move'&&x.accepted),'Live caster move');const turned=finish(turning);
    check(turned.length===1&&turned[0].damage===0&&turned[0].magic.some(x=>x.id===55),'Releases north from live caster position, no retarget');
    const switched=make();launch(switched);send(switched,'guest','switch',{slot:1});check(switched.advance().some(x=>x.type==='switch'&&x.accepted),'Guest switch');check(!finish(switched).length&&switched.snapshot().guest.hp===100,'No hit or art on replacement target');
    const swapped=make();launch(swapped);send(swapped,'host','switch',{slot:1});check(swapped.advance().some(x=>x.type==='switch'&&x.accepted),'Caster switch');check(!finish(swapped).length,'No ghost release after caster switch');
    for(const e of [steady,turning,switched,swapped])e.close();
    Object.assign(solarSmoke,{owner:owner.key,chargeMs:1000,damage:release[0].damage,liveFacing:true,liveOrigin:true,noEarlyHit:true,switchCancellation:true});
   }

   const quakeSmoke={};
   {
    const row=rows.find(r=>r.baseKanto&&r.sharedRecurrentPlan&&r.normalized==='earthquake');
    check(row&&row.normalized==='earthquake','Actual Earthquake source slot');
    const owner=catalog[row.species],move=profile(owner).active[row.slot],api=BBTKLANDirectCombat,center={x:5,y:5,z:0};
    check(api.quakeCells(move,center,owner.name).length===20,'Normal source mask');
    check(api.quakeCells(move,center,'Big Onix').length===36,'Big Onix source mask');
    const h=contract.project('Quake',[{key:owner.key,level:100},{key:owner.key,level:100}]),g=contract.project('Victim',[{key:'snorlax',level:100},{key:'snorlax',level:100}]),p=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:p.digest,guest:p.digest});
    const grid={rows:Array(13).fill('.'.repeat(13)),host:{x:5,y:5},guest:{x:6,y:5}},B=BBTKBalance,geometry=B.quakeGeometry(move,owner,match.host.team[0],pokemonSizes),expected=B.quakeAreaCells(move,center,geometry.tier);
    check(pokemonSizes.skillGeometryVersion===1&&[12,20,28,36].includes(expected.length),'Installed geometry pilot');
    // Actual source World uses the same individual mask for pursuit and the
    // frozen launch phases. Use a detached facade, never alter player save.
    const W=BBTKCore.World.prototype,facade=Object.create(W);
    Object.assign(facade,{data:{pokemonSizes},catalog,team:[match.host.team[0]],active:0,pet:center,form:()=>owner,sourceTraitValue:()=>0,dittoCombatStat:(k,v)=>v});
    check(facade.sourceQuakeGeometry(move,center).tier===geometry.tier,'PvE and LAN geometry parity');
    const baseCells=B.quakeAreaCells(move,center,'standard'),outside={x:8,y:5,z:0};
    check(facade.sourceCastPosition(move,center,outside)===expected.some(c=>c.x===outside.x&&c.y===outside.y),'PvE acquisition uses actual mask');
    const make=()=>api.createSkillDuel({match,arena:grid,catalog,profile,pokemonSizes});
    const send=(e,role,type,args)=>{const f=e.snapshot();check(e.submit(role,{digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args})==='queued','Quake intent');};
    const a=make(),b=make();for(const e of [a,b])send(e,'host','cast',{slot:row.slot});
    const first=a.advance(),firstB=b.advance();check(JSON.stringify(first)===JSON.stringify(firstB),'Recurrent first tick replay');
    const count=api.quakeCount(match.digest,'host:0',move.index,50),phase=first.find(r=>r.type==='area-phase');
    check(count>=17&&count<=19&&phase&&phase.damage>0&&phase.magic.filter(e=>e.id===154).length===expected.length,'Confirmed first quake pulse');
    check(a.snapshot().guest.team[0].statuses.slow?.until===3050&&phase.magic.some(e=>e.id===141),'Confirmed source stun, three seconds');
    const phases=[phase],times=[a.snapshot().clockMs];
    while(a.snapshot().host.timeline&&!a.snapshot().outcome){
     const x=a.advance(),y=b.advance();
     check(JSON.stringify(x)===JSON.stringify(y)&&JSON.stringify(a.snapshot())===JSON.stringify(b.snapshot()),'Deterministic quake replay');
     for(const r of x)if(r.type==='area-phase'){phases.push(r);times.push(a.snapshot().clockMs);}
    }
    const amount=api.directAmount(match.host.team[0],match.guest.team[0],catalog,move);
    check(phases.length===count&&times.every((v,i)=>v===50+i*500)&&Math.round(phases.reduce((n,r)=>n+r.damage,0)*1000)===Math.round(amount*1000),'Exact quake count cadence and one damage budget');
    check(phases.slice(1).every(r=>!r.magic.some(e=>e.id===141)),'No repeated slow refresh after first valid hit');
    const moving=make();send(moving,'host','cast',{slot:row.slot});moving.advance();send(moving,'host','move',{dx:-1,dy:0});check(moving.advance().some(r=>r.type==='move'&&r.accepted),'Quake follows caster');
    let next=[];while(moving.snapshot().clockMs<550)next=moving.advance();
    const wave=next.find(r=>r.type==='area-phase'),moved=B.quakeAreaCells(move,{x:4,y:5,z:0},geometry.tier),coords=xs=>xs.map(p=>p.x+','+p.y).sort().join(';');
    check(wave&&coords(wave.magic.filter(e=>e.id===154))===coords(moved),'Area origin moved, frozen mask');
    send(moving,'guest','switch',{slot:1});check(moving.advance().some(r=>r.type==='switch'&&r.accepted),'Guest swap');
    check(!moving.snapshot().host.timeline&&moving.snapshot().guest.hp===100,'No recurrent damage on replacement target');
    for(const e of [a,b,moving])e.close();
    Object.assign(quakeSmoke,{owner:owner.key,count,interval:500,damage:amount,geometryTier:geometry.tier,geometryCells:expected.length,geometryScale:geometry.scale,pveLanGeometry:true,liveOrigin:true,sourceSlow:true,replay:true,swapCancellation:true});
   }
   check(JSON.stringify(world.save())===before,'Read-only audit and isolated duel');
   return {scope:'All installed pets and forms; base Kanto counts separate; source runtime metadata, real passive routes, referenced sheet decode and one accepted arena render smoke; not exhaustive visual cast parity',counts,allCounts,assets,perPet,basePending:rows.filter(r=>r.baseKanto&&r.pveRoute==='passive-disabled').map(r=>({species:r.species,skill:r.name,index:r.index})),priority:uniqueRows.filter(r=>r.flags.some(f=>!['shared-engine-unsupported','shared-fx-adapter-pending'].includes(f))).slice(0,25),unique:uniqueRows,rows,quakeSmoke,solarSmoke,timedAreaSmoke,beamSmoke,offensivePassiveSmoke,supportSmoke,sequenceSmoke:{names:seqNames,accepted,magicCount,shotCount,delayedSmoke,controlCoverage,confusionCoverage,statusPassiveCoverage,strafeCoverage:strafeRows.length,healingCoverage,seedStompCoverage,flyingCoverage,bodySlamCoverage,lookBladeCoverage,stoneBurstFocusCoverage,manualSlowCoverage,pumpWindIceFangCoverage,airCrunchDizzyVoiceCoverage,fangShadeDrainBashCoverage,sequencePassiveCoverage,projectileSequenceCoverage,shootLinePassiveCoverage,triangleStatusCrossCoverage,ringFocusStormGasCoverage,fireTakeToxicGasCoverage,nativeAreaPassiveCoverage,lickChopSpikesCoverage,wavePunchSlashCoverage,pluckRoarSludgeSparkCoverage,smokeSlamThunderBeamCoverage,integratedBatchCoverage,sleepRecoveryReflectCoverage,statefulBuffCoverage,areaAttackBatchCoverage,supportAreaAggregateCoverage,typedSnapshotCoverage,livePhaseCoverage,specialStateCoverage,compositeRainCoverage,literalFinalCoverage,wallCoverage:wallCoverage.length,cloneCoverage:cloneCoverage.length,cloneSmoke,metronomeSmoke,evade:true,switchIsolation:true},renderSmoke:{actualCast:true,magic:125,projectile:33,nonemptyPixels:true,expiry:true,saveIsolation:true}};
  },evidence);
  a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/kanto-combat-fx-audit.json',JSON.stringify(report,null,2)+'\n');
  const {rows,perPet,assets}=report;
  const rank=r=>r.flags.some(f=>['referenced-asset-missing','asset-decode-or-empty-review'].includes(f))?0:r.pveRoute==='fallback-unreviewed'?1:r.pveRoute==='passive-disabled'?2:!r.sharedEngine?3:!r.sharedImmediatePlan&&!r.sharedSequencePlan&&!r.sharedPassivePlan&&!r.sharedTimedPlan&&!r.sharedChargedPlan&&!r.sharedRecurrentPlan&&!r.sharedStormPlan?4:5;
  const label=['P0 asset review','P1 PvE unreviewed route','P2 PvE passive trigger','P3 shared engine','P4 shared FX adapter','P5 per-cast visual verification'];
  const sorted=rows.map(r=>({...r,priority:rank(r)})).sort((a,b)=>a.priority-b.priority||a.dex-b.dex||a.species.localeCompare(b.species)||a.kind.localeCompare(b.kind)||a.slot-b.slot);
  const csv=(head,data)=>head.join(',')+'\n'+data.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
  fs.writeFileSync('test-results/combat-fx-backlog.csv',csv(['priority','pokemon','dex','base','kind','slot','skill','pve_route','magic_ids','projectiles','poses','shared_engine','shared_immediate_fx','shared_sequence_fx','shared_timed_fx','shared_charged_fx','shared_recurrent_fx','shared_storm_fx','shared_passive_fx','shared_repeat_fx','flags'],sorted.map(r=>[label[r.priority],r.species,r.dex,r.base,r.kind,r.slot+1,r.name,r.pveRoute,r.magic.join(';'),r.projectiles.join(';'),r.poseIds.join(';'),r.sharedEngine,r.sharedImmediatePlan,r.sharedSequencePlan,r.sharedTimedPlan,r.sharedChargedPlan,r.sharedRecurrentPlan,r.sharedStormPlan,r.sharedPassivePlan,r.sharedRepeat,r.flags.join(';')])));
  fs.writeFileSync('test-results/combat-fx-by-pet.csv',csv(['pokemon','dex','base','active','passive','active_with_art_refs','pve_fallback','pending_passive','pvp_active','pvp_immediate_fx','pvp_sequence_fx','pvp_timed_fx','pvp_charged_fx','pvp_recurrent_fx','pvp_storm_fx','pvp_passive_fx','pvp_repeat_fx','asset_review'],perPet.map(p=>[p.species,p.dex,p.base,p.active,p.passive,p.activeWithArt,p.activeFallback.join(';'),p.pendingPassive.join(';'),p.sharedActive,p.sharedImmediatePlan,p.sharedSequencePlan,p.sharedTimedPlan,p.sharedChargedPlan,p.sharedRecurrentPlan,p.sharedStormPlan,p.sharedPassivePlan,p.sharedRepeat,p.assetReview.join(';')])));
  const grouped=new Map();for(const r of sorted){const k=r.normalized+'|'+r.priority,g=grouped.get(k)??{name:r.name,priority:r.priority,slots:0,pets:new Set()};g.slots++;g.pets.add(r.species);grouped.set(k,g);}
  const groups=[...grouped.values()].sort((a,b)=>a.priority-b.priority||b.slots-a.slots||a.name.localeCompare(b.name));
  const md=['# BBTK combat FX backlog','Scope: every installed catalog key, including Shiny and regional/extra forms. Base Kanto counts are separate.','P0-P4 need investigation or implementation. P5 is visual verification, not a confirmed defect. One original art reference does not prove a complete animation.','| Priority | Skill | Slots | Pets |','|---|---|---:|---|',...groups.map(g=>'| '+label[g.priority]+' | '+g.name.replaceAll('|','/')+' | '+g.slots+' | '+[...g.pets].sort().join(', ')+' |'),'','See combat-fx-by-pet.csv and combat-fx-backlog.csv for every slot.'];
  fs.writeFileSync('test-results/combat-fx-backlog.md',md.join('\n')+'\n');
  const art={sheets:assets.length,passed:assets.filter(a=>a.ok).length,review:assets.filter(a=>!a.ok)};
  console.log('ALL_PET_FX_BACKLOG '+JSON.stringify({base:report.counts,all:report.allCounts,art,registeredPve:{eligible:report.allCounts.passive-report.rows.filter(r=>r.pveRoute==='passive-disabled').length,enabled:report.allCounts.pvePassiveEnabled,excluded:report.rows.filter(r=>r.pveRoute==='passive-disabled').map(r=>({species:r.species,name:r.name,index:r.index,reason:'no original registered trigger'}))},basePending:report.basePending,zeroActiveArt:perPet.filter(p=>p.activeWithArt===0).map(p=>p.species),zeroSharedActive:perPet.filter(p=>p.baseKanto&&p.sharedActive===0).map(p=>p.species),zeroSharedActiveMoves:perPet.filter(p=>p.baseKanto&&p.sharedActive===0).map(p=>({species:p.species,moves:report.rows.filter(r=>r.species===p.species&&r.kind==='active').map(r=>({name:r.name,sourcePlan:r.sourcePlan,magic:r.magic,projectiles:r.projectiles}))})),priorityCounts:label.map((name,i)=>({name,slots:sorted.filter(r=>r.priority===i).length})),quakeSmoke:report.quakeSmoke,solarSmoke:report.solarSmoke,timedAreaSmoke:report.timedAreaSmoke,beamSmoke:report.beamSmoke,offensivePassiveSmoke:report.offensivePassiveSmoke,supportSmoke:report.supportSmoke,sequenceSmoke:report.sequenceSmoke,renderSmoke:report.renderSmoke}));
  const unsupported=new Map();for(const r of rows.filter(r=>!r.sharedEngine)){const key=r.normalized,g=unsupported.get(key)??{name:r.name,active:0,passive:0};g[r.kind]++;unsupported.set(key,g);}
  console.log('SHARED_SKILL_BACKLOG_RANK '+JSON.stringify([...unsupported.values()].sort((a,b)=>b.active+b.passive-a.active-a.passive||b.active-a.active||a.name.localeCompare(b.name)).slice(0,50)));
  console.log('ALL_PET_FX_PRIORITY '+JSON.stringify(groups.filter(g=>g.priority<=2).map(g=>({name:g.name,priority:label[g.priority],slots:g.slots,pets:[...g.pets].sort()}))));
  console.log('KANTO_COMBAT_FX_AUDIT '+JSON.stringify({scope:report.scope,counts:report.counts,quakeSmoke:report.quakeSmoke,solarSmoke:report.solarSmoke,timedAreaSmoke:report.timedAreaSmoke,beamSmoke:report.beamSmoke,offensivePassiveSmoke:report.offensivePassiveSmoke,supportSmoke:report.supportSmoke,sequenceSmoke:report.sequenceSmoke,renderSmoke:report.renderSmoke}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
