# Đấu trường thời gian — source và adapter offline

Mở **Nhân vật → Đấu trường thời gian**. Pokémon đồng hành cần khỏe và cấp30 trở lên. Vào sảnh bản đồ gốc, đi qua cửa vào trung tâm để bắt đầu. Nút trạng thái nhỏ hiện đợt, thời gian và số Pokémon còn lại; chạm để rời trận và giữ điểm. Time Maker vẫn xử lý các mốc thưởng và đổi điểm theo hội thoại gốc.

## Quy tắc đã nối từ source local

- Trung tâm1168,292,13, sảnh1168,322,13;15 đợt, một người cho14 lần thử tạo Pokémon mỗi đợt. Ô chặn/đã có người hoặc Pokémon không tạo thêm quái.
- Cấp mỗi quái bằng `đợt ×10 + random(-5,5)`. Chọn Kanto1–151, trừ Articuno/Zapdos/Moltres/Mewtwo/Mew.
- Mỗi KO nhận điểm đúng bằng cấp quái, một lần duy nhất. Không cộng điểm/xu/kẹo hoàn thành đợt do adapter10-wave cũ từng tự thêm. EXP và sát thương vẫn dùng ngân sách combat offline hiện có.
- Drop2145:1/100;13077 hoặc13078:1/1000; nhánh thông báo “Rare Candy” trong Lua thực sự cấp2145 ở tỷ lệ1/2000 nên giữ đúng vật phẩm code cấp. Lua cấp1 skill try khi roll1..3000 không vượt cấp quái, với điều kiện skill level dưới250; lời thông báo gốc ghi5 không khớp code. Web tiếp tục bộ đếm thành tích đơn giản của adapter offline, tăng1 cho lần trúng này, không khẳng định đã phục dựng ngưỡng skill-try→skill-level của engine native.
- Quái của phiên mới dùng pool XML và helper/defense của AI wild đã phục dựng, gồm chiêu ngoài sáu active của Pokémon sở hữu. Các trận Gym/campaign và lượt arena cũ giữ cơ chế riêng.
- Chỉ mở đúng năm rào SID1547/CID2185 tại X1166–1170,Y309,Z13 trong phiên đang hoạt động. Không ghi thay đổi vào OTBM hay dùng hiệu ứng bắt bóng cho cửa.
- Hai sprite kim cương hiếm13077/13078 được trích ở nhánh asset riêng từ OTB/DAT/SPR gốc, có manifest/checksum/preview. Dùng frame0 thực có; không bịa frame.

Bằng chứng: [metadata runtime](../assets/source-coliseum.json), [bốn file Lua gốc có checksum](generated/coliseum-source-036.json), [manifest asset](../assets/coliseum-native-036/manifest.json), [logic tests](../tests/coliseum.cjs), [browser test](../tests/coliseum-browser.cjs).

## Khác biệt offline được giữ rõ

Server mở theo giờ lẻ, cho vào sớm10 phút và kết thúc phút25. Web dùng **phiên cá nhân25 phút thời gian chơi**, không buộc chờ đồng hồ máy chủ; bảng thông tin và pause dừng đồng hồ. Gating cấp dùng cấp Pokémon đồng hành như các adapter NPC hiện hành, không phải một engine nhân vật server đầy đủ. Menu tham gia thay cho việc phụ thuộc lịch online/video-game item. Lượt cá nhân kết thúc và trở về ngay sau đợt15; Lua online chỉ báo đợt cuối rồi đợi lịch kết thúc chung.

Save1 lưu thời gian còn lại, quái còn sống, HP và size; nạp lại không bắt đầu một phiên mới. Lượt10 đợt đã lưu trước bản này tiếp tục theo hợp đồng thưởng cũ. Rời trận/hết giờ/hoàn thành/thất bại dọn quái và storage60009; lối về tải lỗi hoặc bị chặn được giữ để thử lại, không thể ghi đè bằng lượt mới. Trạng thái Safari/PvP được kết thúc sau khi vào thành công theo Lua; không thay đổi nếu tải thất bại. Không bắt Pokémon của đấu trường.

Browser đã đi31 bước trên map gốc từ sảnh qua cửa, giữ collision và tìm lại đường quanh quái. Fixture này đóng băng đòn đánh/chuyển động địch để đo đường đi; không chứng nhận độ khó chiến đấu, chơi mới toàn tuyến hay điện thoại thật. Chạy logic/full browser và CI đúng commit trước khi công bố kết quả cuối. Raw Lua tham chiếu và source inventory không được đưa vào payload Web.

## Đấu tập NPC — adapter offline

Mở **Nhân vật → Đấu tập NPC**, chọn Brock/Koga/Lt.Surge/Erika. Đội hình và cấp lấy từ `gym lib.lua` đã đăng ký; không tạo bốn đội Gym chưa có dữ liệu rồi gọi là source gốc. Trận dùng combat/phím/cảm ứng hiện có tại sân gốc, với bản sao đội được hồi phục. Không phải NPC practice/PvP native đã tìm thấy trong server.

Mỗi trận là một `World` riêng. World thật giữ vị trí, đội, HP, cooldown và đồng hồ; sandbox không có NPC/quest encounter hay lối ra môi trường. Mọi lời gọi save/export/character-registry trong trận trả về bản sao checkpoint thật, không ghi tiến trình sandbox. Thắng không cấp huy hiệu; thua không trừ ví thật. Thắng/thua tự quay lại, hoặc bấm Kết thúc; tải vùng về thất bại giữ nút thử lại. Bản lưu không mở lại một trận tập đang dở.

Kiểm thử so sánh nguyên save1 trước/trong/sau trận và registry đang hoạt động, cả khi sandbox thay đổi tiền/đồ/EXP; thắng/thua/thoát/load retry và reload đều giữ checkpoint thật. Browser tung chiêu bằng F1 và vào/thoát bằng touch, kiểm390×844/844×390/568×320. Ca thắng toàn đội dùng fixture KO; chưa chứng nhận kỹ năng chơi thắng NPC hay điện thoại thật. Kiểm raw save trước script khởi động để tách khỏi hồi HP tự nhiên ở vùng an toàn sau reload.

[Runtime](../src/practice.js), [UI](../src/practice-ui.js), [logic](../tests/practice.cjs), [browser](../tests/practice-browser.cjs).

## Rà lại Gym/clan/PvP

[Inventory local mới](generated/feature-source-recheck-036.json) đọc1146 file Lua/XML trong `data/` và `mods/`, không đọc DB/tài khoản. `gym lib.lua` có bốn đội Brock/Koga/Lt.Surge/Erika; vocation0–19; hai chỗ ghi vocation là login và Bill. Chưa tìm được writer literal cho18 storage trang phục clan111–128. Đây là kết quả tìm kiếm tĩnh, không phải chứng minh mọi nhánh động/native không tồn tại.

PokeXGames được chủ dự án cho phép dùng làm tham khảo khi BBTK thật sự thiếu: [wiki clan chính thức](https://wiki.pokexgames.com/index.php/Cl%C3%A3s) xác nhận nhiệm vụ rank và trang phục, nhưng [Naturia hiện hành](https://wiki.pokexgames.com/index.php/Naturia_Tasks) dùng cả Pokémon ngoài Kanto/Danger Room. [League hiện hành](https://wiki.pokexgames.com/index.php/Pok%C3%A9mon_League) có đội hình và Gym thứ tám khác; không thể ghi chúng là dữ liệu BBTK gốc. [Danh sách nhiệm vụ cộng đồng thời Kanto](https://pokexgames.wikidot.com/tasks) là tham khảo lịch sử, chưa xác minh item-ID/điều kiện với BBTK.

**Chưa hoàn thành:** chuỗi nhiệm vụ chín clan rank1–5, bốn Gym bổ sung/League Champion và kết nối PvP LAN hai người. Không có lý do coi luật thưởng/đội hình chưa tồn tại trong local là đã phục dựng. UID1000 vẫn thiếu placement/phần thưởng đầy đủ. Giữ những phạm vi này trong công việc tiếp theo, tách source đã xác minh khỏi nội dung tham khảo mới.

## Checkpoint đã công bố

Runtime9195448, npm test/70 bộ browser và [CI9 PASS](https://github.com/ronvotri/BBTK/actions/runs/47490422224). Đã đưa lên [link cũ](https://bbtk-web.pages.dev/) bằng deploymente75ef415;23 file khớp build, kiểm tra actual-host và save/cache cũ/offline PASS. [Phạm vi và bằng chứng chi tiết](generated/challenges-validation-036.json). Main vẫn chưa merge ở v0.1.35.
