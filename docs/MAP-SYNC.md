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

Sáu bài unit synthetic bao gồm sidecar tên riêng, thay level/respawn/radius,
thêm tile, no-op, ground compact/expanded, opaque attrs, tile order, map hỏng,
XML thiếu, atomic replacement. Trên bản sao map thật:1153893 tile,2159 nhóm
spawn,3097 monster,83 NPC,71 house. So bản gốc với bản DME đã lưu lại: chỉ một
metadata root khác, không khác tile/monster/NPC/house/spawn. Đây là read-only
round-trip audit; chưa phải chứng nhận import/runtime hoặc GUI mới.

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
