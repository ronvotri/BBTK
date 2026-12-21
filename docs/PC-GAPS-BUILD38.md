# Đối chiếu tính năng PC gốc với BBTK trên nhánh Build 38

Mốc mã cfd0199, kiểm tra bản dist cục bộ. Dữ liệu đối chiếu là bản lưu Lua/XML, DAT/SPR và danh mục trong kho. Chưa chạy máy chủ PC gốc song song. Không dùng số script để suy ra phần trăm hoàn thiện. Các ID bên dưới là khóa nguồn, không đổi theo tên hiển thị.

## Hạng mục cần xử lý

| Ưu tiên | Đối chiếu | Cách xử lý và tiêu chí kiểm tra |
|---|---|---|
| 1 | movements/scripts/dough.lua có sự kiện đưa vật phẩm vào lò. Điều khiển offline thiếu thao tác thả đồ xuống đất tùy ý. | Đọc lại điều kiện lò, nguyên liệu, thành phẩm và tìm vị trí lò hợp lệ trước khi triển khai. Đề xuất tương tác trực tiếp cạnh lò. Thử thiếu nguyên liệu, túi đầy, bấm đôi và tải lại. |
| 2 | actions/scripts/quest/000.lua thiếu thuộc tính Pokémon thưởng, UID 1000 không có vị trí trong bảng mapItems. Runtime chặn nhận. | Cần vị trí, loài, cấp và thuộc tính phần thưởng đã xác nhận. Khi có đủ, kiểm tra đội đầy, PC đầy, lưu v1 và chống nhận hai lần. Không lấy rương trang trí thay thế. |
| 2 | Bill (Julian) có 15 nhóm thưởng, thiếu bảng Steel và Dark. Helix (Blake) dùng đội hình offline vì thiếu định nghĩa gốc. | Tìm bảng thưởng và helper gốc trước khi đổi. Tách nhóm thưởng khỏi 17 chuyên môn. Kiểm tra phí, khóa, hủy và thử lại. |
| 3 | citizen.lua và decay.lua có trong kho. Kiểm kê bản đồ gốc không thấy vị trí ban đầu cho 1387 và 293/461. | Quét lại các SID trong bản đồ Studio trước khi kết luận thiếu. Không tự đặt ô hồi sinh hoặc bẫy. |
| 3 | Trang phục có 44 cặp, 2 miễn phí, 18 bán, 24 chưa xác minh được cơ chế trao gốc. | Đối chiếu từng storage với cơ chế offline hiện tại. Trong 24 có 18 mục Clan (111–128) và 132 đã có quy tắc đủ huy hiệu. Không coi cả 24 là bị khóa. Xem [Clan](CLAN-QUESTS-OFFLINE-036.md). |

## Không tự bổ sung nội dung

- Ronny (Miles) có nhánh thuê ghi bảo trì ngay trong nguồn. Ly Ly (Violet) có lời chào và cờ 99998, chưa thấy chuỗi tiếp. Không tự tạo phần thưởng.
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
