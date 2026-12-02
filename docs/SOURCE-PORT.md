# Chuyển nguồn sang web — 0.1.0

## Update 0.1.35

See RESTORATION-035.md for44 native wardrobe pairs,100 color-mask looks,50 newly available base looks, three external source active spells and the283-script source archive. Native frames/addons/audio limits are explicit; old skill-pending counts below are historical.


Nguồn chỉ đọc: `D:/3rd bbtk lvl`. Giữ nguyên thư mục gốc và client online. Kho GitHub BBTK là nguồn phát triển web; số liệu dưới đây lấy từ exporter và các bộ kiểm tra trong repo.

| Nhóm | Đã chuyển / cách hoạt động |
| --- | --- |
| Thế giới | 1.153.893 ô, 16 tầng, 1.990 chunk, 3.097 spawn. Giữ tọa độ, floor-change, art và NPC gốc; bổ sung Eltie và 12 NPC phục dựng. |
| Monster | 564 XML được lưu tư liệu; registry có 378 định nghĩa (gồm các khoảng level), 185 XML không được đăng ký. Chỉ có 151 bộ stats gốc hoàn chỉnh, không phải 564 loài hoạt động. Biến thể kế thừa stats/moves loài nền và dùng native outfit; Tyrogue phần thưởng được phục dựng riêng. |
| Hình ảnh | 203 effect, 451 outfit, native item art/flags, sprite PMD năm trạng thái cho 151 loài. Bộ native nạp khi dùng và cache có giới hạn. |
| Lua và đăng ký | Lưu 157 script, 36 action registration, 234 movement registration, 852 đồ vật aid/uid và 264 block move. Đây là đầu vào/tham chiếu; runtime JS triển khai hành vi offline, không tự chạy nguyên TFS. |
| Di chuyển | Surf, Fly, Ride, Dive theo nhiệm vụ, Flash, Blink cho pet, Control Mind, rope, rods, Dig/Headbutt, Cut/Rock Smash, cửa có điều kiện, thang, PC và console. Giữ chống đi chéo xuyên góc, không cho pet/wild dùng ô bay ảo của người chơi. |
| Items/NPC | Tiến hóa, Trade Item, revive/medicine, Boost cap50 sau Eltie, Candy +1 cấp, hộp theo hệ, đồ nội thất đóng gói có thuộc tính, xe đạp, outfit, biệt danh/đổi tên move, Casino, Safari, Mark/Flint, PC. Giao dịch lỗi khôi phục trạng thái. |
| Cốt truyện | Oak, Eltie, Shiko, gym gốc và Lance/Bruno/Agatha/Lorelei–Jimmy/Athena. Rương thật giữ uid/level/stage, thưởng một lần; vòng đấu Coliseum 10 đợt lưu tiếp. |

## Chỗ phục dựng và điều chỉnh có chủ đích

Nguồn cũ có door Crystal Onix/Dark Abra trỏ tới tọa độ không tồn tại và không có placement cửa đó trong map. Elite Four/Athena thiếu NPC/script liên kết. Web phục dựng NPC ở nền đi được, có chỗ đứng tiếp cận, mở các trận Crystal Onix/Dark Abra trực tiếp tại NPC; không quảng cáo các tọa độ hỏng là vùng chơi được. Đội hình sáu võ sĩ, duel Helix/Shiko và Tyrogue dùng cấu hình local trong `src/campaign.js`/`src/content.js`.

Sửa nhánh Helix bị `itemid >= 0` làm return trước mọi hội thoại, tên ball viết sai, heal.lua thiếu town ở tọa độ NPC, Casino thiếu tiền và slot tên chiêu Videl. Các bản sửa nằm trong adapter, không ghi đè nguồn D:.

Chuyển thiết kế chiến đấu sang sáu active + bốn passive theo yêu cầu chủ dự án; cooldown, sát thương, status và phần thưởng được cân bằng cho chơi đơn. Không chạy nguyên mọi hàm `doDamage*`/summon/địa hình của TFS. Rare Candy tăng một cấp thay vì gian lận tăng hàng trăm cấp. Boost tối đa50. Trade evolution được nối bằng Trade Item. Giá món bổ sung ở Mark chặn vòng mua rẻ/bán đắt với Flint. Nguồn `shiny.lua` không sinh shiny thực tế; không thêm tỉ lệ shiny giả.

## Kiểm chứng

- `tests/content.cjs`: registry/effect, tiến hóa/save, hồi sinh/chữa, Boost, Surf/Fly/Dive, Blink/Control Mind, fishing, nhiệm vụ/rương trên map thật; 100 Dark Abra, thưởng Elite Four/Athena một lần; nội thất thu hồi và đấu trường mười đợt có reload.
- `tests/npc-content-browser.cjs`: lời chào/các lượt chung của 27 script; nhánh thật Bill, Helix, Suny, Videl, Flint, Casino, Rye, Mite, Safari; chặn giao dịch thiếu tiền và giữ thứ hạng Elite khi đổi hệ.
- Browser suite cũ giữ kiểm tra Eltie/Shiko/Brock, ball success/failure, PC overflow, Mark, loot, HUD sáu ô, mobile/zoom và reload mất mạng. `tests/content-browser.cjs` kiểm tra Other giữ/chạm, bay, native portrait và effect.
- `tests/balance.cjs` chạy tick/cast/AI thật, không chỉ so công thức. Kết quả và phạm vi scenario: `docs/generated/balance-trials.json`.

Phạm vi tự động không phải chứng nhận đã đi bộ hết mọi tuyến map, thử mọi tổ hợp 264 chiêu, mọi nhánh hội thoại và mọi thiết bị. Không đưa database/tài khoản, máy chủ, admin, login, shop trả phí hoặc PvP vào game offline. XML không có registry/stats và tọa độ thiếu trong bản gốc vẫn là dữ liệu tham chiếu; không đánh dấu chúng đã chơi được.

Tái tạo: `python tools/export-content.py "D:/3rd bbtk lvl"`, `python tools/export-field.py "D:/3rd bbtk lvl"`, `npm test`. Metadata import tại `docs/generated/content-import.json`; kiểm kê SHA-256 gốc tại `docs/generated/source-port.json`.
