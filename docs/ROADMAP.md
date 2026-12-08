# Current development roadmap (2026-12-08)

See [Living World development roadmap](LIVING-WORLD-ROADMAP-20261208.md) for owner-approved direction, measured Build12 baseline and future Build13-17 acceptance gates. The material below is historical and remains for provenance.

# Cập nhật 0.1.0

Các hạng mục port ở roadmap cũ bên dưới được cập nhật tại [SOURCE-PORT](SOURCE-PORT.md). Nội dung runtime và giới hạn xác minh hiện hành xem [HANDOFF](HANDOFF.md). Không dùng danh sách lịch sử này để kết luận tính năng hiện tại còn thiếu.

## Roadmap lịch sử

# Lộ trình sau v006

## Ưu tiên hiện tại: vòng chơi hoàn chỉnh

1. Chốt hành trình từ điểm xuất phát đến gym đầu tiên: nhận Pokémon/nhiệm vụ, tìm đường, chiến đấu và bắt, lên cấp, hồi phục, dùng vật phẩm, thắng gym và nhận thưởng. Kiểm tra cả một chuyến chơi dài thay vì chỉ từng nút riêng.
2. Hoàn thiện tiến hóa/boost, vật phẩm và các action/cửa/đổi tầng cần cho hành trình đó; tiếp theo là surf/fly và mở vùng mới. Giữ rollback cho giao dịch chưa hỗ trợ.
3. Điều chỉnh từng bộ 5 skill/passive, sức mạnh quái, loot và nhịp lên cấp; đo mức khó và thời gian hoàn thành trước khi chốt số cân bằng.
4. Kiểm tra save xuyên suốt, offline cache và cập nhật phiên bản. Chơi thử điện thoại thật, đo RAM/thời gian nạp trên máy thấp.
5. Giải quyết các tuyến truyện thiếu nguồn (Elite Four/Athena) cùng chủ dự án; ghi rõ nội dung khôi phục hoặc viết mới, không gọi là script gốc đã có.

## Phát triển trên GitHub/Cloud

Giữ source, asset và lệnh build/test đầy đủ trong repo để tiếp tục chỉnh bằng công cụ Cloud. Workflow kiểm tra trước khi xuất bản lên Cloudflare, dùng secrets của repository. Chỉ xác nhận website đã cập nhật khi deploy thành công; xem GitHub Actions cho trạng thái thực tế.

Toàn bộ map data đã import, nhưng chưa chứng minh mọi nội dung/đường đi có thể hoàn tất. Mỗi đợt phải có một vòng chơi hoàn thành được và ghi rõ phần chưa chuyển.
