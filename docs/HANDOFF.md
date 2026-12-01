# BBTK web — checkpoint 0.1.8

Repo `ronvotri/BBTK`, branch main, Cloudflare project `bbtk-web`, URL https://bbtk-web.pages.dev/. Thư mục nguồn game cũ `D:/3rd bbtk lvl` chỉ đọc; không sửa client online. Chủ dự án đã cho phép push source/assets công khai và deploy bằng tài khoản ronvotri Primary; không lưu token trong code.

## Runtime

Không có server nền hoặc account. Core JS + Fengari cho hội thoại NPC cục bộ. Save schema1/key `pokebbtk-standalone-v001`, JSON cũ giữ nguyên. Auto không được khởi động từ save. Giữ KO-first catch, PC overflow sáu con, walking250ms/tám hướng, Other là ô7, sáu quick items. UI theo hệ nền trắng, map70%, auto trên Other/hamburger ngoài minimap.

Dữ liệu nền và map chia gói content-hash; nội dung nhập mới là `assets/content.json.gz.b64` → `content.<hash>.js` khoảng15.6MB, dưới giới hạn25MiB/file. Không gộp nó vào bundle data/world đã gần giới hạn. PMD/outfit/effect nạp ảnh khi cần; cache hình native96, PMD loại bớt loài lâu không nhìn thấy. Offline service worker tải các bundle và không ép reload giữa trận.

## Nguồn và gameplay

Đã thêm module content/progression/expedition/map-actions/npc-api/balance/campaign/encounters/housing và content-ui. Xem `docs/SOURCE-PORT.md` cho số liệu/khác biệt, `docs/COMBAT-6-ACTIVE.md` cho luật cân bằng. Cốt truyện thiếu liên kết trong nguồn được phục dựng tại12 NPC mới; đừng xóa các adapter rồi gọi tọa độ hỏng gốc. Dữ liệu XML không đăng ký không tự thành loài có thể chơi. Không sinh shiny ngẫu nhiên khi source không có.

## Kiểm tra và xuất bản

`npm ci`, `npm test`, cài Playwright Chromium nếu cần, `npm run test:browser`. Windows có thể dùng `BBTK_BROWSER` trỏ Edge và dependency đã có từ QA. Browser suite chạy headless, không lấy chuột/bàn phím của chủ dự án. Kết quả ảnh/audit tại `test-results/` không commit; import/balance reports ở `docs/generated/` có commit. Phân biệt kiểm tra giả lập với điện thoại thật.

GitHub Actions chạy toàn bộ logic và browser trước deploy. Push thường, so main remote trước; không force. Chỉ báo live đã cập nhật khi deploy xanh và HTTP/HTML đúng version. Thay đổi dữ liệu lớn chạy exporter rồi build. Bản ZIP đầy đủ chứa nội dung dist để mở `index.html`; backup/export save trước khi thử trên profile khác, không xóa localStorage để cập nhật.

Không bảo đảm bug-free hay parity từng callback TFS: admin/login/database/PvP không thuộc game offline. Nội dung thiếu bản đồ/stats gốc được ghi rõ trong SOURCE-PORT; duy trì danh sách này khi mở rộng về sau.

## 0.1.1 — phản hồi chơi thật

`src/playability.js`/`src/playability-ui.js`: manual cycling/retaliation, source gender migration, wardrobe và trainer profile. Skill sau KO có thể chọn quái sống mới khi người chơi bấm skill; không tự mở auto. Giữ chuyển đích không reset cooldown, không tự chọn shiny. Chọn đích rõ ràng vẫn ưu tiên đích đã chọn. Tủ đồ không tự cấp trang phục chưa mua; default159/160 miễn phí, owned storage tương thích Lua, shop normal dùng xu và VIP dùng kim cương2145 theo giá nguồn.

Nút Đang đồng hành trong modalhead, bảng Pokémon có giới tính/status, viền/tiêu đề đậm hơn. Native effect có kiểm tra pixel hiển thị. Tách sprite atlas qua cache384 crop, tileScreen giữ tọa độ thô để tính mép chung; ground phủ thêm1pixel tại mép nối. Kiểm tra cũ uniform không bao quát map thật; bổ sung vùng farm1011,995,7 và camera lẻ ở1.19/1.23/1.25/1.37/1.5. Không được thay bằng việc tô xanh các ô thiếu map.

Cloud không cần ổ D/E để sửa/build game: repo có data/world-parts và content.gz. Muốn import lại nguyên DAT/SPR/OTBM mới vẫn cần bản nguồn riêng; repo không chứa nguyên cả thư mục server cũ. Chưa có natural-shiny roll. Chỉ thêm tỷ lệ khi chủ dự án chốt thiết kế, không quảng cáo như đã có.

## 0.1.2 — farm trong tầm nhìn và animation

Farm/auto chỉ chọn thường trong 5 ô và toàn ô nằm trong viewport canvas; vẫn giữ chọn tay, nhiệm vụ/gym/arena, cooldown, KO-first và guard Shiny. Vòng cycle lưu thứ tự ID khi đổi đích, loại đích không hợp lệ, thêm đích mới cuối vòng; Shift+Tab/giữ nút500ms quay lại. Đích farm rời tầm bị hủy trước tick pet. Native move FX dùng 75ms/frame giới hạn150–4000ms, bỏ vòng/đường chung nếu ảnh thật đã tải; đây là pacing thử nghiệm, không phải tick Lua gốc. NPC có native outfit quay về người chơi ở gần. Vẫn thiếu projectile, timeline/area/multi-hit và frame vật phẩm/map/NPC chưa nhập; xem docs/ANIMATION-AUDIT.md. Kiểm tra CI/deploy và bản live trước khi báo xong.

## 0.1.3 — lỗi lẫn catch effect

Ảnh chơi thật cho thấy bóng ở Absorb và cửa Mark. Cửa thường từng gọi nativeEffect(21,ref); bỏ hiệu ứng thừa. ID 12 là Ultra Ball success theo exporter, không dùng làm mặc định support/Flash. BBTKContent.captureEffectIds lấy oncatch/onfail từ ballRules, danh sách exporter và ID 21 được cách ly theo báo cáo, cả sheet trùng. nativeEffect và renderer chặn ID này ngoài captureEffects; playMoveEffect bỏ candidate lỗi, không chọn bừa fallback. Tests kiểm tra mở/đóng cửa, Absorb, toàn bộ rule và bảy loại bóng, browser chặn pixel leak; không thay save hoặc luật bắt. Chưa port đầy đủ thứ tự/vị trí/timing skill gốc.

CI data audit: Absorb [1,139] =>139; 38 move blocks have reserved candidates; not 38 confirmed visible bugs. Test normal door open/close/reopen uses the source closed state, which can differ from the original locked state.

## 0.1.4 — joystick/collision smoothing

Core strict move validates destination + both diagonal shoulders against walkability, NPC and live wild. Manual moveWithIntent slides along an available intended axis, or sidesteps once for a single obstruction only if two forward cells on that side and the cell beyond original obstruction are clear. Never automatically enter special action tiles, water/air/underwater, stairs/transitions or gated tiles; direct intentional interactions still use existing world.move adapters. No auto-path assist. Main frame uses world.clock and actual p.stepDuration; blocked retry 60ms ordinary/180ms special, changed manual direction bypasses blocked wait, no catch-up burst. Auto path keeps blocked waypoint and gives up after 1s; manual input cancels pending NPC/PC/map navigation. Stick dead zone uses 22% radius (min5px), release65%, angular hysteresis 8deg. Keep 250ms/cardinal sqrt2 diagonal. Motion snaps on large/floor relocation. Tests: assistance and real map held diagonal on mobile portrait/landscape plus existing simultaneous skill touch. Physical phone remains unverified.

## 0.1.5 — action-local animation / source evidence

Core beginActorAction(actor,move,duration,target) records actionBorn/Until/Move on actual actor, faces target; markHurt has separate clock. PMD draw uses actorAnimation/frameAt with no loop for attack/hurt, starts at frame0, fainted first; new pet does not inherit old action. Shoot chosen by range/support for local PMD visuals (not source-verified animation choice). Action duration and gameplay damage unchanged; native outfits still have only existing frames. Current companion states and selected native FX for unlocked skills prewarm in makeSkills; LRU96 native cache, no UI rebuild for effect load. CI tools/audit-source-moves.cjs outputs test-results/source-move-audit.json and source-move-samples.txt from packed actions/scripts/moves.lua, source SHA256 and lexical call markers. Use evidence to manually verify source branches before porting effects; do not treat audit as executable timeline. No thumbnail integrated yet; owner is creating official 16:9 artwork without baked loading bar. Continue loading-screen integration after image provided.

## 0.1.6 — reviewed starter visual pass (12 moves)

Original packed actions/scripts/moves.lua SHA256 782caeb5a760c2d3cc129f069ff20bdcc53185337857f58211783476f34ff27d (CI #19). Source excerpts from audit logged source line numbers. Runtime reviewedFX and sourceVisualPlan in balance.js: Thunder Shock 125, Quick Attack/Tackle 153, Iron Tail 118, Ember 145, Acid/Poison Sting 167 at target; Absorb139 at caster; Vine Whip IDs79/80/81/82 with source offsets; Water Gun IDs71/72 with source offsets; Gust171 at odd steps 1/3/5/7 along facing, at 0/400/800/1200ms; String Shot has distance projectile24 only. IDs for distance shoot are a different namespace and not used as magic effects. Source direct-target spells have no secondary AoE. Reviewed visuals emitted once per cast; wild caster passed explicitly. Native delayed queue respects born and caster existence/floor until launch, retains capture guard and cap40; no save changes. Preload all valid directional FX. Damage for Gust/Vine Whip/Water Gun and other AoE remains the offline balanced model; do NOT claim timed or exact spatial damage parity. Absorb HP still uses balanced drain, not original max-health formula. Remaining: read area matrices/helpers and port geometry/timed hits, import projectile sheets and native NPC/item frames from original DAT/SPR. Thumbnail still pending.

## 0.1.7 — full inventory, batch visual compiler

src/content.js compileSourceVisuals caches one audit per packed content and associates recognized originalRule objects through WeakMap. parseDirectVisualBlock accepts only an onCastSpell(cid,target) body composed of exact direct magic calls with literal ID, direct damage target (element/effect/base separate, 'none' recognized), distinct distance shoot calls, and bounded literal target status helpers. Reject multiple direct damage calls, locals/branches/loops, area/delayed/unknown calls, missing/reserved sheets; unresolved helpers/projectile art remain pending. Manual 12 reviewedFX override compiler. Balance/sourceVisualPlan uses explicit anchored events and verified direct scope, same for wild, no execution of arbitrary source or damage/cooldown changes. Unrecognized plans retain previous guarded fallback until reviewed. tests/content.cjs generates test-results/move-visual-coverage.json with all rules, manual/strict-direct/pending, source lines and reasons, unique learnset/active names and projectile/helper pending; CI logs MOVE_VISUAL_COVERAGE. Source audit also prints actual area helpers/matrices for next phase. Do not confuse explicit visual coverage with full gameplay completion. Continue area geometry and actual timed damage; import DAT/SPR projectile + map/item/NPC frames when original files available. Thumbnail pending.

## 0.1.8 — literal source area geometry

Previous verified CI #23: 12 manual +41 strict-direct +211 pending; 212 distinct active and 248 learnset names. Packed lib/area function.lua: 2 marks non-hit center, 3 hit center, 1 hit, 0 empty. Rotation follows exact source transforms (east -dy,dx; south dx,-dy; west dy,dx). content.js extracts literal area matrices from source preamble and accepts single caster-centered doDamageElementArea plus same-area known status helper only, max40 cells; no arbitrary Lua, chance, multiple-hit or target-centered guess. Offset cache keyed by matrix/direction. Manual Vine Whip/Water Gun use verified matrices. sourceCastPosition gates player and wild cast, core path goal seeks valid tile. Area damage uses source cell membership + existing safe/LOS/range/cap8 and balanced damage, protects unselected shiny, encounter category, farm visibility. Element impact IDs from lib/doDamageElement.lua: rock172 water174 electric125 grass175 poison143 ice169. Effects per cell and separate impact; duplicate same-ID impact skipped. Exact status, source damage formula and delayed hits remain pending. CI reports strict-area plus geometry coverage. New docs/CODEX-ASSET-HANDOFF.md records separate local asset work to avoid overlapping Cloud. Loading thumbnail pending owner.
