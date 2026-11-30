# Bàn giao BBTK v012 — Other, UI theo hệ và danh mục chuyển nguồn

Working copy: `work/BBTK-web`. Không chỉnh D:/3rd bbtk lvl hoặc E:/PokeXGames.

## Đã làm

HUD gọn cho PC/mobile, 6 active tối đa và passive có giới hạn; giữ cooldown theo Pokémon/dạng và save v1. Dữ liệu đầy đủ 1.153.893 ô, 16 tầng, 83 NPC gốc, 3.097 spawn, spatial paging 32×32. Thêm Eltie bị thiếu spawn bằng outfit gốc, vị trí mới gần Oak. Nạp NPC Lua cục bộ; kiểm tra Eltie/Shiko/Brock và rollback. Build gồm HTML + asset content-hash dưới 25 MiB/file. Offline website bằng service worker.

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

## v009 — bố cục / thao tác / đội và Pokédex

Bỏ cụm touchActions bốn nút. src/hud.css tạo bố cục icon gọn, skill vuông không tên/khung ngoài; src/hud-ui.js quản lý ô bóng nhắm mục tiêu và cửa sổ bagDialog độc lập. Nút nói chuyện theo NPC gần, inspectPet theo góc nhìn dot > .8 trong hai ô, cùng hàng trên item/skill. Menu vẫn giữ team settings hỗ trợ cũ, nút party trái mở sáu slot riêng. party-ui.js có cửa sổ pokemonInfo, duyệt/select member độc lập với active; avatar mở active info. Chuyển Pokémon vẫn giữ cooldown/swap delay.

collection.js bọc damage để ghi story.defeated khi sống→KO, gồm gym. dexUnlocked kế thừa story.counts[key] từ save cũ. seen hoặc sở hữu không mở UI; loài khóa chỉ hiện số/? và không lọt thông tin khi tìm theo tên/hệ. Save trước khi có count theo loài không thể suy ngược từ wins. Không sửa adapter storage của NPC Lua trong bước UI này.

automation.js: autoAttack không lưu, không tự bắt/di chuyển trainer; chọn mục tiêu thường cùng tầng trong 8 ô có LOS, dùng active damage/control theo cấp/CD, basic vẫn qua engine. Trước tick kiểm tra shiny bằng flag/variant/tên trong 14 ô, hủy target/pending và tắt auto trước khi cast. Nguồn map hiện không có spawn shiny cố định; chưa port rare-shiny generation/art. Tests có fixture để xác nhận cơ chế dừng, không thêm Pokémon shiny giả vào production.

Hiệu ứng bắt xuất chỉ đọc từ gốc bằng tools/export-catch-effects.py, Lua effect serverID+1 = DAT ID. assets/catch-effects.json có 4 sheet, 43/41 frame kết quả và 12-frame trainer. Animation gồm bay bóng 300ms, effect tới 4s, flourish600ms. Kết quả capture áp dụng/lưu tức thời theo luật cũ, hình vẽ là replay. Chỉ emit khi thực sự mất một bóng; living/missing/full-team không emit. UI dùng ô bóng→chạm xác; C chỉ arm ô đã gán, không còn bắt miễn chọn item.

core DIRS tám hướng, pathfinder chặn góc walk/NPC/occupied; stepActor nhận chéo với duration chuẩn hóa. Motion.beginStep nhận độ trễ frame, frame loop giữ deadline thay vì cộng now mỗi bước. Không ghi runtime duration vào save player. Trainer art vẫn cardinal 4 hướng gốc. Chưa thay engine thành pixel collision/free movement.

Map overview dùng bounds theo tầng và canvas đúng kích thước viewport. fit/center/pan/pinch dùng transform camera thay CSS scroll toạ độ toàn thế giới; cache hai tầng. MapFit toàn cảnh khác MapCenter focus vị trí ở zoom ít nhất1. Dữ liệu cục bộ, không network.

Kiểm thử thêm assistance.cjs và hud-browser.cjs: 8 hướng, nhịp bước, dex thắng/lưu, auto pre-hit shiny stop, capture events, UI ball aiming trúng/hụt/chặn còn tỉnh, sáu slot swap, avatar/facing info, phân biệt xem/đổi, bag riêng và map vừa khung. Bộ mobile/NPC/offline tiếp tục chạy. Không coi là kiểm tra thiết bị thật hay hoàn thiện tất cả story/actions.


## v010 — chốt các góp ý mới nhất

BBTKCore xuất STEP_MS=250, ACTIVE_SLOTS=6, QUICK_SLOTS=6, MAX_MOVES=10. Motion mặc định lấy STEP_MS; beginStep bù độ trễ frame vẫn giữ, bước chéo chuẩn hóa. App giữ deadline bước và trainer foot cadence125ms. Không khóa bước engine move() theo real-time vì fixture/path/logic có thể dùng API trực tiếp; UI frame là nơi giới hạn tốc độ. Test browser đo 3–5 bước trong ~1 giây trên nền phẳng.

Combat chọn tối đa6 active và4 passive, giữ reserve theo original index. Giữ learnset gốc trong assets, reserve không có effect runtime. Cooldown bank dùng chỉ số gốc nên thêm ô6 không reset chiêu đang hồi. Ditto chỉ Transform cho đến biến dạng; dùng đúng profile6/4 của dạng mục tiêu. Pokédex/owned-info chỉ hiển thị bộ hoạt động (tối đa10), không liệt kê reserve như kỹ năng đang dùng. tests/six-skills.cjs thay tên cũ; docs/COMBAT-6-ACTIVE.md là luật hiện tại.

itemsState mở rộng5→6, giữ5 assignment cũ, slot6 null; xác nhận cấp/gán/dùng slot cuối. Bag cửa sổ độc lập với4 category, lưới có ô trống trang trí (không giả lập giới hạn sức chứa), count riêng từng stack. Header chỉ ví tiền, bỏ tổng Pokéball vì về sau nhiều loại; chưa thêm catch-rate/nguồn cung cho các loại bóng chưa port. Description tự trở về đầu khi chọn lại. Bóng dùng slot→chạm xác, không tấn công nhầm khi chạm Pokémon tỉnh.

Party quick tray dùng SVG Pokéball đồng bộ nét HUD, chỉ render Pokémon sở hữu, tối đa6 ảnh tròn có %HP/ring và active outline, không tên/cấp/info rows. Modal backdrop trong suốt, chạm ngoài hoặc Esc đóng. Avatar/facing-pet info vẫn riêng, duyệt không đổi active.

Map full-viewport, canvas bo góc, composition alpha .84, camera zoom xa mặc định .45–.65 CSS pixel/ô và focus player. Ẩn HUD dưới map. Nền ocean theo màu phổ biến tầng7 để không có mép chữ nhật ở ranh dữ liệu; các tầng khác nền trung tính. Cache2 floor vẫn giữ bounds riêng. MapFit toàn cảnh; MapCenter giữ zoom và về vị trí; kéo/pinch/resize giữ focus. Đây là bản đồ địa hình, chưa thêm nhiệm vụ/map route.

Kiểm chứng logic + browser gồm slot6/profile151 cap10, migrate save5→6, tốc độ bước, party chỉ %HP, bag categories/stack và không tổng bóng, bản đồ alpha/center, toàn bộ KO/animation/auto shiny/locked dex/NPC/offline cache từ v009. Chưa thử điện thoại thật; chưa hoàn tất toàn bộ story/cân bằng/sinh shiny.


## v011 — PC / shop / loot / viewport và theme

services.js bọc addItem chỉ khi reason được chỉ định; Story.damage gọi reason Nhặt được cho drop thật, tính delta sau cap để không báo nhận giả. story.lootLog giữ60 entry; lootToasts là hàng đợi ephemeral ba dòng/4.5giây, các burst chờ thay vì bỏ mất món đầu. Không báo lại khi reload. Journal hiện20 gần nhất. Không tự báo giao dịch Lua chưa commit nên không lộ phần thưởng đã rollback.

PC: assets/services.json có3 máy tại (1017,1021,6), (1019,1021,6), (1021,1021,6). Đã dò đúng art0:3540/client từ item2631–2638/12639–12640 và map gốc. computer.lua gốc là TopPokemon/Porygon, không phải kho; v011 bổ sung chức năng PC local theo yêu cầu chủ dự án, không tuyên bố port quest Porygon. Nhấn terminal trên map hoặc E/nút PC khi cách≤2 có LOS cùng tầng. Từ tầng7 cần tự lên cầu thang bình thường.

Core.catchTarget(random,ballId=2147) bỏ chặn team6; thêm member vào story.box nếu đủ6, vẫn một lượt thử/KO và reward như cũ. W.givePokemon cũng gửi dư về box. Team constructor giữ HP0 và caughtBall qua reload. pcTransfer(deposit/withdraw/swap) buộc canUsePc và giữ≥1 party, serialize recharge theo original move index trước khi chuyển, rebuild bank sau đổi index; cooldown còn lại tạm giữ khi nằm trong box. Không tự heal/reset cooldown/release. PC paging30, sang trang chọn ô đầu trang để tránh rút nhầm con không nhìn thấy. Unknown records không được đổi. Không xóa/migrate mất box cũ.

Mark:9 stock khả dụng gồm2147/2642/2645/2146 và2270–2274;41 giá thu mua từ table sell trong mark.lua. Giá Great22 theo table thực thi dù câu offer gốc nói20. Original bags/revive/medicine không bán vì chức năng chưa port, không bán đồ giả tác dụng. shopTrade kiểm tra numeric integer, stack/wallet/qty/proximity trước mọi mutation, max99/lần mua; bán theo lượng có và trần999999 xu. shopEntries hiện toàn bộ bảng thu mua, món đang có lên trước; item không có không thể bán.

Bóng: inventory2147 vẫn world.balls để tương thích; các loại khác ở story.inventory. useBagItem truyền ballId qua story/automation wrappers; aim UI/animation kiểm tra đúng delta stack. Chance hiện base prototype *sqrt(ballRate), cap.95; chưa sao chép công thức level/rare/corpse của Lua cũ. Export-catch-effects.py xuất thêm15/16,9/10,12/13, native43/41 frame theo loại. Projectile dùng icon đúng loại; trainer flare195/196 chung. Asset item/catch data hash thay, thế giới không đổi.

NPC: bỏ free-text form và nút Trò chuyện theo cốt truyện gốc. Oak dùng questOffer cho loop hiện có, không mất tiến độ. Các NPC gốc dùng Session + lựa chọn từ script, có contextual quest action/! khi có storage quest; Eltie/Shiko nhận biết ngưỡng hoàn thành5/8. Mark mở shop trực tiếp. Không tuyên bố mọi NPC/script đã port xong.

Viewport: services-ui.js cập nhật --ui-width/height/left/top theo visualViewport resize/scroll, coarse pointer + landscape/narrow/short classes. Stage/header/dialog/popup theo vùng nhìn thật; các slot co theo cùng size. Wide touch >900 cũng có position/inset/capture joystick/knob đúng, không dựa riêng CSS media mobile. Click map bù tỉ lệ backing canvas/CSS khi viewport lẻ. light.css nạp cuối chuyển bề mặt sang grayscale/dark text; map/creature art và semantic HP giữ màu. PC landscape grid2column để không cắt footer; popup/dialog vẫn scroll nội dung khi cần.

Tests services.cjs và services-browser.cjs kiểm tra capture con7/Great stack lúc Pokéball0, reloadbox/cooldown/member invariant, last-member/proximity guards, transactions/price/icons/caps, receipts/burst queue, source PC floor6 thật, paging31, UI buy/sell và footer bounds; DPR3/zoom1.35/rotate/960/1180, wide joystick thực sự làm người chơi di chuyển. Toàn bộ bộ kiểm tra trước tiếp tục chạy. Chưa có thiết bị thật, full world story hoặc cân bằng hoàn chỉnh.


## v012 — hoàn tất góp ý UI / Other / home PC

Màu trắng chủ đạo + điểm nhấn theo hệ Pokémon; bag/dex/journal/settings có màu chức năng. Full map opacity **.70** theo đính chính cuối của chủ dự án, loot toast .76. Auto attack chỉ SVG, giữ aria/title và shiny guard. Six combat slots + Other riêng, sáu item slots. Other chọn Cut/Rock Smash theo dex.hm hoặc đưa pet đến đất trống/hold/lure. Đọc đúng object nguồn (2767→6216,1285→2257), native effects119/154, hồi15s có giữ an toàn khi actor đứng trên ô; story.fieldChanges lưu thời gian còn lại qua save. Không chuyển item có aid/uid. Fly/Surf/Ride/Dig/Headbutt chưa làm; xem SOURCE-PORT.md.

Thêm use-ladder1386 tại1008,1012,7→1008,1013,6 theo ladder stair.lua; đường xuống đã có sẵn1008,1012,6→1008,1012,7. PC tại nhà1002,1015,6; giữ3PC lab Oak. Tests dùng tọa độ/map thật, đi lên/xuống và PC proximity.

Tên PWA/HTML/Apple: **Bửu Bối Thần Kỳ**. Icon ImageGen mới có master,192/512PWA,180Apple,64favicon; tên file versioned v012 và manifest query cache. Settings có icon/tên, Discord chủ dự án và donate modal với bank detail đúng nội dung được chủ dự án cung cấp; chỉ nút copy chủ động, không gọi thanh toán. Không xóa localStorage/save.

Bảng Pokémon mở rộng theo viewport, màn ngang chia2cột có scroll riêng cho moves/stats. Dex có nút Đã tìm thấy, dùng cùng điều kiện defeat-unlock, không tự mở con mới/chưa hạ. HUD trái dùng cùng inset8–16px thay env notch không giới hạn. Art map vẽ trên pixel canvas nguyên để tránh khe đen ở fractional zoom; test seam/camera giữ pass. Cần chủ dự án xác nhận lại trên điện thoại thật.

Kiểm thử thêm tests/field.cjs, brand-browser.cjs; npm test và npm run test:browser bao gồm cả phần mới. Kiểm kê nguồn có hash: docs/generated/source-port.json; kế hoạch/gap table SOURCE-PORT.md. Đã import map/sprite không đồng nghĩa đã chuyển toàn bộ game/cốt truyện.

Đính chính vị trí cuối: Auto attack ở hàng item, ngay phía trên Other, cùng tâm cột thứ7; context NPC/quest tách hàng phía trên. Không chiếm ô item thứ6.

Hamburger nằm dưới hẳn minimap với khe6px; target HUD xuống132px để không đè cụm map/menu. Browser test xác minh hai vùng không giao nhau ở320/390/844/1180px.
