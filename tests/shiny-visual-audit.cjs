'use strict';
const assert=require('node:assert/strict'),{silhouette,shapeScore,compare,readCatalog}=require('../tools/audit-shiny-visual.cjs');
function frame(rgb,other=false,offset=0){const w=8,h=8,pixels=Buffer.alloc(w*h*4);for(let y=1;y<5;y++)for(let x=1;x<5;x++){if(other&&x>1&&y>1)continue;const at=((y+offset)*w+x+offset)*4;pixels.set([...rgb,255],at);}return {w,h,pixels};}
const a=silhouette(frame([20,80,10])),b=silhouette(frame([160,40,90],false,1)),c=silhouette(frame([160,40,90],true)),same=silhouette(frame([20,80,10],false,1));
assert.equal(shapeScore(a,b),1);assert.equal(a.shape,b.shape);assert.notEqual(a.rgba,b.rgba);assert(shapeScore(a,c)<.5);assert.equal(a.rgba,same.rgba);
const look=(id,v)=>({id,views:[v,v,v,v]});assert.equal(compare(look(1,a),look(2,b)).exactSilhouettes,4);assert.equal(compare(look(1,a),look(2,same)),null);assert.equal(compare(look(1,a),look(1,b)),null);assert.equal(compare(look(1,a),look(2,null)),null);assert.equal(silhouette({w:2,h:2,pixels:Buffer.alloc(16)}),null);
console.log('PASS visual shape metric, translated recolor research lead, duplicate exclusion, transparent guard; no runtime mapping.');

const catalog=readCatalog(require('node:path').resolve(__dirname,'..'));assert.equal(catalog.species.length,151);assert(catalog.species.some(s=>s.key==='pikachu'));console.log('PASS clean-checkout packed catalog verified without generated data.js');

const {spriteIndices,previewFor,fullAnimation,compareAnimation}=require('../tools/audit-shiny-visual.cjs');
const tile=Buffer.alloc(4096);tile.set([255,0,0,255],0);const blue=Buffer.alloc(4096);blue.set([0,0,255,255],0);const cells=new Map([[1,tile],[2,blue]]);const late={w:1,h:1,frames:2,px:4,py:1,pz:1,layers:1,sprites:[0,0,0,0,1,1,1,1]};assert.equal(previewFor(late,cells).frame,1);assert.equal(fullAnimation(late,cells).nonblank,4);assert.equal(compareAnimation(fullAnimation(late,cells),fullAnimation({...late,sprites:[0,0,0,0,2,2,2,2]},cells)).differentColorFrames,4);
const mask={w:1,h:1,frames:1,px:4,py:1,pz:1,layers:2,sprites:[0,1,0,1,0,1,0,1]};assert.equal(spriteIndices(mask,2,0,1)[0].id,1);assert.equal(previewFor(mask,cells),null);console.log('PASS later-frame recovery and layer-mask exclusion; full animation pixel/shape comparison');
