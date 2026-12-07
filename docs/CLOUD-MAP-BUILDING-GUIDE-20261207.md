# Prompt bàn giao Cloud — hướng dẫn xây map BBTK

Tôi đang tạm dừng phát triển code để tiết kiệm tín dụng. Phiên này chỉ hướng dẫn tôi tự xây map bằng Dewral Map Editor – BBTK Edition, từng bước dễ hiểu, theo ảnh màn hình thực tế. Không tự tiếp tục lập trình, build, CI, merge hoặc deploy.

Repo game: https://github.com/ronvotri/BBTK — nhánh feature/map-sync-pipeline, PR #17.
Repo editor: https://github.com/ronvotri/DewralMapEditor — nhánh feature/bbtk-editor, PR #1. Checkpoint tạm dừng: 7bec549.
Đọc AGENTS.md, đầu docs/HANDOFF.md, docs/CODEX-NEXT.md và docs/BBTK-EDITOR-VI.md trong repo game; docs/BBTK-HANDOFF.md trong repo editor. Dùng nhánh được chỉ định, đừng lấy tài liệu main cũ làm trạng thái hiện tại.

Trên máy Windows của tôi:
- Nguồn server gốc: D:/3rd bbtk lvl — chỉ đọc.
- Editor/client cũ: E:/BBTK-Map-Editor-854 — giữ nguyên.
- Shortcut đã có: E:/BBTK-Edition-Sync/BBTK Editor - Mo ban sao.lnk.
- Shortcut mở bản đã kiểm GUI f5ccd98 và E:/BBTK-Edition-Sync/Verified-GUI-World/poke.otbm.
- Một cửa sổ QA 8512f2f có thể còn mở với Lock-GUI-World; đừng đóng mất chỉnh sửa hoặc nhầm nó với map gốc.

Trước tiên giúp tôi tạo MỘT bản sao làm việc riêng từ toàn bộ thư mục Verified-GUI-World, gồm poke.otbm và đúng các XML sidecar, ví dụ E:/BBTK-Edition-Sync/My-Maps/Kanto-Working/. Mở bản sao mới, xác minh đường dẫn trước khi lưu. Không sửa D:/3rd bbtk lvl/data/world/poke.otbm hay E:/BBTK-Map-Editor-854/Map/poke.otbm. Không mở cùng một bản đồ trong hai editor. Nhắc backup trước mỗi đợt xây lớn.

Hướng dẫn tôi lần lượt: di chuyển/zoom và Go To Position; chọn tầng; vẽ ground, border, tường, cửa; dựng cầu thang nối đúng tầng; đặt Pokémon/NPC/spawn; dùng đúng selection để tránh kéo cả nền; Copy/Paste/Undo; lưu và mở lại bản sao để kiểm tra. Tôi muốn bắt đầu bằng một khu vực nhỏ thử nghiệm, rồi mới xây Cinnabar đang thiếu. Giữ cấu trúc Kanto đã thống nhất: Safari và Fighting Tower ở Fuchsia; không tự đoán tọa độ thành phố.

Giải thích rõ server item ID khác client sprite ID; đúng DAT/SPR/OTB BBTK 8.54. Đừng hướng dẫn client mới cần catalog-content.json. Đặt sprite/NPC trong editor chưa đồng nghĩa đã có logic nhiệm vụ trong game.

Map Sync hiện CHỈ kiểm chứng được bản lưu không đổi nội dung map. Tự động nhập map đã xây/chỉnh vào game chưa hoàn thiện. Vì vậy chỉ hướng dẫn xây và lưu bản sao; không hứa Save là map xuất hiện ngay trên web. Các tính năng mới như lọc portrait, nhóm level và batch đang ở nhánh phát triển, chưa có portable mới được chứng nhận đầy đủ: đừng giả định chúng có trong editor tôi đang mở.

Bạn không tự truy cập được ổ D:/E: của máy tôi. Khi cần, hỏi tôi ảnh màn hình hoặc thông tin đúng bước, không yêu cầu upload toàn bộ client/source/save riêng. Bắt đầu từ kiểm tra tôi đang mở đúng editor và chuẩn bị bản sao làm việc.
