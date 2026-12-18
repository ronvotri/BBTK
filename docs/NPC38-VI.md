# Tự tạo NPC trong BBTK World Studio

**Build 38 · Bản thử trên máy**
Bạn chỉ cần mở **00-World-Studio**. Cả bốn mục đều nằm trong thuộc tính NPC của Dewral. Dữ liệu nằm riêng trong thư mục World38. Chỉ chỉnh trên bản sao và dùng nhân vật thử.

## 1. Đặt NPC và mở cửa sổ thiết kế

1. Nếu đang mở Dewral, lưu rồi đóng cửa sổ cũ. Mở **00-World-Studio** trong thư mục BBTK trên ổ E.
2. Chọn tầng và vị trí có nền. Trong bảng sinh vật, chọn NPC có sẵn theo tên. Đặt một bản mới trên ô trống, để một lối đi tới trước mặt NPC. Không sửa trực tiếp Oak, Mark, y tá hay nhân vật cốt truyện. Không đặt hai NPC trên cùng ô.
3. Thoát cọ vẽ, chuyển sang chế độ chọn, nhấp đúp nhân vật. Chọn **BBTK • Nhân vật và hội thoại**. Nếu thiếu nút, kiểm tra bạn đã chọn NPC hay chỉ chọn nền và vật phẩm.
4. Đặt tên riêng, chẳng hạn **Iris**. Tên hiển thị dùng chữ tiếng Anh, tối đa 44 ký tự. Viết tiếng Việt có dấu trong lời thoại và tên nhiệm vụ. Để cả hai giờ là **00:00** nếu muốn NPC luôn có mặt.
5. Nhấn **Nhiệm vụ • Thưởng • Cửa hàng • Đội hình**. Mỗi NPC có thể có một nhiệm vụ, một cửa hàng và một đội hình. Chỉ bật phần cần dùng.

![Cửa sổ chính và ba lựa chọn của Iris](npc38/npc.png)

## 2. Chọn mục tiêu nhiệm vụ

Ví dụ xuyên suốt hướng dẫn này là Iris yêu cầu người chơi thắng trận, tặng hai Pokéball rồi mở bán Potion.

Bật **Nhiệm vụ**, nhập **Thử sức**, chọn **Thắng NPC này**. Người chơi phải nhận nhiệm vụ trước khi đấu. Quay lại gặp Iris sau chiến thắng để nhận thưởng.

![Thiết lập nhiệm vụ Thử sức](npc38/tab0.png)

Các mục tiêu khác hoạt động như sau.

- **Giao vật phẩm** đếm đồ trong túi, kể cả đồ đã có. Game trừ đúng số cần giao khi nhận thưởng thành công.
- **Hạ Pokémon** đếm số con thuộc loài đã chọn bị hạ sau khi nhận nhiệm vụ.
- **Bắt Pokémon** đếm lượt bắt thành công sau khi nhận. Vẫn cần đánh ngất rồi ném bóng.
- **Số loài đã bắt** xét các loài đã ghi nhận trong Pokédex, tối đa 151. Không cần bắt lại.
- **Thắng NPC này** cần có đội hình và lựa chọn Đối chiến trong hội thoại.

## 3. Đặt phần thưởng

Chọn **Phần thưởng**. Chọn Pokéball, đặt số lượng **2** rồi bấm **Thêm / thay theo vật phẩm**. Dòng Pokéball × 2 phải xuất hiện bên dưới. Chỉ đổi ô nhập phía trên chưa thêm món vào danh sách.

![Phần thưởng hai Pokéball](npc38/tab1.png)

Có thể cộng thêm xu, EXP huấn luyện viên và một Pokémon cấp 1–100. Đội đủ sáu con sẽ gửi Pokémon vào PC. Để 0 hoặc chọn **Không tặng Pokémon** nếu không cần. Thêm lại cùng món sẽ thay số lượng. Dùng **Xóa** ở dòng tương ứng để bỏ món đó.

Nếu thiếu chỗ trong túi hoặc ví, người chơi dọn chỗ rồi quay lại nhận. Mỗi nhân vật chỉ nhận một lần cho NPC này. Việc đổi tên không tạo nhiệm vụ mới.

## 4. Đặt giá và điều kiện cửa hàng

Bật **Cửa hàng**, chọn Potion. Nhập **Bán ra 30** và **Thu vào 5**. Đánh dấu **Chỉ mở sau khi trả nhiệm vụ** rồi bấm **Thêm / thay theo vật phẩm**. Kiểm tra dòng vừa thêm bên dưới.

![Cửa hàng có Potion khóa theo nhiệm vụ](npc38/tab2.png)

- **Bán ra** là số xu người chơi trả cho NPC. **Thu vào** là số xu NPC trả cho người chơi.
- Giá 0 tắt giao dịch theo chiều đó. Ít nhất một chiều phải lớn hơn 0. Nếu bật cả hai chiều, giá thu vào không được cao hơn giá bán ra.
- Điều kiện mở hàng áp dụng cho cả hai chiều của món đó. Nếu khóa hết hàng, cửa hàng trống trước khi hoàn thành nhiệm vụ. Có thể thêm Pokéball giá 4 và thu vào 2, bỏ dấu khóa để người mới có hàng mua ngay.
- Muốn đổi giá, chọn lại đúng món, nhập đủ hai giá và trạng thái khóa rồi thêm lại. Nếu chưa thêm món nào, cửa hàng dùng danh sách mẫu cũ.

## 5. Xếp đội hình

Chọn **Đội hình**, chọn Pikachu cấp 9 rồi bấm **Thêm Pokémon**. Tiếp tục thêm Onix cấp 20. Đội ra sân từ trên xuống, tối đa sáu con. Muốn sắp lại, xóa các dòng cần đổi và thêm theo thứ tự mới.

![Ví dụ đội Pikachu và Onix](npc38/tab3.png)

Đấu với đội riêng dùng Pokémon đang gọi của người chơi trong game thử. Hãy chừa khoảng trống quanh NPC để đối thủ ra sân. Không có huy hiệu Gym tự động. Nếu bỏ trống đội hình, lựa chọn đối chiến mở phần đấu tập có sẵn.

## 6. Nối các nút hội thoại

Nhấn **Xong • Trở về hội thoại**. Viết lời chào, chẳng hạn “Bạn đã sẵn sàng thử sức chưa?”. Sửa lựa chọn đầu rồi dùng **+ Lựa chọn** để tạo các dòng còn lại. Cột trái là chữ người chơi thấy. Cột phải quyết định việc game làm khi bấm.

- **Giao** → **Nhiệm vụ / trả thưởng**. Cùng một nút để nhận nhiệm vụ, xem tiến độ và nhận quà.
- **Đấu** → **Đối chiến**.
- **Mua** → **Cửa hàng**.
- **Tạm biệt** → **Kết thúc**.

**Xem thử** chỉ xem luồng lời thoại với số liệu mẫu. Muốn thử giao dịch, chiến đấu hoặc nhận quà, hãy dựng game thử.

## 7. Lưu và kiểm tra trong game

1. Bấm **Áp dụng**, đóng thuộc tính bằng **OK**, nhấn **Ctrl + S**. Nút **Xong** trong bảng cấu hình chỉ đưa bạn về hội thoại.
2. Trong menu BBTK chọn **Đồng bộ bản đồ BBTK** rồi **Dựng thử**. Giữ thư mục game thử của World38 và tùy chọn cập nhật game thử sau khi kiểm tra thành công. Chờ báo thành công rồi chọn **Mở game thử**. Nếu thất bại, game thử cũ vẫn có thể mở, hãy xem dòng lỗi trước.
3. Dùng nhân vật thử, gặp Iris rồi kiểm tra Potion còn khóa. Chọn **Giao** → **Nhận nhiệm vụ**. Gọi Pokémon còn sức, chọn **Đấu**, thắng cả hai đối thủ. Quay lại **Giao** → **Trả nhiệm vụ và nhận thưởng**.
4. Kiểm tra túi tăng hai Pokéball và Potion đã mở ở cửa hàng. Gặp lại Iris để chắc chắn không nhận quà lần hai.

## 8. Khi cần chỉnh lại

- Không thấy lựa chọn trong game thì kiểm tra cột đích của câu trả lời, giờ làm việc, đúng tầng và bản dựng mới nhất.
- Để thử lại từ đầu, dùng nhân vật thử mới. Nếu đổi mục tiêu giữa chừng, tiến độ cũ có thể không còn tương ứng.
- Sao lưu cả thư mục map trước khi sửa. Giữ tệp **poke.otbm.npcs.json** cạnh **poke.otbm**, tệp nhà và tệp điểm sinh. Editor tự ghi tệp này. Không cần chỉnh JSON.
- Sau khi gắn nội dung, giữ nguyên ô, tầng và mẫu NPC. Nếu đã di chuyển nhầm, trả NPC về tọa độ cũ hoặc mở lại bản sao đủ tệp. Hiện chưa tự chuyển liên kết hay hoàn tác riêng cho nội dung NPC.
- Đây là bản thử cục bộ. Chưa có chuỗi nhiệm vụ nhiều NPC, nhiệm vụ ngày, thưởng trang phục hay mở vùng. Không dùng bản dựng này để phát hành.

Ảnh minh họa chụp từ giao diện Qt với NPC mẫu trong kiểm thử. Các giá và cấp trong ví dụ do người thiết kế tự đặt.
