/* Local single-player simulation. Saves contain no accounts or server state. */
(function(root){
  'use strict';
  const key=(x,y,z)=>`${x},${y},${z}`,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const STEP_MS=375;
  const DIRS=[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]];
  function face(actor,dx,dy){
    if(!dx&&!dy)return;
    actor.facing8=dy<0?(dx<0?5:dx>0?3:4):dy>0?(dx<0?7:dx>0?1:0):(dx>0?2:6);
    actor.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
  }

  // Nature is an individual's permanent identity, not its species temperament.
  // Keep one canonical ID, use neutral Hardy for invalid/legacy saves.
  const natureStats=['atk','def','spatk','spdef','speed'];
  const natureMatrix=[
   ['hardy','lonely','adamant','naughty','brave'],
   ['bold','docile','impish','lax','relaxed'],
   ['modest','mild','bashful','rash','quiet'],
   ['calm','gentle','careful','quirky','sassy'],
   ['timid','hasty','jolly','naive','serious']
  ];
  const natureNames={
   hardy:'Kiên cường',lonely:'Cô độc',adamant:'Cứng cỏi',naughty:'Nghịch ngợm',brave:'Dũng cảm',
   bold:'Táo bạo',docile:'Hiền lành',impish:'Lém lỉnh',lax:'Thoải mái',relaxed:'Thư thái',
   modest:'Khiêm tốn',mild:'Dịu dàng',bashful:'E thẹn',rash:'Bốc đồng',quiet:'Trầm lặng',
   calm:'Điềm tĩnh',gentle:'Nhẹ nhàng',careful:'Cẩn trọng',quirky:'Khác biệt',sassy:'Bướng bỉnh',
   timid:'Nhút nhát',hasty:'Vội vàng',jolly:'Vui vẻ',naive:'Ngây thơ',serious:'Nghiêm túc'
  };
  const natures=Object.freeze(Object.fromEntries(natureMatrix.flatMap((row,i)=>row.map((id,j)=>[id,Object.freeze({id,name:id[0].toUpperCase()+id.slice(1),vi:natureNames[id],up:i===j?null:natureStats[i],down:i===j?null:natureStats[j]})]))));
  const natureIds=Object.freeze(Object.keys(natures));
  const validNature=id=>typeof id==='string'&&Object.hasOwn(natures,id);
  const cleanNature=id=>validNature(id)?id:'hardy';
  const natureInfo=member=>natures[cleanNature(member?.nature)];
  function natureMultiplier(member,stat){const n=natureInfo(member);return stat===n.up?1.1:stat===n.down?.9:1;}
  function rollNature(random=Math.random){const r=random();return natureIds[Math.max(0,Math.min(24,Math.floor((Number.isFinite(r)?r:0)*25)))];}

  // Cosmetic individual habits: intentionally independent of combat RNG,
  // step speed, action locks, AI hostility and persistent save data.
  // Each nature has a reviewed gesture + cadence; Hardy remains neutral.
  const natureHabits=Object.freeze(Object.fromEntries(Object.entries({
    hardy:['still',0,0,'Đứng yên tự nhiên'],
    lonely:['glance',10500,1000,'Thỉnh thoảng ngó quanh'],
    adamant:['alert',9000,700,'Ưỡn mình đầy quyết tâm'],
    naughty:['sway',5100,1000,'Lắc lư tinh nghịch'],
    brave:['alert',6500,850,'Dáng đứng cảnh giác'],
    bold:['alert',7400,950,'Ưỡn mình tự tin'],
    docile:['rest',11200,1500,'Thư giãn nhẹ nhàng'],
    impish:['sway',5900,850,'Nghiêng mình lém lỉnh'],
    lax:['rest',13200,1900,'Thả lỏng khi rảnh'],
    relaxed:['rest',14800,2200,'Nhún mình thư thái'],
    modest:['rest',9800,1200,'Cử chỉ nhẹ và kín đáo'],
    mild:['rest',11800,1600,'Thả lỏng dịu dàng'],
    bashful:['shy',10400,950,'Rụt rè nghiêng nhẹ'],
    rash:['hop',5600,650,'Nhún lên bất chợt'],
    quiet:['glance',14200,850,'Quan sát yên lặng'],
    calm:['rest',12400,2000,'Thư giãn điềm tĩnh'],
    gentle:['rest',10800,1700,'Nhún nhẹ nhàng'],
    careful:['glance',8200,1200,'Quan sát cẩn trọng'],
    quirky:['sway',7700,1350,'Lắc lư khác thường'],
    sassy:['sway',8900,800,'Lắc nhẹ đầy cá tính'],
    timid:['shy',7100,1000,'Rụt rè, nhún nhẹ'],
    hasty:['hop',4700,550,'Nhún nhanh khi chờ'],
    jolly:['double-hop',4500,1100,'Nhún nhảy vui vẻ'],
    naive:['hop',6300,950,'Nhún lên háo hức'],
    serious:['alert',12500,650,'Giữ dáng nghiêm túc']
  }).map(([id,[kind,period,duration,description]])=>[id,Object.freeze({kind,period,duration,description})])));
  const natureHabit=member=>natureHabits[cleanNature(member?.nature)];
  // Return only a pixel translation, never a tile movement or an action.
  // At most three pixels; zero at start/end of every gesture.
  function natureIdleOffset(member,elapsed){
    const h=natureHabit(member);
    if(!Number.isFinite(elapsed)||elapsed<3500||!h.period)return null;
    const phase=(elapsed-3500)%h.period;
    if(phase>=h.duration)return null;
    const u=phase/h.duration,s=Math.sin(Math.PI*u);
    let dx=0,dy=0;
    if(h.kind==='double-hop')dy=-Math.round(3*Math.abs(Math.sin(2*Math.PI*u)));
    else if(h.kind==='hop')dy=-Math.round(3*s);
    else if(h.kind==='rest')dy=Math.round(s);
    else if(h.kind==='alert')dy=-Math.round(2*s);
    else if(h.kind==='glance')dx=Math.round(1.5*Math.sin(2*Math.PI*u));
    else if(h.kind==='sway')dx=Math.round(2*Math.sin(2*Math.PI*u));
    else if(h.kind==='shy'){dx=Math.round(Math.sin(2*Math.PI*u));dy=Math.round(s);}
    return {kind:h.kind,dx,dy};
  }
  const natureAPI=Object.freeze({ids:natureIds,valid:validNature,clean:cleanNature,info:natureInfo,multiplier:natureMultiplier,roll:rollNature,habit:natureHabit,idleOffset:natureIdleOffset});
  root.BBTKNature=natureAPI;
  class World {
    constructor(data,saved){
      this.data=data;this.catalog=Object.fromEntries([...data.species,...(data.extraSpecies||[])].map(s=>[s.key,s]));this.clock=0;this.events=[];this.target=null;this.npcs=(data.npcs||[]).map(n=>({...n}));
      this.story=saved?.story&&typeof saved.story==='object'&&!Array.isArray(saved.story)?JSON.parse(JSON.stringify(saved.story)):null;
      if(!this.story&&data.mapImport?.policy==='studio-world-v3')this.story={mapRevision:data.mapImport.worldSha256};
      if(this.story&&data.mapImport?.policy==='studio-world-v3'&&this.story.mapRevision!==data.mapImport.worldSha256){
        for(const k of data.world.pack.studioWorld.changedTiles){if(this.story.fieldChanges)delete this.story.fieldChanges[k];if(this.story.mapEdits)delete this.story.mapEdits[k];}
        this.story.mapRevision=data.mapImport.worldSha256;
      }
      this._restoreLevel=Number(saved?.team?.[Number(saved?.active)||0]?.level)||10;let p=saved?.player;const coordinatesValid=p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&Number.isInteger(p.z),shore=coordinatesValid&&!this.canWalk(p.x,p.y,p.z)?this.savedShorePosition?.(p):null;if(shore)p=shore;const mapLanding=coordinatesValid&&this.data.mapImport&&(!this.canWalk(p.x,p.y,p.z)||this.occupiedNpc(p.x,p.y,p.z))?this.savedMapPosition(p):null;if(mapLanding)p=mapLanding;const valid=coordinatesValid&&this.canWalk(p.x,p.y,p.z)&&(!this.data.mapImport||!this.occupiedNpc(p.x,p.y,p.z));
      this.player=valid?{x:p.x,y:p.y,z:p.z,dir:clamp(Number.isInteger(p.dir)?p.dir:2,0,3),hp:clamp(Number(p.hp)||100,1,100)}:{x:data.start[0],y:data.start[1],z:data.start[2],dir:2,hp:this.data.mapImport&&coordinatesValid?clamp(Number(p.hp)||100,1,100):100};
      this.player.facing8=valid&&Number.isInteger(p.facing8)?clamp(p.facing8,0,7):[4,2,0,6][this.player.dir];
      Object.defineProperty(this.player,'stepDuration',{value:STEP_MS,writable:true,enumerable:false});
      if(this.occupiedNpc(this.player.x,this.player.y,this.player.z))for(const [dx,dy]of DIRS)if(this.canWalk(this.player.x+dx,this.player.y+dy,this.player.z)&&!this.occupiedNpc(this.player.x+dx,this.player.y+dy,this.player.z)){this.player.x+=dx;this.player.y+=dy;break;}
      const team=Array.isArray(saved?.team)?saved.team.filter(t=>this.catalog[t.key]).slice(0,6):[];
      this.team=team.length?team.map(t=>({key:t.key,...(Number.isFinite(t.shinyPower)?{shinyPower:t.shinyPower}:{}),...(data.pokemonSizes?{sizeScale:root.BBTKSize?.clean(t.sizeScale)??1}:{}),level:clamp(Math.floor(Number(t.level)||10),1,data.content?255:100),xp:Math.max(0,Number(t.xp)||0),caughtBall:Number(t.caughtBall)||2147,...(root.BBTKOwnership?.unique(t)!=null?{unique:root.BBTKOwnership.unique(t)}:{}),hp:clamp(Number.isFinite(Number(t.hp))?Number(t.hp):100,0,100),recharge:t.recharge&&typeof t.recharge==="object"?t.recharge:{},boost:clamp(Number(t.boost)||0,0,50),nickname:String(t.nickname||'').slice(0,32),gender:['male','female'].includes(t.gender)?t.gender:'none',locked:!!t.locked,statuses:t.statuses&&typeof t.statuses==='object'?t.statuses:{},...(this.data.content&&root.BBTKSourceTraits?.clean(t.sourceTraits)?{sourceTraits:root.BBTKSourceTraits.clean(t.sourceTraits)}:{}),ballStyle:Number(t.ballStyle)||0,moveNames:t.moveNames&&typeof t.moveNames==='object'?t.moveNames:{},lockUntil:Number(t.lockUntil)||0})):[{key:'pikachu',level:10,xp:0,hp:100}];
      if(data.natureRules===1||team.some(t=>t.nature!==undefined)){for(let i=0;i<this.team.length;i++)this.team[i].nature=cleanNature(team[i]?.nature);for(const m of this.story?.box||[])if(m&&typeof m==='object')m.nature=cleanNature(m.nature);}
      this.initializeOwnedShiny?.();
      this.active=clamp(Math.floor(Number(saved?.active)||0),0,this.team.length-1);this.summoned=true;this.placePet();
      this.balls=clamp(Math.floor(Number(saved?.balls)||(saved?.balls===0?0:20)),0,9999);this.seen=new Set((Array.isArray(saved?.seen)?saved.seen:[]).filter(k=>this.catalog[k]));this.seen.add(this.team[0].key);
      this.cooldowns={};this.path=[];this.steps=0;this.wins=Math.max(0,Math.floor(Number(saved?.wins)||0));this.pendingCast=null;this.nextPetStep=0;this.nextBasic=0;this.popups=[];this.effects=[];
      const int=(value,fallback=0)=>Number.isFinite(Number(value))?clamp(Math.floor(Number(value)),0,999999):fallback;
      this.coins=int(saved?.coins,20);this.captures=int(saved?.captures,Math.max(0,this.team.length-1));
      const q=saved?.quest;this.quest={state:['active','claimed'].includes(q?.state)?q.state:'new',baselineWins:int(q?.baselineWins,this.wins)};
      this.random=Math.random;
      this.wild=data.spawns.filter(s=>this.catalog[s.name]).map((s,i)=>{const c=this.catalog[s.name],maxHp=clamp(Math.round((c.hp||45)*.72+(c.def||40)*.12+12),30,140);return {...s,peaceful:data.content?(s.peaceful??root.BBTKContent?.sourceWildDisposition(data,s.name,s.sourceName)?.peaceful??data.content.peace.includes(s.name)):undefined,homeX:s.x,homeY:s.y,id:i,maxHp,hp:maxHp,alive:true,fainted:false,respawn:0,attackAt:0,stepAt:0,wanderAt:1000+(i%7)*230,dir:2};});
      this.initializePokemonSizes?.();this.initializeSafariDitto?.();this.initializeWildShiny?.();
      if(data.natureRules===1)for(const w of this.wild)this.initializeWildNature(w);
      this.message('Đánh xỉu rồi dùng Pokéball để bắt · F1–F6 dùng chiêu · 1–6 dùng vật phẩm.');
      if(shore)this.message('Đã đưa bạn về bờ gần nhất từ vị trí nước trong bản lưu cũ.');
      if(mapLanding)this.message('Vị trí cũ đã thay đổi trên bản đồ. Đã đưa bạn đến ô an toàn gần nhất.');
      root.BBTKOwnership?.restore(this);this.initializeDittoTransform?.();this.restoreDexCaptures?.(saved);
    }
    initializeWildNature(actor,reroll=false){
      if(this.data.natureRules!==1||!actor)return;
      if(reroll||!validNature(actor.nature))actor.nature=rollNature(this.natureRandom||Math.random);
    }
    savedMapPosition(p){
      // This adapter is for a verified imported map. Keep native mount/shore
      // recovery in charge of travel saves, and never change character data.
      if(!this.data.mapImport||this.travelState?.()||p.x<0||p.y<0||p.x>65535||p.y>65535||p.z<0||p.z>15)return null;
      const clear=(x,y)=>{
        if(x<0||y<0||x>65535||y>65535)return false;
        const tile=this.tileAt(x,y,p.z),k=key(x,y,p.z),terrain=this.terrainAt?.(x,y,p.z)||[];
        return !!tile?.walk&&!tile.solid&&!tile.sourceBlocked&&this.canWalk(x,y,p.z)&&!this.occupiedNpc(x,y,p.z)
          &&!terrain.some(t=>['water','air','underwater'].includes(t))
          &&!this.data.world?.pack?.transitions?.[k]&&!this.data.fieldActions?.stairs?.[k];
      };
      for(let radius=1;radius<=16;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
        if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue;
        const x=p.x+dx,y=p.y+dy;if(clear(x,y))return {...p,x,y};
      }
      return null;
    }
    tileAt(x,y,z){return this.data.world?.tileAt?this.data.world.tileAt(x,y,z):this.data.tiles[key(x,y,z)];}
    canWalk(x,y,z){return !!this.tileAt(x,y,z)?.walk;}
    occupiedNpc(x,y,z){return this.npcs?.some(n=>n.x===x&&n.y===y&&n.z===z)||false;}
    safe(actor){return !!this.tileAt(actor.x,actor.y,actor.z)?.safe;}
    tile(){return this.tileAt(this.player.x,this.player.y,this.player.z);}
    species(){return this.catalog[this.team[this.active].key];}
    form(){return this.catalog[this.transform]||this.species();}
    hpPercent(actor){return clamp(Math.ceil(actor.hp/(actor.maxHp||100)*100),0,100);}
    nextWildId(minimum=1){const last=this.wild.reduce((n,w)=>Number.isSafeInteger(w.id)?Math.max(n,w.id):n,Math.max(this._wildIdHighWater||0,minimum-1));return this._wildIdHighWater=last+1;}
    isCatchable(actor){return !!actor&&!actor.gym&&!actor.alive&&actor.fainted&&actor.faintUntil>this.clock&&this.safariDittoCaptureAllowed?.(actor)!==false;}
    nearestFainted(){return this.wild.filter(w=>this.isCatchable(w)&&this.distance(this.player,w)<=5&&this.lineOfSight(this.player,w)).sort((a,b)=>this.distance(this.player,a)-this.distance(this.player,b))[0]||null;}
    message(text){this.events.push(text);if(this.events.length>6)this.events.shift();}
    distance(a,b){return a.z===b.z?Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)):Infinity;}
    placePet(){
      this.pet={...this.player};
      for(const [dx,dy]of [[-1,0],[1,0],[0,1],[0,-1]])if(this.canWalk(this.player.x+dx,this.player.y+dy,this.player.z)&&!this.occupiedNpc(this.player.x+dx,this.player.y+dy,this.player.z)&&!this.wild?.some(w=>(w.alive||this.isCatchable(w))&&w.x===this.player.x+dx&&w.y===this.player.y+dy&&w.z===this.player.z)){this.pet.x+=dx;this.pet.y+=dy;break;}
    }
    // The viewport leash applies only during normal interactive exploration.
    companionPresenceEnabled(){
      return typeof this.companionViewportContains==='function'&&this.summoned&&this.team[this.active]?.hp>0&&!this.travelling&&!this.travelState?.()&&!this.controlledWild&&!this.gymBattle&&!this._practice&&!this.story?.arena?.active;
    }
    companionWithinPresence(point){
      return !this.companionPresenceEnabled()||!!(point&&point.z===this.player.z&&this.distance(this.player,point)<=8&&this.companionViewportContains(point));
    }
    enforceCompanionPresence(){
      if(!this.companionPresenceEnabled()||!this.pet)return false;
      const outside=!this.companionWithinPresence(this.pet);
      if(this.petOrder&&!this.companionWithinPresence(this.petOrder)){this.petOrder=null;this.pendingCast=null;this._blockedCast=null;}
      if(outside||this.target?.alive&&!this.companionWithinPresence(this.target)){
        this.cancelTarget();this._blockedCast=null;
        if(this._timedMoves)this._timedMoves=this._timedMoves.filter(e=>!e.companion);
      }
      if(!outside)return false;
      const p=this.player;
      const next=DIRS.map(([dx,dy])=>({x:p.x+dx,y:p.y+dy,z:p.z})).find(q=>
        this.companionWithinPresence(q)&&this.canWalk(q.x,q.y,q.z,this.pet)&&!this.occupiedNpc(q.x,q.y,q.z)&&!this.manualSpecial?.(q.x,q.y,q.z)&&
        !this.wild?.some(w=>(w.alive||this.isCatchable(w))&&w.x===q.x&&w.y===q.y&&w.z===q.z));
      // Preserve actor identity, statuses, HP, cooldowns and Transform.
      Object.assign(this.pet,next||{x:p.x,y:p.y,z:p.z});this.nextPetStep=this.clock+STEP_MS;
      this.pet.actionUntil=0;this.pet.actionMove=null;
      return true;
    }
    playerTileClear(x,y,z){
      return this.canWalk(x,y,z,this.player)&&!this.occupiedNpc(x,y,z)&&!this.wild?.some(w=>w.alive&&w.x===x&&w.y===y&&w.z===z);
    }
    diagonalClear(from,dx,dy,actor=from,occupiedCells=null){
      if(!dx||!dy)return true;
      const {x,y,z}=from,sides=[{x:x+dx,y,z},{x,y:y+dy,z}],occupied=p=>occupiedCells?occupiedCells.has(key(p.x,p.y,z)):this.occupiedNpc(p.x,p.y,z)||this.wild?.some(w=>w!==actor&&w.alive&&w.x===p.x&&w.y===p.y&&w.z===z)||(actor!==this.player&&this.player.x===p.x&&this.player.y===p.y&&this.player.z===z);
      if(sides.some(occupied))return false;
      if(sides.every(p=>this.canWalk(p.x,p.y,z,actor)))return true;
      // Owner-requested narrow diagonal passages: two dry walkable endpoints
      // may meet between two static blocked tiles. Keep single-wall slides,
      // dynamic actor corners and all gates/water/floor actions guarded.
      const to={x:x+dx,y:y+dy,z};
      return sides.every(p=>this.tileAt(p.x,p.y,z)&&!this.canWalk(p.x,p.y,z,actor)&&!this.manualSpecial(p.x,p.y,z))&&[from,to].every(p=>this.canWalk(p.x,p.y,z,actor)&&!this.manualSpecial(p.x,p.y,z));
    }
    canPlayerStep(dx,dy,from=this.player){
      if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.max(Math.abs(dx),Math.abs(dy))!==1)return false;
      const {x,y,z}=from;
      return this.playerTileClear(x+dx,y+dy,z)&&this.diagonalClear(from,dx,dy,this.player);
    }
    beginActorAction(actor,move,duration=650,target=null){
      if(target&&target.z===actor.z)face(actor,target.x-actor.x,target.y-actor.y);
      actor.actionBorn=this.clock;actor.actionUntil=this.clock+duration;actor.actionMove=move;
      if(actor===this.pet){this.actionUntil=actor.actionUntil;this.actionMove=move;}
    }
    markHurt(actor,duration=450){actor.hurtBorn=this.clock;actor.hurtUntil=this.clock+duration;}
    move(dx,dy){
      if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.max(Math.abs(dx),Math.abs(dy))!==1)return false;
      const p=this.player,x=p.x+dx,y=p.y+dy;face(p,dx,dy);
      if(!this.canPlayerStep(dx,dy))return false;
      p.stepDuration=STEP_MS*Math.hypot(dx,dy);p.x=x;p.y=y;this.steps++;return true;
    }
    // Assist only manual input. Strict move()/pathfinding remain grid based.
    manualSpecial(x,y,z){
      const k=key(x,y,z),kinds=this.terrainAt?.(x,y,z)||[];
      return !!(this.data.world?.pack?.transitions?.[k]||this.data.fieldActions?.stairs?.[k]||
        this.story?.fieldChanges?.[k]||this.mapActionAt?.(x,y,z)||
        this.data.content?.mapItems?.[k]?.some(i=>i.aid||i.uid)||
        kinds.some(t=>['water','air','underwater'].includes(t)));
    }
    moveWithIntent(dx,dy,ax=dx,ay=dy){
      if(this.travelling||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.max(Math.abs(dx),Math.abs(dy))!==1)return false;
      const p=this.player,{x,y,z}=p,intent=dx+','+dy;
      if(this._manualAssist?.intent!==intent||this._manualAssist?.z!==z)this._manualAssist={intent,z,sideUsed:false,axis:null};
      const a=this._manualAssist,special=this.manualSpecial(x+dx,y+dy,z);
      const corners=this.diagonalClear(p,dx,dy,p);
      if(corners&&(this.canPlayerStep(dx,dy)||special)){
        const ok=this.move(dx,dy);
        if(ok&&(p.x!==x||p.y!==y||p.z!==z||this.travelling)){a.sideUsed=false;a.axis=null;return true;}
        // An intentional door/transition/Surf interaction can return false while it changes state.
        if(special||this.travelling)return false;
      }
      if(special){face(p,dx,dy);return false;}
      const normal=(nx,ny)=>this.playerTileClear(nx,ny,z)&&!this.manualSpecial(nx,ny,z);
      const tryStep=(sx,sy)=>normal(x+sx,y+sy)&&this.canPlayerStep(sx,sy)&&this.move(sx,sy);
      if(dx&&dy){
        const axes=Math.abs(ax)-Math.abs(ay)>.12?[[dx,0],[0,dy]]:Math.abs(ay)-Math.abs(ax)>.12?[[0,dy],[dx,0]]:a.axis==='y'?[[0,dy],[dx,0]]:[[dx,0],[0,dy]];
        for(const [sx,sy] of axes)if(tryStep(sx,sy)){a.axis=sx?'x':'y';a.sideUsed=false;return true;}
      }else if(!a.sideUsed&&!this.travelState?.()&&normal(x+2*dx,y+2*dy)){
        // A single-tile obstruction may be skirted by ONE lateral step. Never
        // slide along an entire wall or enter a special tile by accident.
        for(const side of [1,-1]){
          const sx=dy*side,sy=dx*side;
          if(normal(x+sx+dx,y+sy+dy)&&normal(x+sx+2*dx,y+sy+2*dy)&&tryStep(sx,sy)){
            a.sideUsed=true;return true;
          }
        }
      }
      face(p,dx,dy);return false;
    }
    lineOfSight(a,b,allowTargetSolid=false){
      if(a.z!==b.z)return false;
      let x=a.x,y=a.y,dx=Math.abs(b.x-x),dy=-Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1,err=dx+dy;
      for(let step=0;step<500;step++){
        if(x===b.x&&y===b.y)return true;
        const twice=2*err,ox=x,oy=y;
        if(twice>=dy){err+=dy;x+=sx;}if(twice<=dx){err+=dx;y+=sy;}
        if(x!==ox&&y!==oy&&(this.tileAt(x,oy,a.z)?.solid||this.tileAt(ox,y,a.z)?.solid))return false;
        if(allowTargetSolid&&x===b.x&&y===b.y)return true;
        const tile=this.tileAt(x,y,a.z);if(!tile||tile.solid)return false;
      }
      return false;
    }
    findPathFrom(from,x,y,z=from.z,limit=50000,goalTest=null){
      if(z!==from.z||(!goalTest&&!this.canWalk(x,y,z)))return [];
      const occupied=new Set((this.wild||[]).filter(w=>w.alive&&w!==from&&w.z===z).map(w=>key(w.x,w.y,z)));
      for(const npc of this.npcs||[])if(npc.z===z)occupied.add(key(npc.x,npc.y,z));
      if(from!==this.player)occupied.add(key(this.player.x,this.player.y,z));
      const start=key(from.x,from.y,z),queue=[[from.x,from.y]],parents=new Map([[start,null]]);
      for(let head=0;head<queue.length&&head<limit;head++){
        const [cx,cy]=queue[head],current=key(cx,cy,z);
        if(goalTest?goalTest(cx,cy):cx===x&&cy===y){const result=[];let at=current;while(parents.get(at)){const [px,py]=at.split(',').map(Number);result.push([px,py]);at=parents.get(at);}return result.reverse();}
        for(const [dx,dy]of DIRS){const nx=cx+dx,ny=cy+dy,k=key(nx,ny,z);if(!this.diagonalClear({x:cx,y:cy,z},dx,dy,from,occupied))continue;if(!parents.has(k)&&!occupied.has(k)&&this.canWalk(nx,ny,z,from)&&(from.homeX===undefined||Math.max(Math.abs(nx-from.homeX),Math.abs(ny-from.homeY))<=10)){parents.set(k,current);queue.push([nx,ny]);}}
      }
      return [];
    }
    findPath(x,y,z=this.player.z){return this.findPathFrom(this.player,x,y,z);}
    nearest(){return this.wild.filter(w=>w.alive&&this.distance(this.player,w)<=12&&!this.safe(w)).sort((a,b)=>this.distance(this.player,a)-this.distance(this.player,b))[0]||null;}
    selectTarget(id){
      const target=this.wild.find(w=>w.id===id&&(w.alive||this.isCatchable(w)));
      if(target&&target.z===this.player.z){this.target=target;this.pendingCast=null;this.seen.add(target.name);return true;}return false;
    }
    cancelTarget(){this.target=null;this.pendingCast=null;}
    selectNearest(){const target=this.nearest()||this.nearestFainted();if(target)this.selectTarget(target.id);else this.message('Chưa có Pokémon hoang dã ở gần.');return target;}
    cast(index){
      if(this.isCatchable(this.target)){this.message('Pokémon đã xỉu. Gán Pokéball vào ô vật phẩm rồi dùng lên Pokémon.');return false;}
      if(!this.summoned){this.message('Hãy gọi Pokémon bằng Space trước.');return false;}
      if((this.form().dexBase||this.form().key)!=='ditto'){
        const move=this.form().moves[index];if(!move)return false;
        if(this.team[this.active].level<move.lvl){this.message(`${move.move}: cần cấp ${move.lvl}.`);return false;}
        if((this.cooldowns[index]||0)>this.clock)return false;
      }
      const target=this.target?.alive?this.target:this.selectNearest();if(!target)return false;
      if(this.safe(this.player)||this.safe(target)){this.message('Không chiến đấu trong khu an toàn.');return false;}
      if(this.distance(this.player,target)>12){this.message('Mục tiêu quá xa người huấn luyện.');return false;}
      const result=this.performCast(index,target);
      if(!result){
        // Repeating an accepted order must not restart its approach state.
        if(this.pendingCast?.index!==index||this.pendingCast?.targetId!==target.id)this.pendingCast={index,targetId:target.id};
        this.message('Pokémon đang tìm vị trí thi triển chiêu.');
      }
      return result;
    }
    performCast(index,target){
      if(this.safe(this.pet)||this.safe(this.player)||this.safe(target))return false;
      const member=this.team[this.active],species=this.form(),move=species.moves[index];
      const transform=(species.dexBase||species.key)==='ditto',range=transform?6:(move?.distance||1);
      if(!transform&&(!move||member.level<move.lvl||(this.cooldowns[index]||0)>this.clock))return false;
      if(this.distance(this.pet,target)>range||!this.lineOfSight(this.pet,target))return false;
      face(this.pet,target.x-this.pet.x,target.y-this.pet.y);this.pendingCast=null;
      if(transform){if(this.beginDittoTransform)return this.beginDittoTransform(target);this.transform=target.name;this.cooldowns={};this.message('Ditto biến hình thành '+this.catalog[target.name].name+'.');return true;}
      this.cooldowns[index]=this.clock+(move.cd||7)*1000;this.beginActorAction(this.pet,move,650,target);
      const opponent=this.catalog[target.name],damage=clamp(Math.round((species.atk*natureMultiplier(member,'atk')+member.level)*.24-opponent.def*natureMultiplier(target,'def')*.06+8),8,40);
      this.damage(target,damage,move.type);this.message(`${species.name} dùng ${move.move}: -${damage} HP.`);return true;
    }
    damage(target,amount,type='normal'){
      if(!target.alive)return;
      const effectiveAmount=amount/(this.data.pokemonSizes&&this._healthCostActor!==target?(this.pokemonSize?.(target)??1):1)/(this._healthCostActor!==target?1+(this.wildShinyPower?.(target)||0)/100:1);target.hp=clamp(target.hp-effectiveAmount,0,target.maxHp||100);if(!target.attackAt)target.attackAt=this.clock+1800;this.markHurt(target);
      this.popups.push({x:target.x,y:target.y,z:target.z,text:'-'+Math.round(effectiveAmount*10)/10,born:this.clock,until:this.clock+900,color:'#ffd788'});
      this.effects.push({from:{...this.pet},x:target.x,y:target.y,z:target.z,type,born:this.clock,until:this.clock+450});
      if(target.hp===0){
        target.alive=false;target.fainted=!target.gym;target.faintUntil=target.gym?0:this.clock+45000;target.respawn=target.headbuttTree?Infinity:this.clock+(this.data.world?.pack.studioActors&&Number.isSafeInteger(target.spawnTimeSeconds)&&target.spawnTimeSeconds>=0?target.spawnTimeSeconds*1000:60000);target.attackAt=0;this.pendingCast=null;const revealed=this.revealSafariDitto?.(target);this.wins++;this.coins=clamp(this.coins+5,0,999999);
        const member=this.team[this.active];member.xp+=20;this.message((this.wildSpecies?.(target)||this.catalog[target.name]).name+(target.gym?' đã bị đánh bại.':revealed?' đã xỉu · dùng Safari Ball trong 45 giây.':' đã xỉu · dùng Pokéball trong 45 giây.')+' +20 EXP.');
        if(member.level<100&&member.xp>=member.level*20){member.xp-=member.level*20;member.level++;this.message('Pokémon lên cấp '+member.level+'!');}
      }
    }
    stepActor(actor,path){
      if(!path.length)return false;const [x,y]=path[0];
      const dx=x-actor.x,dy=y-actor.y;
      if(actor===this.pet&&!this.companionWithinPresence({x,y,z:actor.z}))return false;
      if(!this.canWalk(x,y,actor.z,actor)||this.occupiedNpc(x,y,actor.z)||Math.max(Math.abs(dx),Math.abs(dy))!==1||!this.diagonalClear(actor,dx,dy,actor))return false;
      actor.stepDuration=(actor===this.pet?STEP_MS:actor.stepDuration||STEP_MS)*Math.hypot(dx,dy);
      if(actor===this.pet)this.nextPetStep=this.clock+actor.stepDuration;else actor.stepAt=Math.max(actor.stepAt||0,this.clock+actor.stepDuration);
      face(actor,dx,dy);actor.x=x;actor.y=y;return true;
    }
    tickPet(){
      if(!this.summoned)return;
      const target=this.target?.alive?this.target:null;
      const combat=target&&!this.manualTargetHeld?.()&&!this.safe(this.player)&&!this.safe(target)&&this.distance(this.player,target)<=12;
      if(this.target&&((!this.target.alive&&!this.isCatchable(this.target))||this.distance(this.player,this.target)>12||this.safe(this.player))){this.cancelTarget();}
      if(this.clock>=this.nextPetStep){
        this.nextPetStep=this.clock+STEP_MS;
        if(combat){
          const pending=this.pendingCast?.targetId===target.id?this.pendingCast:null;
          // Resolve the active profile (including Transform/control/area rules),
          // not just the raw learnset row. Older core-only fixtures keep their
          // original raw-range fallback.
          const move=pending&&(this.activeMoves?.().find(m=>m.index===pending.index)||this.form().moves[pending.index]);
          const range=pending?(this.combatMoveRange?this.combatMoveRange(move):/^(lick|bite|crunch)$/i.test(move?.move||'')?1:this.form().key==='ditto'?6:(move?.distance||1)):1;
          const attackPosition=(x,y)=>{const p={x,y,z:this.pet.z};return !(x===target.x&&y===target.y)&&this.distance(p,target)<=range&&this.lineOfSight(p,target)&&!this.safe(p)&&(!pending||!this.sourceCastPosition||this.sourceCastPosition(move,p,target));};
          const goal=(x,y)=>!(x===this.player.x&&y===this.player.y)&&attackPosition(x,y);
          if(!attackPosition(this.pet.x,this.pet.y)||(!pending&&!goal(this.pet.x,this.pet.y))){
            const path=this.findPathFrom(this.pet,target.x,target.y,this.pet.z,1500,goal);
            const stepped=!!(path[0]&&!(path[0][0]===this.player.x&&path[0][1]===this.player.y)&&this.stepActor(this.pet,path));
            this._blockedCast=pending&&!stepped?pending:null;
          }else this._blockedCast=null;
          face(this.pet,target.x-this.pet.x,target.y-this.pet.y);
        }else if(this.distance(this.pet,this.player)===0){
          for(const [dx,dy]of DIRS){const path=[[this.pet.x+dx,this.pet.y+dy]];if(this.stepActor(this.pet,path))break;}
        }else if(this.distance(this.pet,this.player)>1){
          const path=this.findPathFrom(this.pet,this.player.x,this.player.y,this.pet.z,3000,(x,y)=>Math.max(Math.abs(x-this.player.x),Math.abs(y-this.player.y))<=1&&(this.lineOfSight({x,y,z:this.pet.z},this.player)||this.diagonalClear({x,y,z:this.pet.z},this.player.x-x,this.player.y-y,this.pet)));
          this.stepActor(this.pet,path);
        }
      }
      if(combat){
        if(this.pendingCast&&this.pendingCast.targetId===target.id)this.performCast(this.pendingCast.index,target);
        if(target.alive&&!this.safe(this.pet)&&this.distance(this.pet,target)<=1&&this.lineOfSight(this.pet,target)&&this.clock>=this.nextBasic&&(this.form().dexBase||this.form().key)!=='ditto'){
          this.nextBasic=this.clock+1400;this.beginActorAction(this.pet,{target:true,distance:1},450,target);
          this.damage(target,clamp(Math.round(((this.dittoCombatStat?.('atk',this.form().atk)??this.form().atk)*natureMultiplier(this.team[this.active],'atk')+this.team[this.active].level)*.08-this.catalog[target.name].def*natureMultiplier(target,'def')*.025),4,12),this.data.content?'basic':'normal');
        }
      }
    }
    catchTarget(random=Math.random,ballId=2147){
      const t=this.target||this.nearestFainted();
      if(this.safariDittoCaptureAllowed?.(t,ballId)===false){this.message('Chỉ bắt Ditto này bằng Safari Ball trong khu Safari đang hoạt động.');return false;}
      if(t?.alive){this.message('Hãy đánh Pokémon hoang dã xỉu trước khi bắt.');return false;}
      if(!this.isCatchable(t)||this.distance(this.player,t)>5||!this.lineOfSight(this.player,t)){this.message('Chọn Pokémon đã xỉu trong 5 ô và không bị tường chắn để bắt.');return false;}
      if(this.safe(this.player)||this.safe(t)){this.message('Không bắt Pokémon trong khu an toàn.');return false;}
      const ball=this.data.itemCatalog?.[ballId];if(ballId!==2147&&ball?.kind!=='ball')return false;const stock=this.itemCount?this.itemCount(ballId):(ballId===2147?this.balls:0);if(!stock){this.message('Đã hết loại bóng này.');return false;}
      const sourcePlan=this.sourceCatchPlan?.(t,ball);if(sourcePlan?.blocked){this.message(sourcePlan.blocked);return false;}
      if(this.removeItem)this.removeItem(ballId,1);else this.balls--;t.fainted=false;t.faintUntil=0;this.pendingCast=null;this.cancelTarget();
      const species=this.wildSpecies?.(t)||this.catalog[t.name],chance=ball?.master?1:clamp(clamp(.65-((species.hp||45)+(species.def||40)-80)*.0025,.25,.75)*Math.sqrt(ball?.ballRate||1),.25,.95);
      if(sourcePlan?this.rollSourceCatch(sourcePlan,random):random()<chance){const member={key:species.key,...(this.data.natureRules===1||t.nature!==undefined?{nature:cleanNature(t.nature)}:{}),...(this.wildShinyPower?.(t)?{shinyPower:this.wildShinyPower(t)}:{}),...(this.data.pokemonSizes?{sizeScale:root.BBTKSize?.clean(t.sizeScale)??1}:{}),level:t.level||sourcePlan?.level||5,xp:0,hp:100,caughtBall:ballId},boxed=this.team.length>=6;if(boxed){this.story=this.story||{};(this.story.box||(this.story.box=[])).push(member);}else this.team.push(member);this.captures++;this.recordDexCapture?.(species.key);this.seen.add(t.name);this.seen.add(species.key);this.message('Đã bắt được '+species.name+(boxed?' · Đã gửi về PC trên lầu nhà Oak.':'!'));return true;}
      this.message('Bắt thất bại. Pokémon đã biến mất; hãy tìm một Pokémon khác.');return false;
    }
    toggleSummon(){const member=this.team[this.active];if(this.summoned&&member.hp>0)this.playBallVisual?.(member,this.pet,'recall');this.summoned=!this.summoned;this.transform=null;this.cancelTarget();this.placePet();if(this.summoned&&member.hp>0)this.playBallVisual?.(member,this.pet,'release');this.message(this.summoned?'Đã gọi '+this.species().name+'.':'Đã thu Pokémon về Pokéball.');}
    choose(index){if(!this.team[index])return;const old=this.team[this.active];if(index!==this.active&&this.summoned&&old.hp>0)this.playBallVisual?.(old,this.pet,'recall');this.active=index;this.transform=null;this.cooldowns={};this.cancelTarget();this.placePet();this.summoned=true;if(this.team[index].hp>0)this.playBallVisual?.(this.team[index],this.pet,'release');}
    tick(ms){
      const dt=clamp(ms,0,250);this.clock+=dt;this.expireDittoTransform?.();this.popups=this.popups.filter(p=>p.until>this.clock);this.effects=this.effects.filter(e=>e.until>this.clock);
      if(this.safe(this.player)){this.player.hp=Math.min(100,this.player.hp+dt*.006);this.team[this.active].hp=Math.min(100,this.team[this.active].hp+dt*.01);}
      this.enforceCompanionPresence();this.tickPet();
      const natureIdleCheck=this.data.natureIdleVersion===1;
      let natureThreat=false;
      for(const w of this.wild){
        if(w.fainted&&this.clock>=w.faintUntil){w.fainted=false;if(this.target===w)this.cancelTarget();}
        if(!w.headbuttTree&&!w.alive&&this.clock>=w.respawn){w.alive=true;w.fainted=false;w.statuses={};w.statusImmuneUntil=0;this.resetSafariDittoLife?.(w);if(this.sourceWildRange?.(w))w.level=this.rollSourceWildLevel(w);this.rerollPokemonSize?.(w);this.rollSafariDittoLife?.(w,true);this.initializeWildNature(w,true);this.rollWildShiny?.(w);w.hp=w.maxHp||100;w.x=w.homeX;w.y=w.homeY;w.attackAt=0;w.hurtUntil=0;w.wanderAt=this.clock+1000;if(this.data.content&&this.isNaturalWild?.(w)){w.nextSkillAt=0;w.nextHealAt=0;w.wildMoveReady={};w._nativeDanceAt=0;}}
        if(w.alive&&!w.gym&&!w.attackAt&&(w.z===this.player.z||(this.player.z<7&&w.z>this.player.z&&w.z<=7))&&Math.max(Math.abs(w.x-this.player.x),Math.abs(w.y-this.player.y))<=18&&this.clock>=w.wanderAt){
          if(this.data.content&&this.returnWildHome?.(w))continue;
          w.wanderAt=this.clock+1200+Math.floor(this.random()*1400);const start=Math.floor(this.random()*4);
          for(let i=0;i<4;i++){const [dx,dy]=DIRS[(start+i)%4],x=w.x+dx,y=w.y+dy;
            if(Math.max(Math.abs(x-(this.data.world?.pack.studioActors?w.spawnCenter?.[0]??w.homeX:w.homeX)),Math.abs(y-(this.data.world?.pack.studioActors?w.spawnCenter?.[1]??w.homeY:w.homeY)))>(this.data.world?.pack.studioActors?w.spawnRadius??3:3)||!this.canWalk(x,y,w.z,w)||this.safe({x,y,z:w.z})||this.occupiedNpc(x,y,w.z)||this.data.world?.pack.transitions[key(x,y,w.z)]||this.wild.some(other=>other!==w&&other.alive&&other.x===x&&other.y===y&&other.z===w.z)||(this.player.x===x&&this.player.y===y&&this.player.z===w.z)||(this.summoned&&this.pet.x===x&&this.pet.y===y&&this.pet.z===w.z))continue;
            w.stepDuration=420;this.stepActor(w,[[x,y]]);break;
          }
        }
        if(!w.alive||!w.attackAt||this.distance(this.player,w)>14)continue;
        if(natureIdleCheck)natureThreat=true;
        const victim=this.summoned?this.pet:this.player;
        if(this.safe(this.player)||this.safe(victim)){w.attackAt=0;continue;}
        const wildBasic=this.data.content?this.naturalWildBasic?.(w):null;
        if(this.clock>=w.stepAt&&this.distance(w,victim)<=(this.data.content&&this.isNaturalWild?.(w)?this.naturalWildViewRange?.()??8:8)&&!(this.data.content&&this.approachNaturalWild?.(w,victim))&&this.distance(w,victim)>1){
          w.stepAt=this.clock+350;w.stepDuration=350;
          const path=this.findPathFrom(w,victim.x,victim.y,w.z,500,(x,y)=>this.distance({x,y,z:w.z},victim)<=1&&!this.safe({x,y,z:w.z})&&Math.max(Math.abs(x-w.homeX),Math.abs(y-w.homeY))<=10);
          this.stepActor(w,path);
        }
        if(this.clock>=w.attackAt&&!this.statusBlocked?.(w)&&this.distance(w,victim)<=(wildBasic?.range||1)&&this.lineOfSight(w,victim)){
          w.attackAt=this.clock+(this.wildShinyCooldown?.(w,wildBasic?.interval||2200)??(wildBasic?.interval||2200));this.beginActorAction(w,{target:true,distance:wildBasic?.range||1},500,victim);if(wildBasic)this.playNaturalBasic?.(w,victim,wildBasic);
          const wasSummoned=this.summoned,ally=this.team[this.active],before=wasSummoned?ally.hp:this.player.hp;
          const rawHit=w.level?clamp(Math.round(6+w.level*.2-ally.level*.1),4,18):8,hit=this.data.content&&this.incomingDamage?this.incomingDamage(rawHit,wildBasic?.kind==='range',wildBasic?.type||'normal',w):rawHit;
          if(wasSummoned){if(this.data.content&&this.receiveSourceHit)this.receiveSourceHit(hit,w);else{ally.hp=Math.max(0,ally.hp-hit);this.markHurt(this.pet);}}else this.player.hp=Math.max(0,this.player.hp-6);
          // Display the real recipient's HP loss, after Protect, size, decoys,
          // invisibility and remaining HP. Never report a blocked hit as damage.
          const loss=Math.round(Math.max(0,before-(wasSummoned?ally.hp:this.player.hp))*100)/100;
          if(loss>0)this.popups.push({x:victim.x,y:victim.y,z:victim.z,text:'-'+loss,born:this.clock,until:this.clock+900,color:'#ff8e8e'});
          if(wasSummoned&&ally.hp===0&&this.data.content&&this.player.hp>0){this.summoned=false;this.cancelTarget();w.attackAt=0;this.message(this.form().name+' đã xỉu. Đổi Pokémon hoặc dùng Revive.');}
          else if(this.player.hp===0&&this.data.content&&this.blackout){this.blackout();}
          else if((wasSummoned&&ally.hp===0)||this.player.hp===0){this.player.x=this.data.start[0];this.player.y=this.data.start[1];this.player.z=this.data.start[2];this.player.hp=100;ally.hp=100;this.placePet();this.path=[];this.cancelTarget();w.attackAt=0;this.message('Trở lại điểm xuất phát để hồi phục.');}
        }
      }
      if(natureIdleCheck)this.updateNatureIdle(natureThreat);
    }

    natureIdleAllowed(){
      const m=this.team[this.active],p=this.pet,player=this.player;
      if(this.data.natureIdleVersion!==1||!this.summoned||!p||!m||m.hp<=0||player.hp<=0||this.target||this.pendingCast||this.petOrder||this.autoAttack||this.path?.length||this.gymBattle||this._practice||this.story?.arena?.active||this.travelling||this.travelState?.()||this.controlledWild||this.distance(p,player)!==1)return false;
      if(!natureHabit(m).period||Math.max(p.actionUntil||0,p.hurtUntil||0,p.nativeOutfitAction?.until||0,player.actionUntil||0,player.hurtUntil||0,this.swapUntil||0,this.castReadyAt||0)>this.clock)return false;
      if(Object.values(m.statuses||{}).some(s=>s?.remaining>0))return false;
      if(this._timedMoves?.some(e=>e.caster===p)||this._sourceRests?.has(p)||this._sourceJobs?.some(j=>j.context?.caster===p))return false;
      return true;
    }
    // Only one transient record for the summoned companion. Update on game
    // ticks, never from draw, so pause, import, replay and render rate cannot
    // advance or randomize personality. Position snapshots detect walking,
    // switch/recall/teleport and manual input without changing movement.
    updateNatureIdle(threat=false){
      if(threat||!this.natureIdleAllowed()){this._natureIdle=null;return;}
      const p=this.pet,m=this.team[this.active],a=this.player,form=this.form().key;
      const s=this._natureIdle;
      if(!s||s.pet!==p||s.member!==m||s.nature!==cleanNature(m.nature)||s.form!==form||s.px!==p.x||s.py!==p.y||s.pz!==p.z||s.ax!==a.x||s.ay!==a.y||s.az!==a.z||s.steps!==this.steps||this.clock<s.since){
        this._natureIdle={pet:p,member:m,nature:cleanNature(m.nature),form,px:p.x,py:p.y,pz:p.z,ax:a.x,ay:a.y,az:a.z,steps:this.steps,since:this.clock};
      }
    }
    natureIdlePose(moving=false){
      const s=this._natureIdle,p=this.pet,a=this.player,m=this.team[this.active];
      if(moving||!s||!this.natureIdleAllowed()||s.pet!==p||s.member!==m||s.nature!==cleanNature(m.nature)||s.form!==this.form().key||s.px!==p.x||s.py!==p.y||s.pz!==p.z||s.ax!==a.x||s.ay!==a.y||s.az!==a.z||s.steps!==this.steps)return null;
      return natureIdleOffset(m,this.clock-s.since);
    }
    nearestNpc(){return this.npcs.filter(n=>this.canTalk(n.id)).sort((a,b)=>this.distance(this.player,a)-this.distance(this.player,b))[0]||null;}
    canTalk(id){const npc=this.npcs.find(n=>n.id===id);return !!npc&&this.distance(this.player,npc)<=2&&this.lineOfSight(this.player,npc);}
    questProgress(){const wins=Math.min(2,Math.max(0,this.wins-this.quest.baselineWins)),team=this.team.length>=2;return {wins,team,ready:this.quest.state==='active'&&wins>=2&&team};}
    acceptQuest(id='oak'){
      if(id!=='oak'||!this.canTalk(id)||this.quest.state!=='new')return false;
      this.quest={state:'active',baselineWins:this.wins};this.message('Đã nhận nhiệm vụ: Chuyến khảo sát đầu tiên.');return true;
    }
    claimQuest(id='oak'){
      if(id!=='oak'||!this.canTalk(id)||!this.questProgress().ready)return false;
      this.quest.state='claimed';this.coins=clamp(this.coins+100,0,999999);this.balls=Math.min(9999,this.balls+10);
      const member=this.team[this.active];member.xp+=50;while(member.level<100&&member.xp>=member.level*20){member.xp-=member.level*20;member.level++;}
      this.message('Hoàn thành khảo sát: +100 xu, +10 Pokéball, +50 EXP.');return true;
    }
    healAt(id='delia'){
      const npc=this.npcs.find(n=>n.id===id);if(!npc||npc.role!=='heal'||!this.canTalk(id))return false;
      this.player.hp=100;for(const member of this.team)member.hp=100;this.cooldowns={};this.cancelTarget();this.path=[];
      for(const wild of this.wild)if(this.distance(this.player,wild)<=14)wild.attackAt=0;
      this.message(npc.name+' đã hồi phục toàn bộ đội Pokémon.');return true;
    }
    buyBalls(amount,id='mark'){
      const npc=this.npcs.find(n=>n.id===id);
      if(!npc||npc.role!=='shop'||!this.canTalk(id)||!Number.isInteger(amount)||amount<1||amount>99||this.balls+amount>9999)return false;
      const price=amount*5;if(this.coins<price)return false;
      this.coins-=price;this.balls+=amount;this.message('Đã mua '+amount+' Pokéball với '+price+' xu.');return true;
    }
    save(){return {version:1,player:{...this.player},team:this.team.map(t=>({...t})),active:this.active,balls:this.balls,seen:[...this.seen],wins:this.wins,coins:this.coins,captures:this.captures,quest:{...this.quest}};}
  }
  root.BBTKCore={World,key,STEP_MS,ACTIVE_SLOTS:6,QUICK_SLOTS:6,MAX_MOVES:10};if(typeof module!=='undefined')module.exports=root.BBTKCore;
})(typeof globalThis!=='undefined'?globalThis:this);
