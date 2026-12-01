# BBTK web — checkpoint 0.1.0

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
