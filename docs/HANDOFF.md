# BBTK — Bàn giao web prototype

Ngày: 2026-11-30. Bản nền: v0.0.5. Game chưa hoàn chỉnh.

## Nguồn đang đưa lên

Engine chơi đơn mới dùng map/sprite BBTK đã trích xuất và sprite Pokémon từ PKMSVV. Không phải client PokeXGames online, không chứa server/SQLite/account/saves riêng của người chơi. Mã runtime không yêu cầu Internet.

## Đã có và đã kiểm tra

Map vùng xuất phát (201×201 tọa độ, dữ liệu tầng 5–9, hiện chơi tầng 7); di chuyển, tìm đường, đội Pokémon, chiến đấu/bắt thử, Pokédex 151 loài, ba NPC, hồi phục, mua Pokéball và một nhiệm vụ mở đầu mới.
Kiểm tra logic, JSON save cũ, reward một lần và một vòng nhiệm vụ trên map thật đã qua. Cảm ứng được mô phỏng ở 390×844, 844×390, 768×1024 và PC 1280×900; chưa kiểm tra Android/iPhone thật.
`npm test` build và kiểm tra không cần npm install. `npm run test:mobile` cần dependency Playwright và browser (xem README).

## Quyết định mới của chủ dự án

Không dùng mẫu Aevoria nữa. Tham khảo cách tổ chức HUD của Ragnarok M Eternal Love: cảnh chơi là chính, thông tin phụ vào menu/ngữ cảnh, tránh hiển thị toàn bộ bảng. Không sao chép tài nguyên hoặc mã của Ragnarok M.
Hướng combat đang đề xuất: 5 chiêu kích hoạt, các chiêu khác thiết kế lại thành bị động. Cần rà dữ liệu và kiểm tra ngân sách sát thương/buff trước khi áp dụng rộng.

## Giới hạn quan trọng

Công thức chiến đấu/bắt là prototype, chưa tương đương Lua server cũ. Chưa port đủ thế giới, đổi tầng, tiến hóa, túi đồ, NPC và cốt truyện. Nhiệm vụ mở đầu hiện tại là nhiệm vụ mới cho bản thử. Không gọi build thành game hoàn chỉnh hoặc coi mô phỏng trình duyệt là kiểm chứng điện thoại thật.

## Việc tiếp theo

1. HUD web/mobile gọn và bảng mở theo ngữ cảnh.
2. Kiểm toán chiêu, đề xuất 5 active/passive có lý do, kiểm thử chống cộng dồn quá mạnh.
3. Chuyển thêm nội dung cũ theo từng lát chơi có thể hoàn tất và lưu lại.
