# Bàn giao BBTK v007 — 2026-11-30

Working copy: `work/BBTK-web`. Không chỉnh D:/3rd bbtk lvl hoặc E:/PokeXGames.

## Đã làm

HUD gọn cho PC/mobile, 5 active tối đa và passive có giới hạn; giữ cooldown theo Pokémon/dạng và save v1. Dữ liệu đầy đủ 1.153.893 ô, 16 tầng, 83 NPC gốc, 3.097 spawn, spatial paging 32×32. Thêm Eltie bị thiếu spawn bằng outfit gốc, vị trí mới gần Oak. Nạp NPC Lua cục bộ; kiểm tra Eltie/Shiko/Brock và rollback. Build gồm HTML + asset content-hash dưới 25 MiB/file. Offline website bằng service worker.

## Kiểm chứng

`npm test`: logic, map gốc, combat/follow/path, town/save migration, 151 profile, cooldown swap/save, mọi ô/chunk/art và các điểm đổi tầng.
`npm run test:browser`: mobile dọc/ngang/tablet/PC, hai ngón tay, menu, save import/export, Lua Eltie, Shiko và Brock; website reload không mạng vẫn giữ save. Chưa kiểm tra máy thật. Báo cáo chào NPC giữ rõ phạm vi; heal.lua gốc gặp tọa độ town không có trong bảng, nên gameplay hồi phục dùng adapter local; direction.lua chỉ có onThink và không phải NPC hội thoại.

## Chưa thể coi hoàn chỉnh

Thiếu NPC/script cho Elite Four và Athena ngay trong nguồn cũ. Còn các action map/cửa/boost, nhánh đổi dạng, vật phẩm, surf/fly và một số API NPC. Phần chưa hỗ trợ báo lỗi và rollback. Không đánh dấu toàn bộ cốt truyện đã hoàn thành. Sát thương/support/passive là thiết kế thử mới, chưa cân bằng đầy đủ.

## Xuất bản và tiếp tục phát triển

Cloudflare Pages project `bbtk-web`, production branch `main`. Chủ dự án đã báo thêm CLOUDFLARE_ACCOUNT_ID/API_TOKEN vào GitHub repository secrets. Workflow kiểm tra logic, mobile/browser, NPC Lua và offline cache trước khi deploy. Chỉ coi đã xuất bản khi job deploy thành công và URL trả về truy cập được; build thành công hoặc đã thêm secrets chưa chứng minh deploy thành công.

Lần chuẩn bị trước từng bị auto-review chặn vì workspace hết credits; kết nối GitHub đã ghi được trở lại trong lần tiếp tục này. Checkpoint upload ngoài repo: `outputs/BBTK-v006-Publication-Resume.json`, không chứa token. Sau khi các blob đủ, tạo tree/commit và update main bằng expected_sha, không force push. Giữ nội dung remote khác nếu main đã thay đổi.

Game dùng Cloudflare theo lựa chọn của chủ dự án. Không publish Sites. Không trích token OAuth trên máy hoặc đưa credentials vào source. Xem docs/CLOUDFLARE.md; nếu CI báo thiếu/quyền sai thì kiểm tra tên repository secrets và đúng tài khoản chứa bbtk-web. Trạng thái xuất bản thực tế nằm ở GitHub Actions/Cloudflare, không suy diễn từ tài liệu này.

Loot gốc nằm trong creaturescripts/scripts/addoption.lua, không nằm trong monster XML. Đã import 139 bảng loot vào assets/story-rules.json bằng tools/export-story-rules.py. Runtime merge overlay này vào world pack. Test Shiko xác minh nhận/giao 20 lava+500 essence, hai đợt săn đúng số lượng, phần thưởng và chống nhận trùng.

## v007 — phản hồi chơi thử của chủ dự án

Giữ KO-first: `alive=false, fainted=true` tồn tại 45 giây trên đất, vẫn chọn được nhưng không còn đánh/phản công; một lượt thử bắt, thất bại hoặc hết hạn thì ẩn, respawn sau 60 giây. Reward/quest chỉ tính lúc đánh bại một lần. C không trừ bóng cho mục tiêu còn tỉnh, khác tầng, ngoài tầm/tường chắn hoặc hết hạn. Gym không được bắt.

HP thường dùng maxHp theo HP/DEF loài, HUD hiển thị tỷ lệ đúng. Wander ngắn quanh spawn (3 ô), không xuyên tường/NPC/người chơi/Pokémon khác hay tự đi qua cầu thang. Bản render hiển thị cả Pokémon đã xỉu; Hurt frame tĩnh nằm nghiêng để thể hiện KO.

Avatar cũ lấy nhầm lookType 128 cưỡi Arcanine. `assets/player-sprites.json` xuất lookTypes 159/160 từ game gốc (default trong outfits.xml), Node build dùng 159. Công cụ tái xuất: `python tools/export-player.py <game-folder>`; không cần game gốc để build thường.

Renderer vẽ tầng 7 lên dần đến tầng đang đứng khi z<7, chiếu lệch 1 ô mỗi tầng và phủ lớp xám .22 cho nền dưới; tầng hiện tại không bị nhuộm. Loader preload và giữ các tầng nhìn thấy trong cache (giới hạn 96 vùng). Tests kiểm tra pixel nền thật khi ở tầng 6, pose/capture và chuyển động.

`npm test` và `npm run test:browser` có thêm wildlife logic/visual regression. Xem test-results/v007-fainted.png và v007-upper-floor.png sau browser checks. Chưa kiểm tra điện thoại thật hoặc cân bằng mọi loài/boss.

## v008 — Pokébag / mobile / bản đồ

Thêm assets/items.json (83 icon từ OTB/DAT/SPR gốc, nhãn UTF-8 đã sửa), src/items.js và bag-ui.js. Năm ô nhanh là vật phẩm riêng, không đổi năm active. Save v1/story lưu quickSlots, bagInitialized và potionCooldown còn lại; bóng dùng chính world.balls. Tặng ba Potion một lần, hồi tức thời 20%/8 giây (giá Mark 5 xu), chặn trong gym. Potion lớn có metadata nhưng chưa thêm nguồn rơi/shop. Nhiệm vụ vẫn dùng inventory ID gốc.

map-ui.js đọc palette/chunks cục bộ, mini 45×45 ô, full map một pixel/ô và cache tối đa hai tầng; đánh dấu người chơi/NPC. Chưa có tìm đường từ full map. Menu chứa Pokédex, minimap tròn thay vị trí nút cũ; chạm hamburger nhỏ để mở menu.

Mobile tile 40/48 CSS pixel, screen() snap về pixel canvas, không bật smoothing; test địa hình phẳng với camera lẻ tại DPR 3 không còn khe. Living/fainted dùng cùng ellipse bóng. Tắt highlight vuông mặc định khi chạm nút.

Settings thêm fullscreen (request trực tiếp theo cử chỉ), số v0.0.8, cập nhật SW có chấp nhận/lưu trước reload; manifest display fullscreen. Không cam kết fullscreen trên mọi iOS/browser. Không xóa save. tests/items.cjs và bag-map-browser.cjs kiểm tra count/save/cooldown/proximity, thao tác gán/dùng thật, full map đổi tầng/zoom/pause, fullscreen hoặc fallback, ellipse và pixel seams. Test emulation chưa thay thế thiết bị thật.

Re-export icon: python tools/export-items.py <game-folder>. Node build không cần thư mục game gốc/Pillow.
