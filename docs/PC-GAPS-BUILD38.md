# Đối chiếu tính năng PC gốc với BBTK trên nhánh Build 38

Mốc mã cfd0199, kiểm tra bản dist cục bộ. Dữ liệu đối chiếu là bản lưu Lua/XML, DAT/SPR và danh mục trong kho. Chưa chạy máy chủ PC gốc song song. Không dùng số script để suy ra phần trăm hoàn thiện. Các ID bên dưới là khóa nguồn, không đổi theo tên hiển thị.

## Bổ sung trên nhánh phát triển sau 69a26bd

- ladder stair.lua — giữ hai hướng tìm ô hợp lệ khi đi lên, phục hồi hướng quay sau khi chuyển tầng và hiệu ứng 177 khi đang gọi Pokémon. Nếu tọa độ ngang và dọc không đổi thì giữ hướng cũ.
- color ball.lua — đọc 10 kiểu và giá từ Lua, dùng ảnh vật phẩm gốc, cho xem giá và xác nhận trước khi đổi. Không tính tiền lại cho kiểu đang dùng. Giao dịch dùng phiên Lua hiện có.
- saffari.lua — xác nhận vé 500 xu và 30 Safari Ball, kiểm tra Pokémon đang được gọi, tiền và chỗ trong túi trước khi chạy Lua. Điểm đến 975,756,7. Đây là cải tiến giao diện dịch vụ đã có.
- Sau khi build, chạy `node tests/source-interactions-browser.cjs` để kiểm thử trên map hiện tại. Bài thử di chuyển nhân vật đến gần NPC, kiểm tra hủy và mua bóng Love, tải lại save, từ chối khi chưa gọi Pokémon, vào Safari và thử một cầu thang từ hướng tây. Dùng tests/npc-transactions-browser.cjs để kiểm tra giá từng kiểu bóng.

## Lệnh hướng và dịch vụ Đấu trường thời gian

- Dữ liệu gốc nằm trong `assets/content.json.gz.b64`, các mục talkactions/scripts/direction.lua, talkactions/scripts/dttg point.lua và npc/scripts/time maker.lua.
- Giữ nút Other để mở Lệnh Pokémon. Bốn hướng Bắc, Đông, Nam, Tây tương ứng ID 0–3 của t1–t4. Sau 100 ms kiểm tra lại Pokémon đã gọi, trạng thái và giới hạn ra lệnh trước khi xoay. Không thay đổi đường đi hay lệnh chiến đấu.
- Tại NPC giữ đấu trường, xem điểm theo storage 60010, mốc thưởng kế tiếp theo 50014 và ẩn/hiện danh hiệu theo 60011. Hộp số dùng chung với shop và kho. Nút OK chỉ chọn số lượng, cần xác nhận riêng để đổi. Phiên Lua thực hiện trao thưởng và trừ điểm. Không thêm trường lưu.
- [Kiểm tra giao diện](../tests/arena-services-browser.cjs) thử mốc đầu, danh hiệu, giới hạn số lượng, đổi điểm, mở lại save và các hướng. [Kiểm tra Lua](../tests/npc-content-browser.cjs) thử cả tám mốc.

## Hạng mục cần xử lý

| Ưu tiên | Đối chiếu | Cách xử lý và tiêu chí kiểm tra |
|---|---|---|
| 1 | dough.lua chuyển 2693 thành 2689 (vani chorrus) trên lò 1786, 1788, 1790, 1792. Đã thêm tương tác cạnh lò và giữ SID khi xuất map. | Chỉ thử với vị trí và vật phẩm mô phỏng. Cần xuất lại từ OTB gốc để có hình hai vật phẩm, xác minh vị trí thực và nguồn bột. Bếp Mite 1460/1462/1464 không thay thế lò. Hiệu ứng gốc 15 thuộc danh sách chặn hiệu ứng bắt bóng nên không mở khóa. |
| 2 | actions/scripts/quest/000.lua thiếu thuộc tính Pokémon thưởng, UID 1000 không có vị trí trong bảng mapItems. Runtime chặn nhận. | Cần vị trí, loài, cấp và thuộc tính phần thưởng đã xác nhận. Khi có đủ, kiểm tra đội đầy, PC đầy, lưu v1 và chống nhận hai lần. Không lấy rương trang trí thay thế. |
| 2 | Bill (Julian) có 15 nhóm thưởng, thiếu bảng Steel và Dark. Helix (Blake) dùng đội hình offline vì thiếu định nghĩa gốc. | Tìm bảng thưởng và helper gốc trước khi đổi. Tách nhóm thưởng khỏi 17 chuyên môn. Kiểm tra phí, khóa, hủy và thử lại. |
| 3 | citizen.lua và decay.lua có trong kho. Kiểm kê bản đồ gốc không thấy vị trí ban đầu cho 1387 và 293/461. | Quét lại các SID trong bản đồ Studio trước khi kết luận thiếu. Không tự đặt ô hồi sinh hoặc bẫy. |
| 3 | Trang phục có 44 cặp, 2 miễn phí, 18 bán, 24 chưa xác minh được cơ chế trao gốc. | Đối chiếu từng storage với cơ chế offline hiện tại. Trong 24 có 18 mục Clan (111–128) và 132 đã có quy tắc đủ huy hiệu. Không coi cả 24 là bị khóa. Xem [Clan](CLAN-QUESTS-OFFLINE-036.md). |

## Không tự bổ sung nội dung

- Ronny (Miles) có nhánh thuê ghi bảo trì ngay trong nguồn. Đã xác nhận Ly Ly (Violet) đặt cờ 99998 để Roa (Reed) mở Soul Town. Có nút riêng cho cả năm điểm, các tuyến City 1–4 kiểm tra 13504–13507. Phí offline hiện có 200 xu. Không thêm phần thưởng hay trường save. [Kiểm thử thuyền](../tests/ferry-browser.cjs) · [Kiểm thử lò](../tests/oven-browser.cjs).
- PvP tại vùng online của máy chủ và đấu LAN là hai phạm vi khác nhau. Không kích hoạt PvP trực tuyến từ ô map.
- Rương Venom UID 55003 thiếu trên bản đồ gốc nhưng đã có liên kết được duyệt tại 1273,964,9. Chromium kiểm tra được. [Cơ chế](../src/map-chests.js).
- Coliseum có luật 15 đợt. Đã thử vào sảnh, bắt đầu, lưu, tải lại, cấm bắt và thoát. Chưa đi hết 15 đợt bằng tay hay kiểm hết boss, dungeon và vùng bí mật.
- Đã kiểm tra bốn cặp GLSL và xem thử trên map, trang phục. Chưa xác nhận thời điểm kích hoạt trùng engine PC. 34/38 bộ Surf chỉ có một khung hình trong tài nguyên gốc.
- Đã chạy kiểm tra sự kiện âm thanh, cảnh và nhạc. Chưa đối chiếu nghe từng âm với client gốc. Tài nguyên có trong kho không đồng nghĩa phải đưa vào gameplay.

## Bằng chứng và cách chạy lại

[31 script NPC](generated/npc-source-coverage-036.json) · [53 script, 210 liên kết hành động](generated/registered-action-status-036.json) · [Kho tài nguyên PC](generated/original-client-inventory.json). Các sổ cũ mô tả mốc lịch sử. Kiểm tra runtime trước khi suy luận từ mục chưa hoàn thành.

Đã chạy đạt 5 công cụ, 15 lệnh kiểm thử Node (gồm 52 trường hợp hiệu ứng vật phẩm) và 5 lệnh Chromium (gồm 325 kiểm tra master-lock). Đây là bộ kiểm tra có chọn lọc. Dùng checkout sạch đã chuẩn bị tài nguyên và dist, vì công cụ có thể ghi lại báo cáo. PowerShell từ thư mục kho:

```powershell
foreach ($name in 'registered-actions','npc-coverage','wardrobe-unlocks','graphics-source','restoration') {
  node "tools/audit-$name.cjs"
  if ($LASTEXITCODE) { throw $name }
}
foreach ($name in 'map-chests','clans','coliseum','content','npc-actions','npc-rewards','item-effects','native-shaders','quest-return','restoration','gym-progress','audio-events.test','audio-scenes.test','audio-music-scenes.test','source-movements') {
  node "tests/$name.cjs"
  if ($LASTEXITCODE) { throw $name }
}
foreach ($name in 'map-chests','master-lock','npc-events','coliseum','native-shaders') {
  node "tests/$name-browser.cjs"
  if ($LASTEXITCODE) { throw $name }
}
```

## Rà soát bổ sung cho Build 38

Hai nguồn content.json.gz.b64 và source-item-actions-036 có 157 và 53 script, trùng 26 đường dẫn sau khi bỏ tiền tố data/. Danh mục dưới đây ghi phạm vi đối chiếu, chưa chứng nhận tương đương toàn bộ máy chủ PC.

- **lib (29)** · 000-constant, 001-class, 002-wait, 004-database, 011-string, 012-table, 031-vocations, 032-position, 033-ip, 034-exhaustion, 050-function, 100-compat, area function, bbtk function, change ball, doDamageElement, game rate, getDamageElement, gym lib, move box, move dex, move effect, move info, poke exp, poke info, poke name, pokedex, rank, vocation
- **npc (31)** · bike, bill, buy pkm, casino, champion booster, clothes, clothes vip, color ball, default, direction, eltie, flint, gym, heal, helix, hugh, lock ball, ly ly, mark, mite, pokemon start, rikando, roa, ronny, saffari, sell eevee, sell magikarp, shiko, suny, time maker, videl
- **actions (35)** · boost machine, casino, changegold, computer, door/crystal door, door/dark abra door, door/doors, door/winter door, goback, item/ball, item/bike, item/evolution, item/medicine, item/package, item/potion, item/pro box, item/rare candy, item/revive, ladder stair, moves, quest/000, quest/dark abra, quest/desert, quest/dive, quest/ice, quest/pewter, quest/valley, quest/venom, tool/auto loot, tool/dexinfo, tool/fishing, tool/order, tool/pokedex, tool/rope, video game
- **movements (18)** · anti nil, citizen, closingdoor, decay, deportrait, dough, first poke, fly, portrait, pvp, snow, surf, surfcancel, teleport, tiles, underwater, valley, walkback
- **creaturescripts (21)** · addoption, advancesave, auto loot, coliseum, fly system, goback, guildmotd, gym, idle, login, look, move item, mspawn, player, pvp, reportbug, shiny, shredder team, system, wild rechange, wild respawn
- **talkactions (50)** · add, animatedtext, animationeffect, broadcast, cd, clean, closeopen, configinfo, createitem, direction, dive, dttg point, flydown, flyup, gamemaster, gethouse, houseinfo, kick, leavehouse, magiceffect, masskick, mode, moves, multicheck, newtype, notations, owner, player online, playerinfo, pokedex, promote, pvp, raid, reload, remove, reports, save, shutdown, storage, summon, teleport, teleporthere, teleportmaster, teleportsend, teleporttiles, teleportto, teleporttown, test123, unban, waypoints

- Pokédex hiển thị hệ số nhận sát thương của 17 hệ sau khi mở khóa. Thông tin Pokémon đang ra sân đọc trạng thái hồi của chiêu chủ động.
- Túi hiển thị giá tham khảo theo số lượng từ creaturescripts/scripts/look.lua. Có 73 mã riêng biệt. Mã 12979 dùng khai báo cuối 1.000 xu. Giá giao dịch của NPC giữ nguyên.
- Điều chỉnh theo yêu cầu riêng của người chơi. Khi mục tiêu xỉu, bấm chiêu đang hồi chuyển sang mục tiêu sống hợp lệ, tránh Shiny. Nếu không có mục tiêu thay thế thì giữ lựa chọn bắt. Khi không có mục tiêu sống, Pokémon đang ra sân có thể dùng bị động theo điều kiện gốc vào quái vừa gây sát thương trong 5 giây. Không bật chế độ tự đánh toàn bản đồ.
- Chưa port lệnh quản trị máy chủ, dữ liệu nhà trực tuyến hay đồng hồ thôi miên riêng của PC. Giữ các mục thiếu bằng chứng ở trên và để lò cho đợt sau.
- Kiểm thử bổ sung bằng tests/cooldown-basic-browser.cjs và tests/owned-passives.cjs.
