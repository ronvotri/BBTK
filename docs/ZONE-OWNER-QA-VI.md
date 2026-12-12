# BBTK Map Studio — nghiệm thu Zone trên máy người dùng

## Phạm vi
- Editor: `ronvotri/DewralMapEditor`, nhánh `feature/bbtk-smart-region-floors-20261211`, tính năng Brush cả ba loại từ `82f9a077f52bba8acfc3fb649e07cb01255eab5f`. Chỉ lấy portable của commit đã PASS toàn bộ native CI, không dùng artifact chỉ vì upload thành công.
- Game/tools: `ronvotri/BBTK`, nhánh `feature/smart-region-scan-20261211`. Logic + browser Brush tại `0a2ab7abcb4b77ae7279afb6f96d17ddcb1e4fb2` PASS. Lệnh start-zone-test.cjs là phần bổ sung sau checkpoint đó; dùng commit có lệnh này đã PASS CI.
- Không trộn vào nhánh gameplay đang làm. Không cập nhật stable, deploy, release, APK, PC ZIP hoặc feed.
- Cần máy Windows, Qt portable đã kiểm thử, client/profile riêng sẵn có, Python 3.12 + Pillow và Node 22. Không upload map, DAT/SPR/OTB, Save hoặc đường dẫn riêng lên GitHub. 

## Nghiệm thu theo thứ tự

1. Tải portable từ run đã thành công. Giải nén vào thư mục mới, giữ nguyên Editor cũ và shortcut cũ. Mở bản sao map riêng cùng spawn/house sidecars; kiểm tra backup và hash trước khi làm.
2. Mở Source OT Manager, trỏ BBTK checkout đúng nhánh, Python, saved target map và target profile. Dùng map preview, chuyển Z, kéo hình chữ nhật và Zone Brush. Tô 1x1/3x3/5x5, tẩy tạo lỗ, undo nét, đổi tầng rồi quay lại; xác nhận hình tô không bị lấp. Tẩy hết phải vô hiệu hóa Review, không tự trở về rectangle.
3. Protection Zone: chọn một vùng nhỏ an toàn, review, Apply PZ to scratch copy. Chọn thư mục scratch khác checkout và map. Mở candidate riêng để đối chiếu; ô tô thay đổi, ô không tô không đổi; sidecars giữ nguyên. Restore PZ backup (Undo copy), so sánh SHA của bản restored với map đầu. Không mở/ghi đè map chính. 
4. Nếu muốn kiểm PZ và overlay cùng world, dùng bản PZ candidate làm bản đồ thử cuối cùng, không dùng lại library cũ đã ràng buộc hash. Tạo bản xuất Studio World v3 từ đúng bản OTBM/sidecars cuối bằng quy trình Map Sync hiện có. Nếu import policy/certificate từ chối, dừng và ghi lỗi, không bỏ qua xác minh.
5. No Landing: chọn vùng hợp lý trên map cuối, tô có lỗ, chọn nhiều tầng độc lập. Review và Add reviewed zone vào Zone Library. Save new library JSON; lưu hash.
6. Arena: chọn vùng thường, không PZ/house/void, tối đa 4096 ô trong bounding rectangle mỗi tầng. Tô hình tự do, tạo lỗ và kiểm tra lối đi tới vị trí đối thủ. Review, Add reviewed zone, Save new library JSON. Các thư viện pure rectangle v1 và có Brush v2 đều đọc được.
7. Inspect saved library, xác nhận và Export Zone + Arena test. Lưu test candidate JSON vào scratch riêng; ghi chính xác payload SHA từ Editor. Nếu báo source mismatch, phải review trên đúng map đã xuất.
8. Mở terminal tại checkout BBTK tương ứng. Chạy:

```powershell
node tools/start-zone-test.cjs --zone-package "C:\BBTK-QA\zones\zone-candidate-EXACT.json" --expected-zone-sha "EXACT_PAYLOAD_SHA" --zone-scratch "C:\BBTK-QA\zone-tests" --port 8769
```

Đây là đường dẫn ví dụ; thay bằng thư mục riêng đã tồn tại. Không chạy npm run deploy hay build thường. Nếu thành công, mở URL được in bằng browser profile test riêng. Không nhập Save chính; giữ terminal mở, Ctrl+C để dừng. Lần sau có thể chạy `node tools/serve-zone-test.cjs "TEST_DIRECTORY" 8769` để mở lại đúng build.

## Biên bản nghiệm thu (điền tại máy người dùng)
| Hạng mục | PASS / FAIL / chưa thử | Ghi chú |
| --- | --- | --- |
| Editor mở map copy, preview đúng art/tầng | | |
| Brush drag/erase/undo, nhiều Z, tẩy hết | | |
| PZ Apply + restored hash khớp | | |
| Library lưu/đọc, thêm/xóa, mask đúng | | |
| Export exact Studio World v3 / candidate SHA | | |
| Fly qua vùng, chặn đáp đúng ô tô | | |
| Đáp vào lỗ/bên ngoài/tầng không tô | | |
| Arena nút chỉ ở vùng đúng tầng | | |
| Arena NPC xuất hiện đúng mask, không vượt lỗ | | |
| Kết thúc Arena, HP/vật phẩm/tiến trình giữ nguyên | | |
| Reload giữ Save test, Save thật không đổi | | |

Không coi browser CI là nghiệm thu map riêng. Không báo PvP LAN/AI hoàn chỉnh: hiện là Arena NPC practice sandbox. Brush tối đa 512 đoạn, 12000 ký tự, 65536 ô bounding; nếu vượt thì chia thành vùng nhỏ hơn, không lấp lỗ. Không merge hoặc phát hành nếu còn mục thất bại.
