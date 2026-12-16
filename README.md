# Bửu Bối Thần Kỳ — Web offline 0.1.35

**Build 35 đã phát hành.** Sang máy mới, dùng nhánh `development/build35` và đọc [hướng dẫn tiếp tục dự án](docs/HANDOFF.md). [Báo cáo QA](docs/BUILD35-QA.json) · [Chơi trên Web](https://bbtk-web.pages.dev/) · [Tải PC và Android](https://github.com/ronvotri/BBTK/releases/tag/v0.1.35)

## Ghi chú các phiên bản trước

Nhánh công cụ đang phát triển có **BBTK Map Editor / Map Sync** riêng: [hướng dẫn và phạm vi kiểm thử](docs/BBTK-EDITOR-VI.md). Save/Backup/Analyze đã được thử trên bản sao; Sync/Build runtime còn khóa chờ reconcile. Checkpoint này không phát hành web mới.

Bản web thử nghiệm [bbtk-web.pages.dev](https://bbtk-web.pages.dev/) đã cập nhật runtime **9dbf67d**, [CI18 PASS](https://github.com/ronvotri/BBTK/actions/runs/47513043204), deployment **26049f48**. Thêm **cài đặt điều khiển trực quan** cho bàn phím và tay cầm Switch/Xbox/PS: cần phải trỏ chuột, ZR item, ZL phím tắt, giữ L3 chọn Pokémon. Sửa tiếp cận Nurse/Heather, khựng tầng trên và lối đi chéo hẹp. `npm test` +74 bộ browser PASS;23 file public khớp build, save cũ và reload offline đã kiểm trên host thật. [Bố cục nút, ảnh UI và giới hạn kiểm thử](docs/CONTROLLER-CLINICS-036.md). **Chưa merge Git main, tăng version hay tạo tag; chưa thử tay cầm/điện thoại vật lý.**

Checkpoint trước: [bbtk-web.pages.dev](https://bbtk-web.pages.dev/) — runtime **5a51731**, [CI PASS](https://github.com/ronvotri/BBTK/actions/runs/47466323618), deployment **a28f4b7d**. Đã tích hợp gameplay Cloud, hoàn thiện hai nhánh tạo nhóm relay Follow Me/Shredder Team độc lập, Rest ô6 và AOE cuối. `npm test` +68 bộ browser PASS;23 file public khớp build và save cũ/cache offline đã kiểm trên host thật. [Phạm vi/bằng chứng](docs/INDEPENDENT-RELAYS-WEB-036.md). **Chưa merge Git main, tăng version hay tạo tag.** Các ghi chú “chưa deploy” bên dưới thuộc checkpoint cũ.

Bản tích hợp mới đã hoàn thiện hai nhánh relay tạo nhóm Follow Me/Shredder Team độc lập, giữ Rest ô6 và AOE cuối. Chủ dự án đã cho phép cập nhật link web cũ sau kiểm thử; Git main vẫn chưa merge. Xem [phạm vi và kiểm thử](docs/INDEPENDENT-RELAYS-WEB-036.md). Các ghi chú “chưa deploy” phía dưới thuộc checkpoint cũ.

Nhánh tích hợp chưa phát hành bổ sung timer/relay theo source và sắp Rest ở ô6, các AOE về cuối. Xem [phạm vi phục dựng và kiểm thử](docs/NATIVE-RELAYS-SKILL-ORDER-036.md). Web dùng chung/main chưa cập nhật.


Nhánh thử nghiệm chưa phát hành bổ sung AI phòng thủ/hỗ trợ theo Lua/XML và sửa thông tin kích thước thành90–110% (100% là chuẩn). Xem [ghi chú kỹ thuật](docs/WILD-HELPERS-DEFENSE-036.md). Chưa cập nhật web dùng chung hoặc merge main.


Unreleased Cloud integration is on `integration/cloud-gameplay-036-20261204`: **0127a1d**, local npm test/all67 browser suites and [exact-head CI3 PASS](https://github.com/ronvotri/BBTK/actions/runs/47384907608). Target/joystick, source-specific wild AI, approved bag tiers/portrait Dex and original legacy-item art are integrated. [Scope, source boundaries and validation](docs/CLOUD-INTEGRATION-20261204.md). **Not deployed; main/version/tag unchanged.**

Current tested web candidate: **90828d1 / CI175 PASS / Production c7fb3711** at [the existing URL](https://bbtk-web.pages.dev/). World Pokemon sizes now match original DAT/SPR pixel heights, with persistent90–110% individuals and corresponding HP/speed. Fly is3x normal Pokemon movement; flight/KO shadows are hidden. Player map marker appears on every viewed floor without revealing fog. Configurable F-key/item/context controls and explicitly private-save-only GM are included. Local `npm test`, all60 browser suites, exact-head CI,23 public hashes and four actual-host focused checks PASS. [Scope and proof](docs/SOURCE-SIZE-KEYS-036.md), [fresh quest/source audit](docs/QUEST-SOURCE-RECHECK-036.md), [Vietnamese Cloud prompt](docs/CLOUD-PARALLEL-036.md). **Main remains unmerged at0.1.35.** Full original parity and physical phones remain unverified.

Older checkpoint notes below retain their publication state at that time.

Previous owner-authorized web candidate: **9d0aba0 / CI160 PASS / Production00ec0692** at [the existing URL](https://bbtk-web.pages.dev/). Character equipment now uses four equal52x52 icons and a real Pokebag slot: equip consumes one inventory bag, replacement discards the old bag and legacy saves migrate once. Rope/evolution cards are hidden from both bag/depot, with guarded recovery for old depot holdings. Local/full CI and actual-host portrait/landscape equipment plus Mark/Heather checks passed;23 public hashes match. [Validation and remaining scope](docs/HANDOFF.md). Seven-tier bag rebalance remains deferred to Cloud. **Git main stays unmerged at0.1.35.** Older checkpoint notes below describe their publication state at that time.

Owner-confirmed continuation restores Venom on the existing Poison cave chest1273,964,9, retaining original reward/home/save guards. Outfit132 now unlocks with all current verified Gym badges under the owner's new rule. Wedding/other gendered wardrobe labels follow the selected female/male preview. [Scope, route proof and remaining quest leads](docs/OWNER-QUEST-RESTORATION-036.md). Final tests/CI are checked on PR15; no merge/deploy.

Source research distinguishes18 clan-named locked outfit pairs from6 other costumes; Bill's17 elemental promotions do not establish their unlock chain. Public same-name Venom scripts differ from BBTK. [Evidence and chest recheck](docs/CLAN-CHEST-RESEARCH-036.md). No gameplay grant, map placement or deployment added.

Local-only QA on PR15 covers the whole ship chest round trip through51 blocking Pokemon, Athena's six battles and Mark/bag/Heather with save1 import/reload. Route/commerce checkpoint4de0251 passed CI146; the ship extension passes final local npm test and the full browser suite. Check PR15 for its exact-head CI. [Evidence and fixture boundaries](docs/LOCAL-GAMEPLAY-QA-036.md). **This batch is not deployed; no main merge, tag or version bump.**

Latest online candidate: runtime9af2062, CI131 PASS, production47829d4e at [the old URL](https://bbtk-web.pages.dev/). Full local suites and79 actual-host Revive checks passed; [Cloud handoff](docs/CODEX-TO-CLOUD-036.md), [validation](docs/REVIVE-COOLDOWNS-036.md). Main stays0.1.35, no merge/release bump.

Latest tested candidate at [the existing web URL](https://bbtk-web.pages.dev/): runtime502afac/CI129. Source-earned Master Ball ownership now survives capture, PC and save1; marked Pokémon cannot be sold, while old untagged saves remain unchanged. Full local suites and91 actual-host focused checks passed; [scope and evidence](docs/SOURCE-OWNERSHIP-036.md). No main merge or release bump.

Latest tested candidate at [the existing web URL](https://bbtk-web.pages.dev/): runtime9580e85, CI126, full local suites and307 actual-host NPC checks passed. Source mastery/locks/coin/nickname,20 furniture offers and9 stone trades verified; [checkpoint and limits](docs/NPC-BRANCHES-036.md). Git main stays0.1.35, no merge.

Candidate NPC branch completion: source mastery/lock/nickname/coin paths,20 furniture offers and9 stone buybacks; [scope, checks and genuine source limits](docs/NPC-BRANCHES-036.md). All31 source NPC scripts have an explicit coverage status. Validation is in progress on the feature branch; no main merge.

Owner-authorized candidate testing now uses the existing https://bbtk-web.pages.dev/ URL. The follow-up repairs real-host offline reload and source healer registration; see [ONLINE-RECOVERY-036](docs/ONLINE-RECOVERY-036.md). Git main is not merged or version-bumped.

Unreleased continuation repairs furniture animation IDs and source snow/plate/Valley/door behavior, recovery town registration, Other HM Teleport and original fishing rules. [Implementation/validation](docs/MOVEMENTS-036.md), [completion ledger and source limits](docs/RESTORATION-FINISH-036.md). Main stays0.1.35; no merge/deployment.

Unreleased candidate restores Pro Box source selection/gift helpers with one-time party/PC delivery and recovers all registered action/movement Lua as a separate reference archive. [Scope and validation](docs/ITEM-ACTIONS-036.md); archive is excluded from Web.

Unreleased candidate adds source Casino machines with reload-safe wagers, map-only ground/upper/basement names and a persistent minimap clock. [Casino scope](docs/CASINO-036.md), [map/clock behavior](docs/MAP-CLOCK-036.md). Main stays0.1.35; no deployment.

Unreleased candidate: walking owned-Pokémon previews, original active/passive icons and unobtrusive translucent town names/shop-heal icons. Source names stay evidence-based; see [INFO-MAP-036](docs/INFO-MAP-036.md). No main merge or deployment.

Local continuation for unreleased0.1.36: original OTBM Venom absence confirmed, original client shader registration recovered and validated by build,65 Kanto evolution boundaries tested. See [LOCAL-SOURCE-036](docs/LOCAL-SOURCE-036.md). Main remains0.1.35; no release/merge/deploy without owner approval.


NPC follow-up for the same unreleased candidate fixes exact-balance Snowy styles, invalid remote transactions, Helix stale confirmations/Master Ball support and the obsolete campaign warning. Original prices and save1 retained; see [NPC-TRANSACTIONS-036](docs/NPC-TRANSACTIONS-036.md).

Source reward initialization follow-up: NPC gifts use the original default level5 and retain the newly granted Pokémon’s gender without modifying the active companion; party/PC save1 preserved. See [NPC-GIFTS-036](docs/NPC-GIFTS-036.md).

Unreleased candidate follow-up restores Nurse Joy’s original healing pose and source personal rolls for newly granted/captured Pokémon, with save1/PC preservation and legacy members unchanged. See [SOURCE-HELPERS-036](docs/SOURCE-HELPERS-036.md) for verified scope and local testing.

Chest follow-up audits all1,812 original map containers and all7 UID quest registrations, enables inspection of7 source-empty chest/box objects and fixes Charizard Heart rewards at full inventory. See [CHESTS-036](docs/CHESTS-036.md) for positions, original rewards and unplaced source gaps.

## Bản 0.1.35 — trang phục và nguồn chiêu còn thiếu

Khôi phục đủ danh mục 44 bộ nam/nữ, lớp đổi màu tóc/áo/quần/giày lưu trong save, 50 native look còn thiếu và ba chiêu Silver Wind, Bone Rush, Team Slice từ thư mục spells gốc. Giữ khóa nhiệm vụ, không thêm addon/frame giả. Lưu tư liệu đủ 61.977 sprite gốc, toàn bộ chỉ mục DAT, 283 script chiêu và 130 file nguồn gameplay/shader bổ sung để tiếp tục trên Cloud; đây không phải thực thi toàn bộ Lua máy chủ. Phạm vi và các phần còn thiếu: [RESTORATION-035](docs/RESTORATION-035.md).

## Bản0.1.34 — trạng thái khi hồi sinh

Quái hồi sinh bắt đầu sạch trạng thái cũ, tránh mang burn/poison/khống chế từ lần bị hạ trước. Bao gồm toàn bộ nhóm skill và target của0.1.33 bên dưới; save và Pokémon trong đội được giữ nguyên.


## Bản0.1.33 — skill gốc và target

Đã nối32 quy tắc còn lại cùng Rock n'Rock, sửa bộ đếm thành265 quy tắc và nối89 binding đường đạn bằng sprite gốc. Có Metronome14 nhánh, Sleep Talk, tư thế nguyên tố, tường tạm, bản sao và phản chiêu. Vòng target đổi thành elip đỏ nhạt, mỏng và trong suốt dưới chân Pokémon. Save cũ/JSON,6 active+4 passive và bắt sau khi đánh xỉu được giữ nguyên. [Phạm vi, kiểm thử và các adapter/giới hạn](docs/SOURCE-PARITY-033.md); đây không phải tuyên bố toàn bộ game gốc đã phục dựng tương đương.


## Bản0.1.32 — phục dựng thêm skill

Thêm10 mapping theo Lua gốc, gồm Signal Beam, Aurora Beam, Zap Cannon và Crabhammer; khôi phục vùng đánh, vị trí hiệu ứng, đóng băng20%/7giây và làm chậm nửa tốc độ/5giây tương ứng. Hiện232/264 quy tắc được mapping, còn32; không đồng nghĩa toàn bộ game gốc đã phục dựng xong. [Chi tiết kiểm thử và giới hạn](docs/SOURCE-BEAMS-032.md).


Chơi tại https://bbtk-web.pages.dev/. Bản chơi đơn xử lý hoàn toàn trong trình duyệt, không cần server game hoặc tài khoản. Sau lần tải đầu, website lưu bộ game để mở lại khi mất mạng; bản ZIP cũng mở bằng `index.html`. Save v1 và file JSON cũ tiếp tục dùng được.

## Bản 0.1.30 — nhân vật, chọn bóng và dịch vụ

Icon nhân vật nằm trên HUD; trang phục/dây thừng/túi là icon trong bảng nhân vật. Chọn một loại bóng rồi ném nhiều lần bằng nút Ném bóng hoặc chạm Pokémon đã xỉu. Map dẫn tới nơi hồi phục/shop gần nhất qua đường đi thật. Sáu nhà Mark: tầng dưới bán đồ, tầng trên là Heather thu mua Pokémon của người chơi, có xác nhận và bảo vệ Pokémon cuối cùng/đang khóa. Xem [chi tiết và giới hạn](docs/TRAINER-CAPTURE-SERVICES.md), [kiểm tra Pelipper Town](docs/PELIPPER-ASSET-AUDIT.md).

0.1.31: level trong ảnh đổi Pokémon, mũi tên hai bên thẻ Pokémon, giới tính xanh/hồng, Pokébag trong túi, tiến hóa trong thông tin khi đủ điều kiện. Map mở dần theo khám phá và opacity60%; target tròn. Khôi phục khoảng cấp hoang dã/nhịp bốc lại khi hồi sinh, công thức bắt và danh sách thụ động từ Lua gốc; bổ sung179 ô block server. [Phạm vi và giới hạn](docs/SOURCE-GAMEPLAY-031.md).

## Bản 0.1.28 — bờ biển và camera

Rà969 mẫu nền nước trên479.235 ô map; chặn đi bộ trên các nền nước nguồn còn thiếu, giữ cầu/Surf hợp lệ và đưa save cũ đứng ngoài biển về bờ gần đó. Camera dùng chung tọa độ pixel; bổ sung kiểm tra đường tối ở75 mẫu map/viewport và9 mức zoom. Chưa tái hiện đúng đường nứt trên điện thoại của chủ dự án; xem [giới hạn kiểm tra](docs/COASTLINE-AUDIT.md).

## Bản 0.1.27 — hỗ trợ và phá miễn nhiễm

- Protection tăng phòng thủ7 giây,15 giây khi dùng Focus; dùng hiệu ứng gốc. Emergency Call giải trạng thái đúng nhóm storage, giữ nguyên cooldown chiêu và trạng thái không liên quan.
- Follow Me câm lặng các đối thủ hợp lệ5 giây, giữ target và bảo vệ Shiny ngoài mục tiêu. Dark Accurate có5 giây để phá miễn nhiễm cho đúng một đòn trúng, áp dụng cả basic và chiêu nhiều hit; không xóa miễn nhiễm vĩnh viễn.
- Mapping222/264, còn42, active193/212. Charm vẫn thiếu helper trong bộ nguồn hiện có. Xem [bằng chứng và điều chỉnh offline](docs/SOURCE-SUPPORT.md).

## Bản 0.1.26 — Seed Bomb, Water Sport và Rain Dance

- Seed Bomb giữ đúng Pokémon đã bị bắt vào vùng lúc cast, đánh sau400ms; sửa lỗi Lua đổi mục tiêu giữa chừng, giới hạn tổng hồi10–20% HP mỗi lượt.
- Water Sport đánh các mục tiêu đã lấy lúc cast sau250ms. Rain Dance có6–9 nhịp cách800ms theo vị trí caster, chia một ngân sách damage cho cả lượt, không nhân sát thương theo số hit.
- Projectile gốc đã được nạp/cached offline và hiển thị cho ba chiêu này, đúng namespace kể cả ID0; không dùng hiệu ứng bắt bóng thay thế.
- Mapping218/264, còn46; active189/212. Xem [nguồn, cân bằng và giới hạn](docs/SEED-RAIN.md). Tiếp tục phần pending, chưa khẳng định toàn bộ game hoàn thiện.

## Bản 0.1.25 — animation thế giới và NPC gốc

- Đã nối vào runtime258 loại vật thể map/nội thất có frame động: hồ cá13 frame, nước/lửa/cờ/quạt/máy và các vật thể có animation thực sự. Không chỉ sửa riêng hồ cá; frame tĩnh gốc giữ nguyên.
- Bổ sung22 outfit NPC/pose trước đây thiếu trong runtime (tổng473 native look có ảnh), đọc cờ gốc để87 loại native look có idle tự cử động. NPC được phép đi theo speed/chu kỳ gốc, dừng khi đến gần nói chuyện; giới hạn quanh vị trí gốc cho offline. Oak chỉ có một frame gốc.
- Hai gói item/outfit được content-hash và cache offline; ảnh chỉ giải mã khi thấy, có giới hạn bộ nhớ. Giữ save v1, loading chính thức và điều khiển.
- Xem [phạm vi và phần còn thiếu](docs/NATIVE-WORLD-ANIMATION.md); projectile/helper skill chưa hoàn chỉnh, không phải toàn bộ server đã chuyển xong.

## Bản 0.1.24 — hồi máu và giấc ngủ

- Recover hồi 35% HP, hoặc 50% khi hệ chính Psychic/Ghost; Softboiled/Roost hồi 35%. Focus nhân hồi máu 1,5 lần, tiêu thụ một lần; HP không vượt 100%. Đây là cân bằng offline có ghi rõ so với Lua gốc.
- Rest hồi đầy, tự ngủ 7–10 giây; dùng tư thế gốc của Snorlax, Big Snorlax, Tauros, Dewgong đã có trong pack. Nightmare/Dream Eater chỉ gây damage khi mục tiêu ngủ; chỉ Dream Eater hồi 30% HP (45% với Focus), chỉ khi trúng đối thủ không miễn nhiễm.
- Pokémon hoang dã có chiêu hồi máu trong sáu active được dùng khi HP ≤40%, có hồi chiêu riêng. Giữ target, save v1, Other và điều khiển cũ.
- Mapping 215/264 quy tắc, còn 49; active 186/212. Không phải tỷ lệ hoàn thiện gameplay/hình ảnh. Xem [bằng chứng và giới hạn](docs/HEALING-SLEEP.md).

## Bản 0.1.23 — lao tới, trói và nhiều vùng sát thương

- Body Slam lao sát target ngay khi cast; Jump Kick đánh ngay rồi lao sau 200ms. Chọn ô trống có LOS, không chồng actor/qua tường/đổi tầng. Outfit riêng còn chờ. Metal Claw có magic theo loài (Scizor/Krabby/Kingler và biến thể tương ứng theo Lua).
- Wrap 4–8 hit, Bind 3–6 hit cách 800ms, mỗi hit khóa chân 1s với tổng damage giới hạn; Smoke Screen 4–6 nhịp 800ms quanh caster hiện tại, làm chậm không gây damage.
- Blaze Kick, Crusher Stomp, Air Slash, X-Scissor, Wing Attack dùng vị trí magic và mask gốc; sửa tọa độ hướng Tây Blaze Kick bị typo trong Lua. Sky Storm, Drill Run, Fire Tornado dùng hai mask riêng, chia budget theo trọng số/hệ khi trùng vùng. Không giả projectile/outfit, không đổi save/loading/Other lock.

## Bản 0.1.22 — nổ quanh mục tiêu và khống chế Focus

- Egg Bomb, Waterball, Fireball, Sacred Fire, Mud Bomb, Sludge Bomb dùng tâm và mặt nạ nổ đúng Lua; giữ kiểm tra LOS, tầng, vùng an toàn, Shiny và tối đa 8 đối thủ.
- Bullet Seed, Rock Blast, Multi-Punch, Vital Throw, Inferno, Great Love, Mortal Gas, Flame Burst dùng helper bắn vùng đã kiểm chứng. Great Love đổi từ support giả sang damage. Icy Wind, Hyper Voice, Earth Power dùng mặt nạ và vị trí magic gốc.
- Wake-Up Slap mạnh hơn với đối thủ đang ngủ và đánh thức nó. Super Sonic, Lovely Kiss, Hypnosis, Sing không có damage trực tiếp; Focus tăng thời hạn khống chế từ 3s lên 4,5s và được tiêu thụ. Các hệ số/trạng thái là cân bằng offline, không khẳng định helper Lua hoàn chỉnh. Projectile chưa có sprite; giữ save/loading/Other lock.

## Bản 0.1.21 — buff theo thời hạn và khống chế

- 15 skill hỗ trợ có buff riêng, thời hạn 3–10 giây theo Lua. Rage/Calm Mind/War Dog/Furious Legs tăng tấn công; Harden/Strafe/Defense Curl/Iron Defenses/Ultimate Champion tăng phòng thủ; Agility tăng tốc chạy; Focus tăng một skill gây damage kế tiếp; Protect giảm damage; Reflect/Magic Coat phản lại đúng attacker; Invisible tránh đòn trực tiếp trong 3 giây. Các mức tăng giảm được giới hạn cho offline, không bê hệ số server. Buff tạm thời theo Pokémon đang ra sân, không thêm save field. Helper hình thái, passive tăng tỷ lệ, hiển thị tàng hình còn chờ.
- Mean Look, Poison Powder, Taunt, Sunny Day dùng đúng vùng Lua, không gây damage trực tiếp; Sunny Day gốc là vùng câm lặng, không phải thời tiết. Thời gian khống chế/poison theo cân bằng offline, giữ guard shiny/LOS/safe.
- Refactor nhận damage để không phản vào target vô can, bảo toàn khóa target và Other.

## Bản 0.1.20 — vùng projectile và Twister

- Sửa bài test Rock Tomb: kiểm tra giới hạn hàng đợi trước khi kết thúc, xác nhận hàng đợi được dọn sau hit cuối. CI #37 chưa deploy.
- Leaf Storm, Aeroblast, Epicenter dùng vùng 68 ô; Brine, Thrash, Mega Horn, Multi-Kick dùng ma trận định hướng area_shoot. Chốt target ngay khi cast, lịch hit/ngẫu nhiên và hit thứ hai theo helper nguồn, giữ giới hạn damage offline. Không tính projectile chưa có sprite là art đã hoàn thiện.
- Twister dùng vùng damage gốc ngay lúc cast và hai đợt magic ở 200/300ms trên vùng xa riêng; Stomp dùng area_X_2, Dizzy Punch đánh đúng target. Helper trạng thái vẫn theo cân bằng offline. Không đổi save, loading, Other lock.

## Bản 0.1.19 — bão diện rộng và Tri-Attack

- Electric Storm, Shadow Storm, Blizzard, Egg Rain, Rock Tomb dùng đúng vùng 68 ô. Mưa hiệu ứng ở vùng lúc cast; sau 400ms lấy vị trí caster hiện tại và chốt target, sau đó đánh theo nhịp ngẫu nhiên, có thể 1 hoặc 2 hit theo helper Lua. Tối đa 8 mục tiêu, chia ngân sách sát thương, không đánh Pokémon mới vào vùng sau khi chốt.
- Tri-Attack đánh 3 lần ở 400/800/1200ms với nhánh Fire/Electric/Ice/Normal 20/20/20/40%, chia ngân sách theo trọng số và hệ. Giữ giới hạn status offline, không nhân damage.
- Projectile gốc vẫn thiếu; dùng magic đã xác minh, không giả sprite. Giữ nguyên Other target lock, save, loading, tối đa 6 skill active/4 passive.

## Bản 0.1.18 — chuỗi đòn và vùng Power Gem

- Thunder Bolt, Magical Leaf, Bonemerang, Icicle Spear, Swift, Psy Pulse, Psychic Cut, Rock Slide: các hit theo nhịp Lua gốc; Psystrike tụ nhịp 700ms, Focus Punch đánh ở 300ms và flash sau 200ms theo vị trí lúc hit. Sludge giữ phạm vi target.
- Bone Slash 2–5 hit, Hi Jump Kick 2–4 hit, Fury Attack 2–5 hit; chọn số hit một lần khi cast, chia ngân sách offline. Không thêm nhánh flash 5-hit vốn dùng biến sai trong Lua gốc. Hi Jump Kick chưa có helper ẩn thân.
- Power Gem phát sáu vùng lệch tâm theo hướng gốc mỗi 250ms. Hurricane/Rollout có 10–12 nhịp mỗi 800ms, theo vị trí caster và có thể bị ngắt; outfit riêng và projectile vẫn chờ đợt asset. Giữ cooldown, save và Other target lock.

## Bản 0.1.17 — khống chế theo vùng và đòn nhiều hit

- Nhận diện cấu trúc Lua chỉ khống chế theo vùng, không gây sát thương: Stun Spore dùng vùng gốc và magic 27, giữ thời lượng/chống khóa cứng theo cân bằng offline. Chỉ nhận helper và vùng trùng khớp, không đoán hiệu ứng hoặc chạy Lua tùy ý.
- Bộ nhận diện đòn trực tiếp nhiều hit chỉ chấp nhận 2–8 lệnh cùng target, cùng hệ và trọng số dương, chia một ngân sách sát thương. Kiểm tra mã hiệu ứng cấm, không nhân sát thương hoặc chi phí cooldown.
- Bổ sung kiểm thử và in 28 nhóm Lua đã chọn vào CI để chuẩn bị các đợt phục dựng tiếp theo. Số quy tắc mới phải đợi CI; không đổi save, loading, learnset hay Other target lock.

## Bản 0.1.16 — phục dựng nhóm chiêu tầm xa

- Solar Beam tụ lực 1000ms rồi lấy vị trí/hướng hiện tại của Pokémon, đánh vùng 3×6; hiệu ứng tụ lực không gây sát thương.
- Hydropump đánh vùng đầu và năm đợt tỏa bốn hướng; Focus Blast chạy bảy bước cách 150ms, hiệu ứng ở bước chẵn, giữ ma trận xoay riêng theo Lua.
- Ice Beam, Hyper Beam, Charge Beam, Flamethrower, Psybeam dùng vùng và native magic theo hướng nguồn. Razor Leaf/Bubblebeam chia ngân sách sát thương thành hai hit; Sky Uppercut giữ hit mục tiêu. Sprite projectile gốc chưa nhập.
- Giữ giới hạn sát thương offline, an toàn, LOS, shiny, đợt đánh chờ và target lock Other. Không đổi save, learnset hoặc tài nguyên loading.

## Bản 0.1.15 — giữ target khi dùng Other

- Tách tắt tự đánh khỏi xóa target. Chạm Other, phím 7, mở/đóng menu và chọn điểm không bỏ target đang hợp lệ; giữ cả mục tiêu đã xỉu còn trong thời gian bắt. Other tạm dừng auto và lệnh cast chờ; không tự bật lại auto. Lệnh môi trường hoặc Blink đã được chấp nhận hủy các đợt đánh chờ của đồng hành, không xóa khóa mục tiêu.
- Pokémon đi/đứng tại điểm Other hoặc thực hiện khả năng môi trường; dùng skill đánh tiếp, chọn target hoặc bật auto chủ động kết thúc lệnh giữ điểm. Khi target thực sự không hợp lệ (hết hạn bắt, rời tầng/tầm, không còn trong world) hoặc thu/đổi Pokémon, đổi chế độ di chuyển, cancel chủ động, vẫn áp dụng luật bỏ target cũ. Control Mind chỉ bỏ target nếu chính nó bị chiếm. Các lệnh chuyển khu vực/thu Pokémon vẫn có điều kiện an toàn như trước.
- Thống nhất trạng thái chọn điểm/rope/Blink giữa chạm, phím 7 và menu giữ nút; tránh lệnh phụ còn mắc sau khi thoát. Test logic và trình duyệt cho thao tác Other trên cả portrait/landscape. Không đổi save, hình loading, learnset hoặc cân bằng skill.

## Bản 0.1.14 — vùng đánh di động và nhánh riêng theo loài

- Thêm 12 quy tắc nguồn: Whirlwind, Squishy Licking, Fury Cutter, Red Fury, Night Slash, Magma Storm, Psyusion, Synchronoise, Earthquake, Poison Gas, Hydro Cannon và Overheat.
- Ma trận vùng đánh được đối chiếu từ Lua. Các chiêu di động lấy vị trí caster tại từng đợt, giữ hướng ban đầu nếu nguồn truyền ma trận đã xoay; Fury Cutter/Red Fury đọc hướng hiện tại. Synchronoise luân phiên Ghost/Psychic. Earthquake/Poison Gas có 17–19 đợt cách 500ms và bị ngắt khi ngủ/đóng băng/sợ/trói.
- Hydro Cannon dùng hai tia, rộng năm ô cho Blastoise và Shiny Blastoise, rộng ba ô cho loài khác. Earthquake của Big Onix dùng vùng 3x3 gốc (36 ô ảnh hưởng, không tính tâm), dạng thường dùng 2x2 (20 ô).
- Chuỗi lặp chia ngân sách sát thương cân bằng theo trọng số các đợt, không nhân toàn bộ sát thương. Giữ tối đa tám đối thủ riêng biệt, status thử một lần trên mỗi đối thủ, giới hạn FX và queue, giữ các hàng rào LOS/an toàn/encounter/Shiny/auto. Với chuỗi gián đoạn, đợt né được không được bù sát thương. Chưa mô phỏng đủ helper trạng thái hay projectile gốc.

## Bản 0.1.13 — luồng đánh và vùng nhiều đợt

- Thêm 18 quy tắc đã đối chiếu từ Lua: Dark Pulse, Stickmerang, Energy Ball, Skull Bash, Psyshock, Toxic, Water Pulse; Dark Wheel, Flame Wheel; Crunch, Venom Gale; Fury, Fire Blast, Air Cutter, Bulldoze, Ancient Power, Sludge Wave, Muddy Water.
- Khôi phục lịch từng ô, dải rộng ba ô, vòng xoay tám ô và các tia tỏa quanh caster theo nguồn. Hiệu ứng riêng ở vị trí lệch chỉ là hình ảnh, không thêm sát thương; hiệu ứng vùng và impact trúng đích tách biệt. Tính ô tương đối được cache cho bốn hướng, dùng chung khi tìm vị trí thi triển và khi chạy timeline.
- Giữ nguyên cân bằng offline của Gust: mỗi đối thủ tối đa một hit/chuỗi, tối đa tám mục tiêu, vị trí phát cố định, kiểm tra vị trí sống ở mỗi mốc, LOS/khu an toàn/Shiny/encounter/auto. Không nhân sát thương theo số ô. Helper status gốc, chiêu có tâm chạy theo caster hoặc nhiều nhánh đặc biệt và projectile chưa hoàn chỉnh. Không đổi ảnh loading, save hoặc số active/passive.

## Bản 0.1.12 — nhịp đánh nhiều hit và hiệu ứng trễ

- 15 quy tắc Lua đã đối chiếu thêm: Doubleslap, Triple Kick, Triple Punch, Fury Swipes; Meteor Mash, Super Fang; Shadow Punch, Shadow Claw, Ice Fang, Fire Fang, Fire Punch, Ice Punch, Thunder Fang, Thunder Punch, Volt Tackle.
- Chiêu nhiều hit chia sát thương cân bằng của một lần cast theo trọng số nguồn, không nhân nguyên sát thương cho mỗi hit. Hiệu ứng trễ không tự gây damage. Mỗi cast dùng một cooldown và thử status một lần; giữ phần recoil hiện có của Volt Tackle. Sát thương đánh sau theo đúng mục tiêu còn hợp lệ; magic dùng tọa độ chụp lúc cast nếu Lua truyền getThingPos. Hủy chuỗi khi thu/đổi/KO, chuyển tầng, auto dừng; không chuyển hit sang mục tiêu mới hoặc thưởng KO lặp.
- Áp dụng cho đồng hành và địch; giữ giới hạn runtime queue, save v1, 6 active + 4 passive, hình loading 0.1.11. Tỉ lệ status/helper gốc và sprite projectile vẫn cần phục dựng. Kiểm thử theo từng mốc thời gian, phạm vi, cooldown và KO.

## Bản 0.1.11 — thay ảnh màn hình chờ

- Thay ảnh màn hình chờ cũ bằng ảnh mới do chủ dự án duyệt (nhân vật và Pokémon lớn hơn, thác nước và ánh sáng rõ hơn). WebP 1440×810, 352.656 byte từ ảnh 624.948 byte.
- Giữ nguyên cơ chế hiển thị/contain, preload, cache offline, không thêm thanh tải hoặc thời gian chờ. Asset mới mang hash mới, không dùng lại ảnh cũ khi build. Cập nhật kiểm tra byte và SHA-256. Không thay đổi gameplay/save.

## Bản 0.1.10 — màn hình chờ chính thức

- Dùng ảnh 16:9 do chủ dự án cung cấp, giữ nguyên logo “Một tựa game của Votri Valley”, nén WebP 1440×810 / 303.902 byte từ 568.102 byte. Không thêm thanh tải.
- Hiển thị sớm bằng preload và overlay toàn viewport; giữ toàn bộ ảnh bằng contain trên mọi tỉ lệ, nền xanh tối ở khoảng trống. Dỡ màn hình chờ sau khi dữ liệu và sprite đã nạp, UI và frame map đầu tiên đã vẽ; không thêm thời gian chờ giả. Nếu ảnh lỗi, vẫn nạp game và hiện chữ dự phòng.
- Asset content-hash đi cùng bản offline ZIP và service worker. Không đổi gameplay/save. Kiểm thử ảnh trước khi data được tải, mobile dọc/ngang và cache offline.

## Bản 0.1.9 — đợt sát thương theo thời gian

- Gust: đúng lịch 7 ô liên tiếp, mỗi ô cách 200ms, hiệu ứng171 ở ô lẻ; kiểm tra mục tiêu còn đứng ở ô đó khi luồng gió tới. Không trừ máu ngay trên đích rồi chỉ phát animation. Áp dụng cả Pokémon đồng hành và hoang dã.
- Timeline theo world clock, giới hạn64 chuỗi (dành một cho người chơi), một chuỗi mỗi caster. Hủy khi đổi/thu/KO, chuyển tầng, vào khu an toàn, rời encounter hoặc auto bị dừng. Giữ LOS, phạm vi, shiny, tối đa8 mục tiêu và một lần trúng mỗi đối thủ trong một luồng gió để cân bằng offline; không đổi công thức/cooldown/save.
- CI tạo `test-results/source-delayed-moves.txt` cho toàn bộ khối có addEvent và chỉ mục tên/dòng/call để phục dựng nhóm kế tiếp. Chỉ Gust đã chuyển sát thương theo thời gian; các timeline khác chưa được suy đoán tự động, sprite đường đạn vẫn chờ nguồn.

## Bản 0.1.8 — vùng sát thương theo ma trận nguồn

- Nhập ma trận ô literal từ Lua và phép đổi hướng đúng helper gốc; chỉ nhận khối một lần đánh diện rộng, tâm caster, không có nhánh phức tạp. Vine Whip/Water Gun dùng ma trận riêng đã xác minh. Pokémon chọn vị trí thi triển phù hợp với vùng đánh.
- Vùng sát thương được giới hạn theo ô nguồn và LOS, giữ mức sát thương/cooldown cân bằng offline, tối đa 8 đối thủ. Không đánh lan sang shiny chưa chọn, khu an toàn hoặc nhóm encounter khác. Skill diện rộng phát effect trên các ô thật và effect impact theo helper khi có. Gust timed damage và các khối phức tạp vẫn chưa port.
- Báo cáo coverage CI phân biệt strict-direct/strict-area/manual-reviewed/pending. Xem `docs/CODEX-ASSET-HANDOFF.md` cho phần nhập tài nguyên gốc trên máy chủ dự án; không cần cài server hoặc sửa client gốc.

## Bản 0.1.7 — mở rộng kiểm kê và phục dựng skill theo lô

- Rà toàn bộ 264 quy tắc nguồn đã đóng gói. Bộ nhận dạng chặt chẽ đọc những hàm Lua tuyến tính, nhận đúng đối số ID magic, vị trí người thi triển/đích và ID distance shoot riêng biệt; không chạy Lua chiến đấu gốc, không đoán nhánh phức tạp. 12 quy tắc đã đối chiếu riêng vẫn ưu tiên.
- Các quy tắc đơn mục tiêu đủ điều kiện được dùng ngay cho hình ảnh đồng hành và địch; ID thiếu sprite hoặc thuộc nhóm bắt bóng bị từ chối. Các lệnh helper, projectile chưa nhập sprite, vùng/timing và nhánh phức tạp vẫn có trạng thái cần hoàn thiện, không coi là đã port đủ.
- CI sinh báo cáo `test-results/move-visual-coverage.json` với từng tên skill, nguồn, trạng thái, lý do chờ và phân biệt learnset/active; báo cáo nằm trong artifact BBTK-browser-checks. Không đổi save, cooldown, công thức cân bằng hay ngân sách sáu active/bốn passive. Thumbnail chờ ảnh chính thức.

## Bản 0.1.6 — phục dựng hình ảnh 12 chiêu từ Lua gốc

- Bảy chiêu có effect trúng đích đã đối chiếu: Thunder Shock, Quick Attack, Tackle, Iron Tail, Ember, Acid, Poison Sting. Absorb dùng FX 139 tại người thi triển; giữ cân bằng hồi HP offline.
- Vine Whip và Water Gun đặt sprite đúng ID/toạ độ lệch theo bốn hướng. Gust phát bốn FX ở ô 1/3/5/7, tại 0/400/800/1200 ms, lấy vị trí ban đầu của người thi triển. Các FX chưa bắt đầu bị hủy nếu người thi triển biến mất/chuyển tầng.
- String Shot chỉ có projectile trong Lua; không dùng ID đường đạn làm magic effect. Đường đạn gốc còn thiếu sprite, dùng fallback hình ảnh hiện tại nếu cần. Cả địch và đồng hành dùng chung quy tắc hình ảnh. Chỉ những chiêu có lệnh đơn mục tiêu xác minh được mới giới hạn sát thương một đích.
- Chưa phục dựng vùng sát thương và nhịp sát thương thật của các chiêu diện rộng; Gust mới đúng chuỗi hình ảnh, không phải 7 hit. Không đổi công thức sát thương/cooldown, save, luật bắt hay loading screen.

## Bản 0.1.5 — nhịp hoạt ảnh chiến đấu và kiểm kê Lua

- Từng đòn đánh bắt đầu sprite ở frame đầu, quay đúng hướng mục tiêu, không lấy pha animation từ đồng hồ chung. Hoạt ảnh đánh/hurt không tự lặp; quái hoang dùng đồng hồ hành động riêng. Đổi Pokémon không kế thừa animation của con trước.
- Nạp trước năm trạng thái sprite của đồng hành và FX hợp lệ của các active đã mở. Native cache 96 ảnh ưu tiên ảnh vừa dùng, không rebuild UI chỉ vì ảnh effect tải xong. Dùng Idle khi sprite hành động chưa tải xong.
- CI kiểm kê câu lệnh Lua gốc từ content pack, gồm vị trí nguồn, delay/projectile/area, ID bắt bóng cần loại trừ và mẫu skill đầu game. Đây là kiểm kê, chưa port timeline/damage/đường đạn gốc. Ảnh loading chính thức chờ chủ dự án cung cấp.

## Bản 0.1.4 — di chuyển mượt hơn

- Joystick/bàn phím giữ hướng: trượt theo trục còn trống khi bị chắn đường chéo, né một ô khi có lối tiến tiếp. Không xuyên tường/NPC/quái; không tự lách vào cửa, cầu thang, điểm chuyển tầng, vật thể nhiệm vụ hoặc nước.
- Nhịp bước đồng bộ với world clock và bước thật: 250 ms/ô thẳng, nhân sqrt(2) nếu chéo. Thử lại sau 60 ms khi bị chắn thường, 180 ms khi tương tác đặc biệt; hướng mới phản hồi ngay nếu không đang bước. Joystick có dead zone theo bán kính và hysteresis góc 8 độ.
- Đường tự đi không bỏ qua ô bị chắn, thử lại rồi dừng nếu sau 1 giây chưa tiến được. Không đổi schema save. Kiểm thử headless cả màn dọc/ngang; cần xác nhận trên máy thật.

## Bản 0.1.3 — tách hiệu ứng bắt Pokémon

- Cửa thường chỉ đổi sprite mở/đóng, bỏ FX 21 bị báo lẫn hình bóng. Magic FX không được dùng ID bắt bóng, kể cả từ Lua NPC, skill địch hay ID trùng sheet; nhận diện từ bảng bóng gốc và các ID đã xuất riêng. Bỏ fallback Ultra Ball ID 12 ở skill hỗ trợ/Flash.
- Skill bỏ qua ID dành riêng cho bắt bóng; nếu không có effect gốc hợp lệ thì giữ fallback combat tối giản, không bịa ID. Ném bóng thật vẫn dùng hoạt ảnh thành công/thất bại và số lượng bóng riêng. Không tuyên bố đã sửa toàn bộ timeline Lua.

## Bản 0.1.2 — farm gần và bước đầu chỉnh hiệu ứng

- Chọn mục tiêu farm/auto trong 5 ô, cùng tầng, không bị chắn và nằm trọn trong khung game. Giữ vòng chuyển đích ổn định; Tab/chạm để chọn tiếp, Shift+Tab/giữ nút để quay lại. Không tự chọn Shiny; giữ chọn tay và luật bắt xỉu.
- Skill có sheet native dùng thời lượng theo số frame (75 ms/frame thử nghiệm, có giới hạn); không vẽ thêm đường/vòng damage chung khi sheet thật đã tải. Chưa port đủ thứ tự, projectile, vùng đánh và multi-hit Lua của từng skill. NPC có sheet native có thể quay mặt về người chơi ở gần, không tự giả lập bước đi khi đứng yên.
- Vật phẩm/map và NPC chưa có sheet phải nhập lại frame từ DAT/SPR gốc. Xem [kiểm kê animation](docs/ANIMATION-AUDIT.md), không tuyên bố đã hoàn thành toàn bộ.

## Bản 0.1.1

- Bấm skill sau KO sẽ chọn mục tiêu mới; ưu tiên quái đang giao chiến với mình khi chưa có đích. Nút đổi mục tiêu và Tab luân phiên khi có nhiều quái, giữ an toàn Shiny/cooldown/đích bắt.
- Giới tính theo luật nguồn, giữ qua bắt/save/PC; hiển thị trạng thái và kiểm tra pixel effect skill thật.
- Cài đặt có Trang phục (xem trước Nam/Nữ, đồ đã sở hữu, cửa hàng theo giá gốc) và Thông tin huấn luyện viên (huy hiệu thực nhận, EXP/rank/đội/PC).
- Đưa nút đồng hành vào header, tăng độ tương phản tiêu đề/viền UI. Tách crop atlas, dùng mép ô chung và phủ mép nền để tránh nứt khi camera/zoom lẻ; QA map farm bắc ở năm mức zoom.
- Prompt làm tiếp bằng Cloud: [docs/CLOUD_PROMPT.txt](docs/CLOUD_PROMPT.txt). Chưa thêm tỷ lệ sinh Shiny tự nhiên.

## Bản 0.1.0

- Giữ toàn bộ 1.153.893 ô / 16 tầng, 3.097 spawn; nối thêm các chuỗi Lance, Bruno, Agatha, Lorelei–Jimmy và Athena. Phần NPC/đội hình thiếu trong nguồn được phục dựng, không tự hoàn thành nhiệm vụ.
- Chuyển dữ liệu monster đã đăng ký, biến thể gốc, 203 effect, 451 outfit và 264 quy tắc move vào gói nội dung riêng. 151 loài nền dùng animation PMD; các dạng đặc biệt dùng sprite native tương ứng. Bộ XML không đăng ký giữ làm tư liệu, không quảng cáo thành loài chơi được.
- Sáu skill active, tối đa bốn passive, sáu ô vật phẩm. Sát thương phân hệ/STAB/DEF/SP.DEF, khống chế có thời hạn, độc/bỏng, Seed hút máu, buff/phản đòn, cooldown riêng và khóa cast 450ms. Có bộ mô phỏng cân bằng lặp lại được.
- Other: đến điểm/lure, Cut, Rock Smash, Dig, Headbutt; giữ nút để mở Surf/Fly/Ride, đổi độ cao, Dive sau nhiệm vụ, Flash, Blink, Control Mind, dây thừng và câu cá theo khả năng loài. Đi bộ vẫn 250ms/ô, tám hướng.
- Tiến hóa bằng sách/đá/Trade Item, Revive, Medicine, Boost, Rare Candy; shop Mark 21 món và thu mua nguyên liệu; dịch vụ Lua đổi dạng, biệt danh, hệ, casino, Safari, xe đạp, nội thất và đấu trường 10 đợt. Tiền/đồ/tiến trình rollback khi giao dịch lỗi.
- Giữ bắt sau khi đánh xỉu, hoạt ảnh trúng/hụt cho bảy loại ball, đội sáu con và PC. Không tự thêm shiny ngẫu nhiên vì nguồn cũ không có cơ chế sinh shiny hoạt động; auto vẫn dừng khi phát hiện shiny.
- UI trắng/xám có màu theo hệ, cửa sổ riêng, map 70%, icon auto phía trên Other, hamburger ngoài minimap. Nạp sprite khi cần để giảm tải mobile.

## Phát triển và kiểm tra

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
```

`npm test` build lại rồi kiểm tra logic, map, save, nội dung gốc và mô phỏng chiến đấu. Browser suite kiểm tra cảm ứng/dọc/ngang/zoom, offline reload, NPC Lua và các giao dịch sâu. Trên Windows có thể đặt `BBTK_BROWSER` tới Edge; `NODE_PATH` chỉ cần khi dùng bộ QA dependency bên ngoài.

Các số liệu nhập nguồn, khác biệt có chủ đích và giới hạn xác minh ở [SOURCE-PORT](docs/SOURCE-PORT.md), [cân bằng](docs/COMBAT-6-ACTIVE.md) và [bàn giao](docs/HANDOFF.md). Kiểm thử tự động không thay thế việc chơi hết trên điện thoại thật. Các phần quản trị, đăng nhập, database và PvP của server cũ không thuộc runtime chơi đơn.

## Lịch sử các bản trước

## v011 — đồ nhặt, PC Oak, cửa hàng Mark và UI sáng

- Dòng nhặt đồ có icon, tên và số lượng thực nhận; xếp hàng ba dòng/lượt để không bỏ mất các món rơi cùng lúc. Giữ 60 biên nhận trong save, xem gần đây trong Hành trình. Không tạo lại thông báo cũ khi tải save.
- Bắt khi đội đủ6 vẫn thành công, Pokémon chuyển về PC tầng6 phòng lab Oak. Chạm máy tính thật hoặc nút PC khi đứng gần; gửi/rút/đổi, phân trang kho. Không cho gửi con cuối, không mất Pokémon hoặc reset cooldown khi đổi kho. Save v1 cũ và box cũ giữ nguyên.
- Mark mở cửa hàng riêng: 4 loại bóng và5 potion dùng được, bảng giá thu mua41 nguyên liệu theo mark.lua. Chọn số lượng/tối đa, tổng tiền, số đang có và xác nhận; chặn thiếu xu/đồ, số âm/lẻ, vượt giới hạn ví/stack hoặc đứng xa. Bag/revive/medicine của server cũ chưa đưa vào stock vì các cơ chế đó chưa được chuyển.
- Great/Super/Ultra Ball dùng stack riêng và effect gốc riêng, không trừ nhầm Pokéball thường. Hệ số bắt dùng công thức local có trần95%, chưa phải toàn bộ công thức catch của server cũ.
- Bỏ ô nhập hội thoại và đường chọn hội thoại cũ; Oak có thẻ nhiệm vụ, NPC có nhiệm vụ hiện nút riêng và dấu !. Các chuỗi Lua vẫn chạy cục bộ bằng lựa chọn có sẵn; shop/PC không mở cửa sổ nói chuyện cũ.
- UI nền trắng/xám, chữ đậm tối; thanh HP giữ màu trạng thái. HUD bám visualViewport, hỗ trợ màn cảm ứng rộng hơn900px và zoom/xoay. PC hai cột trên màn ngang; không cắt footer.
- Đã kiểm tra logic, PC, giao dịch, Lua quests, offline reload, DPR3, zoom1.35 và các cỡ390/844/960/1180px. Chưa kiểm tra điện thoại thật.

## v010 — sáu ô và hoàn thiện phản hồi UI

- Tối đa **6 active + 4 passive, không quá 10 chiêu/Pokémon**. Chiêu dư của dữ liệu cũ giữ trong danh sách tham chiếu, không cộng hiệu ứng; xem bộ thật trong thông tin Pokémon hoặc Pokédex đã mở. Loài ít chiêu không bị bịa thêm. Pikachu thêm Thunder Bolt vào ô 6, mở cấp 18.
- **6 ô vật phẩm nhanh**. Save 5 ô cũ giữ nguyên thứ tự, thêm ô trống ở cuối. Giữ cooldown và túi cũ.
- Giảm tốc bước từ 145 xuống 250 ms, đi chéo theo căn 2, giữ nội suy liên tục và nhịp chân phù hợp. Cần ảo/bàn phím/tự tìm đường đều 8 hướng.
- Túi có lưới ô riêng, tab Pokéball/Hồi phục/Nguyên liệu, ví tiền và thông tin món đang chọn. Bỏ số bóng tổng trên header; mỗi loại vật phẩm giữ số đếm riêng trong ô.
- Nút đội là icon nét đồng bộ HUD; bảng gọi nhanh chỉ có chân dung tròn và % HP của tối đa sáu Pokémon đang sở hữu. Chạm ngoài để đóng. Avatar và nút đối diện Pokémon vẫn mở thông tin đầy đủ/duyệt thành viên khác.
- Map là lớp địa hình bo góc, mờ nhẹ, không khung lớn; HUD chơi tạm ẩn. Mặc định zoom xa và đặt người chơi ở giữa; vẫn kéo/pinch/zoom, Toàn cảnh, Về vị trí và đổi tầng.
- Giữ tất cả sửa ở v009: túi riêng, skill chỉ icon, nói chuyện theo ngữ cảnh, Pokéball chọn đích đã xỉu + hoạt ảnh gốc, auto dừng khi phát hiện shiny, Pokédex mở sau KO. Không thêm shiny ngẫu nhiên hoặc tuyên bố đã cân bằng toàn bộ game.

## v009 — HUD gọn, đội Pokémon và Pokédex khám phá

- Túi là cửa sổ độc lập; thanh trên có icon túi/Pokédex/hành trình/cài đặt (cài đặt gộp trong Menu ở màn hẹp). Skill chỉ có icon vuông, bỏ khung lớn và tên chiêu thường trực.
- Bỏ cụm bốn nút chọn đích/thu về/bắt/nói chuyện. Chạm ô Pokéball đã gán rồi chạm Pokémon đã xỉu để ném; bóng không tự chọn xác gần nhất trong luồng UI. C chỉ chọn ô bóng đã gán, không bắt trực tiếp.
- Dùng lại hiệu ứng gốc server IDs 3/4 (43/41 frame) và 195/196; có ném bóng, bắt trúng/bắt hụt. Không mất bóng hoặc tấn công nhầm khi dùng lên Pokémon còn tỉnh. Kết quả lưu ngay, hoạt ảnh minh họa chạy khoảng 4 giây.
- Nút nói chuyện chỉ xuất hiện gần NPC, ở hàng phía trên vật phẩm/skill. Nút Tự đánh dùng chiêu có hồi, không tự đi người chơi hoặc tự bắt. Phát hiện Pokémon có cờ/tên shiny trong 14 ô cùng tầng thì tắt và hủy lệnh đánh trước lượt tiếp. Chưa thêm hệ thống sinh shiny ngẫu nhiên hoặc sprite shiny mới.
- Tìm đường, cần cảm ứng và bàn phím đều hỗ trợ 8 hướng, không cắt góc tường; thời gian đi chéo theo căn 2. Giữ nhịp bước và bù thời gian frame để giảm dừng hình ở ranh ô. Trainer gốc vẫn có 4 hướng hình vẽ.
- Bản đồ lớn lấy bounds riêng từng tầng, tự vừa và căn giữa; kéo/pinch/zoom, Toàn cảnh và Về vị trí. Không còn khung canvas khổng lồ lệch trong vùng cuộn.
- Nút Pokéball bên trái mở 6 ô Pokémon để đổi/gọi. Chạm avatar hoặc nút hiện khi đứng đối diện Pokémon của mình để xem thông tin, cấp/HP/EXP/chỉ số cơ bản/chiêu và duyệt các Pokémon khác. Xem thông tin không đổi Pokémon ra sân.
- Pokédex khóa từng loài bằng dấu ? cho đến khi hạ loài đó. Nhìn thấy hoặc sở hữu không tự mở. Lưu cờ thắng theo loài, kế thừa số lần hạ đã ghi trong save cũ; không suy đoán loài đã hạ chỉ từ tổng wins.
- Đã kiểm tra tự động logic, lưu game, thao tác cảm ứng và hình vẽ; chưa kiểm tra điện thoại thật hoặc hoàn tất toàn bộ gameplay cũ.

## v008 — Pokébag và màn hình mobile

- Pokébag hiển thị icon gốc, số lượng, lọc vật phẩm và thông tin sử dụng. 83 icon vật phẩm; giữ ID nguyên bản để dùng chung loot/nhiệm vụ. Chưa port mọi hiệu ứng vật phẩm cũ.
- Năm ô vật phẩm tròn trong suốt phía trên năm skill. Chạm dấu + để gán potion/Pokéball, chạm để dùng, giữ để đổi hoặc bỏ gán. Lưu cùng save v1; dùng chung số lượng bóng thật và chỉ bắt Pokémon đã xỉu.
- Tặng 3 Potion một lần cho save mới/cũ, Mark bán thêm 5 xu/chai. Potion hồi tức thời theo % và có hồi dùng 8 giây, không dùng trong gym; đây là thiết kế local thử nghiệm, chưa phải hiệu ứng hồi theo thời gian của server cũ.
- Pokémon tỉnh và xỉu dùng cùng bóng đổ. Mobile dùng kích thước tile nguyên pixel và làm tròn camera để tránh khe tối giữa các ô khi di chuyển.
- Minimap tròn góc phải; chạm để xem bản đồ địa hình lớn, đổi tầng, phóng/thu, kéo và về vị trí. Có dấu người chơi/NPC; chưa phải bản đồ chỉ đường/nhiệm vụ hoàn chỉnh.
- Menu → Cài đặt → Bật toàn màn hình. Có manifest để mở từ màn hình chính; khả năng toàn màn hình phụ thuộc trình duyệt. Hiện số bản và kiểm tra cập nhật, lưu trước khi chấp nhận bản mới.
- Kiểm tra logic và trình duyệt ẩn gồm mobile dọc/ngang, lưu túi/ô nhanh, full map, fullscreen, bóng đổ và khe tile tại DPR 3. Chưa kiểm tra điện thoại thật.

## v007 — sửa theo phản hồi chơi thử

- Chỉ bắt Pokémon đã xỉu. Pokémon nằm lại trên đất 45 giây; bấm C hoặc nút Bắt. Mỗi Pokémon có một lần thử bắt, không tốn bóng khi mục tiêu còn tỉnh hoặc hết hạn. Sau 60 giây mới xuất hiện lại.
- Quái thường có HP theo loài thay cho cùng 100 HP; Pidgey đầu game hạ nhanh hơn. Gym vẫn giữ sức chống chịu riêng.
- Pokémon hoang dã tự đi quanh chỗ xuất hiện, tránh tường, NPC và người chơi. Có hoạt ảnh đi thật.
- Nhân vật mặc định dùng outfit huấn luyện viên đi bộ 159, không cưỡi Arcanine. Dùng sheet gốc ba frame/bốn hướng; không sửa thư mục game gốc.
- Đứng trên lầu thấy các tầng bên dưới đến mặt đất, có lớp xám nhẹ; cache giữ cả các tầng đang nhìn thấy.
- Save v1 và cooldown cũ được giữ. Đã kiểm tra logic, cảm ứng và hình vẽ; ảnh QA nằm ngoài bản phát hành.

## Đã có trong v006

- Import toàn bộ 1.153.893 ô map gốc, 16 tầng, 1.990 vùng nén; chỉ giải mã vùng lân cận. Giữ 83 vị trí NPC gốc và 3.097 spawn.
- Cầu thang đổi tầng dựa vào cấu hình item gốc; kiểm tra điểm đến đi được. Một số cơ chế map phụ thuộc action Lua vẫn cần port.
- HUD toàn màn hình, menu Pokémon/Túi/Hành trình/Cài đặt mở theo ngữ cảnh trên cả PC và mobile; 5 nút skill tối đa.
- 151 profile active/passive, skill hỗ trợ không gây sát thương; giới hạn cộng dồn và giữ cooldown khi đổi Pokémon, thu/gọi, Ditto biến hình và nạp save. Đây là bảng cân bằng thử mới, không phải công thức Lua server nguyên bản.
- NPC Lua chạy cục bộ bằng Fengari. Đã kiểm tra tuyến Eltie đủ 5 giai đoạn, Shiko đủ 8 trạng thái với điều kiện vật phẩm/săn Pokémon và gym Brock với đúng 3 Pokémon, phí và huy hiệu gốc. Các giao dịch lỗi/không hỗ trợ sẽ hoàn tác tiền, vật phẩm và storage của lượt đó.
- Eltie có XML/script nhưng không có spawn trong bộ cũ: thêm một vị trí mới gần phòng thí nghiệm Oak, dùng đúng outfit 171. Đây là vị trí phục hồi mới, không giả định là vị trí gốc.
- Nút tải offline cài service worker, đã kiểm tra tải lại khi tắt mạng và giữ save.

## Build và kiểm tra

Node 20+; không cần thư viện để build hoặc chạy kiểm tra logic:

```sh
npm test
```

Để kiểm tra trình duyệt ẩn:

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

Có thể đặt `BBTK_BROWSER` tới Edge/Chrome đã cài. Chưa kiểm tra điện thoại thật. Mở `dist/index.html`; giữ toàn bộ các file trong `dist/` khi chép hoặc giải nén. Mỗi asset dưới 25 MiB, không còn gói cả thế giới vào một HTML quá lớn.

## Hosting và cập nhật

Xem [Cloudflare](docs/CLOUDFLARE.md). Project `bbtk-web` dùng Direct Upload. Workflow đã chuẩn bị luồng test/build → deploy; tự deploy cần cấu hình một lần hai repository secrets Cloudflare. Chưa có secret không có nghĩa là website đã được cập nhật.

Save giữ schema v1, khóa `pokebbtk-standalone-v001`. Xuất JSON trước khi đổi trình duyệt/URL, xóa dữ liệu hoặc dùng máy khác.

## Phần chưa hoàn chỉnh

- Chưa thể gọi toàn bộ cốt truyện đã port xong. Bảng quest gốc nhắc Elite Four và Athena nhưng không có NPC/script tương ứng. Sổ nhiệm vụ XML Eltie cũng không khớp toàn bộ trạng thái script thật; runtime dùng script thật.
- Nhiều nhánh mua bán, đổi dạng, boost, vật phẩm, máy móc, surf/fly, quest cửa và action trên map chưa có đủ API tương thích; nhánh lỗi dừng và hoàn tác thay vì trừ đồ rồi báo thành công.
- Bài kiểm tra chào NPC chỉ chứng minh nhánh chào, không chứng minh mọi lựa chọn. Xem `docs/generated/npc-compatibility.json`.
- Cần cân bằng chiến đấu và thử chuyến đi dài trên máy thật; kiểm tra đủ dữ liệu map không chứng minh mọi khu vực có thể hoàn thành nội dung.

Nguồn và phạm vi: [CREDITS.md](CREDITS.md), [bàn giao](docs/HANDOFF.md), [lộ trình](docs/ROADMAP.md).


Native extraction checkpoint: [authentic DAT/SPR inventory and limits](docs/NATIVE-ASSETS-V1.md); item/outfit packs are loaded by 0.1.25; projectile runtime is restored for3 reviewed rules; the remaining source timelines are pending.

Online test: runtime `ca0c802` / CI113 PASS is deployed at https://bbtk-web.pages.dev/ (Production8986fb96). Real-host save/offline reload and23 asset hashes passed. See `docs/ONLINE-RECOVERY-036.md`; main/package remain0.1.35 with no release merge.

Original travel/Other gate restoration and its source/testing boundaries: `docs/TRAVEL-GUARDS-036.md`.

Latest online test: `c5ec8a2`, CI115 PASS, Productiond7e6c4fa. Original travel/Other guards passed179 focused checks (28 full-Lua oracle cases), full local/browser tests and actual-host offline/save checks. Main stays unmerged.

Original NPC callback/Gym AFK restoration and offline adapter limits: `docs/NPC-EVENTS-036.md`.

Latest online test: `9f42356`, CI117 PASS, Productionfc86f83b. NPC callback/Gym AFK restoration passed32 focused checks, complete local/browser tests and actual-host offline/save checks. Main remains unmerged.

Source NPC reward art/service continuation: `docs/NPC-REWARDS-036.md`; original185-file registry inventory: `docs/generated/unregistered-monster-files-036.json`.

Latest online test: `5cb13fd`, CI122 PASS, Production841753bd. Native Mew reward/Rikando/Hugh integration passed235 focused checks, full group/CI browser tests and real-host offline/save/mobile visual checks. Git main stays unmerged.


Character selection preserves independent offline save1 profiles. Import JSON from the startup chooser or Settings; each character retains their own explored map, Pokemon PC and item depot. Red original depot terminals store items; nearby computers remain Pokemon PC. See [character/depot notes](docs/CHARACTERS-DEPOT-036.md).

Mark uses visible item category tabs and search; Heather supports global party/PC search, price/level sorting and explicit individual sale quotes. See [commerce UI notes](docs/COMMERCE-TABS-036.md).
