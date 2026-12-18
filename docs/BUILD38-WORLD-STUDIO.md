# BBTK World Studio — bàn giao kế hoạch Build 38

## Chuỗi nhiệm vụ và quyền truy cập

Dewral 2b321d0 thêm trường after (ID NPC), daily, outfit và area tùy chọn. Một mục tiêu mỗi NPC, điều kiện hoàn thành từ một NPC trước. Dùng ngày địa phương và lưu riêng studioTasks, studioCleared, studioClothes trong story của nhân vật thử. Vùng chữ nhật một tầng áp dụng tại canWalk của người chơi. Không thay dữ liệu OTBM hay cơ chế chuyển vùng bằng kịch bản. Kiểm tra liên kết và chu trình trước khi dựng thử.

Tạo dữ liệu thử bằng node tests/dewral-chain.cjs test-results/services.otbm.npcs.json test-results/chain.otbm.npcs.json sau khi tạo mẫu services bên dưới. Dựng --npc-playtest với tệp chain rồi chạy node tests/dewral-chain-browser.cjs. Không ghi đè mẫu cũ. Các kiểm thử dùng đồng hồ giả lập và vị trí NPC định sẵn.

## 38.3 và 38.4 · Thiết kế trực tiếp trong Dewral

[Hướng dẫn từng bước có ảnh tiếng Việt](NPC38-VI.md)

Dewral từ 70d2753 lưu cấu hình trong services của từng NPC. Nhánh thử cục bộ dùng năm loại mục tiêu, xu, EXP, vật phẩm và Pokémon. Giá mua bán theo chiều người chơi, có khóa sau nhiệm vụ. Đội hình 1–6 Pokémon Kanto. Tiến độ riêng trong story.studioTasks của save thử, theo ID NPC. Không đưa dữ liệu thử vào bản phát hành.

Kiểm tra bằng node tests/dewral-services.cjs test-results/services.otbm.npcs.json với đường dẫn chưa tồn tại, rồi node tools/build.mjs --npc-playtest test-results/services.otbm.npcs.json và node tests/dewral-services-browser.cjs. Dùng môi trường nội dung đã xác minh như Build Test. Bài trình duyệt dùng nhân vật và vị trí kiểm thử, không chứng nhận đường đi từ đầu game. Bản tiếp theo ở trên bổ sung chuỗi, lịch ngày, trang phục và khu vực. Chưa có vận chuyển kiện hàng giữa NPC hay mục tiêu khám phá và tiến hóa.

Dùng bản Dewral trên nhánh `feature/bbtk-smart-region-floors-npc38` và bộ công cụ BBTK cùng đợt. Các mục 38.1/38.2 dạng web phía dưới là nguyên mẫu cũ, không phải quy trình chính. Không dùng menu 5 hoặc nhập JSON thủ công. Đợt thử này chưa cho phép phát hành.

1. Làm việc trên **bản sao riêng**. Chọn một mẫu NPC đã có sprite và spawn hợp lệ. Để tránh ảnh hưởng NPC dịch vụ, ưu tiên đặt bản sao mới ở ô trống và giữ tên gốc của mẫu trong XML.
2. Thoát cọ vẽ, chuyển sang chế độ chọn. Nhấp đúp NPC → **BBTK • Nhân vật và hội thoại**. Nút này chỉ hiện khi ô chứa NPC, không hiện cho quái.
3. Đặt tên hiển thị tiếng Anh riêng, giờ bắt đầu/kết thúc theo HH:mm và màu tóc, áo, quần, giày (0–132). Hai giờ trùng nhau là cả ngày. Chọn biểu cảm rồi chọn PNG tối đa 300 KB. Mỗi biểu cảm dùng một ảnh chung cho cả NPC.
4. Chọn **+ Đoạn**, viết câu đáp. Quay về lời chào, sửa hoặc thêm lựa chọn và chọn đoạn đích. Nối đến Nhiệm vụ / trả thưởng, Cửa hàng, Đối chiến hoặc Kết thúc. Chọn nút thiết lập bên cạnh Câu trả lời để cấu hình.
5. Các biến là `{xu}`, `{doi}`, `{bong}`. Điều kiện mở đầu được xét theo thứ tự danh sách. **Xem thử** bắt đầu từ đoạn đang chọn, dùng 100 xu, 1 Pokémon và 5 bóng giả lập. Không giao dịch trong cửa sổ xem thử.
6. Chọn **Áp dụng**, đóng thuộc tính bằng OK, nhấn **Ctrl + S**. Giữ tệp `<tên map>.otbm.npcs.json` cạnh OTBM và các XML. Dữ liệu này dùng giao dịch lưu và sao lưu của Dewral. Tên hiển thị không thay tên mẫu trong XML. Dữ liệu cũ trong bộ nhớ trình duyệt không tự nhập.
7. Dùng Build Test trong BBTK Map Sync trên bộ Studio thử. Với bản đã có hội thoại, mục tiêu là game thử riêng dùng khóa lưu thử, không có giao diện biên tập web. Không đưa bản này vào gói phát hành. Bản chưa có hội thoại tiếp tục chạy quy trình cũ.

Giới hạn hiện tại: đừng di chuyển, đổi mẫu hoặc xóa NPC đã biên tập. Dữ liệu gắn theo tọa độ, tầng và mẫu. Bản thử kiểm tra sai lệch và chặn thay vì gắn nhầm khi không tìm thấy đúng mẫu. Chưa hỗ trợ Undo/Redo riêng cho lời thoại hay tự chuyển liên kết khi kéo NPC. Trước khi sửa hãy sao lưu cả thư mục. Các sửa đổi trong hộp thoại có hiệu lực khi Áp dụng, độc lập với nút Hủy thuộc tính bên ngoài.


## Bắt đầu ở máy khác

Đọc AGENTS.md, [hướng dẫn quest](QUESTS.md), [Map Studio](MAP-STUDIO-WORLD-3.md), [bản portable](MAP-STUDIO-PORTABLE-2.md) và [quy chuẩn phát hành](RELEASE-POLICY.md). Nhánh tiếp tục là `development/build38-world-studio`. Tránh lấy main hoặc tag v0.1.35 làm nền vì mã game ở đó có thể cũ.

Chủ game đã chọn hướng phát triển công cụ tự thiết kế nội dung không cần AI. Đây là tài liệu định hướng. Chưa triển khai hay phát hành Build 38. Chỉ bắt đầu lập trình khi chủ game yêu cầu. Các chi tiết kỹ thuật dưới đây là đề xuất.

Nền đã public là Build 37, commit `6b4b86bbd0534324aefb868dd76d630b6b05ae56`. [QA và đóng gói](https://github.com/ronvotri/BBTK/actions/runs/50239513274), [web gốc](https://github.com/ronvotri/BBTK/actions/runs/50240229448), [native](https://github.com/ronvotri/BBTK/actions/runs/50241283989), [Auto Update 36 → 37](https://github.com/ronvotri/BBTK/actions/runs/50241561925) đã qua. Android dùng giả lập. Giữ save v1, package ID, chữ ký, Auto Update schema 2, gameplay, skill và bản đồ hiện hành. Kiểm tra có bản mới hơn trước khi tích hợp.

## Trải nghiệm người làm game

Mở bản đồ → đặt NPC → viết hội thoại và lựa chọn → gắn nhiệm vụ → chọn phần thưởng → kiểm tra lỗi → chơi thử Local → thử online → xác nhận phát hành riêng. Người thiết kế chỉ dùng biểu mẫu, kéo thả và ảnh tự nhập cho các loại hành động đã hỗ trợ. Tạo nội dung và chơi offline được. Không phụ thuộc dịch vụ AI.

Hiện Map Studio đặt được mẫu NPC có sẵn và di chuyển rương có UID đã hỗ trợ. Thêm UID tùy ý chưa tạo được nhiệm vụ. [CSV mẫu](BBTK-Mau-Quest-NPC.csv) là tài liệu thiết kế, chưa có chức năng import. Chỉ sửa Working-World, giữ nguyên bản gốc và bản đối chiếu. Menu hiện tại trong tools/map-studio.py có 4 kiểm tra môi trường, 1 mở editor, 2 build Local, 3 thử online. Save không tự public.

## Lộ trình đề xuất

1. **38.1 NPC Editor** — mở rộng Map Studio hiện có. Chọn sprite từ thư viện, chỉnh màu, nhân bản với ID mới, đặt X/Y/Z, giờ hoạt động, tên tiếng Anh, vai trò shop, quest và trò chuyện cùng lúc. Nhập PNG bình thường, vui, buồn khớp sprite trên map. Thiếu ảnh thì dùng sprite gốc. Giữ chân dung phải, lựa chọn trái và nút tay cầm trong game.
2. **38.2 Dialogue Editor** — lời thoại tiếng Việt theo trạng thái, biểu cảm, biến đếm, lựa chọn rẽ nhánh, mở shop, đấu hoặc kết thúc. Có xem thử và kiểm tra nhánh cụt.
3. **38.3 Quest và Reward Editor** — nhận, đếm, kiểm tra, trả nhiệm vụ, nhận thưởng. Ưu tiên thu thập và giao đồ trước. Sau đó bổ sung hạ đối thủ, bắt, khám phá, giao hàng, đấu Trainer, tiến hóa, Pokédex, chuỗi và nhiệm vụ ngày. Thưởng xu, EXP, vật phẩm, Pokémon, trang phục, mở khu vực hoặc chức năng.
4. **38.4 Shop và Trainer Editor** — cấu hình hàng, giá, điều kiện bán, đội hình, cấp và thưởng.
5. **38.5 Kiểm thử và xuất bản** — xem thay đổi, kiểm tra ID, liên kết, đường đi và về, mô phỏng trạng thái, sao lưu và khôi phục. Dùng lại pipeline có sẵn, phát hành chỉ khi được yêu cầu.

## Việc đầu tiên khi bắt đầu 38.1

- Tìm bộ Studio thực tế trên máy nhà qua studio-config.json. Kiểm tra repo, nhánh và bản đồ đang trỏ tới trước khi ghi. Không giả định đường dẫn ở máy cũ còn đúng. Đọc tools/map-studio.py, tools/map_sync, src/world.js, src/parallel-npc-ui.js, src/appearance-ui.js và src/npc-portrait-ui.js.
- Đề xuất lưu dữ liệu có phiên bản tách khỏi tệp sinh tự động. Dùng ID ổn định độc lập tên hiển thị, chỉ cho phép hành động có bộ xử lý đã kiểm thử. Giữ khóa cũ như Mark → Finn, Oak → Alex. Không chạy mã tùy ý từ biểu mẫu.
- Làm thử một NPC Iris trên bản đồ thử. Đặt, lưu, đóng mở editor, sửa tên/màu, kiểm tra ID không đổi, nhìn thấy đúng trên map và tương tác được bằng chuột, cảm ứng, tay cầm. Không làm mất NPC cũ hay thay đổi save. Chưa cần phát hành.
- Khi tới phần quest, đối chiếu src/campaign.js, src/story.js, src/journey-ui.js và src/map-actions.js. Dùng nhiệm vụ mẫu Lá thuốc ven rừng trong CSV. Nhận quest, mang 3 Lá cây đổi 100 xu. Thử từ chối, lưu ở 2/3, tải lại, giao 3 khi có 4, bấm hai lần, thoát mở lại. Trừ đồ và trao thưởng một lần cùng với ghi trạng thái. Nếu không trao được thì giữ đồ và quyền nhận. Kiểm tra đường đi thực tế cả hai chiều.

## 38.1 · NPC Editor thử nghiệm cục bộ

Ở nhánh Build 38, chọn mục 5 trong menu Python Map Studio hoặc chạy `node tools/build.mjs --npc-studio` và mở `test-results/npc-studio/index.html` bằng Chrome. Bản này dùng map đóng gói của nhánh, không nạp Working-World đang chỉnh. Không dùng thư mục này để phát hành.

1. Vào game thử, bấm **NPC · 38.1** ở góc dưới trái. Chọn mẫu và đặt tên tiếng Anh. Những mẫu có lớp màu cho phép đổi tóc, áo, quần, giày.
2. Chọn **Gần người chơi**, chạm ô qua **Chọn ô trên map** hoặc nhập X/Y/Z. Hai mốc giờ bằng nhau mở cả ngày, 22 giờ đến 6 giờ mở qua đêm theo đồng hồ game.
3. Viết lời chào, chọn biểu cảm và nhập PNG tương ứng nếu muốn. Giới hạn mỗi tệp 300 KB, tối đa 2048 px mỗi chiều. Ảnh được thu vừa khung vuông 232 px. Để trống dùng sprite.
4. **Lưu NPC** rồi **Đến thử**. Bấm vào nhân vật để nói chuyện. Khi sửa giữ ID, khi nhân bản chọn ô mới và lưu để tạo ID khác.
5. **Xuất JSON** để sao lưu trước khi dọn dữ liệu trình duyệt, đổi máy hoặc đường dẫn. **Nhập bản sao** thay danh sách sau xác nhận. Dữ liệu schema 1 ở khóa riêng `bbtk-world-studio-npcs-v1`. Chỉ duyệt mẫu có sẵn, không nhập script.

Nhiệm vụ và Cửa hàng mới là cờ thiết kế. Chưa có nhánh hội thoại, phần thưởng, giao dịch hoặc ghi lên OTBM. Mốc tiếp theo là 38.2.

Kiểm tra sau build bằng `node tests/npc-studio-browser.cjs`. Có thể đặt BBTK_BROWSER tới Chrome. Chuột, touch và Gamepad API kiểm tra bằng trình duyệt headless. Chưa xác nhận phần cứng.

## 38.2 · Hội thoại phân nhánh

1. Mở mục 5 ở bản Studio của nhánh này. Nếu mở bằng đường dẫn khác, dùng **Xuất JSON** trong 38.1 rồi **Nhập bản sao** ở 38.2. Nhập sẽ thay danh sách sau xác nhận. Giữ tệp gốc. Tránh sửa dữ liệu mới bằng 38.1.
2. Chọn NPC → **Viết hội thoại và xem thử**. Đoạn đầu dùng lời chào cũ. Bấm **+ Đoạn**, đặt tên nội bộ, chọn biểu cảm và viết lời thoại. Các nút chèn dùng số xu, số Pokémon trong đội hoặc Pokéball của nhân vật thử.
3. Quay lại đoạn đầu. Thêm lựa chọn rồi chọn tên đoạn đích, kết thúc, cửa hàng khởi đầu hoặc màn chọn đối thủ đấu tập. Bật quyền cửa hàng nếu dùng. Chưa thiết lập hàng bán và đội hình riêng.
4. Đoạn có điều kiện sẽ tự mở khi chạm ngưỡng. Dùng ↑ ↓ để xếp ưu tiên, đặt ngưỡng cao trước nếu cùng loại. Chưa có trạng thái nhiệm vụ của 38.3.
5. Bấm **Từ đầu** hoặc **Từ đoạn này** để thử. Xem thử chỉ mô phỏng các hành động. Sửa lỗi trùng tên, thiếu đích, đoạn không thể tới hoặc vòng lặp không có lối ra. Tối đa 40 đoạn và 6 lựa chọn mỗi đoạn.
6. Bấm **Áp dụng vào bản nháp** rồi **Lưu NPC**. Vào map thử để nói chuyện. Chỉ bản NPC Studio có công cụ này, không kèm trong game phát hành.

Kiểm tra bằng cùng lệnh 38.1. Bộ kiểm tra bổ sung các nhánh, điều kiện, lưu và mở lại, thứ tự, giao diện dọc và ngang, mở shop và chọn đối thủ. Không kiểm chứng mua hàng hoặc hoàn thành trận đấu trong bài này.
