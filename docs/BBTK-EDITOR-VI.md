## Bản mới đã kiểm thử — 2026-12-08

Lưu công việc rồi mở `C:/Users/win/Documents/Codex/BBTK-MapSync-QA-20261208/Mo-BBTK-Editor-Moi.cmd`. Hướng dẫn ngắn: `HUONG-DAN-BAN-MOI.txt` cùng thư mục. Editor88069f4 riêng đã PASS15 suite native; không thay editor/shortcut cũ hoặc file map đang làm. Profile riêng dùng Working-World/poke.otbm, catalog BBTK854 và recovery riêng.

Build Test import policy có bốn chế độ: lossless; dời Pokémon; thêm nền trống; kết hợp thêm nền và dời Pokémon. Profile mới chọn chế độ kết hợp. Chỉ thêm nền đi được từ loại đã có, giữ mọi ô cũ; chỉ dời Pokémon cùng Spawn/tầng, không đổi số lượng/loài/level/timer/radius. Không thêm vật thể, house flag, AID/UID hoặc thay/xóa nền cũ/NPC/quest. Vùng đặt NPC/cầu thang phục dựng được bảo vệ. Ngoài phạm vi vẫn lưu được trong editor nhưng bị chặn khi nhập vào game.

Bật Build a separate test candidate after Save để tự tạo bản thử, hoặc bấm Build Test khi sửa xong một đợt. Mặc định tắt vì full test chạy nền khá lâu. Cache npm/browser dùng chung đã chuẩn bị để tránh tải lại từng lượt; dependency đổi phiên bản/cache bị xóa có thể cần tải lại.

Bản kết hợp PASS full logic,84 lệnh browser, build/restore24 hash. Đã đi thử trên nền mới, Pidgey đúng vị trí,99 NPC không bị spawn đè. Bản kỹ thuật Verified-Preview-08-Combined không phải map đang xây của bạn. Chưa kiểm thao tác thủ công/GPU với client riêng trên máy này; Windows native CI và browser emulation PASS.

Chưa tự thay map chính, merge hoặc cập nhật online. Phần còn thiếu ở MAP-SYNC-COMPLETION và đầu HANDOFF.

## Các chế độ mới đang chốt kiểm thử — 2026-12-08

Nhánh editor88069f4 bổ sung **Add bare ground** và **Add bare ground + move Pokémon (combined)**. Chế độ kết hợp cho phép thêm nền và dời Pokémon trong một lần Save. Chỉ dùng loại nền đi được mà map hiện tại đã có; giữ nguyên mọi ô cũ, không kèm vật phẩm/house flag/AID/UID. Vùng đặt NPC/cầu thang phục dựng được bảo vệ. Thay đổi/xóa nền cũ hoặc thêm NPC/quest/vật thể có hành vi vẫn chưa được nhập.

Bản thêm nền đã qua toàn bộ84 lệnh browser và build; bản kết hợp và native mới còn đang kiểm. LauncherA0 ở phần dưới hiện vẫn giữ nguyên và chưa có hai chế độ mới. Không nhầm nhánh source mới với gói đã được cài. Xem đầu HANDOFF để tiếp tục đúng CI/candidate.

## Bản thử riêng đã chuẩn bị — 2026-12-08

Mở `C:/Users/win/Documents/Codex/BBTK-MapSync-QA-20261208/Mo-BBTK-Editor.cmd`. Launcher dùng editora0ed7ad đã PASS15 suite native và bản sao `Working-World/poke.otbm`; không thay editor/shortcut E: hoặc map gốc. Catalog Pokémon/NPC BBTK đã được chép riêng. Chưa kiểm thao tác thủ công trên map riêng/GPU tại máy này; kiểm native trên Windows CI đã PASS.

Trong **BBTK → Map Sync**, cấu hình repo, Original Source, baseline chỉ đọc và các thư mục bản thử/sao lưu đã chuẩn bị. **Build Test import policy** có hai lựa chọn:

- **Lossless save**: chỉ lưu lại, không đổi nội dung map.
- **Pokémon positions**: dời Pokémon có sẵn trong cùng Spawn/tầng; không đổi số lượng, định nghĩa/level, timer hay bán kính. Kiểm tile bị chặn, điểm dịch vụ/NPC phục dựng, cầu thang và ô đặc biệt.

Bật **Build a separate test candidate after Save** nếu muốn mỗi lần lưu thủ công tự tạo bản thử. Các lần Save liên tiếp được gộp; khi đang chạy thì lần lưu cuối chờ lượt sau. Autosave phục hồi hoặc Save lỗi không chạy kiểm thử. Chế độ này mặc định tắt vì mỗi lượt kiểm đầy đủ chạy khá lâu. Build Test vẫn có nút riêng để chạy khi cần. Cancel hủy cả lượt đang chờ.

Bạn vẫn xây địa hình, đặt NPC và các phần khác bằng editor được. Những loại thay đổi chưa có policy nhập an toàn sẽ bị chặn khi đưa sang game. Bản PASS nằm trong thư mục thử riêng cùng `build-test.json`; chưa tự thay map chính hoặc đưa lên web. Không dùng Analyze/export thành công để kết luận mọi gameplay đã hỗ trợ.

Bản thử nhập một Pokémon đã dời vị trí và qua đầy đủ kiểm tra nằm ở `Verified-Preview-05-Monster` trong thư mục trên. Đây là bản thử kỹ thuật, không phải thế giới bạn đang xây. Xem [bảng hoàn thiện](MAP-SYNC-COMPLETION.md) để biết phần còn thiếu.

## Ghi chú tính năng editor — lịch sử; trạng thái mới ở đầu file

Các thao tác dưới đây thuộc nhánh editor mới, chưa tự thay vào shortcut cũ. Chỉ dùng khi gói mới đã được kiểm chứng:

- Menu bộ lọc palette có **Hide portraits**. Bỏ chọn để hiện lại. Đây chỉ là lọc danh sách, không xóa định nghĩa/item đã đặt. Bộ lọc theo tên portrait gốc, giữ các tranh picture trang trí thông thường.
- Creature Palette gộp biến thể level theo loài. Bấm nhóm để mở các tên định nghĩa chính xác; các mục Favorites/Recently used vẫn giữ từng biến thể. Dấu sao không thay gameplay definition.
- Khi hai Spawn chồng vùng, nhấp phải đúng tâm → **Use as brush parent**; xem tọa độ cha đang chọn trên canvas. **Reset brush parent (automatic)** chỉ tự chọn khi có đúng một cha hợp lệ; trường hợp nhiều cha sẽ không đặt Pokémon cho tới khi chọn rõ.
- Find Pokémon/NPC/Spawn có ô đánh dấu từng kết quả, **Mark all shown** và **Select (N)**. Kết quả stale bị từ chối; Refresh và chọn lại. Chọn không đổi terrain. Khi chọn nhiều tầng, kiểm toàn bộ danh sách trước thao tác hàng loạt.
- Nhấp phải canvas → **Batch edit selected Pokémon / spawns…**: chọn đổi respawn, thay definition/level variant đã có, xóa Pokémon hoặc đổi bán kính. Bấm **Preview changes**, đọc từng tọa độ/trước–sau rồi **Confirm batch**. Nếu map/selection đổi, preview phải làm lại. Một Undo phục hồi cả nhóm; thiếu sức chứa Undo thì toàn thao tác được rollback. Không tự tạo loài gameplay mới.
- Thu bán kính không được làm thành viên đã ghi nhận nằm ngoài cha. Dùng Move Spawn + Pokémon hoặc chọn bán kính phù hợp; không tự chuyển Pokémon sang vùng chồng bên cạnh.

Ở checkpoint cũ, Map Sync chỉ chứng nhận lossless save. Trạng thái hiện tại và policy dời Pokémon được ghi ở đầu file. Dữ liệu chỉnh sửa không tự đưa lên web; Analyze/export thành công chưa chứng minh mọi gameplay hoạt động. Các bản thử tách biệt và không đổi save schema/origin.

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


## Bản chơi thử cố định và quay lại bản trước

Bản fe07ea2 đã PASS15/15 native/QML Windows và7/7 focused; được đặt riêng, không thay editor cũ. Chưa kiểm thao tác thủ công/GPU với client riêng trên máy này.

1. Trong BBTK Map Sync, nhập đường dẫn **thư mục mới** vào Managed LOCAL test folder, ngoài source/repository/map làm việc/bản gốc. Bấm Initialize test folder một lần. Không chọn thư mục game đã có.
2. Save Map rồi Build Test. Khi toàn bộ kiểm tra PASS, bấm Use verified build. Hash map hiện tại được kiểm lại để chặn build cũ so với lần Save mới.
3. Open test game mở cùng đường dẫn game/index.html qua các lần cập nhật. Mở lại trang khi sẵn sàng; không tự reload lúc đang chơi. Save1/origin trong thư mục thử giữ nguyên.
4. Previous test build quay lại bản trước. Nếu bị tắt giữa lúc đổi bản, dùng Recover interrupted update trước khi mở game.
5. Bật cả Build after Save và After verified Build Test… nếu muốn Save tự kiểm tra rồi cập nhật **bản thử local**. Mặc định ứng dụng tắt cả hai; profile riêng Mo-BBTK-Editor-Sync.cmd đã bật theo yêu cầu Save→kiểm tra→cập nhật game local. Full test có thể mất15–20 phút; có thể tắt rồi Build Test một lần khi xong một đợt. Không bước nào tự publish web.

Nếu có file tự sửa/thêm trong runtime, công cụ dừng và giữ nguyên. Xuất save ra ngoài thư mục runtime. Không xóa lock khi worker còn chạy; Recover chỉ thu hồi lock của tiến trình đã chết.
