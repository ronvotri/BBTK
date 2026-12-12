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
   const check=(ok,n)=>{if(!ok)throw Error(n);},norm=s=>{const n=BBTKCombat.norm(s);return n==='sleeppower'?'sleeppowder':n;},catalog=world.catalog,profile=BBTKCombat.profile;
   const species=Object.values(catalog).filter(s=>Number.isInteger(s.id)&&s.id>=1&&s.id<=151&&(!s.dexBase||s.dexBase===s.key)&&!s.shiny&&!/^shiny[ _-]/i.test(s.key));
   check(new Set(species.map(s=>s.id)).size===151&&species.length===151,'All canonical Kanto species');
   const rows=[],unique=new Map(),positions=[[0,-1],[1,0],[0,1],[-1,0]];
   function inspect(s,slot,m,kind,k){
    const reviewed=kind==='passive'&&m.originalRule?world.reviewedOwnedMove(m):m,spec=BBTKBalance.sourceSpec(reviewed),name=norm(m.move),src=evidence[name]??null,ids=world.moveEffectIds(reviewed);
    const projectileIds=[...new Set([spec?.projectile,...(spec?.projectiles??[]).map(p=>p.id)].filter(Number.isInteger))];
    const expectedIds=new Set();
    for(const v of [spec?.target,spec?.variantTarget,spec?.caster,spec?.sweep,spec?.area?.effect,spec?.area?.impact,...(spec?.directions??[]).map(d=>d[0]),...(spec?.events??[]).map(e=>e.id),...(spec?.sequence??[]).map(e=>e.effect)])if(Number.isInteger(v))expectedIds.add(v);
    const missingMagic=[...expectedIds].filter(id=>!D.content.effects[id]),reservedMagic=[...expectedIds].filter(id=>world.isCaptureEffect(id));
    const missingProjectile=projectileIds.filter(id=>!D.nativeWorld.projectiles[id]);
    const plans=kind==='active'&&k.supported?positions.map(([dx,dy])=>BBTKArenaSourceFX.plan(m,{x:4,y:4,z:0},{x:4+dx,y:4+dy,z:0})).filter(Boolean):[];
    const arenaMagic=[...new Set(plans.flatMap(p=>p.magic.map(x=>x.id)))],arenaProjectile=[...new Set(plans.flatMap(p=>p.projectiles.map(x=>x.id)))];
    const flags=[];
    if(!src)flags.push('source-name-unmatched');
    if(!spec)flags.push('no-reviewed-pve-spec');
    if(missingMagic.length||missingProjectile.length)flags.push('referenced-asset-missing');
    if(reservedMagic.length)flags.push('reserved-magic-reference-review');
    if(src?.flags.projectile&&!spec?.projectileReviewed)flags.push('source-projectile-path-review');
    if(src?.flags.magic&&!ids.length)flags.push('source-magic-path-review');
    if(spec?.helpers?.length)flags.push('helper-review');
    if(!k.supported)flags.push('shared-engine-unsupported');
    else if(!plans.length)flags.push('shared-fx-adapter-pending');
    if(plans.length&&!arenaMagic.length&&!arenaProjectile.length)flags.push('shared-immediate-plan-empty');
    const row={species:s.key,dex:s.id,slot,kind,name:m.move,normalized:name,level:m.lvl,source:src,sourcePlan:spec?{timed:spec.timed?.pattern??null,sequence:spec.sequence?.length??0,area:!!spec.area,special:spec.special??null,helpers:spec.helpers??[],projectileReviewed:!!spec.projectileReviewed}:null,magic:ids,missingMagic,reservedMagic,projectiles:projectileIds,missingProjectile,sharedEngine:k.supported,sharedImmediatePlan:!!plans.length,arenaMagic,arenaProjectile,flags};
    rows.push(row);
    const u=unique.get(name)??{name:m.move,slots:0,active:0,passive:0,sharedEngineSlots:0,sharedImmediatePlanSlots:0,flags:new Set(),species:new Set()};
    u.slots++;u[kind]++;u.sharedEngineSlots+=Number(k.supported);u.sharedImmediatePlanSlots+=Number(!!plans.length);row.flags.forEach(f=>u.flags.add(f));u.species.add(s.key);unique.set(name,u);
   }
   for(const s of species){const p=profile(s),kit=BBTKLANDirectCombat.describeCombatKit(s,{profile,sourceOwnedPassives:D.sourceOwnedPassives,level:255});for(const kind of ['active','passive'])p[kind].forEach((m,i)=>inspect(s,i,m,kind,kit[kind][i]));}
   const uniqueRows=[...unique.values()].map(r=>({...r,flags:[...r.flags].sort(),species:[...r.species].sort()})).sort((a,b)=>b.slots-a.slots||a.name.localeCompare(b.name));
   const counts={species:species.length,slots:rows.length,active:rows.filter(r=>r.kind==='active').length,passive:rows.filter(r=>r.kind==='passive').length,uniqueNames:uniqueRows.length,sourceMatchedSlots:rows.filter(r=>!!r.source).length,pveSpecSlots:rows.filter(r=>!!r.sourcePlan).length,sharedActive:rows.filter(r=>r.kind==='active'&&r.sharedEngine).length,sharedPassive:rows.filter(r=>r.kind==='passive'&&r.sharedEngine).length,sharedImmediatePlan:rows.filter(r=>r.sharedImmediatePlan).length,flags:{}};
   for(const row of rows)for(const flag of row.flags)counts.flags[flag]=(counts.flags[flag]??0)+1;
   check(counts.active===844&&counts.passive===377,'Kanto roster coverage regression');
   check(counts.sharedActive>132,'Vine Whip engine support');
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
   check(JSON.stringify(world.save())===before,'Read-only audit and isolated duel');
   return {scope:'151 installed base Kanto species; lexical Lua evidence, runtime metadata and immediate arena plan coverage; not visual parity or exhaustive casts',counts,priority:uniqueRows.filter(r=>r.flags.some(f=>!['shared-engine-unsupported','shared-fx-adapter-pending'].includes(f))).slice(0,25),unique:uniqueRows,rows,renderSmoke:{actualCast:true,magic:125,projectile:33,nonemptyPixels:true,expiry:true,saveIsolation:true}};
  },evidence);
  a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/kanto-combat-fx-audit.json',JSON.stringify(report,null,2)+'\n');console.log('KANTO_COMBAT_FX_AUDIT '+JSON.stringify({scope:report.scope,counts:report.counts,priority:report.priority.slice(0,12).map(r=>({name:r.name,slots:r.slots,flags:r.flags})),renderSmoke:report.renderSmoke}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
