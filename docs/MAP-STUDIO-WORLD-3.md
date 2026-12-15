# Map Studio — source-backed world import (studio-world-v3)

Enabled locally and verified on the existing production URL on2026-12-11. Tested map snapshot228dedf; exact evidence is at the top of HANDOFF.md.

This extends actor-only v2. It does not execute arbitrary Lua or invent missing quest rewards. Original maps/client/retained baselines stay read-only. Only Working-World is the owner editing target. Unsupported edits stop the candidate, retaining the previously activated game.

## Owner workflow

Open `E:/BBTK-Map-Studio/BBTK-Map-Studio.cmd`, choose 1, edit Working-World/poke.otbm and Save. Finish saving before choosing 2 (Local update) or 3 (Online update). Local performs backup, analysis, source export, independent source/pixel/collision/binding/route verification, logic/browser tests and production build before activation. Online reuses only a PASS matching the current map, sidecars, source, policy and public gameplay inputs; otherwise it builds again. It pushes a fresh preview branch, waits for full CI and offers explicit PHAT HANH for the existing production URL. It never merges main. The ordinary Save operation itself does not publish.

## Supported map work

- Add, remove or edit existing-source ground, walls, objects and rooms, preserving stack order, source client art, tile flags and exact native metadata.
- Native manual ladders via Other, automatic floorchange items and explicit OTBM teleport destinations. A newly edited destination must have valid walkable ground. No stair or teleport is created merely to make a disconnected quest reachable.
- Place original PC terminals and item depots: gameplay proximity, collision and UI use the actual map locations, not stale source coordinate lists.
- Move supported original quest chests by UID, retaining their original reward, level/quest conditions and one-time save storage. Supported reward UIDs: 55000, 55001, 55002, 55003, 50004, 50013. Move the UID with its chest; do not duplicate it or delete the only placement. This is not a catalogue of every upstream quest.
- Existing source field-action targets follow their actual map objects. Actor level/radius/respawn/spawn ownership from v2 remains supported.

Venom: the owner-confirmed original empty chest at1273,964,9 remains recognized. If moving/replacing it, explicitly put UID55003 on the new quest chest; an identical empty decorative chest cannot be inferred as Venom.

## Deliberate data errors

Unknown/unimplemented scripts or UIDs, incomplete UID1000 rewards, changed nested-container loot, duplicate newly authored UIDs and coordinate-dependent quest-door relocation stop with a specific error. Keep the log, fix the map data or provide the missing original handler. Adding a number in DME cannot create a new gameplay quest. Existing unresolved source defects are reported separately from newly introduced errors.

## Verification and limits

The independent reader compares server OTB/XML blocking and raw client DAT/SPR atlas pixels, every unchanged tile, every changed tile and the complete map action/service/floor binding payload. A static dry-foot graph checks previously available outward and return paths to NPC/UID objectives. It ignores defeatable wild and does not prove quest-gate/Surf/Fly access; those remain browser/gameplay checks, not invented teleport links.

The disposable room fixture tool refuses overlap with owner/source/repository and creates its own map+sidecars. It exercises a new room, walls, both stair modes, PC/depot, explicit teleport, moved original UID reward and save1 no-duplicate behavior. Physical GPU/editor interaction and RG Cube gameplay are not implied by headless tests.

On map revision change, only transient field/door edits on actually changed tiles are cleared. Inventory, party, PC, quest reward storage and save schema1 remain. Unchanged-map reloads retain their new transient state.

Editor candidate b16f002 has a separate studio-world-v3 selector and passed all15 native CTest suites in GitHub run48623863160. Install side by side; retain the previous editor and private profile. Do not activate the new map policy until the full game build/test gate passes. Test results and activation/publication evidence are recorded at the latest HANDOFF checkpoint.

## Tự xây nhà và thị trấn trong Studio World v3

Mở **05-Sua-map-Viet-tu-kiem-tra** để sửa Working-World. Lối tắt 02 mở bản Zone77 riêng. Lưu đồng bộ poke.otbm, house.xml và spawn.xml bằng Editor. Không tráo XML giữa hai lần lưu.

### Thị trấn

1. Trong trình quản lý thị trấn, tạo mã mới khi xây một thị trấn khác. Giữ mã cũ khi đổi tên hoặc chuyển vị trí của chính thị trấn đó.
2. Nhập tên tiếng Việt. Đặt tọa độ trung tâm trên nền đi được, đúng tầng, tránh vật cản. Việc đổi tọa độ có thể thay đổi điểm đến của nhiệm vụ dùng mã thị trấn đó.
3. Sau khi cập nhật Local, tới gần vị trí và xem đúng tầng đã khám phá. Tên mới hiện trên bản đồ. Thêm thị trấn không tự cấp dịch chuyển, tạo NPC hay thay tuyến tàu.

### Nhà

1. Tạo hồ sơ nhà với mã riêng, đặt tên và chọn thị trấn đã tồn tại.
2. Tô ô thuộc nhà ở từng tầng bằng cùng mã nhà. Kiểm tra nền và cửa trên bản đồ. Bộ xuất giữ riêng từng tọa độ X, Y, Z.
3. Chọn điểm vào trên ô có nền đi được. Nếu chưa đặt điểm vào, tọa độ 0,0,0 được hiểu là chưa đặt. Nhà không có ô sẽ được giữ dạng nháp. Cả hai trường hợp đều có cảnh báo và không tự tạo lối vào.
4. Tên nhà, tiền thuê, diện tích khai báo và các ô thực tế được lưu trong dữ liệu game. Chưa có cơ chế mua bán, thu tiền hoặc phân quyền chủ nhà.

### Kiểm tra và cập nhật

- Lưu bằng Ctrl+S, chờ thông báo. Nếu lỗi, dùng Ctrl+G đến tọa độ báo lỗi. Không xóa hồ sơ gốc. Kiểm tra mã nhà, mã thị trấn liên kết, nền đến và vật cản.
- Nếu còn báo bốn thang cuốn Y992 ở X1523, 1524, 1532, 1533 trên Z7, kiểm tra chiếu nghỉ X tương ứng Y991 Z6 và lối xuống Y992 Z6. Bản thử dùng nền 969 và thang xuống 13029. Nối chiếu nghỉ với sàn công trình thực tế.
- Đóng Editor sau khi lưu. Mở **01-Map-Studio**, chọn **2**. Chờ kiểm thử đạt rồi chơi thử bằng **03-Choi-Local**. Kiểm tra đi lên xuống, cửa vào và vị trí tên thị trấn.
- Khi muốn gửi bản thử, chọn **3** trong 01. Chỉ xác nhận PHAT HANH sau khi đã xem đúng bản thử và muốn cập nhật trang chính. Nếu sửa map sau khi thử, phải dựng lại.
