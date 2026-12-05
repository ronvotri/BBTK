# Lộ trình clan Kanto — nội dung offline tham khảo

**Đây là adapter quest mới, không phải các Lua clan rank gốc đã tìm lại.** Kiểm kê1146 Lua/XML không tìm được writer nhiệm vụ tương ứng18 trang phục clan111–128. Chủ dự án cho phép tham khảo PokeXGames khi dữ liệu local thiếu. Không thay đổi damage/defense, bộ skill, vocation của Bill, mật độ quái hay sprite thế giới để giả lập bonus clan chưa xác minh.

## Cách chơi

Mở **Nhân vật → Clan nguyên tố**. Pokémon đồng hành cấp80 trở lên có thể gia nhập một trong chín clan, với bước xác nhận rõ ràng. Mỗi nhân vật chọn một clan; chỉ xem preview clan khác không đổi lựa chọn hoặc cấp đồ.

Gia nhập mở bộ rank1 tương ứng. Bốn lần thăng hạng tiếp theo đều đi lần lượt:

1. Nhận nhiệm vụ khi đủ cấp đồng hành. Nộp đủ các vật phẩm thật; kiểm tra cả nhóm trước khi trừ, lỗi giữa chừng hoàn trả đúng trạng thái trước lượt nộp.
2. Bắt mới loài yêu cầu bằng luật KO-first và bóng thủ công hiện có. Pokémon có sẵn trước bước này không thay thế lần bắt mới. Đội đầy gửi về PC bình thường; không mất Pokémon, không gắn quyền sở hữu giả.
3. Dùng loài yêu cầu hạ đủ hai nhóm hệ, ở cấp quái tối thiểu được hiển thị. Có thể dùng một cá thể khác cùng loài, như quy tắc PXG hiện hành. Một KO chỉ tăng một mục; quái dưới cấp, loài đồng hành sai, Gym/campaign/arena/practice và chi phí tự mất HP không tính. Hit lặp không cộng lại. Credit xét loài đồng hành thật đang active ở thời điểm KO, không nhận hình tạm của Ditto hoặc Control Mind. Attribution DOT qua lần đổi đồng hành vẫn theo engine offline hiện có, chưa phải xác minh từng caster native.
4. Vượt hai đội thử thách khác nhau trong20 phút thời gian chơi mỗi trận. Chỉ nút thử thách từ bảng clan cấp quyền ghi tiến độ; đấu tập thông thường không có quyền này.
5. Nhận thăng hạng một lần. Sau rank5 mở bộ bậc thầy cùng clan, không tự thay trang phục đang mặc.

Danh sách Nhiệm vụ có thêm mục clan sau khi gia nhập, có thể ghim và mở lại bảng clan từ đó. Save1 giữ clan, rank, vật phẩm đã nộp, lần bắt mới, số hạ và các đội đã vượt. Hoàn tất rank5 trở lại theo dõi tự động như quest cũ. Không suy ra membership hoặc cấp thêm style chỉ từ một outfit cũ/GM đã sở hữu.

## Dữ liệu tham khảo và phần đã chuyển đổi

- [Wiki clan chính thức](https://wiki.pokexgames.com/index.php/Cl%C3%A3s): cấp gia nhập, năm rank và trang phục.
- [Danh sách nhiệm vụ Kanto cộng đồng](https://pokexgames.wikidot.com/tasks): phần lớn chuỗi bắt Pokémon và quy mô thu thập. Đây không phải bằng chứng quest BBTK native.
- [Wingeon Tasks chính thức](https://wiki.pokexgames.com/index.php/Wingeon_Tasks): bốn giai đoạn, săn theo hệ/cấp, có thể dùng cá thể cùng loài đã nâng cấp, hai thử thách khác nhau và giới hạn20 phút.

Các khác biệt được khai báo trong [metadata](../assets/clan-quests-036.json):

- Dùng cấp Pokémon đồng hành theo adapter offline hiện hành. Các mốc tham khảo vượt cap100 được giới hạn100, không nâng cap hoặc sửa save của người chơi.
- Phí là vật phẩm BBTK đang có ảnh, loot và placement quái thả đồ. Không tạo tiền tệ/loot giả hoặc yêu cầu nguyên liệu chưa tồn tại. Đây là phí chuyển đổi Kanto, không phải khẳng định đã tìm đủ phí BBTK cũ.
- Hai quota săn theo hệ thay danh sách loài lịch sử. Độ khó là quota/cấp/thu thập và lần bắt mới; không tăng sát thương để làm khó.
- Chưa có Danger Room native hoặc tọa độ clan được xác minh. Thay bằng hai đội Gym gốc khác nhau, tăng cấp trong **bản sao trận thử thách**; đội hình/cấp Gym thật và đấu tập thường giữ nguyên. Không tự đặt NPC/portal/địa hình.
- Trang lịch sử thiếu nhánh Wingeon cuối: Dragonite là lựa chọn Kanto mới được ghi rõ. Gardestrike không yêu cầu bắt Clefable không có spawn: bắt Clefairy, dùng đường tiến hóa Clefable có sẵn rồi đi săn. Không tạo spawn Clefable.
- Phần thưởng hiện là rank và hai style gốc. Không nhập bonus ATK/DEF, hồi phục, miễn trạng thái hoặc giới hạn đội của PXG rồi gọi đó là BBTK nguyên bản.

Đây là lớp quest riêng;17 chuyên môn nguyên tố/Pro Box của Bill vẫn giữ nguyên. Điều kiện source của các trang phục khác không được thay đổi. Hai preview clan dùng frame/màu gốc; chỉ fit phần pixel không trong suốt vào ô UI, không thay kích thước hay animation trong thế giới.

## Thử thách và save thật

Trận thử thách dùng cơ chế World cách ly của [đấu tập](COLISEUM-036.md). Autosave/export/character registry trong sandbox vẫn trả checkpoint thật, không EXP/tiền/đồ/huy hiệu sandbox. Khi quay về thành công, chỉ callback đúng World thật, quest hiện tại, token phiên, đội đối thủ và kết quả thắng mới ghi một lần vào sổ clan. Thua, rời, hết giờ hoặc đấu tập thường không ghi. Hai chiến thắng khác nhau được lưu riêng, không cần chơi lại đội đầu sau reload. Trận dở không được coi là đã thắng khi nạp save.

## Phạm vi kiểm thử

[Logic](../tests/clans.cjs) kiểm nguồn vật phẩm, nơi bắt và quái đủ hệ/cấp cho36 bước nâng rank trên chín lộ trình; hoàn thành cả36 lần thăng hạng với fixture vật tư và quota gần xong. Kiểm nộp thiếu/lỗi giữa lượt, bắt sai loài, nhóm5→6 với bản sao PC cũ, bắt đúng vào PC, loài/cấp/loại encounter sai, hit lặp, hai trial thật trong sandbox, timeout, replay kết quả, save/reload,18 style được nhận qua các nhân vật thử độc lập và không tự equip/đổi vocation.

[Browser](../tests/clans-browser.cjs) kiểm preview nguyên bản, xác nhận gia nhập, phí thật, API bắt có KO và trừ đúng bóng, quota gần hoàn tất/KO lặp, hai trial có fixture hạ đối thủ, rank2, save1 và **bấm ghim/mở clan thật từ danh sách Nhiệm vụ**. Kiểm390×844/844×390/568×320 và ảnh preview. Không khẳng định đã chơi tự nhiên toàn bộ hàng nghìn lượt farm, đi toàn tuyến của36 bước hoặc test điện thoại thật.

Chạy `npm test` và toàn bộ browser/CI đúng runtime trước khi công bố. Công việc map thiếu do chủ dự án sẽ bổ sung sau được ghi ở [MAP-EDITOR-BACKLOG.md](MAP-EDITOR-BACKLOG.md), gồm Cinnabar; không gán một đảo hiện có thành Cinnabar để làm đủ nhãn.

## Checkpoint đã phát hành để test

Runtime79b310296a7c986a6131cd6eed88bf638a81d728: npm test và71 bộ browser local PASS; [CI12 PASS đúng commit](https://github.com/ronvotri/BBTK/actions/runs/47501859668). [Link thử hiện có](https://bbtk-web.pages.dev/) đã cập nhật deployment54cbca98;23 public hash khớp build. Luồng clan trên host thật, hồi quy preview/RAF3 phút và nâng cấp cache/save1 cũ rồi chạy offline đều PASS. [Bằng chứng tổng hợp](generated/clans-validation-036.json). Chưa merge main/tăng version/tag; giới hạn fixture và điện thoại thật vẫn giữ như trên.
