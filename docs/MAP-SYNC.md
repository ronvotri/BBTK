## 2026-12-09 — E: Map Studio and manual online workflow

Active installation is being consolidated into E:/BBTK-Map-Studio. Source/data, working map, client, baseline, Git source, backups and managed local game are separate. Original D:/ and E:/ editor/map sources are retained. SHA256-verified migration precedes any cleanup; user maps/backups/recovery and palette settings are preserved.

Save still builds/tests/updates LOCAL only. Manual map-studio.py publish validates current OTBM/XML, complete successful logic/browser/build receipt, immutable exported world hashes and matching clean public code/assets. It uses a separate temporary Git index to create/push a NEW map-preview/* commit with only public imported map packs. It never checks out/merges/resets main, stages the owner's index, force-pushes or uploads raw OTBM/XML, account DB, saves or private client assets.

The map-preview workflow reruns full logic/browser checks and updates only https://map-test.bbtk-web.pages.dev/ . Keep that URL distinct from production. Manual production promotion is available only after preview build/deploy success and exact unchanged commit confirmation, plus the user typing PHAT HANH; its workflow reruns checks and uses explicit dispatch mode/host/SHA gates. It does not merge Git main. No production promotion is authorized during installation/testing of the tool.

Historical checkpoints below describe their original dates; use latest HANDOFF/CODEX-NEXT for current verification.

## Import bản lưu GUI đã qua toàn tuyến — 2026-12-07

Code import `2652ac2` đã PASS CI logic + 83 lệnh browser: https://github.com/ronvotri/BBTK/actions/runs/47835735848 . Safety PASS trên Windows/Ubuntu: https://github.com/ronvotri/BBTK/actions/runs/47835723337 . Local 36 bài Python PASS. Test heal-repair bổ sung SHA256 bytes thực đã chạy riêng trên baseline và candidate GUI; không thay source manifests hoặc nới điều kiện Nurse.

`Build-Test-GUI-Lineage-05` chạy bằng map đã lưu thật qua DME: freeze/backup → Analyze → export → reconcile 1.159.315 đối tượng → npm ci → full npm test → 83 lệnh browser → production build cuối, tất cả exit 0. Hash map/spawn/house thực: c76f2990… / e17c2ba2… / 1af47515…; bằng chứng nguồn dbb51b8f… / b5160566… / 71a924cf… giữ bất biến. Certificate ràng buộc pack và file binding. Đã restore 24 file artifact vào `E:/BBTK-Edition-Sync/Verified-Web-Preview-05` và kiểm hash; artifact không có qa.html. Nguồn thử đã khôi phục đúng bytes của receipt sau test bổ sung, dist không bị sửa.

Editor `43d0ef1` PASS 11 CTest: https://github.com/ronvotri/DewralMapEditor/actions/runs/47833083502 . Đúng portable đã thử GUI Save → Build Test → Cancel: nút/trường khóa khi chạy, hủy giữ INCOMPLETE và không có receipt. App đã đóng sau lưu. Khóa terrain `8512f2f`, manager duplicate/range `35de821`, favorites/recent `e225f60` đang qua CI; chưa coi là portable đã chứng nhận.

Policy hiện tại chỉ là **lossless-editor-save-v1**: đổi tile/actor/quest/opaque metadata thực tế vẫn bị chặn. Còn nhóm variants, bulk preview/undo, chọn cha Spawn chồng lấn, đầy đủ adapter NPC/quest, runtime radius/respawn, vị trí save cũ và Sync/rollback runtime đang dùng. Không merge main, tăng version, tạo tag hoặc deploy. Checkout gameplay gốc vẫn sạch tại `5f9f184`.

## Đang kiểm chứng import lossless — 2026-12-07

Code mới đối chiếu toàn bộ semantic inventory và runtime export trước khi chứng nhận một lần lưu DME không đổi nội dung. Không thay hash lịch sử trong source manifests. Certificate gắn với SHA256 world pack, hash map/XML thực tế và mọi file binding đã kiểm; build và runtime kiểm lại. Tile, actor, town, house hoặc opaque metadata đổi vẫn bị chặn bởi policy này.

Đã kiểm local: 35 bài Python PASS (gồm hủy worker Windows, giữ source/private save, restore artifact, chống alias/hash lỗi); full `npm test` baseline PASS; runtime xuất mới đã PASS full logic sau sửa dependency Node. Exporter dùng `assets/legacy-font-map.json`, sửa lỗi đường dẫn máy cũ làm hỏng dấu lời thoại. Full pipeline riêng + browser candidate và Windows editor CI đang chạy, chưa coi là checkpoint hoàn tất.

CLI có `build-test` (freeze/backup → Analyze → export → reconcile → copy tracked public inputs → npm ci/test/browser → production build) và `restore-build` (chỉ khôi phục artifact đã kiểm vào thư mục MỚI). Không đổi active runtime, origin hoặc save schema; không merge/deploy. Build Test hiện chỉ hỗ trợ lossless save, không phải nhập mọi thay đổi map.

# BBTK Map Sync — đang triển khai

Nhánh `feature/map-sync-pipeline` dùng worktree riêng; editor ở fork
`ronvotri/DewralMapEditor`, nhánh `feature/bbtk-editor`. Không thay editor hiện có,
không sửa nguồn server gốc, không merge/deploy/tag.

## Ba lớp dữ liệu

Original Source chỉ đọc. Editable World là bản sao người dùng chỉnh.
Runtime/Test Build là đầu ra được kiểm tra và có thể rollback.
Inventory/diff hiện chỉ đọc OTBM và XML được chính map tham chiếu. Chưa có lệnh
Sync ghi runtime hoặc Build Test trong checkpoint này.

## Analyze Changes hiện có

```
python tools/map-sync.py inventory path/to/map.otbm --output path/out/baseline.sqlite
python tools/map-sync.py inventory path/to/edited.otbm --output path/out/edited.sqlite
python tools/map-sync.py diff path/out/baseline.sqlite path/out/edited.sqlite --report path/out/changes.json
```

Đầu ra phải nằm ngoài thư mục map. Tên sidecar lấy từ OTBM, không ép spawn.xml.
Đọc thiếu XML, map lưu dở, tọa độ sai, tile/định danh trùng hoặc nguồn thay đổi
trong khi đọc thì không thay snapshot trước. SQLite là inventory local của công
cụ, không phải database tài khoản/save; không đưa file này lên Git.

Diff dùng tọa độ tuyệt đối và payload canonical. Ground compact trong tile và
ground dạng item con được coi tương đương; thay thứ tự tile/format XML không bị
coi là sửa gameplay. Item stack order, UID/AID, subtree container và byte thuộc
tính lạ vẫn được giữ. Không suy đoán đối tượng giống nhau là cùng một đối tượng
đã di chuyển. Báo cáo JSON giới hạn2000 chi tiết nhưng summary đếm toàn bộ.

## Kiểm chứng ban đầu

18 bài unit synthetic bao gồm sidecar tên riêng, thay level/respawn/radius,
thêm tile, no-op, ground compact/expanded, opaque attrs, tile order, map hỏng,
XML thiếu, atomic replacement. Trên bản sao map thật:1153893 tile,2159 nhóm
spawn,3097 monster,83 NPC,71 house. So bản gốc với bản DME đã lưu lại: chỉ một
metadata root khác, không khác tile/monster/NPC/house/spawn. Đây là read-only
round-trip audit; chưa phải chứng nhận import/runtime hoặc GUI mới.

## Backup và exporter staging

```
python tools/map-sync.py backup path/to/map.otbm --directory path/backups --original-source path/server
python tools/map-sync.py restore-copy path/backups/checkpoint --destination path/new-restored-world --original-source path/server
python tools/export-world.py path/server --map path/editable/map.otbm --output-root path/new-candidate
```

Backup sao chép đúng sidecar được tham chiếu, kiểm hash trước/sau và không ghi đè.
Restore-copy kiểm manifest/hash và phục hồi vào thư mục mới; từ chối đường dẫn
thoát ra ngoài, bản sao hỏng hoặc đích đã tồn tại. Đã thử phục hồi backup thật
đủ3file/hash. Đây chưa phải Rollback chuyển phiên bản runtime đang chơi.
Exporter nhận map riêng và đầu ra mới, ngoài source/map/repository; thư mục đã tồn
tại bị từ chối. Candidate dở có INCOMPLETE.txt. Unknown attribute sẽ BLOCKED;
không bỏ byte lạ để ép export. Parser sửa độ rộng count/decay/writer/duration và
bảo toàn nativeAttributes. SourceName, parent, radius, respawn và child-Z được
xuất trực tiếp, không suy ra từ hình học vùng chồng lấn. Mới là exporter staging,
chưa phải runtime đã reconcile hoặc Build Test hoàn chỉnh.

Thử local trên Working/poke.otbm:1153893tile,3097monster,83NPC,1990chunk,
unknown_attributes rỗng; giải nén kiểm hash pack và đủ các trường Spawn cho3097
bản ghi. Respawn nguồn60–1024giây, radius1–5. Không thay assets/runtime hiện tại.
Các số chỉ là bằng chứng map này, không phải giới hạn import.

## Còn phải làm trước khi cho Sync ghi runtime

- Bảo toàn quan hệ cha con spawn khi các vùng chồng lấn và toàn bộ undo/copy.
- Kiểm kê tọa độ/fingerprint/overlay; reconcile có xung đột phải BLOCKED.
- Bổ sung exporter nhận Editable World/output riêng, và runtime dùng radius/
  respawn thật. Không chỉ thêm metadata rồi coi là xong.
- Validate definitions/look types, portals, stairs, quest access, UID/AID.
- Save1 safe landing, không mở fog/global map, không mất tiến độ/đồ.
- Backup/snapshot lock, watcher sau khi lưu hoàn tất, staged build/rollback.
- Tích hợp menu BBTK, tìm kiếm/bulk preview/confirm, portable GUI thực tế.

Nguồn hướng dẫn editor: docs/BBTK-HANDOFF.md trên fork. Giữ LICENSE/NOTICE AGPL
và cung cấp mã nguồn tương ứng với gói editor; không gói DAT/SPR/OTB riêng tư.

## Một lần Analyze Changes

```
python tools/map-sync.py analyze --map path/editable/map.otbm --baseline path/original/map.otbm --output-directory path/new-analysis --backup-directory path/backups --original-source path/server
```

Lệnh tạo backup bất biến, đọc inventory của baseline và đúng bản backup vừa tạo,
rồi xuất changes.json/changes.txt. Không ghi vào map/runtime, không tự nhận diện
vật giống nhau là một đối tượng di chuyển. runtimeReady luôn false cho đến khi
các kiểm tra gameplay/overlay/save được nối. Restore-copy chỉ phục hồi map vào
thư mục mới, không tự chuyển runtime. Editor BBTK đã có service/menu gọi CLI này;
phải dùng nhánh feature/map-sync-pipeline tương ứng và Python3 cài trên máy.

## ID NPC ổn định trong exporter staging

Đối chiếu exact tên đã giải từ XML definition + tọa độ với world pack runtime
đã kiểm SHA256. Giữ ID cũ cho NPC không đổi, kể cả khi XML sắp xếp lại. sourceName
nguyên bản vẫn được giữ riêng (ví dụ alias Nurse và tên định nghĩa Nurse Chansey).
NPC mới nhận ID theo nội dung ổn định; đổi tên/di chuyển được báo thêm/xóa,
không suy đoán là cùng một NPC. Report có retained/new/removed và không suy luận
movement. Đảo thứ tự toàn bộ83NPC thật và export staging lại: retained83,
new0, removed0. Đây chưa chứng nhận các NPC mới có gameplay/quest handler.

Analyze CLI phát tiến trình theo từng bước qua stderr (backup, đọc edited/baseline,
so sánh, report ready), giữ stdout là một JSON chuẩn để editor đọc được. Không
hiện phần trăm giả trong lúc quét map lớn. GUI Ctrl+S với bản sửa house đã được
đối chiếu lại: không còn khác biệt semantic trên map thật, kể cả71house sizes.

## Structural preflight checkpoint (2026-12-07)

Analyze now scans both complete semantic snapshots for duplicate UID, removed UID, missing teleport destination, actor on a missing tile, actor outside its recorded parent, and opaque unsupported tile/item payloads. New failures are BLOCKED with exact coordinates; identical baseline defects are WARNING and resolved baseline defects are counted. Any removed UID requires review rather than guessing its quest purpose. Reports retain full severity counts with bounded detail.

This does not prove walkability, definitions/sprites, stairs, quest reachability, overlay reconciliation or save compatibility. runtimeReady remains false; no Sync/Build/Deploy or source writes were enabled. Actual read-only validation of the map copies (1,153,893 tiles) returned PASS with no structural findings in 8.69 seconds; this is not a performance benchmark. 21 synthetic tests and npm test passed locally. Previous c1638ee also passed full GitHub browser CI.

## Exact source-definition validation (2026-12-07)

Analyze checks monster names against monsters.xml registrations and the referenced XML files. NPCs resolve by exact XML filename alias first, then unambiguous display name. Missing/malformed/wrong-root definitions and unsafe paths are findings, never guessed aliases. Newly introduced failures are BLOCKED; inherited failures remain WARNING. A missing source catalogue is explicitly not-checked. Source hashes are checked during/after validation; no source writes.

On the actual map copies:270 distinct used names,276 XML source files read, PASS with no structural/source-definition findings. This validates source XML references only, not availability of a new species in the offline runtime, DAT/SPR appearance or NPC quest-handler parity.24 Python tests pass locally. Runtime Sync/Build/rollback/save migration remain unfinished and disabled.

## Structured runtime-binding preflight (2026-12-07)

Analyze now checks254 actual structured bindings from collision overrides, depots, source containers and PC service points. It verifies each provider's source-map fingerprint against the chosen baseline, compares every bound tile semantically, and reports changed/deleted protected tiles as BLOCKED. A changed raw map hash with unchanged anchors is WARNING/rebase-required. No fingerprint or overlay is rewritten. Wrong baseline is BLOCKED, even when the map copies happen to have equivalent terrain.

Real map: original dbb51 baseline to the DME-saved c76f candidate retains all254 anchor tiles; three provider fingerprints need rebase. Choosing c76f as baseline against providers tied to dbb51 correctly produces three baseline mismatches.26 Python tests and npm test pass locally. Source XML checks and runtime binding checks are separate: this is not full overlay reconciliation, collision/reachability, runtime Sync, old-save migration or Build Test certification. Unicode en-dash explicit level ranges are now parsed without changing sourceName.

## Manifest fingerprint review and staged-runtime QA (2026-12-07)

An isolated runtime archive with the newly exported world pack builds, but npm test correctly FAILS at tests/heal-repair.cjs: the edited map hashc76f does not equal the original source proofdbb51. No assertion was changed. All16remaining logic/audit commands were also run independently and passed; this does not turn the failing full suite into PASS. This candidate must not be imported/deployed.

Binding analysis now also discovers declared map/spawn/house proofs in source manifests/evidence/placements. Actual-map review reads20structured files, checks9source proofs and254coordinate anchors, and flags9rebase requirements (including Nurse map+spawn proofs).27Python tests pass. Preserve original source evidence: a future reconciliation certificate must distinguish Original Source from Editable World, not overwrite historical fingerprints or disable healer/chest guards. Runtime Sync/Build Test remains disabled.

## Real GUI editing and isolated runtime QA checkpoint (2026-12-07)

Actual editore0ac752on a restored copy: drag Pidgey40-45from1263,902,7to1264,902,7in Pokémon Only; save and inventory the full map. Exactly1monster is removed and1added. No tile, Spawn, NPC, House or Town changes. Undo once, save and compare again: ZERO semantic changes. OriginalDsource and existingEMap/Working hashes remain unchanged.

Isolated tracked-code archive with the staged exported world pack: build succeeds, full npm test still FAILS at the unchanged heal-repair fingerprint assertion.16subsequent logic/audit commands passed independently. Entire83-command browser suite passed headlessly on this staged pack, including source routes/save1/shops/Gym/clan/controller fixtures; no physical-device claim. This remains a BLOCKED QA candidate, not a released runtime.

Restore-copy additionally refuses Windows case aliases before creating a destination.28Python tests pass locally. Editor geometry/baseline-save follow-up is still awaiting final native CI and repeat actual GUI analysis; see the fork handoff. Runtime reconciliation remains pending; original source evidence must not be rewritten to make tests pass.

## Map Editor / Map Sync — checkpoint đã xác minh, 2026-12-07

Phạm vi là hai nhánh công cụ riêng. Checkout gameplay gốc vẫn ở `5f9f184`, sạch; không merge main, tạo tag, tăng version hay deploy. Hash map nguồn D:, map/XML gốc E: và Working đã được kiểm tra lại, không đổi.

- Game code `ed31880`: 28 bài Python, `npm test` và toàn bộ 83 lệnh browser CI PASS. [CI đầy đủ](https://github.com/ronvotri/BBTK/actions/runs/47695561382), [CI Map Sync](https://github.com/ronvotri/BBTK/actions/runs/47695556644).
- Editor code `f5ccd98`: cả 11 suite native/QML/service/format/selection PASS. [CI Windows](https://github.com/ronvotri/DewralMapEditor/actions/runs/47694493164). Đo sau khi mở cửa sổ thật: dialog 760×640, content 744×607, form rộng 744, valid=1. Chốt từ chối lưu Original Source/baseline được test bằng file tạm.
- Đúng gói portable đó đã chạy GUI Save Map → Backup Map → Analyze Changes trên bản sao mới. Backup trực tiếp và backup của Analyze đều kiểm đủ hash 3 file. Báo cáo: cấu trúc/XML PASS, 270 tên nguồn, 254 điểm liên kết, 9 cảnh báo fingerprint cần rebase, chỉ 1 metadata đổi. `runtimeWritten=false`, `runtimeReady=false`.
- Kéo Pokémon thật, lưu rồi Undo/lưu đã được đối chiếu toàn map: chỉ Pokémon đổi vị trí; sau Undo không còn khác biệt semantic. Bằng chứng ở các checkpoint dưới.
- Runtime thử riêng với world pack mới: 83 lệnh browser PASS, nhưng full logic suite vẫn FAIL tại assertion fingerprint Nurse không đổi. Không được gọi candidate đó là bản phát hành đạt chuẩn.
- Artifact editor SHA256: `80a75867d69da208235ea9c2eed2bab3326fcafd9a7ba69a578fe6dea5628b25`. Có source/LICENSE/NOTICE tương ứng; client/profile local không nằm trong artifact công khai. Xem `docs/BBTK-EDITOR-VI.md`.

Còn thiếu: khóa terrain; chọn cha khi đặt cọ trong Spawn chồng lấn; palette nhóm/yêu thích, manager và bulk tools; reconcile overlay đầy đủ; kiểm định gameplay/sprite/collision/đường quest; runtime radius/respawn; vị trí save cũ; Sync/Build Test và rollback runtime. Các mục bên dưới là lịch sử, không thay thế trạng thái Map Sync mới nhất này. Bản cập nhật tài liệu không đổi các cây code đã test.
