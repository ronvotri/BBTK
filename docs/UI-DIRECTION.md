# UI web/mobile — hướng tổ chức đã thống nhất

Chủ dự án đã thay mẫu tham khảo Aevoria bằng cách tổ chức giao diện của Ragnarok M Eternal Love: không hiển thị mọi bảng cùng lúc. Đây là định hướng bố cục, không lấy tài nguyên/mã của trò chơi đó.

## Màn hình chơi

- Thế giới chiếm toàn bộ vùng chơi, kể cả PC; bỏ sidebar thường trực.
- Một HUD nhỏ cho Pokémon đang dùng: chân dung, tên, cấp và HP. Mục tiêu chỉ xuất hiện khi chọn.
- Năm ô chiêu kích hoạt; bấm/giữ để xem tên, hồi chiêu và lý do chưa dùng được. Không để passive thành nút chiến đấu.
- Mobile giữ cần di chuyển và cụm chọn đích/gọi/bắt/nói chuyện. Bảng nhiệm vụ đầy đủ, log, hướng dẫn dài và đội sáu con không thường trực trên map.
- Chỉ một mục tiêu nhiệm vụ được ghim nếu người chơi muốn; bấm mới mở nhật ký.
- Nút NPC và thông báo xuất hiện theo ngữ cảnh rồi tự ẩn.

## Menu

Một nút mở các mục: Pokémon, Túi, Pokédex, Hành trình, Cài đặt/lưu. Mỗi lúc chỉ xem một mục. Đội hình, chỉ số, bộ active và passive nằm trong mục Pokémon. Cửa hàng và hồi phục mở khi tương tác NPC, không là các bảng cố định trên màn hình chính.

Trên desktop vẫn dùng cách phân tầng này; không chỉ thu nhỏ giao diện client cũ để gọi là mobile.

## Trạng thái

Đây là hướng sửa tiếp theo. Bản nền v0.0.5 còn HUD/sidebar thử nghiệm; tài liệu này không khẳng định menu mới đã được triển khai hoặc chủ dự án đã duyệt hình cuối.
