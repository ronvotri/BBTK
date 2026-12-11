function navigateMapSign(ref){
 if(world.gymBattle||world.travelling||world.travelState?.())return false;
 world.path=[];pendingTalk=null;pendingPc=null;pendingDepot=null;pendingMapAction=null;
 if(world.canReadMapSign(ref)){const ok=world.readMapSign(ref);if(ok){toastSignature='';renderUI();}return ok;}
 const route=world.findPathFrom(world.player,ref.x,ref.y,ref.z,16000,(x,y)=>world.canReadMapSign(ref,{x,y,z:ref.z}));
 if(!route.length){world.message('Không tìm được lối đến bảng thông báo.');renderUI();return false;}
 toastSignature='';world.path=route;pendingMapAction=ref;return true;
}
