# Tay cầm, quầy dịch vụ và lối chéo —checkpoint9dbf67d

## Các lỗi đã sửa

- Phòng Nurse trong ảnh là City1, Nurse Joy1085,924,3. Quầy1085,926,3 không đi được nhưng không chặn tầm nhìn; người chơi đứng1085,927,3. Lua `data/npc/scripts/heal.lua` chấp nhận `hi` trong4 ô, còn Web chỉ cho2. Web nay dùng4 ô cho đúng script, vẫn kiểm cùng tầng/tầm nhìn và các điều kiện hồi phục hiện có. Không mở collision của quầy.
- Chansey/Blissey hỗ trợ trong source không có script. Bấm các NPC này chỉ chuyển việc dẫn đường sang **một Nurse Joy có heal.lua duy nhất**, cùng tầng, trong8 ô và thông tầm nhìn; không biến trợ tá thành điểm hồi phục hoặc suy thêm town mới.
- Dẫn đường NPC trước đây buộc đến cách1 ô, trong khi Heather/Mark giao dịch qua quầy3 ô. Nay đường đi và điều kiện tương tác dùng cùng một predicate. Không cho giao dịch từ xa/xuyên tường, không dời NPC hoặc mở quầy để đi qua.
- Tầng3 phải vẽ cả các tầng thấp hơn. Trong phòng này có419 mã art trên vùng duyệt, vượt cache384; khoảng311 mã thực sự thấy trên canvas. Không tạo crop atlas hoàn toàn ngoài màn hình nữa, nhưng vẫn ghi nguồn sáng ngoài màn hình. Không tăng cache8MiB/384, giảm chất lượng ảnh, bỏ tầng dưới hoặc thay tốc độ375ms.
- Theo yêu cầu chủ dự án, hai ô đất hợp lệ nối chéo giữa **hai ô tĩnh đều bị chặn** nay được nối trong cùng quy tắc dùng cho đi tay, tìm đường bằng chuột, dẫn đường dịch vụ qua tầng và bước của actor. Vẫn chặn ô đích không đi được, ô thiếu, NPC/quái sống ở góc, cửa/gate/action, nước và đổi tầng; trường hợp chỉ một cạnh bị chặn vẫn giữ trượt theo trục an toàn. Không sửa tile/map để mở lối. Companion tìm được điểm đứng chéo liền kề khi đi theo; tầm nhìn và va chạm đòn đánh không được nới.

## Bố cục tay cầm

Dùng [Gamepad API và standard mapping](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API), hoàn toàn local. Kết nối qua hệ điều hành, bấm rồi thả một nút để trình duyệt nhận. Nếu thiết bị không báo mapping standard thì không đoán chỉ số nút; Cài đặt hiện yêu cầu chọn chế độ chuẩn của thiết bị/driver. Không khẳng định mọi model/driver đã được kiểm trên phần cứng thật.

| Chức năng | Xbox | PlayStation | Switch |
| --- | --- | --- | --- |
| Di chuyển8 hướng | Cần trái | Cần trái | Cần trái |
| Con trỏ ảo, ban đầu giữa màn hình | Cần phải | Cần phải | Cần phải |
| Other | Nhấn cần phải/R3 | R3 | R3 |
| Bấm tại con trỏ | Chạm RT | Chạm R2 | Chạm ZR |
| Chiêu1–6 | A,B,X,Y,LB,RB | ×,○,□,△,L1,R1 | B,A,Y,X,L,R |
| Item nhanh1–6 | Giữ RT +6 nút trên | Giữ R2 +6 nút trên | Giữ ZR +6 nút trên |
| Sáu phím tắt cửa sổ | Giữ LT +6 nút trên | Giữ L2 +6 nút trên | Giữ ZL +6 nút trên |
| Bảng khả năng Other | LT+R3 | L2+R3 | ZL+R3 |
| Đổi mục tiêu trước/sau | D-pad trái/phải | D-pad trái/phải | D-pad trái/phải |
| Nút ngữ cảnh1/2 | D-pad lên/xuống | D-pad lên/xuống | D-pad lên/xuống |
| Gọi/thu; giữ để chọn nhanh Pokémon trong đội | L3 | L3 | L3 |
| Bản đồ / Menu | View / Menu | Share / Options | − / + |
| Bay lên / xuống / hạ cánh | A / B / X | × / ○ / □ | B / A / Y |
| Xuống Pokémon khi cưỡi/bơi | X | □ | Y |

Bố cục theo **vị trí vật lý chuẩn**: nút dưới là A trên Xbox nhưng B trên Switch. Cài đặt → Cài đặt điều khiển → Tay cầm cho bật/tắt, chọn lại bộ ký hiệu khi nhận diện tên thiết bị chưa đúng và vùng chết15–40%. Lưu riêng theo nhân vật trong save1; không thay gán bàn phím. Sáu item dùng cùng API như chạm; chọn bóng chỉ kích hoạt loại bóng, không tự ném. D-pad lên/xuống khi đang chọn bóng tương ứng Ném/Hủy ném. Không giữ nút để tự lặp skill/item.

Trong cửa sổ, D-pad/cần trái đổi ô chọn; nút dưới xác nhận, nút phải quay lại. Con trỏ và RT vẫn bấm được các nút thật. Khi bay, combat/item bị thay bằng ba hành động bay; cưỡi/bơi chỉ còn xuống Pokémon. Sau kết nối/đổi nhân vật/mở-đóng cửa sổ/mất focus phải thả cần/nút về trung tính trước khi nhận lượt mới. Rút tay cầm dừng input ngay; không ghi trạng thái giữ nút vào save hay key set.

## Kiểm thử và giới hạn

- Logic4 hướng đường chéo, bước theo đường đã tìm, bước actor/companion, thời gian chéo375×sqrt(2), ô đích/NPC/quái/nước/gate/cầu thang/ô thiếu.
- Browser tại phòng Nurse thật dùng UI hồi phục rồi chạy Lua gốc đăng ký Town3; kiểm điều kiện tiếp cận10 healer và6 quầy Heather. Vị trí đầu ca là fixture, không tuyên bố đã đi toàn tuyến từ nơi spawn.
- So renderer cùng clock/camera trên canvas1393×741: ảnh nhìn thấy phải **giống từng pixel**, vẫn đủ tầng;12 khung warm cũ tạo3147 crop, bản sửa0 crop. Đo thời gian chỉ là headless trên máy này, không chứng nhận FPS điện thoại.
- Browser giả lập Gamepad API chuẩn của Xbox/Switch/PS, bấm6 skill không lặp khi giữ, chạy đồng thời dùng chiêu, chọn bóng không tự ném, cần phải/R3, menu, save/reload, rút thiết bị, Fly lên/xuống/hạ cánh. Các lần kiểm mapping skill dùng spy tại API dispatch, không coi đó là kiểm sát thương mới.
- Một cạnh chéo có thật tại1032,1003,7→1033,1004,7 được đi bằng click canvas, hai sự kiện phím trong cùng lượt và cần trái. Chỉ đặt vị trí đầu ca; không thay các tile hoặc bỏ collision. Đây là ca đại diện cơ chế chung, không khẳng định nhận diện đúng tọa độ ảnh chủ dự án.
- Chưa kiểm tay cầm vật lý, Bluetooth, điện thoại thật hoặc mọi driver không chuẩn. Không thêm tài khoản/máy chủ/mạng bắt buộc. Chưa merge main/tăng version/tag.

Kết quả đúng runtime được ghi trong phần checkpoint cuối tài liệu; không suy từ bản clan trước.

## Màn hình gán nút trực quan và cập nhật yêu cầu của chủ dự án

Đã đọc read-only `PKM SVV/PKMSVV/src/v14/pad-orb-map.js` của Pokémon Chuyển Sinh để học cách tách tab và Lưu/Hủy/Mặc định. Không nhập code, runtime, ảnh, save hoặc vật liệu riêng của dự án đó. BBTK tự vẽ sơ đồ bằng SVG/CSS và dùng icon skill/item đang có. Màn hình chung Cài đặt điều khiển có tab Bàn phím/Tay cầm; nhóm Chiêu, Vật phẩm, Phím tắt, Chức năng, Bay và Trong menu. Có thể chọn nút trong danh sách, bấm trên hình rồi nhấn nút vật lý. Cấu hình xung đột không được Lưu; cho phép sửa tiếp cả hai ô khi muốn hoán đổi nút.

- Giữ **ZR/R2/RT** đổi6 nút sang item; chạm nhanh cò này để click con trỏ. Giữ lâu hoặc đã bấm dùng item thì khi thả không click. Giữ **ZL/L2/LT** đổi6 nút thành Túi vật phẩm/Đội Pokémon/Pokédex/Map/Nhân vật/Nhiệm vụ, có thanh icon hiện trong game.
- Giữ **L3** mở đội Pokémon thật, chọn bằng cần trái/D-pad/con trỏ rồi thả để gọi qua `summonMember`. Không chọn rồi thả chỉ đóng; ngắt kết nối/mất focus không tự đổi Pokémon. Không cho thay đồng hành khi đang cưỡi/bơi/bay. Nhấn nhanh L3 vẫn gọi/thu như cũ; không tự cấp hoặc hồi máu.
- Phím cửa sổ mặc định: **B** túi vật phẩm, **T** đội, **P** Pokédex, **M** map, **H** nhân vật, **J** nhiệm vụ, **I** thông tin Pokémon. Gán phím cũ được giữ; phím tắt mới tự tránh phím tùy chỉnh cũ nếu xung đột. Esc chỉ đóng cửa sổ trên cùng và gọi đúng callback cancel.
- Chỉnh phím/nút là bản nháp. **Lưu** mới áp dụng/lưu cùng nhân vật; **Hủy thay đổi** nạp lại cấu hình cũ; **Mặc định** chỉ đổi bản nháp đến khi Lưu. Hai loại input độc lập. Cần trái/trỏ phải và D-pad điều hướng menu vẫn cố định để giữ khả năng thao tác.

CI15 của checkpoint trước thất bại ở assertion lịch sử bắt tuyến tàu đắm phải dài hơn2000 bước. Quy tắc đường chéo mới tạo đường hợp lệ ngắn hơn. Kiểm thay thế không ép vòng đường để đủ số: xác minh đúng4 chặng Jimmy/rương/Jimmy/Lorelei, tổng bước thực bằng tổng mọi bước route và tiếp cận rương, endpoint của từng chặng, đổi tầng source và toàn bộ điều kiện chiến đấu/quest/phần thưởng một lần vẫn giữ. Không bỏ bài test hoặc nới ngưỡng thời gian/sát thương để vượt CI.

Cò item và click con trỏ là một cặp giữ/chạm chung, hiển thị khóa liên kết trong editor; đổi cò item cập nhật luôn nút chạm. Bất kỳ tổ hợp nút nào khi đang giữ cò (kể cả Ném/Hủy ném ở D-pad) đều hủy click lúc thả. Ca hồi quy kiểm riêng điều này để không ném hai bóng do một tổ hợp ngắn.

## Checkpoint kiểm chứng và link test

Runtime **9dbf67dda2d1c5faceee6296d958fd738c0381d4**: npm test và74 bộ browser local trên cùng bản đã chốt PASS; [CI18 PASS](https://github.com/ronvotri/BBTK/actions/runs/47513043204). [Link cũ](https://bbtk-web.pages.dev/) phục vụ deployment26049f48, cả23 public hash khớp build. Actual-host clinic/controller/editor và nâng cấp cache/save1 cũ rồi nạp khi offline PASS. [Bằng chứng](generated/controller-clinics-validation-036.json). RawHP87 giữ nguyên; thay đổi HP khi vào vùng an toàn là hồi phục bình thường. Cả các ca source route lẫn giới hạn fixture/thiết bị ở trên vẫn áp dụng.

![Editor tay cầm ở màn hình ngang](previews/controller-controls-landscape-036.png)

[Ảnh editor dọc](previews/controller-controls-portrait-036.png). Số nhỏ trên nút chỉ ô chiêu/item; danh sách bên cạnh hiện tên chiêu và nút được gán. Đây là ảnh nhân vật thử tổng hợp, không phải save riêng của người chơi. Muốn kiểm từ trình duyệt đang giữ bản cũ: Cài đặt → Kiểm tra cập nhật → Lưu và cập nhật. Không tự reload giữa combat.
