/* Original town anchors and known NPC services; no inferred region boundaries. */
(function(root){
 const W=root.BBTKCore.World;
 W.prototype.discoveredMapPlaces=function(floor=this.player.z){
  const pack=this.data.sourcePlaces||{},result=[];
  for(const t of pack.towns||[]){const anchors=[t.pos,...(pack.boatAnchors||[]).filter(a=>a.townId===t.id).map(a=>a.pos)],pos=anchors.filter(p=>p[2]===Number(floor)&&this.isMapExplored(...p)).sort((a,b)=>Math.hypot(a[0]-this.player.x,a[1]-this.player.y)-Math.hypot(b[0]-this.player.x,b[1]-this.player.y))[0];if(pos)result.push({id:'town:'+t.id,text:t.name,x:pos[0],y:pos[1],z:pos[2],priority:100,kind:'town'});}
  for(const p of pack.regions||[])result.push({id:'region:'+p.id,text:p.name,x:p.pos[0],y:p.pos[1],z:p.pos[2],priority:70,kind:'region'});
  for(const n of this.npcs){if(!this.npcAvailable?.(n)&&this.npcAvailable)continue;let text=null,icon=null;
   if(n.role!=='pokemonBuyer'&&(n.role==='shop'||n.script==='mark.lua'||n.name==='Mark')){text='Cửa hàng Pokémon';icon='shop';}
   else if(n.role==='heal'||n.script==='heal.lua'){text='Trung tâm hồi phục';icon='heal';}
   if(icon)result.push({id:'npc:'+n.id,text,icon,x:n.x,y:n.y,z:n.z,priority:50,kind:'service'});
  }
  return result.filter(p=>p.z===Number(floor)&&this.isMapExplored(p.x,p.y,p.z)).sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
 };
})(typeof globalThis!=='undefined'?globalThis:this);
