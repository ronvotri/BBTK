# BBTK Map Studio — Handoff: Smart Region Import & Asset Sync
Ngày: 2026-12-11. Trạng thái: **đề xuất/yêu cầu bàn giao, chưa triển khai, chưa QA**.
Phạm vi: phiên làm việc Map Studio. Phiên gameplay BBTK tiếp tục phát triển tính năng game, không trực tiếp chỉnh địa hình hay editor trong đợt này.

## 1. Yêu cầu của owner và mục đích
Owner muốn lấy **chỉ một phần bản đồ** (Danger Room, hang động, thành phố, đảo, phòng nhiệm vụ...) từ một Pokémon OT khác, mở map nguồn trong editor, chọn vùng, copy sang map BBTK và tự đồng bộ các tài nguyên thiếu. Không nhập nguyên server, không ghi đè map/game hiện tại. Mong muốn thao tác trực quan như copy/paste; Map Studio tự phân tích tài nguyên, giảm tối đa công sửa ID bằng tay.

Tên đề xuất: **Smart Region Import & Asset Sync**. Đây là yêu cầu thiết kế để phiên chuyên Map Studio tiếp tục thảo luận/triển khai, chưa phải thông báo tính năng đã hoạt động.

## 2. Checkpoint và giới hạn đã xác minh
- Repo: https://github.com/ronvotri/BBTK ; Map Studio PR #88; gameplay integration PR #92.
- Nhánh Studio tại thời điểm bàn giao: feature/studio-terrain-uid-20261211, head 4c99e526dbd4084dcd2dd01f5b9dbf99a01c093d. Đọc head mới nhất khi bắt đầu; không reset nhánh hay dùng checkpoint cũ ghi đè.
- Build 30 gameplay candidate b1dbf9f4050d8f21c1264823b1cd2cf209433515 đã PASS tất cả job run 48763478258. Giữ nguyên artifact Build 30; tính năng mới hướng Build 31 hoặc kế hoạch owner chốt sau. Không phát hành tự động.
- Map Studio world-v3 hiện hỗ trợ sửa địa hình dùng tài nguyên gốc, tường/đồ vật, cầu thang, teleport, PC/depot, NPC/spawn đã có source và một số UID nhiệm vụ được xác minh. Tài liệu: docs/MAP-STUDIO-WORLD-3.md, docs/MAP-STUDIO-PORTABLE-2.md.
- Editor DME có quy trình chọn vùng/copy-paste, nhưng chưa xác minh clipboard liên map hoặc giữa hai tiến trình của bản tùy chỉnh và chưa chứng minh import khác client profile. Không hứa Ctrl+C/Ctrl+V khác server hoạt động an toàn.
- Editor hiện được quản lý qua E:/BBTK-Map-Studio/BBTK-Map-Studio.cmd. Đọc config và guide local hiện hành; không sửa nguồn gốc read-only. Chỉ Working-World là map chủ dự án được phép chỉnh.
- Không thể coi hai item ID giống nhau ở hai server là cùng item. Client ID, server ID, sprite frame, flags, metadata, OTB/DAT/SPR và XML phải đối chiếu.

## 3. Workflow mong muốn
1. Chọn thư mục nguồn OT và đúng client profile; mở map OTBM nguồn **read-only**, có preview/zoom/tầng.
2. Chọn vùng bằng rectangle/brush, hỗ trợ nhiều tầng; hiển thị kích thước, số tile/đồ vật và phạm vi z.
3. Phân tích trước khi paste: lập danh sách dependency, các resource tái sử dụng/thiếu/không tương thích/xung đột, lối ra vào và teleport. Không tự ghi file khi scan.
4. Chọn các lớp nhập: mặc định địa hình, vật trang trí/tường, thuộc tính vật cản và cầu thang trong vùng. Spawn Pokémon, NPC, house/town, UID/AID/quest/action/script mặc định tắt; teleport phải được kiểm riêng. Nếu bỏ lớp nào, báo các phụ thuộc liên quan.
5. Đối chiếu tài nguyên nguồn và đích, tạo kế hoạch remap, preview kết quả trước khi xác nhận.
6. Chọn điểm dán và tầng đích trên bản sao Working-World; dịch tọa độ nhất quán. Mặc định chỉ dán vào vùng trống, không overwrite tile đã tồn tại. Có xem trước xung đột; overwrite chỉ sau khi owner duyệt rõ ràng.
7. Backup + transaction: nhập vùng và tài nguyên cần thiết vào staging, xác minh rồi mới commit đồng bộ map/sidecars/catalogue. Có Undo/Redo, rollback hoàn chỉnh nếu bất kỳ bước nào thất bại.
8. Save → Local Build Test theo pipeline Studio → kiểm gameplay thật → chỉ publish khi owner duyệt riêng. Bản đồ gốc, bản cũ đang hoạt động và save hiện tại luôn giữ được.

## 4. Smart Asset Sync — quy tắc đề xuất
- Không copy đè nguyên DAT, SPR, items.otb, items.xml, monsters.xml hay toàn bộ data/server nguồn. Chỉ nhập dependency cần cho vùng đã chọn, từ nguồn user có quyền sử dụng.
- So khớp theo dữ liệu/đặc tính thực tế: sprite/frames, dimensions, layers/patterns/animation, blocking/walk, ground, stack order, floorchange, các thuộc tính OTB/XML liên quan. Cùng pixel không đủ nếu semantics khác. ID trùng không phải bằng chứng tương thích.
- Tái sử dụng mục đích tương đương đã xác minh; item khác ID nhưng tương đương thì remap. Asset thiếu và có format tương thích thì bổ sung dưới ID mới không xung đột, cập nhật đồng bộ danh mục editor + runtime export. Giữ ổn định mọi ID/asset hiện có; không thay đổi appearance của vùng ngoài selection.
- Nếu tài nguyên thiếu trên disk, cần xác định đúng file và dependency nguồn trước. Không tự tìm tải tài nguyên không rõ nguồn, không bịa sprite/flags, không silently bỏ qua tile. Định dạng mã hóa/phiên bản client không hỗ trợ, ID space hết, dependency không đầy đủ hoặc match mơ hồ: dừng với báo cáo chi tiết và tùy chọn xử lý thủ công.
- Tạo manifest import: nguồn, phiên bản/profile, hash, mapping source server/client/sprite ID → target, số lượng imported/reused/unresolved, vị trí/offset, policy và quyền sử dụng nguồn. Giữ stable mapping cho các lần import sau; tránh duplicate tài nguyên.
- NPC/monster: chỉ nhập nếu cấu hình, look/sprite, template, loot/skills và hành vi cần thiết có thể được kiểm chứng/được hỗ trợ. Không coi copy XML/Lua là game đã hỗ trợ NPC mới. Phase đầu ưu tiên chỉ geometry.
- UID/AID: không copy nguyên ID nhiệm vụ từ OT khác. Kiểm uniqueness, semantics và binding thực tế. Mặc định loại khỏi import hoặc yêu cầu owner phê duyệt mapping/handler. Không thực thi Lua/script chưa review, không mang database/account/config/secret vào BBTK.
- Teleport/cầu thang: remap tọa độ x/y/z nội vùng theo offset; destination ngoại vùng phải được owner chọn lại hoặc vô hiệu hóa có cảnh báo, không giữ đường dẫn vô tình tới khu quest cũ. Kiểm collision, tile walkability, đường ra, tầng và landing hợp lệ. Xử lý cả UID/house/town/spawn sidecar nếu các lớp đó được bật.

## 5. Danger Room — use case đầu tiên
- Kết quả audit Build 30: 9 Clan Kanto, 36 lần nâng rank, thu thập → bắt → săn hai hệ → vượt 2 đội khác nhau → nhận rank. Trial hiện là sandbox dùng sân practice (1168,292,13), bốn đội Brock/Koga/Lt. Surge/Erika, mỗi trận 20 phút, cấp 90 hoặc 100. Không có Danger Room riêng được liên kết; không kết luận về địa hình chưa export trên máy owner.
- Nguồn: docs/CLAN-QUESTS-OFFLINE-036.md, assets/clan-quests-036.json, src/clans.js, src/practice.js.
- Tham khảo PXG: https://wiki.pokexgames.com/index.php/Danger_Room ; phòng theo Clan, có đàn quái/boss. Thiết kế BBTK mới chưa chốt số phòng: 9 phòng theo Clan hoặc tái sử dụng các phòng hệ là phương án thảo luận, không đồng nhất hai quota hunt với hai phòng thử thách.
- Nguồn OT tiềm năng, chưa xác minh đầy đủ Danger Room: PokeHash by Morduk (https://xtibia.com/en/forum/topic/260134-pokehash-by-morduk-open-source-server-clean-estavel/), PokeGypt (https://github.com/Lord1Egypt/PokeGypt, data/world/global_dash.otbm), Pokemon EX 2.0 (https://github.com/sirninja/poketibia, map OTBM). Pokemon Dash Advanced 2015 cũng là đầu mối tham khảo. Không khẳng định các nguồn này đã có Danger Room dùng được. Kiểm bản map thực tế, sidecars, assets và license trước khi import.
- Lần đầu chỉ lấy địa hình/trang trí tương thích, có thể test một vùng nhỏ. Owner bố trí quái/boss, cửa, điểm vào/ra sau. Gameplay Clan/Danger Room mới sẽ được bàn riêng ở phiên phát triển BBTK, dùng anchor/metadata do phiên Map Studio cung cấp.
- Flight Zones (No Landing/No Fly): nhiệm vụ editor liên quan đã bàn riêng; nếu được triển khai, tích hợp metadata vùng khi import và test chống bypass hạ cánh. Không giả định đã có hoặc tự tô các khu chưa được owner duyệt.

## 6. Acceptance / QA trước khi dùng thật
- Same-profile và cross-profile fixture có ID giống/khác, sprite thiếu, cùng sprite khác blocking; multi-floor, rectangle và selection rời rạc, nested objects và metadata.
- Kiểm preview mapping, duplicate import, stable IDs, sprite decode/editor + gameplay, collision/floorchange/teleport, tọa độ destination, vùng đích trống/overlap, external links và unsupported script/UID. Test input hỏng/thiếu và rollback không ghi dở.
- So sánh mọi tile/asset ngoài vùng, source/target trước và sau. Không đổi original/baseline. Kiểm map hash và source proof, offline build/runtime, save1, NPC/quest/service đã tồn tại, auto-update packaging không bị thay đổi.
- Chạy local Build Test trong map thử riêng; chưa đưa fixture vào Working-World/production. Handoff báo số tile, assets reused/imported/unresolved, warnings, commit/branch và kết quả kiểm thử thực tế, không chỉ UI demo.
- Đọc AGENTS.md, docs/HANDOFF.md, docs/CODEX-NEXT.md, docs/MAP-STUDIO-WORLD-3.md và docs/MAP-STUDIO-PORTABLE-2.md trước khi triển khai. Tạo feature branch riêng từ head mới nhất của Studio, đồng bộ với gameplay qua checkpoint có QA. Không merge main, không deploy/feed/update APK/PC khi chưa được duyệt.

## 7. Ranh giới công việc
Phiên Map Studio: editor, source import, remap/sync tài nguyên, map validation, placement/anchor và Flight Zones.
Phiên gameplay BBTK: cơ chế Clan/Danger Room, độ khó, đội hình, boss, thưởng, quest progression và runtime integration dựa trên map đã được xác minh. Build 30 immutable đã QA, không rebuild vì handoff này.
