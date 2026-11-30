# BBTK — Web game prototype

**Trạng thái: bản nền chuyển đổi, chưa phải game hoàn chỉnh.**

Bản thử chơi đơn, chạy trực tiếp trong trình duyệt trên PC và bố cục điện thoại dọc/ngang. Không tài khoản, server game hoặc kết nối mạng khi chơi.

## Build

Yêu cầu Node.js 20 trở lên. Build và kiểm tra logic không cần cài thư viện:

```sh
npm test
```

Mở `dist/index.html` để chơi. File đã nhúng toàn bộ dữ liệu, hình ảnh và mã chạy.
`npm run build` chỉ build; không mở trình duyệt hoặc chạy server.

## Kiểm tra cảm ứng

```sh
npm install
npx playwright install chromium
npm run test:mobile
```

Playwright chạy headless ở các kích thước 390×844, 844×390, 768×1024 và 1280×900. Kiểm tra di chuyển, hai ngón tay, menu, Pokédex, lưu/nạp và chạm dư khi đóng hội thoại. Có thể đặt `BBTK_BROWSER` tới đường dẫn Edge/Chrome sẵn có.
Chưa thay thế việc kiểm tra Android/iPhone thật.

## Mã nguồn

- `src/core.js`: mô phỏng chơi đơn, chiến đấu, NPC, nhiệm vụ và save.
- `src/app.js`: canvas, HUD và bàn phím.
- `src/touch-ui.js`, `src/mobile.css`: cảm ứng và bố cục mobile.
- `src/journey-ui.js`: hội thoại và nhật ký.
- `src/motion.js`: nội suy và thời gian animation.
- `assets/data-parts/` và manifest: dữ liệu map/sprite nén theo khối, có SHA-256. Build khôi phục `assets/data.js` tự động; không chứa tài khoản hay database người chơi.
- `tools/build.mjs`: build một file HTML bằng Node, không cần Python hay đường dẫn máy tác giả.
- `tests/`: kiểm tra logic và trình duyệt.

Workflow GitHub build và test khi push/PR, xuất artifact `dist/`; chưa cấu hình tự xuất bản website.

## Tiến trình và phạm vi

Save JSON v1 từ các bản thử trước vẫn nạp được. Giữ khóa lưu `pokebbtk-standalone-v001`; nên xuất JSON khi đổi thiết bị hoặc URL.
Đã có sprite Pokémon từ Chuyển Sinh, map BBTK ở vùng xuất phát, chiến đấu thử, bắt Pokémon, Pokédex, ba NPC và nhiệm vụ mở đầu mới. Chưa chuyển toàn bộ map, đổi tầng, tiến hóa và hệ nhiệm vụ/luật chiến đấu gốc.
Xem `CREDITS.md` và `NOTICE-PKMSVV.txt` về nguồn tài nguyên. Bộ này không chứa client/server online, account hay bản lưu cá nhân.

## Hướng phát triển đã thống nhất

- Web game chơi đơn, ưu tiên mobile, không server game hay tài khoản.
- HUD gọn theo cách tổ chức của Ragnarok M: thông tin mở theo ngữ cảnh; không show mọi bảng cùng lúc.
- Đề xuất 5 ô chiêu kích hoạt; bảng chiêu còn lại cần thiết kế lại thành nhánh bị động và kiểm tra cân bằng. Chưa coi dữ liệu chiêu hiện tại đã cân bằng.
- Xem [bàn giao](docs/HANDOFF.md) và [lộ trình](docs/ROADMAP.md).

Thiết kế tiếp theo: [UI gọn](docs/UI-DIRECTION.md), [5 active/passive](docs/COMBAT-5-ACTIVE.md). Chạy `npm run audit:skills` để tái tạo báo cáo chiêu đầu vào.

Khi sửa dữ liệu map/sprite: build để khôi phục `assets/data.js`, chỉnh dữ liệu rồi chạy `npm run pack:assets` và `npm test`. Commit các khối dữ liệu và manifest mới; `assets/data.js` là file sinh ra. Không cần công cụ Python hoặc thư mục game gốc để build.
