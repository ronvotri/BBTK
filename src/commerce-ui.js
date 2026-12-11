/* Visible categories and searchable individual quotes; original trade guards remain authoritative. */
const commerceKinds=[['all','Tất cả'],['ball','Pokéball'],['recovery','Hồi phục'],['bag','Túi'],['gear','Dụng cụ'],['material','Nguyên liệu'],['other','Khác']];
let commerceViewKey='';
function commerceText(value){return String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');}
function commerceMatches(text){return commerceText(text).includes(commerceText($('shopSearch').value.trim()));}
function pokemonSaleBlock(member,source){
 if(!world.canPokemonShop(shopNpcId))return 'Đến gần Heather để giao dịch.';
 if(BBTKOwnership.unique(member)!==null)return 'Có dấu sở hữu · không thể bán.';
 if(member.locked&&(!member.lockUntil||member.lockUntil>Date.now()/1000))return 'Đang khóa · không thể bán.';
 if(source==='party'&&world.team.length<=1)return 'Cần giữ ít nhất một Pokémon trong đội.';
 const price=world.pokemonSalePrice(member);if(price===null)return 'Heather chưa có giá thu mua.';
 if(world.coins+price>999999)return 'Ví xu không đủ chỗ nhận tiền.';
 return world.canSellPokemon(member,shopNpcId,source)?'':'Chưa thể bán Pokémon này.';
}
function pokemonShopRows(){
 const source=shopSide==='sell'?'box':'party',members=source==='box'?world.storyState().box:world.team;
 const rows=members.map((member,index)=>({member,index,species:world.catalog[member.key],price:world.pokemonSalePrice(member)})).filter(r=>commerceMatches((r.member.nickname||'')+' '+(r.species?.name||r.member.key)+' '+r.species?.id)&&(!$('shopEligible').checked||world.canSellPokemon(r.member,shopNpcId,source)));
 const mode=$('shopPokemonSort').value;
 rows.sort((a,b)=>mode==='name'?String(a.member.nickname||a.species?.name||'').localeCompare(String(b.member.nickname||b.species?.name||''),'vi')||a.index-b.index:mode.startsWith('price')?((a.price??(mode==='price-asc'?Infinity:-Infinity))-(b.price??(mode==='price-asc'?Infinity:-Infinity)))*(mode.endsWith('desc')?-1:1)||a.index-b.index:mode.startsWith('level')?(a.member.level-b.member.level)*(mode.endsWith('desc')?-1:1)||a.index-b.index:a.index-b.index);
 return rows;
}
function arrangeCommerceLayout(){
 const dialog=$('shopDialog'),landscape=innerWidth>innerHeight&&!(innerWidth<=900&&innerWidth/innerHeight<=1.25),pokemon=world.isPokemonBuyer(shopNpcId),merchant=typeof npcCommerceNpc==='function'&&!!npcCommerceNpc(shopNpcId),wide=!pokemon&&!merchant&&landscape,head=dialog.querySelector('.modalhead'),tabs=dialog.querySelector('.serviceTabs');dialog.classList.toggle('markWide',wide);dialog.classList.toggle('buyerWide',(pokemon||merchant)&&landscape);
 if(wide){if(tabs.parentElement!==head)head.insertBefore(tabs,$('shopWallet'));}else if(tabs.parentElement===head)head.after(tabs);
}
window.addEventListener('resize',()=>{if($('shopDialog').open)arrangeCommerceLayout();});
function renderCommerceControls(){
 arrangeCommerceLayout();const pokemon=world.isPokemonBuyer(shopNpcId);$('shopDialog').classList.toggle('pokemonBuyer',pokemon);$('shopCategory').hidden=true;$('shopCategories').hidden=pokemon;$('shopPokemonSort').hidden=!pokemon;$('shopEligibleLabel').hidden=!pokemon;
 $('shopSearch').placeholder=pokemon?'Tên Pokémon hoặc số Pokédex…':'Tìm vật phẩm…';
 if(pokemon){const total=shopSide==='sell'?world.storyState().box.length:world.team.length,rows=pokemonShopRows();$('shopCount').textContent=(shopSide==='sell'?'PC':'Đội')+' · '+rows.length+'/'+total+' Pokémon';return;}
 const stock=shopEntries(true),nav=$('shopCategories');nav.replaceChildren();
 for(const [id,label]of commerceKinds){const count=stock.filter(item=>id==='all'||shopCategory(item)===id).length;if(id!=='all'&&!count&&$('shopCategory').value!==id)continue;const button=document.createElement('button');button.type='button';button.dataset.category=id;button.setAttribute('aria-pressed',String($('shopCategory').value===id));button.textContent=label+' ('+count+')';button.onclick=()=>{$('shopCategory').value=id;shopItemId=null;shopQuantity=1;renderShop();};nav.append(button);}
 $('shopCount').textContent=shopEntries().length+' vật phẩm · '+(shopSide==='sell'?'Chỉ hiện đồ bạn đang có và Mark thu mua':'Hàng đã mở bán');
}
const shopBeforeCategories=renderShop;renderShop=function(){const key=[shopNpcId,shopSide,$('shopCategory').value,$('shopSearch').value,$('shopPokemonSort').value,$('shopEligible').checked,shopBoxPage].join('|'),scroll=$('shopGrid').scrollTop;shopBeforeCategories();renderCommerceControls();$('shopGrid').scrollTop=commerceViewKey===key?scroll:0;commerceViewKey=key;};
function renderPokemonShop(){
 const fromBox=shopSide==='sell',source=fromBox?'box':'party',rows=pokemonShopRows(),perPage=30,pages=Math.max(1,Math.ceil(rows.length/perPage));shopBoxPage=Math.max(0,Math.min(shopBoxPage,pages-1));
 const visible=rows.slice(shopBoxPage*perPage,(shopBoxPage+1)*perPage);if(!visible.some(r=>r.member===shopItemId))shopItemId=visible[0]?.member??null;
 $('shopWallet').textContent=world.walletDisplay();$('shopBuy').setAttribute('aria-pressed',String(!fromBox));$('shopSell').setAttribute('aria-pressed',String(fromBox));$('shopBoxPager').hidden=!fromBox||pages<=1;$('shopBoxPage').textContent=(shopBoxPage+1)+' / '+pages;$('shopBoxPrev').disabled=shopBoxPage===0;$('shopBoxNext').disabled=shopBoxPage+1>=pages;
 const grid=$('shopGrid'),detail=$('shopDetail');grid.replaceChildren();detail.replaceChildren();
 for(const {member,index,species,price}of visible){const reason=pokemonSaleBlock(member,source),button=document.createElement('button');button.type='button';button.className='shopItem pokemonSaleCard'+(member===shopItemId?' selected':'');button.dataset.member=index;button.dataset.sellable=String(!reason);button.innerHTML=(species?'<img src="'+portrait(species)+'" alt="">':'')+'<span><b>'+escape(member.nickname||species?.name||member.key)+'</b><small>Cấp '+member.level+' · HP '+Math.ceil(member.hp)+'%</small><strong class="salePrice">'+(price===null?'Chưa có giá':price.toLocaleString('vi-VN')+' xu')+'</strong>'+(reason?'<small class="saleRestriction">'+escape(reason)+'</small>':'')+'</span>';button.onclick=()=>{shopItemId=member;renderShop();};grid.append(button);}
 const selected=shopItemId;if(!selected){detail.innerHTML='<p>Không có Pokémon phù hợp'+(fromBox?' trong PC.':' trong đội.')+'</p><button id="shopPokemonConfirm" disabled>Bán Pokémon</button>';return;}
 const species=world.catalog[selected.key],price=world.pokemonSalePrice(selected),name=selected.nickname||species?.name||selected.key,reason=pokemonSaleBlock(selected,source);
 detail.innerHTML='<div class="shopInfoScroll"><div class="shopItemHero">'+(species?'<img src="'+portrait(species)+'" alt="">':'')+'<h3>'+escape(name)+'</h3></div><p>Cấp '+selected.level+' · HP '+Math.ceil(selected.hp)+'%</p><p id="shopPokemonSource">'+(fromBox?'Trong PC · không cần rút về đội':'Trong đội')+'</p><p class="saleQuote">Heather trả <b>'+(price===null?'Chưa có giá':price.toLocaleString('vi-VN')+' xu')+'</b></p></div><div class="shopTradeControls"><button id="shopPokemonConfirm">Bán Pokémon</button><button id="shopPokemonCancel" hidden>Hủy xác nhận</button><p id="shopSaleWarning" role="status">'+escape(reason)+'</p></div>';
 const button=$('shopPokemonConfirm');button.disabled=!!reason;let confirming=false;
 $('shopPokemonCancel').onclick=()=>renderShop();
 button.onclick=()=>{if(!confirming){if(!world.canSellPokemon(selected,shopNpcId,source)){renderShop();return;}confirming=true;button.textContent='Xác nhận bán · '+price.toLocaleString('vi-VN')+' xu';$('shopPokemonCancel').hidden=false;$('shopSaleWarning').textContent='Bán '+name+' cấp '+selected.level+' từ '+(fromBox?'PC':'đội')+'? Pokémon đã bán sẽ rời nhân vật.';return;}button.disabled=true;const ok=world.sellShopPokemon(selected,shopNpcId,price,source);$('shopReceipt').textContent=world.events.at(-1);if(ok){save();if(!fromBox){motion.clear();skillSignature='';teamSignature='';}}renderShop();renderUI();};
};
function refreshCommerceSearch(){shopBoxPage=0;shopItemId=null;shopQuantity=1;renderShop();}
$('shopSearch').oninput=refreshCommerceSearch;$('shopPokemonSort').onchange=refreshCommerceSearch;$('shopEligible').onchange=refreshCommerceSearch;
