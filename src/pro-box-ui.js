/* Show the next typed box before the existing bag action consumes it. */
const proBoxPreviousDetail=renderBagDetail;renderBagDetail=function(){
 proBoxPreviousDetail();if(selectedBagItem!==2331)return;
 const types=world.storyState().proBoxes,type=Array.isArray(types)&&types.length?types[0]:'normal',known=(types===undefined||Array.isArray(types)&&types.length<=world.itemCount(2331))&&D.sourceProBox.order.some(r=>r.type===type),box=$('bagDetail');
 const label=box.querySelector('.itemKind'),description=box.querySelector('.itemDescription'),button=box.querySelector('.itemTargetRow button');
 if(label)label.textContent='HỘP POKÉMON';if(description)description.textContent=known?'Hộp hệ '+(TYPE[type]||type)+' · Nhận Pokémon cấp '+D.sourceProBox.level+'. Khi đội đã đủ 6 Pokémon, Pokémon mới được gửi vào PC.':'Loại hộp chưa có đủ dữ liệu để mở. Hộp được giữ lại.';
 if(button){button.textContent=known?'Mở hộp hệ '+(TYPE[type]||type):'Chưa thể mở hộp';button.disabled=!known||!!world.gymBattle;}
};
