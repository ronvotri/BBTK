# Đề xuất: 5 active và nhánh passive

Trạng thái: chủ dự án đề xuất hướng 5 chiêu kích hoạt; bảng chuyển đổi và thông số dưới đây cần duyệt/chơi thử. Chưa thay runtime v0.0.5.

## Phải sửa trước khi cân bằng số

Prototype đang dùng một công thức damage cho chiêu đánh và các chiêu hỗ trợ; ví dụ Agility hiện bị tính như đòn đánh. Thunder Wave cũng mất hiệu ứng khống chế riêng. Không thể chỉ giấu nút thứ sáu trở đi rồi coi hệ mới đã xong. Dữ liệu hiện có tên, hệ, cấp, tầm và CD; chưa có hệ số power gốc.

Đổi Pokémon hiện xóa cooldown; cần giữ cooldown theo từng Pokémon và có giới hạn đổi để không né hồi chiêu. Quái hiện cũng chưa dùng đủ bộ chiêu/level gốc. Vì vậy DPS tính trên bản hiện tại không chứng minh cân bằng game hoàn chỉnh.

## Khung đề xuất

- Tối đa 5 active trang bị: đòn chủ lực, cơ động/đòn nhanh, khống chế, phòng thủ/tiện ích, bùng nổ. Không ép loài ít chiêu phải có đủ năm bằng cách bịa thêm chiêu.
- Các chiêu còn lại chuyển thành kho passive/đặc tính cần thiết kế từng hiệu ứng. Đề xuất chỉ trang bị 3 passive cùng lúc để loài có 12 chiêu không tự mạnh hơn loài có 6 chiêu vì số hiệu ứng cộng dồn.
- Passive hỗ trợ cho bộ active, không tự phóng toàn bộ các đòn cũ. Proc sát thương phải có điều kiện, cooldown nội bộ và trần ngân sách; hồi phục/khống chế không được cộng dồn vô hạn.
- Chỉ passive của Pokémon đang ra sân có hiệu lực, trừ aura đội được thiết kế rõ. Ditto đổi sang profile dạng mục tiêu, không cộng cả hai bộ passive.
- Giữ một đòn cơ bản riêng để không biến chuỗi combat thành chờ năm thanh CD.

## Ví dụ Pikachu để xem xét

| Ô | Active đề xuất | Vai trò |
|---|---|---|
| 1 | Thunder Shock | Đòn chủ lực tầm xa |
| 2 | Quick Attack | Tiếp cận/cơ động, không chỉ một số damage |
| 3 | Thunder Wave | Khống chế thật; damage nếu giữ phải có hệ số riêng |
| 4 | Iron Tail | Đòn cận chiến/giảm phòng thủ có giới hạn |
| 5 | Thunder | Bùng nổ có báo trước và CD dài |

Các chiêu dư cần thử cách chuyển: Thunder Bolt → tích điện/proc có CD nội bộ; Slam → gia cố đòn cận chiến; Volt Tackle → lợi ích có điều kiện sau Quick Attack; Agility → tốc độ/nhịp di chuyển nhỏ. Đây là ví dụ thiết kế, không phải mapping cuối đã được cân.

Ditto phải giữ Transform trước khi biến hình và kế thừa tối đa năm active của dạng mới; không hiển thị năm ô giả trước Transform.

## Cách kiểm tra cân bằng

1. Chuẩn hóa tổng sức mạnh theo cấp và thời gian giao chiến 10/30/60 giây, không theo số chiêu học được.
2. Đo damage trung bình/burst, thời gian sống, hồi phục và thời gian đối thủ bị khống chế. Kiểm tra cả di chuyển, đổi Pokémon và mục tiêu boss.
3. So các build có/không có passive, nhiều proc cùng lúc, kỹ năng diện rộng đánh nhiều mục tiêu và người chơi chỉ dùng hai ngón tay.
4. Chốt giới hạn buff, giảm CD, hồi phục và proc sau khi có số liệu. Chưa chốt phần trăm ở tài liệu này.

Chạy `npm run audit:skills` để tái tạo báo cáo dữ liệu đầu vào. Phân loại tự động chỉ hỗ trợ rà soát; các chiêu riêng của BBTK được đánh dấu cần xem thủ công.

## Đối chiếu Lua gốc đã tìm thấy

Bản dữ liệu đã trích xuất chưa giữ hệ số power, nhưng Lua server cũ có tham số base. Mẫu Pikachu: Thunder Shock base 5; Quick Attack base 8; Iron Tail base 8; Volt Tackle base 12 kèm slow; Thunder base 14 kèm slow diện rộng. Thunder Wave của riêng BBTK có base 3 và slow, không phải chiêu thuần trạng thái như một số bản Pokémon khác.

Agility của BBTK gọi `doIncreasesDEF(cid, 10, 1, 25)`: buff phòng thủ 10 giây, value 1; số 25 là mã hiệu ứng, không phải 25%. Đừng suy diễn tác dụng chỉ theo tên chiêu. Các vai trò Pikachu phía trên là đề xuất thiết kế lại, chưa phải bản chép nguyên Lua hoặc bảng đã cân bằng.
