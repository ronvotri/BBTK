/* Exact OTBM text attribute 6, already preserved in the certified authored map.
 * No invented placements, text edits or save state. */
(function(root){
 'use strict';
 function decode(hex,legacy={}){
  if(typeof hex!=='string'||!hex.length||hex.length>131070||hex.length%2||!/^[0-9a-f]+$/i.test(hex))return null;
  const bytes=Uint8Array.from(hex.match(/../g),b=>parseInt(b,16));let text;
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{
   if(bytes.some(b=>b>=128&&!Object.hasOwn(legacy,b)))return null;
   text=Array.from(bytes,b=>legacy[b]??String.fromCharCode(b)).join('');
  }
  if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)||!text.trim())return null;
  return text.replace(/\r\n?/g,'\n').normalize('NFC');
 }
 function at(w,x,y,z=w.player.z){
  if(w.data.mapImport?.policy!=='studio-world-v3'||!w.data.world?.pack?.studioWorld||z!==w.player.z)return null;
  const k=[x,y,z].join(','),items=w.data.content?.mapItems?.[k]||[],legacy=w.data.mapSignLegacyFont||{};
  const rows=items.map((item,index)=>{
   const token=k+':'+item.sid+':'+(item.uid||item.aid||0);
   if(w.story?.mapRemoved?.[token]||w.story?.mapEdits?.[k]?.from===item.sid)return null;
   const text=decode(item.nativeAttributes?.['6'],legacy);return text?{index,sid:item.sid,text}:null;
  }).filter(Boolean);
  return rows.length?{kind:'mapSign',x,y,z,k,rows,token:JSON.stringify(rows)}:null;
 }
 function reachable(w,ref,from=w.player){return !!ref&&w.distance(from,ref)<=1&&w.lineOfSight(from,ref,true);}
 const W=root.BBTKCore?.World;
 if(W){
  W.prototype.mapSignAt=function(x,y,z){return at(this,x,y,z);};
  W.prototype.canReadMapSign=function(ref,from=this.player){return !this.travelling&&!this.gymBattle&&!this.travelState?.()&&reachable(this,ref,from);};
  W.prototype.readMapSign=function(ref){
   if(!this.canReadMapSign(ref))return false;
   const live=at(this,ref.x,ref.y,ref.z);if(!live||live.token!==ref.token)return false;
   this.message('Bảng thông báo · '+live.rows.map(r=>r.text).join('\n\n'));return true;
  };
  const use=W.prototype.useMapAction;W.prototype.useMapAction=async function(ref){return ref?.kind==='mapSign'?this.readMapSign(ref):use.call(this,ref);};
 }
 root.BBTKMapSigns=Object.freeze({decode,at,reachable});if(typeof module!=='undefined')module.exports=root.BBTKMapSigns;
})(typeof globalThis!=='undefined'?globalThis:this);
