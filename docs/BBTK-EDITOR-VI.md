# Hướng dẫn bản thử BBTK Map Editor / Map Sync

Đây là công cụ đang phát triển trên hai nhánh riêng. Không thay editor cũ,
không mở map gốc để chỉnh, không đồng bộ vào bản game đang chơi.

## Chuẩn bị bản sao

Giữ Original Source nguyên trạng. Tạo Editable World ở thư mục khác, gồm OTBM
và đúng các XML được OTBM tham chiếu. Không tự đổi tên/thiếu file Spawn hoặc House.
Bản sao thử hiện được tạo từ backup đã kiểm hash; không phải map gốc.
Client BBTK 8.54 cần DAT/SPR/OTB tương ứng và danh sách Creature để hiện hình.
Các tài nguyên riêng này không nằm trong gói portable công khai.

Chọn Client Profile BBTK tương ứng rồi mở OTBM trong Editable World. Xác minh
đường dẫn trước khi lưu. Ctrl+S lưu tài liệu đang mở; nút Save Map của Map Sync
có thêm chốt từ chối Original Source đã cấu hình, nhưng chưa phải khóa ghi toàn
bộ mọi đường Save/Save As của editor. Vì vậy luôn mở bản sao.

## Chọn và di chuyển đúng đối tượng

Dropdown trên canvas có Normal, Terrain, Item, Pokémon, NPC, Spawn và Spawn+Pokémon.

- Pokémon/NPC Only: chọn sprite hoặc khoanh nhiều con, giữ nguyên gạch dưới chân.
- Spawn Only: chỉ tâm/vùng Spawn. Nếu di chuyển làm thành viên nằm ngoài bán kính,
  thao tác bị chặn; dùng Spawn+Pokémon khi muốn chuyển cả nhóm.
- Spawn+Pokémon: lấy thành viên theo đúng cha XML, không lấy nhầm con thuộc vùng chồng lấn.
- Normal: hành vi chọn nguyên bản, có thể gồm gạch. Nhánh mới có Lock terrain / items đang qua QA; gói f5ccd98/43d0ef1 chưa có khóa này. Khóa chặn dữ liệu tĩnh ở reader, kể cả import/cleanup và Undo/Redo sẽ đụng tile; các thao tác chỉ với Pokémon/NPC/Spawn vẫn hoạt động. Trạng thái khóa không được lưu vào OTBM.

Ctrl+C/Ctrl+V sao chép, Ctrl+X cắt, Delete xóa đối tượng đã chọn, Ctrl+Z hoàn tác,
Ctrl+Y làm lại. Dán riêng một Pokémon tạo Spawn cha riêng bán kính 1. Di chuyển
ra ngoài Spawn cha cũng tạo tâm riêng; đích có tâm khác sẽ bị chặn. Chuyển cả
nhóm giữ quan hệ cha/radius. Hành vi chọn cha khi đặt cọ mới trong vùng chồng lấn
vẫn cần hoàn thiện; không coi cọ vẽ và lựa chọn đối tượng là cùng thao tác.

## Tìm Pokémon/NPC/Spawn

Search → Find Pokémon / NPC / Spawn. Nhập tên rồi Enter để tìm trên toàn map
trước giới hạn hiển thị. Kết quả giữ tên gốc/biến thể level, tọa độ, tầng,
respawn và cha Spawn. Bấm đúp kết quả để đến đúng tầng và chọn đối tượng.
Manager có thể sửa hình/nhập XML và bảo vệ định nghĩa đang dùng trong map mở.
Thêm định nghĩa vào palette chưa phải thêm đủ Pokémon hoặc quest vào gameplay.

## Backup và Analyze

Mở BBTK → Sync Map hoặc Ctrl+Shift+M. Cấu hình:

- BBTK repository: checkout nhánh feature/map-sync-pipeline.
- Original Source: thư mục server gốc, chỉ đọc.
- Backups: thư mục backup riêng, ngoài source/map/repository.
- Analysis: thư mục báo cáo riêng.
- Baseline: OTBM đúng phiên bản mà dữ liệu game hiện tại lấy làm nguồn.
- Python3: chương trình Python đang cài trên máy.

Lưu bản sao, chọn Backup Map hoặc Analyze Changes. Analyze tự tạo backup bất biến,
đọc baseline và bản đã đóng băng, xuất changes.json/changes.txt. Có log từng bước;
không báo phần trăm giả. Cancel chỉ dừng job đang chạy, không nhận thư mục dở làm
candidate hợp lệ. Open Change Report chỉ mở JSON local trong lần phân tích đó.

PASS của một kiểm tra không có nghĩa toàn bộ import đã hoàn tất. BLOCKED cần xử lý có bằng chứng; WARNING có thể là lỗi gốc hoặc fingerprint cần đối chiếu. Analyze vẫn không sửa runtime.

## Build Test và khôi phục bản thử

Nút **Build Test (lossless save)** tạo một runtime hoàn toàn riêng, không cài vào game đang chơi. Bản đầu chỉ chấp nhận việc lưu qua editor giữ nguyên nội dung map: toàn bộ tile, Pokémon, NPC, Spawn, town, house và dữ liệu chưa hiểu phải còn nguyên. Cho phép thay dòng mô tả editor và bỏ wrapper town/waypoint trống; không cho phép đổi vị trí hoặc dữ liệu gameplay bằng cách bỏ qua kiểm tra.

Cần Python 3 với Pillow, Git và Node/npm. Lần đầu công cụ có thể tải browser dùng cho test. Quy trình tự động:

1. Đóng băng bản map đã lưu và sao lưu đúng các XML được tham chiếu.
2. Phân tích toàn map, kiểm binding, xuất world vào thư mục mới.
3. Đối chiếu từng đối tượng và payload runtime. Giữ nguyên bằng chứng nguồn cũ; certificate gắn hash map/XML mới với world pack và file binding đã kiểm.
4. Tạo runtime từ các file public đã được Git theo dõi. Không chép save cá nhân, database server, client riêng hoặc thông tin đăng nhập.
5. Chạy `npm ci`, toàn bộ logic, toàn bộ browser và build production cuối cùng. Chỉ có báo cáo PASS khi tất cả hoàn tất.

Khi hủy hoặc lỗi, thư mục giữ dấu `INCOMPLETE.txt`, không dùng làm build hợp lệ. Hủy worker Windows cũng dừng các tiến trình npm/browser con. Không có deploy hoặc thay runtime tự động.

Khôi phục artifact đã kiểm vào một thư mục MỚI bằng CLI:

```text
python tools/map-sync.py restore-build <thu-muc-build-test> --destination <thu-muc-moi> --original-source <server-goc>
```

Lệnh kiểm lại checksum từng file và từ chối build dở, test lỗi, đường dẫn thoát thư mục hoặc đích đã tồn tại. Đây là khôi phục bản thử riêng; không phải rollback nóng game đang chơi. Save schema và origin của bản game hiện tại không đổi.

## Đã chứng minh và còn thiếu

No-op Save trên map thật từng làm đổi71 diện tích nhà; đã sửa và thử lại trên bản
sao: không khác semantic. Test native bao phủ chọn sprite lớn, các vùng chồng lấn,
copy/paste/di chuyển/undo và lưu/mở lại. Hộp Map Sync từng co về0vì lấy kích thước loader ẩn; đã sửa theo viewport
và kiểm lại trên đúng gói portable f5ccd98:Save→Backup→Analyze hoàn tất.

Preflight đọc toàn bộ map, kiểm UID/teleport/Spawn/định nghĩa XML và liên kết runtime. 254 điểm binding và 9 khai báo fingerprint đã được kiểm trên bản map nguồn hiện tại. Lỗi hash Nurse do DME lưu lại được xử lý bằng certificate sau đối chiếu lossless, không sửa bằng chứng nguồn. Exporter cũng dùng bảng mã tiếng Việt trong repository để giữ nguyên lời thoại khi chạy từ worktree khác.

Còn thiếu: nhập map có thay đổi nội dung/địa hình; bulk editing; xác nhận native/GUI cho khóa terrain mới; palette nhóm/yêu thích; xác minh đầy đủ collision/đường quest; runtime radius/respawn cho dữ liệu được sửa; migration vị trí save cũ và Sync/rollback runtime đang dùng. Nút Build Test lossless không chứng minh các mục này đã xong.

Phân biệt rõ test native, test GUI thực tế và fixture browser; chưa có xác nhận
thiết bị thật cho một world import mới. Không merge main, tăng version, tạo tag
hoặc deploy public trong quy trình này.

## Bản thử đã cấu hình trên máy này

Mở shortcut `E:/BBTK-Edition-Sync/BBTK Editor - Mo ban sao.lnk`.
Shortcut dùng profile riêng và chỉ mở `Verified-GUI-World/poke.otbm`, không mở map gốc.
Gói nguồn tương ứng nằm trong thư mục release của artifact. Đây vẫn là bản thử
editor/Analyze; không phải công cụ Sync/Build hoàn chỉnh.
