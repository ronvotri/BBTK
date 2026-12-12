/* Canonical exact zone geometry shared by test admission and runtimes.
   A brush is never interpreted as its bounding rectangle. */
(function(root){
 'use strict';
 const coord=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
 function compile(row,{allowBrush=true}={}){
  const painted=!!row&&Object.hasOwn(row,'brushRuns');
  if(!row||!Array.isArray(row.rect)||row.rect.length!==4||!row.rect.every(v=>coord(v,65535))||
     !Array.isArray(row.floors)||!row.floors.length||!row.floors.every((v,i)=>coord(v,15)&&(!i||v>row.floors[i-1]))||
     (painted&&!allowBrush))throw Error('Invalid Zone geometry');
  const rect=Object.freeze(row.rect.slice()),floors=Object.freeze(row.floors.slice()),[x1,y1,x2,y2]=rect;
  const bound=(x2-x1+1)*(y2-y1+1)*floors.length;
  if(x1>x2||y1>y2||bound>65536)throw Error('Zone cell budget exceeded');
  let total=bound,mask=null;
  if(painted){
   const runs=row.brushRuns;
   if(!Array.isArray(runs)||!runs.length||runs.length>512)throw Error('Invalid brush geometry');
   mask=new Map();total=0;let previous=null,minX=65536,minY=65536,maxX=-1,maxY=-1,length=0;const used=new Set();
   for(const r of runs){
    if(!Array.isArray(r)||r.length!==4||!r.every((v,i)=>coord(v,i?65535:15)))throw Error('Invalid brush geometry');
    const [z,y,a,b]=r;
    if(!floors.includes(z)||y<y1||y>y2||a<x1||a>b||b>x2||
      (previous&&(z<previous[0]||(z===previous[0]&&(y<previous[1]||(y===previous[1]&&a<=previous[3]+1))))))
      throw Error('Invalid brush geometry: unsorted, overlapping or out of bounds');
    previous=r.slice();used.add(z);length+=r.join(',').length+(total?1:0);total+=b-a+1;
    minX=Math.min(minX,a);minY=Math.min(minY,y);maxX=Math.max(maxX,b);maxY=Math.max(maxY,y);
    const k=z+','+y,intervals=mask.get(k)||[];intervals.push([a,b]);mask.set(k,intervals);
   }
   if(length>12000||total>65536||used.size!==floors.length||minX!==x1||minY!==y1||maxX!==x2||maxY!==y2)throw Error('Brush bounds or budget mismatch');
  }
  const contains=(x,y,z)=>coord(x,65535)&&coord(y,65535)&&coord(z,15)&&floors.includes(z)&&x>=x1&&x<=x2&&y>=y1&&y<=y2&&(!mask||!!mask.get(z+','+y)?.some(([a,b])=>x>=a&&x<=b));
  function* cells(z){if(!floors.includes(z))return;for(let y=y1;y<=y2;y++){
   const ranges=mask?(mask.get(z+','+y)||[]):[[x1,x2]];
   for(const [a,b]of ranges)for(let x=a;x<=b;x++)yield [x,y,z];
  }}
  return Object.freeze({rect,floors,total,contains,cells});
 }
 const api=Object.freeze({compile});root.BBTKZoneGeometry=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
