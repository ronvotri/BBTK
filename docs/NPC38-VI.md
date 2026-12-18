# Tự tạo NPC trong BBTK World Studio

**Build 38 · Chuỗi nhiệm vụ · Bản thử trên máy**
Bạn chỉ cần mở **00-World-Studio**. Cả năm mục đều nằm trong thuộc tính NPC của Dewral. Dữ liệu nằm riêng trong thư mục World38. Chỉ chỉnh trên bản sao và dùng nhân vật thử.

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

Nếu thiếu chỗ trong túi hoặc ví, người chơi dọn chỗ rồi quay lại nhận. Mỗi nhân vật chỉ nhận một lần, trừ khi bật lặp hằng ngày. Việc đổi tên không tạo nhiệm vụ mới.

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

## 6. Nối nhiều NPC, lặp mỗi ngày và mở khóa

**Ví dụ nhanh**. Bạn muốn người chơi gặp Iris nhận “Thư mời”, sau đó đến Mira làm “Tìm đường” để mở trang phục Nhà Thám Hiểm và vào Thung lũng. Mở thẻ cuối **Chuỗi & mở khóa**. Đây là ví dụ khác với trận đấu ở phần trên. Ảnh chụp từ giao diện thử Qt, các tọa độ chỉ minh họa.

![Chọn NPC trước, nhiệm vụ ngày, trang phục và hai góc khu vực](npc38/chain.png)

**Bước A – tạo Iris trước.** Bật Nhiệm vụ, đặt tên “Thư mời”, ví dụ giao 2 Pokéball. Để mục nhiệm vụ trước ở **Không yêu cầu**. Trong hội thoại nối một câu trả lời tới **Nhiệm vụ / trả thưởng**. Áp dụng, OK rồi Ctrl + S. Không cần dựng thử sau mỗi NPC.

**Bước B – tạo Mira.** Đặt NPC thứ hai trên ô khác, đặt tên Mira và bật nhiệm vụ “Tìm đường”. Chọn mục tiêu, ví dụ hạ 3 Pikachu. Mở **Chuỗi & mở khóa**, chọn **Iris • Thư mời** theo đúng tọa độ. Nối câu trả lời như bước A. Nếu không thấy Iris, kiểm tra đã bật nhiệm vụ và áp dụng Iris trên cùng map chưa. Không cần gõ ID.

**Bước C – nối thêm tùy ý.** Muốn Mira dẫn đến NPC thứ ba thì chọn Mira ở NPC thứ ba. Nhiều NPC có thể cùng yêu cầu Iris. Người chơi phải trả nhiệm vụ trước để mở bước sau. Khi trả xong sẽ thấy nút đi tới NPC tiếp theo. Gặp Mira quá sớm sẽ có hướng dẫn quay lại Iris. Không đặt Iris yêu cầu Mira nếu Mira đang yêu cầu Iris.

**Chọn lịch lặp**

- Không đánh dấu **Lặp mỗi ngày** nếu muốn một lần duy nhất. Đánh dấu ở cả Iris và Mira nếu muốn làm lại cả chuỗi mỗi ngày.
- Nếu Iris là nhiệm vụ một lần và chỉ Mira lặp, người chơi chỉ cần hoàn tất Iris một lần. Nếu cả hai lặp thì hôm nay phải hoàn tất Iris trước Mira. Nhiệm vụ một lần theo sau một nhiệm vụ ngày chấp nhận lần đã hoàn thành trước đó.
- Mốc đổi ngày là **00:00 theo ngày địa phương trên máy**, độc lập với đồng hồ trong game. Bước hằng ngày chưa trả sẽ hết hạn, cần nhận lại. Đồ trong túi và số loài đã bắt không bị xóa. Số lượt hạ và bắt riêng của nhiệm vụ tính lại sau khi nhận.
- Xu, EXP, vật phẩm và Pokémon có thể nhận lại mỗi ngày nếu bật lặp. Trang phục, quyền vào khu và hàng đã mở vẫn giữ sau khi sang ngày. Đây là game offline, không có máy chủ xác thực đồng hồ.

**Tặng trang phục**. Tại Mira chọn **Nhà Thám Hiểm #106** hoặc một bộ khác trong danh sách. Sau khi trả nhiệm vụ, vào phần trang phục của huấn luyện viên để mặc. Game giữ bộ đang mặc cho tới khi người chơi tự thay. Muốn bỏ phần thưởng khi thiết kế, chọn **Không tặng trang phục**.

**Khóa khu vực**. Bật **Mở khu vực vĩnh viễn**, nhập tên Thung lũng, rồi nhập tọa độ hai góc trên cùng tầng. Ví dụ X1 = 1041, Y1 = 1012, X2 = 1042, Y2 = 1013, Z = 7 tạo vùng 2 × 2 gồm bốn ô. Dấu chấm trong ô 1.041 là dấu tách hàng nghìn. Muốn khóa một ô cửa thì đặt hai góc trùng nhau. Nếu còn đường vòng, hãy khóa cả vùng cần bảo vệ.

- NPC phát nhiệm vụ, những NPC bắt buộc trước đó, điểm hồi sinh và lối tiếp cận phải nằm ngoài khu. Đừng đặt mục tiêu duy nhất của nhiệm vụ bên trong chính khu bị khóa.
- Chỉ chặn di chuyển của người chơi trên tầng đã chọn. Mở khóa không tự tạo nền, phá tường, kéo người chơi vào khu hay sửa ô gốc. Nếu hai vùng chồng nhau, phải mở cả hai để vào phần giao nhau.
- Thử một nhân vật mới trước và sau khi nhận thưởng. Kiểm tra ô ngoài ranh giới, tầng khác, lối phụ và cả đường quay về. Kiểm tra tự động phát hiện vòng lặp, NPC bắt buộc trong vùng khóa và vùng đè lên điểm xuất phát, nhưng chưa chứng minh mọi tuyến đi đều thông.

## 7. Nối các nút hội thoại

Nhấn **Xong • Trở về hội thoại**. Viết lời chào, chẳng hạn “Bạn đã sẵn sàng thử sức chưa?”. Sửa lựa chọn đầu rồi dùng **+ Lựa chọn** để tạo các dòng còn lại. Cột trái là chữ người chơi thấy. Cột phải quyết định việc game làm khi bấm.

- **Giao** → **Nhiệm vụ / trả thưởng**. Cùng một nút để nhận nhiệm vụ, xem tiến độ và nhận quà.
- **Đấu** → **Đối chiến**.
- **Mua** → **Cửa hàng**.
- **Tạm biệt** → **Kết thúc**.

**Xem thử** chỉ xem luồng lời thoại với số liệu mẫu. Muốn thử giao dịch, chiến đấu hoặc nhận quà, hãy dựng game thử.

## 8. Lưu và kiểm tra trong game

1. Bấm **Áp dụng**, đóng thuộc tính bằng **OK**, nhấn **Ctrl + S**. Nút **Xong** trong bảng cấu hình chỉ đưa bạn về hội thoại.
2. Trong menu BBTK chọn **Đồng bộ bản đồ BBTK** rồi **Dựng thử**. Giữ thư mục game thử của World38 và tùy chọn cập nhật game thử sau khi kiểm tra thành công. Chờ báo thành công rồi chọn **Mở game thử**. Nếu thất bại, game thử cũ vẫn có thể mở, hãy xem dòng lỗi trước.
3. Dùng nhân vật thử, gặp Iris rồi kiểm tra Potion còn khóa. Chọn **Giao** → **Nhận nhiệm vụ**. Gọi Pokémon còn sức, chọn **Đấu**, thắng cả hai đối thủ. Quay lại **Giao** → **Trả nhiệm vụ và nhận thưởng**.
4. Kiểm tra túi tăng hai Pokéball và Potion đã mở ở cửa hàng. Gặp lại Iris để chắc chắn không nhận quà lần hai.

## 9. Khi cần chỉnh lại

- Không thấy lựa chọn trong game thì kiểm tra cột đích của câu trả lời, giờ làm việc, đúng tầng và bản dựng mới nhất.
- Để thử lại từ đầu, dùng nhân vật thử mới. Nếu đổi mục tiêu giữa chừng, tiến độ cũ có thể không còn tương ứng.
- Sao lưu cả thư mục map trước khi sửa. Giữ tệp **poke.otbm.npcs.json** cạnh **poke.otbm**, tệp nhà và tệp điểm sinh. Editor tự ghi tệp này. Không cần chỉnh JSON.
- Sau khi gắn nội dung, giữ nguyên ô, tầng và mẫu NPC. Nếu đã di chuyển nhầm, trả NPC về tọa độ cũ hoặc mở lại bản sao đủ tệp. Hiện chưa tự chuyển liên kết hay hoàn tác riêng cho nội dung NPC.
- Đây là bản thử cục bộ. Mỗi NPC có một nhiệm vụ và tối đa một điều kiện nhiệm vụ trước đó. Chưa có lịch theo tuần, yêu cầu nhiều nhánh cùng lúc hoặc vùng đa giác. Không dùng bản dựng này để phát hành.

Ảnh minh họa chụp từ giao diện Qt với NPC mẫu trong kiểm thử. Các giá và cấp trong ví dụ do người thiết kế tự đặt.
