/* Preserve explicit source unique ownership; old saves never receive inferred tags. */
(function(root){
 'use strict';
 const W=root.BBTKCore.World;
 const clean=value=>value==null?null:typeof value==='string'?value.slice(0,64):true;
 function unique(member){return clean(member?.unique??member?.attributes?.unique);}
 function restore(world){const s=world.story;if(s?.boundBalls!=null){const valid={};for(const [id,item]of Object.entries(world.data.itemCatalog||{}))if(item.kind==='ball'){const row=world.boundBall(id);if(row)valid[id]=row;}s.boundBalls=valid;}}
 W.prototype.boundBall=function(id){const row=this.storyState().boundBalls?.[Number(id)];return this.data.itemCatalog?.[id]?.kind==='ball'&&row&&Number.isSafeInteger(row.count)&&row.count>0&&row.count<=this.itemCount(id)&&typeof row.owner==='string'&&row.owner.length>0&&row.owner.length<=64?{count:row.count,owner:row.owner}:null;};
 W.prototype.bindSourceBalls=function(id,count,owner){id=Number(id);if(this.data.itemCatalog?.[id]?.kind!=='ball'||!Number.isSafeInteger(count)||count<1||typeof owner!=='string'||!owner.trim())throw Error('Dấu sở hữu Pokéball không hợp lệ.');const prior=this.boundBall(id),total=(prior?.count||0)+count;if(total>this.itemCount(id))throw Error('Dấu sở hữu vượt số Pokéball đã nhận.');const s=this.storyState();if(!s.boundBalls||typeof s.boundBalls!=='object'||Array.isArray(s.boundBalls))s.boundBalls={};s.boundBalls[id]={count:total,owner:owner.slice(0,64)};return true;};
 const remove=W.prototype.removeItem;W.prototype.removeItem=function(id,count=1){const bound=this.boundBall(id),ok=remove.call(this,id,count);if(ok&&bound){const left=Math.max(0,bound.count-count);if(left)this.storyState().boundBalls[id]={...bound,count:left};else delete this.storyState().boundBalls[id];}return ok;};
 const capture=W.prototype.catchTarget;W.prototype.catchTarget=function(random,id=2147){const bound=this.boundBall(id),before=this.itemCount(id),boxed=this.team.length>=6,ok=capture.call(this,random,id);if(ok&&bound&&this.itemCount(id)<before){const member=boxed?this.storyState().box.at(-1):this.team.at(-1);member.unique=bound.owner;}return ok;};
 const canSell=W.prototype.canSellPokemon;W.prototype.canSellPokemon=function(member,id,source){return unique(member)===null&&canSell.call(this,member,id,source);};
 const trade=W.prototype.shopTrade;W.prototype.shopTrade=function(side,id,count,npc){if(side==='sell'&&this.boundBall(id)){this.message('Pokéball có dấu sở hữu không thể bán.');return false;}return trade.call(this,side,id,count,npc);};
 root.BBTKOwnership={unique,clean,restore};
})(typeof globalThis!=='undefined'?globalThis:this);
