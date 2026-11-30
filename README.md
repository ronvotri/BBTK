# BBTK — Web offline v0.0.7

Bản chuyển đổi chơi đơn, vẫn đang hoàn thiện. Game chạy trong trình duyệt, không server game hoặc tài khoản. Cloudflare Pages là đích hosting; một bộ ZIP đầy đủ cũng mở được bằng file `index.html`.

## v007 — sửa theo phản hồi chơi thử

- Chỉ bắt Pokémon đã xỉu. Pokémon nằm lại trên đất 45 giây; bấm C hoặc nút Bắt. Mỗi Pokémon có một lần thử bắt, không tốn bóng khi mục tiêu còn tỉnh hoặc hết hạn. Sau 60 giây mới xuất hiện lại.
- Quái thường có HP theo loài thay cho cùng 100 HP; Pidgey đầu game hạ nhanh hơn. Gym vẫn giữ sức chống chịu riêng.
- Pokémon hoang dã tự đi quanh chỗ xuất hiện, tránh tường, NPC và người chơi. Có hoạt ảnh đi thật.
- Nhân vật mặc định dùng outfit huấn luyện viên đi bộ 159, không cưỡi Arcanine. Dùng sheet gốc ba frame/bốn hướng; không sửa thư mục game gốc.
- Đứng trên lầu thấy các tầng bên dưới đến mặt đất, có lớp xám nhẹ; cache giữ cả các tầng đang nhìn thấy.
- Save v1 và cooldown cũ được giữ. Đã kiểm tra logic, cảm ứng và hình vẽ; ảnh QA nằm ngoài bản phát hành.

## Đã có trong v006

- Import toàn bộ 1.153.893 ô map gốc, 16 tầng, 1.990 vùng nén; chỉ giải mã vùng lân cận. Giữ 83 vị trí NPC gốc và 3.097 spawn.
- Cầu thang đổi tầng dựa vào cấu hình item gốc; kiểm tra điểm đến đi được. Một số cơ chế map phụ thuộc action Lua vẫn cần port.
- HUD toàn màn hình, menu Pokémon/Túi/Hành trình/Cài đặt mở theo ngữ cảnh trên cả PC và mobile; 5 nút skill tối đa.
- 151 profile active/passive, skill hỗ trợ không gây sát thương; giới hạn cộng dồn và giữ cooldown khi đổi Pokémon, thu/gọi, Ditto biến hình và nạp save. Đây là bảng cân bằng thử mới, không phải công thức Lua server nguyên bản.
- NPC Lua chạy cục bộ bằng Fengari. Đã kiểm tra tuyến Eltie đủ 5 giai đoạn, Shiko đủ 8 trạng thái với điều kiện vật phẩm/săn Pokémon và gym Brock với đúng 3 Pokémon, phí và huy hiệu gốc. Các giao dịch lỗi/không hỗ trợ sẽ hoàn tác tiền, vật phẩm và storage của lượt đó.
- Eltie có XML/script nhưng không có spawn trong bộ cũ: thêm một vị trí mới gần phòng thí nghiệm Oak, dùng đúng outfit 171. Đây là vị trí phục hồi mới, không giả định là vị trí gốc.
- Nút tải offline cài service worker, đã kiểm tra tải lại khi tắt mạng và giữ save.

## Build và kiểm tra

Node 20+; không cần thư viện để build hoặc chạy kiểm tra logic:

```sh
npm test
```

Để kiểm tra trình duyệt ẩn:

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

Có thể đặt `BBTK_BROWSER` tới Edge/Chrome đã cài. Chưa kiểm tra điện thoại thật. Mở `dist/index.html`; giữ toàn bộ các file trong `dist/` khi chép hoặc giải nén. Mỗi asset dưới 25 MiB, không còn gói cả thế giới vào một HTML quá lớn.

## Hosting và cập nhật

Xem [Cloudflare](docs/CLOUDFLARE.md). Project `bbtk-web` dùng Direct Upload. Workflow đã chuẩn bị luồng test/build → deploy; tự deploy cần cấu hình một lần hai repository secrets Cloudflare. Chưa có secret không có nghĩa là website đã được cập nhật.

Save giữ schema v1, khóa `pokebbtk-standalone-v001`. Xuất JSON trước khi đổi trình duyệt/URL, xóa dữ liệu hoặc dùng máy khác.

## Phần chưa hoàn chỉnh

- Chưa thể gọi toàn bộ cốt truyện đã port xong. Bảng quest gốc nhắc Elite Four và Athena nhưng không có NPC/script tương ứng. Sổ nhiệm vụ XML Eltie cũng không khớp toàn bộ trạng thái script thật; runtime dùng script thật.
- Nhiều nhánh mua bán, đổi dạng, boost, vật phẩm, máy móc, surf/fly, quest cửa và action trên map chưa có đủ API tương thích; nhánh lỗi dừng và hoàn tác thay vì trừ đồ rồi báo thành công.
- Bài kiểm tra chào NPC chỉ chứng minh nhánh chào, không chứng minh mọi lựa chọn. Xem `docs/generated/npc-compatibility.json`.
- Cần cân bằng chiến đấu và thử chuyến đi dài trên máy thật; kiểm tra đủ dữ liệu map không chứng minh mọi khu vực có thể hoàn thành nội dung.

Nguồn và phạm vi: [CREDITS.md](CREDITS.md), [bàn giao](docs/HANDOFF.md), [lộ trình](docs/ROADMAP.md).
