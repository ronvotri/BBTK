# Bàn giao sau Build 38 · ưu tiên lò nướng

Nhánh làm tiếp là `development/build38-world-studio`. Bản đã phát hành dùng [253db99](https://github.com/ronvotri/BBTK/commit/253db9986663f5a0c9ae1c8c04ad7dd4cac3dd1f). Trước khi sửa, kiểm tra nhánh và thay đổi cục bộ ở máy nhà, đặc biệt là bản đồ đang chỉnh. Giữ save v1, dữ liệu và thông số skill, package ID, khóa ký và Auto Update schema 2. Lần bàn giao này chỉ cập nhật tài liệu.

## Việc đầu tiên ở máy nhà

> Đọc AGENTS.md và docs/BUILD38-HANDOFF.md. Tìm bộ PC gốc và bản đồ đang làm. Đối chiếu lò, nguồn bột và hình vật phẩm theo các bước bên dưới. Chỉ nối phần có bằng chứng. Giữ nguyên save, skill và map đang chỉnh. Báo lại tọa độ, đường lấy bột, kết quả thử thật và phần còn thiếu. Chưa phát hành bản mới.

### Lò đã có gì

- [Mã tương tác](../src/map-actions.js) có từ `69a26bd`. Lua `movements/scripts/dough.lua` đổi một **2693** (lump of dough) thành một **2689** (vani chorrus). Bốn đăng ký AddItem có tileitem bằng 1 cho SID **1786, 1788, 1790, 1792**. Runtime bỏ qua ô có UID hoặc AID riêng. Kiểm tra xung đột nếu gặp ô như vậy.
- Trong gói Build 38, cả sáu SID có tên trong itemMetadata nhưng không xuất hiện trong mapItems. Hai vật phẩm chưa có trong assets/items.json. Trong 157 script đóng gói chỉ dough.lua nhắc đến 2693. Điều đó chưa chứng minh bản đồ PC thiếu lò hoặc không có nguồn bột.
- [Bài thử hiện tại](../tests/oven-browser.cjs) tự tạo ô lò, mục trong danh mục và bột. Bài này kiểm tra tương tác, thiếu bột, ô thay đổi, sức chứa và phiên bản save. **Chưa xác nhận người chơi có thể tự lấy bột và nướng trên map thật.**

### Quy trình tiếp tục

1. Tìm `data/world/poke.otbm`, các XML liên quan, `data/items/items.otb`, `OTClient/data/things/854/tibia.dat` và `tibia.spr` trong bộ PC. Kiểm tra riêng OTBM đang chỉnh ở máy nhà. Ghi đường dẫn tương đối, SHA-256 của nguồn, tọa độ x/y/z, SID, AID, UID và ô đứng cạnh lò. Phân biệt SID máy chủ với ID hình client. Không đưa bộ PC, thông tin đăng nhập hay save thật lên GitHub.
2. Đọc [export-world.py](../tools/export-world.py), [export-content.py](../tools/export-content.py) và [terrain_world.py](../tools/map_sync/terrain_world.py). Hai luồng xuất đã có xử lý giữ SID lò. Chạy thử trong bản sao riêng. export-content.py đọc trực tiếp data/world/poke.otbm và ghi lại assets/content.json.gz.b64 cùng báo cáo trong repo, kể cả khi exporter khác hỗ trợ --output-root. So sánh kết quả với bản đồ hiện hành trước khi nhập. Tránh ghi đè Working-World hoặc thay toàn bộ map bằng bản PC cũ.
3. Tra 2693 trong XML, Lua, NPC, cửa hàng, loot, công thức và vật phẩm đặt sẵn. Xác minh cách lấy bột thực tế, ánh xạ OTB sang DAT/SPR và hình của 2693/2689. Nếu thiếu, ghi bằng chứng và hỏi chủ game trước khi thêm nguồn mới. Không dùng bếp Mite 1460/1462/1464 thay lò. Hiệu ứng 15 bị chặn để tránh xung đột hiệu ứng bắt bóng, giữ nguyên bộ lọc.
4. Sau khi build theo hướng dẫn repo, chạy `node tests/oven-browser.cjs`. Thêm bài riêng đi tới lò thật, không chèn mapItems, itemCatalog hay cấp bột bằng mã thử. Lấy bột qua gameplay, thử chuột, cảm ứng và tay cầm. Kiểm tra một lần dùng trừ đúng một bột, cộng một thành phẩm. Thử túi đầy, bột cuối cùng giải phóng ô, thiếu bột, đứng xa, thao tác lặp và tải lại save v1. Đối chiếu số lượng, đội hình và skill trước/sau. Chạy thêm `node tests/skill-geometry.cjs` và `node tests/skill-order.cjs`.
5. Cập nhật [bảng đối chiếu PC](PC-GAPS-BUILD38.md) với vị trí, nguồn vật phẩm và kết quả. Nếu chưa có đủ dữ liệu, giữ trạng thái thử mô phỏng.

## Đã phát hành

- Camera combat vào trong 440 ms, giữ 2 giây rồi thoát trong 1.100 ms. Bấm chiêu đang hồi cho đánh thường và chọn quái hợp lệ khi mục tiêu xỉu. Bị động có thể phản ứng với quái vừa gây sát thương khi không có mục tiêu sống. Thu gọn thông báo nhặt đồ và bắt Pokémon.
- Pokédex có bảng 17 hệ, thông tin Pokémon có trạng thái hồi chiêu, túi hiển thị giá tham khảo 73 mã. Khôi phục năm tuyến thuyền, hướng leo thang, dịch vụ Safari, kiểu bóng, dịch vụ đấu trường và lệnh xoay hướng Pokémon. [World Studio](BUILD38-WORLD-STUDIO.md) có luồng thử NPC và nhiệm vụ riêng, không kèm trình sửa trong game công khai.
- [QA](https://github.com/ronvotri/BBTK/actions/runs/50734082635) đạt 135/135 bài Chromium, gồm 134 bài đã qua trên mã game giống hệt và một bài chạy lại sau khi sửa kỳ vọng nhãn bắt. [Web gốc](https://bbtk-web.pages.dev/) đã thử tải save v1 từ 37 lên 38. [Triển khai web](https://github.com/ronvotri/BBTK/actions/runs/50734961356) và [phát hành native](https://github.com/ronvotri/BBTK/actions/runs/50735803830) đều thành công.
- [Auto Update 37 lên 38](https://github.com/ronvotri/BBTK/actions/runs/50736074317) đạt trên Windows và máy ảo Android. Android tải APK công khai và dùng ADB cài đè. Còn thử xác nhận cài đặt, FPS và tay cầm trên RG Cube hoặc Retroid thật. Feed schema 2 dùng chung candidate-pc.json trên nhánh native-updates.

## Sau lò

Xem [danh mục nguồn và phần còn thiếu](PC-GAPS-BUILD38.md). Ưu tiên tìm vị trí và phần thưởng rương UID 1000, bảng Steel/Dark của Bill, đội hình Helix, vị trí citizen/decay và nguồn mở trang phục. Cần thử đủ 15 đợt Coliseum, đối chiếu shader và âm thanh với client PC. Ronny ghi bảo trì trong nguồn. Không tự mở dịch vụ đó hoặc suy diễn dữ liệu thiếu từ hình trang trí.
