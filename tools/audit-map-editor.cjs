/* Inspect the exact packed source map, without mutating it or asserting
 * runtime accessibility from raw walk flags. Report editor review candidates.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=json('assets/world-parts.json'),raw=zlib.gunzipSync(Buffer.from(manifest.parts.map(p=>read('assets/world-parts/'+p).toString('ascii')).join(''),'base64'));
assert.equal(sha(raw),manifest.sha256,'source pack checksum');
const pack=JSON.parse(raw),places=json('assets/map-places-036/places.json'),wanted=new Map(),key=p=>p.join(','),chunk=p=>[Math.floor(p[0]/32),Math.floor(p[1]/32),p[2]].join(',');
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger)&&p[0]>=0&&p[1]>=0&&p[2]>=0&&p[2]<16;
function requirePoint(p){assert(valid(p),'invalid source point '+JSON.stringify(p));const k=chunk(p),cell=(p[1]%32)*32+p[0]%32;if(!wanted.has(k))wanted.set(k,new Map());if(!wanted.get(k).has(cell))wanted.get(k).set(cell,null);return p;}
const transitions=Object.entries(pack.transitions).map(([k,to])=>({from:requirePoint(k.split(',').map(Number)),to:requirePoint(to)}));
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],npcs=pack.npcs.map(n=>{const pos=requirePoint([n.x,n.y,n.z]);return {id:n.id,name:n.name,script:n.script,pos,approaches:dirs.map(([dx,dy])=>[n.x+dx,n.y+dy,n.z]).filter(valid).map(requirePoint)};});
const anchors=[...places.towns.map(t=>({kind:'temple',id:t.id,name:t.name,pos:requirePoint(t.pos)})),...places.boatAnchors.map(t=>({kind:'boat',id:t.townId,name:t.sourceName,pos:requirePoint(t.pos)})),...places.regions.map(t=>({kind:'region',id:t.id,name:t.name,pos:requirePoint(t.pos)}))];
const floors=Array.from({length:16},(_,z)=>({z,chunks:0,tiles:0,walk:0,safe:0,solid:0}));
for(const [k,encoded]of Object.entries(pack.chunks)){
 const [cx,cy,z]=k.split(',').map(Number);assert(valid([cx,cy,z]),'invalid chunk key '+k);
 const rows=JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64'))),f=floors[z],seen=new Set(),points=wanted.get(k);assert(Array.isArray(rows)&&rows.length%2===0,'bad chunk rows '+k);f.chunks++;
 for(let i=0;i<rows.length;i+=2){
  const cell=rows[i],index=rows[i+1];assert(Number.isInteger(cell)&&cell>=0&&cell<1024&&!seen.has(cell),'duplicate/invalid cell '+k+':'+cell);seen.add(cell);
  const row=pack.palette[index];assert(Array.isArray(row)&&Array.isArray(row[0])&&Number.isInteger(row[1]),'invalid palette reference '+index);
  const flags=row[1];f.tiles++;if(flags&1)f.walk++;if(flags&2)f.safe++;if(flags&4)f.solid++;
  if(points?.has(cell))points.set(cell,{walk:!!(flags&1),safe:!!(flags&2),solid:!!(flags&4),art:row[0]});
 }
}
function point(p){const row=wanted.get(chunk(p))?.get((p[1]%32)*32+p[0]%32)||null;return row?{pos:p,present:true,...row}:{pos:p,present:false,walk:false};}
const transitionRows=transitions.map(t=>({from:point(t.from),to:point(t.to)}));
const occupied=new Set(npcs.map(n=>key(n.pos)));
const npcRows=npcs.map(n=>({...n,tile:point(n.pos),approaches:n.approaches.map(p=>({...point(p),occupied:occupied.has(key(p))}))}));
const anchorRows=anchors.map(a=>({...a,tile:point(a.pos)}));
const findings={transitionMissingEndpoint:transitionRows.filter(t=>!t.from.present||!t.to.present),transitionTargetNotRawWalkable:transitionRows.filter(t=>t.to.present&&!t.to.walk),npcMissingTile:npcRows.filter(n=>!n.tile.present),npcWithoutRawCardinalApproach:npcRows.filter(n=>!n.approaches.some(p=>p.walk&&!p.occupied)),anchorMissingTile:anchorRows.filter(a=>!a.tile.present),anchorNotRawWalkable:anchorRows.filter(a=>a.tile.present&&!a.tile.walk)};
const summary={tiles:floors.reduce((s,f)=>s+f.tiles,0),floors:floors.filter(f=>f.tiles).length,chunks:floors.reduce((s,f)=>s+f.chunks,0),transitionLinks:transitionRows.length,originalNpcPlacements:npcRows.length,anchors:anchorRows.length,reviewCounts:Object.fromEntries(Object.entries(findings).map(([k,v])=>[k,v.length]))};
const report={schema:1,scope:'Packed original tile flags only. Review candidates, not confirmed broken routes. Dynamic gates, field abilities, source rules, restored NPC positions and complete route connectivity are outside this audit.',sourcePackSha256:manifest.sha256,summary,floors,findings,anchors:anchorRows};
fs.mkdirSync(path.join(root,'test-results'),{recursive:true});fs.writeFileSync(path.join(root,'test-results/map-editor-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log('MAP_EDITOR_AUDIT '+JSON.stringify(summary));for(const [k,v]of Object.entries(findings))console.log('MAP_REVIEW '+k+' '+JSON.stringify(v.slice(0,8)));
