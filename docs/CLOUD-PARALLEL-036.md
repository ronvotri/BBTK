# Prompt làm việc Cloud song song với phiên local

Sao chép khối dưới vào phiên trên máy khác. Luôn fetch GitHub trước; Cloud không tự nhận thay đổi local chưa push, ổ D: hay save riêng.

```text
Tiếp tục dự án Bửu Bối Thần Kỳ (BBTK).
Repo: https://github.com/ronvotri/BBTK
Nhánh local: feature/quest-chest-town-return-036
PR draft: https://github.com/ronvotri/BBTK/pull/15
Web thử nghiệm hiện có: https://bbtk-web.pages.dev/

Đang có một phiên Codex local làm việc. Fetch rồi đọc AGENTS.md, docs/HANDOFF.md, docs/CODEX-NEXT.md, docs/SOURCE-SIZE-KEYS-036.md, docs/QUEST-SOURCE-RECHECK-036.md và docs/QUESTS.md. Dùng checkpoint/CI/deploy mới nhất trong tài liệu để xác định cái gì đã hoàn thành. Không lấy các checkpoint lịch sử làm hiện trạng.

Tạo nhánh riêng cloud/quests-parallel-036 từ HEAD nhánh phát triển mới nhất. Không push vào nhánh local, merge main, force push, tăng version, tạo tag hay deploy Cloudflare dùng chung. Ưu tiên rà source nhiệm vụ/NPC và những thay đổi độc lập, có thể review. Tránh sửa renderer/kích thước/di chuyển/phím/GM mà phiên local đang phụ trách. Nếu cần cùng file, ghi đề xuất để tích hợp sau. Báo nhánh, commit, kiểm thử và phần chưa xác minh; không tuyên bố hoàn tất chỉ dựa trên mapping.

Thiết kế mới nhất: dùng kích thước pixel gốc DAT/SPR làm chuẩn thế giới, không dùng mét Dex hay nhân đôi; cá thể random 90–110%, HP theo size và tốc độ theo 2-size; clamp cá thể cũ không reroll. Fly nhanh gấp 3 tốc độ thường của chính Pokemon; bỏ bóng khi bay và khi Pokemon xỉu. Dấu người chơi hiện XY thật trên mọi tầng đang xem của bản đồ, không mở fog. F1–F6 skill, F7 Other, 1–6 item, F8–F10 nút ngữ cảnh; khi bay F1 lên/F2 xuống/F3 hạ cánh; có cài đặt phím. GM chỉ có trong bản save riêng được cấp cờ rõ ràng, không tự cấp theo tên nhân vật. Kiểm tra trạng thái kiểm thử/publication trong tài liệu trước khi gọi các thay đổi này là đã live.

Giữ game offline, save schema1, 6 active + 4 passive, mobile/joystick và bắt thủ công sau KO. Source đã đóng gói ở assets/original-library và assets/source-spells; Cloud không có D:/3rd bbtk lvl hay JSON nhân vật riêng. Không đưa tài khoản, DB, credentials hoặc save riêng lên repo/web/CI. Không bịa điều kiện nhiệm vụ/trang phục, huy hiệu, phần thưởng/vị trí rương hay sprite/frame. Phân biệt dữ liệu nguyên bản, adapter được chủ dự án duyệt, tuyến đã test và phần thiếu source.

Venom đã được chủ dự án xác nhận ở X1273,Y964,Z9; UID1000 vẫn thiếu vị trí/định nghĩa thưởng hoàn chỉnh. 24 điều kiện trang phục không được coi là đã tìm ra: một bộ132 có adapter theo huy hiệu do chủ duyệt, 23 bộ còn lại chưa xác minh writer. Báo cáo source mới đã đối chiếu415 file, kiểm kê1146 Lua/XML và nối7 mission; đó không phải chứng nhận toàn bộ game tương đương bản gốc.

Làm thực tế theo từng nhóm, chạy npm test và browser liên quan rồi npm run test:browser, cập nhật tài liệu và push nhánh Cloud riêng. Ghi rõ fixture, kiểm tuyến thật và giới hạn chưa test điện thoại thật. Chưa merge main hoặc deploy nếu chưa có chỉ thị mới.
```
