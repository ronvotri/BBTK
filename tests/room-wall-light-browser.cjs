'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('./gameplay-browser.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open,null,{timeout:90000});
 const result=await p.evaluate(async()=>{
  const check=(v,m)=>{if(!v)throw Error(m);};
  const room=D.serviceRooms.rooms.find(r=>r.kind==='shop'&&r.always&&r.wallArt?.length&&r.pos.join(',')==='1006,1029,7');check(room,'No actual room with source wall art');
  const save1=world.save(),cfg=BBTKLighting.referenceConfig,minute=1200;save1.story.gameClockDay=1;save1.story.gameClockPhaseMs=((minute-cfg.initialMinute+1440)%1440)*cfg.periodMs/1440;save1.story.lightingSettings={enabled:true,ambient:'50',revision:2};
  await D.world.around(...room.pos);world=new BBTKCore.World(D,save1);world.wild=[];world.tick=()=>{};
  const inside=room.cells.filter(([x,y])=>world.canWalk(x,y,room.pos[2])&&!world.occupiedNpc(x,y,room.pos[2])).sort((a,b)=>a[0]-b[0]||a[1]-b[1])[0];check(inside,'Walkable actual room');
  Object.assign(world.player,{x:inside[0],y:inside[1],z:room.pos[2]});world.placePet();motion.clear();lightingSync();draw();
  lightingFrame=new BBTKLighting.Frame(width,height,zoom,world.player.z);lightingFinish();
  const mask=BBTKLivingWorld.roomRects(world,viewPlayer,zoom);check(mask?.wallArt?.length,'Actual wall mask');
  const g=lightingBuffer.getContext('2d'),ambient=BBTKLighting.previewAmbient('50',world.player.z,world.gameClockMs(),true),insideCells=new Set(mask.runs.flatMap(([x,y,n])=>Array.from({length:n},(_,i)=>[x+i,y].join(','))));
  const at=(px,py)=>{const xx=Math.floor(px*lightingBuffer.width/width),yy=Math.floor(py*lightingBuffer.height/height);return xx>=0&&yy>=0&&xx<lightingBuffer.width&&yy<lightingBuffer.height?g.getImageData(xx,yy,1,1).data[0]:null;};
  let opaque=0,litOpaque=0,overhang=0,litOverhang=0;
  for(const [x,y,key]of mask.wallArt){
   const m=D.images[key],c=lightingWallMask(key);if(!c)continue;const pixels=c.getContext('2d').getImageData(0,0,m.w,m.h).data,[sx,sy]=tileScreen(x,y,world.player.z),left=(sx+32-m.w-m.dx)*zoom,top=(sy+32-m.h-m.dy)*zoom;
   for(let iy=2;iy<m.h-2;iy+=4)for(let ix=2;ix<m.w-2;ix+=4){
    if(pixels[(iy*m.w+ix)*4+3]<250)continue;const px=left+(ix+.5)*zoom,py=top+(iy+.5)*zoom,v=at(px,py);if(v===null)continue;opaque++;if(v>=ambient+8)litOpaque++;
    const tx=x+Math.floor((32-m.w-m.dx+ix)/32),ty=y+Math.floor((32-m.h-m.dy+iy)/32);
    if(!insideCells.has([tx,ty].join(','))){overhang++;if(v>=ambient+8)litOverhang++;}
   }
  }
  check(opaque>0&&litOpaque>0,'Original wall pixels lit');check(overhang>0&&litOverhang>0,'Wall pixels outside floor footprint must be lit, not sliced');
  check(lightingWallMasks.size<=48,'Bounded wall mask cache');
  let exterior=null;for(let dy=-7;dy<=7&&!exterior;dy++)for(let dx=-7;dx<=7;dx++){const x=inside[0]+dx,y=inside[1]+dy;if(insideCells.has([x,y].join(','))||!world.tileAt(x,y,world.player.z))continue;const [sx,sy]=tileScreen(x,y,world.player.z),v=at((sx+16)*zoom,(sy+16)*zoom);if(v!==null&&Math.abs(v-ambient)<=1){exterior={x,y,v};break;}}
  check(exterior,'Nearby non-room ground retains outdoor ambient');draw();return {room:room.id,position:inside,ambient,wallArts:mask.wallArt.length,opaque,litOpaque,overhang,litOverhang,exterior};
 });a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});await p.screenshot({path:'test-results/room-wall-light-night.png'});fs.writeFileSync('test-results/room-wall-light-browser.json',JSON.stringify(result,null,2));console.log('PASS actual room wall alpha coverage, exterior ambient and bounded cache '+JSON.stringify(result));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
