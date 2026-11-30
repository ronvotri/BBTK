# Giai đoạn chuyển phần còn lại của game gốc

Checkpoint v0.0.12. Nguồn chỉ đọc: `D:/3rd bbtk lvl`. Chưa có đầy đủ gameplay/cốt truyện của game gốc trong web.

| Phần | Đã có trong web | Khoảng thiếu / bước tiếp |
| --- | --- | --- |
| Thế giới | Toàn bộ 1.153.893 ô OTBM, 16 tầng, 3.529 art, 3.097 spawn, 83 vị trí NPC và Eltie bổ sung | Các action đặc biệt, chốt nhiệm vụ và cửa phải kiểm tra từng nhánh; đủ map không có nghĩa đủ gameplay |
| Pokémon | 151 loài, Idle/Walk/Attack/Shoot/Hurt, Ditto, KO-first catch | Nguồn có 564 XML monster; chưa chuyển hết biến thể, hệ số chiến đấu, hành vi và trang phục/trạng thái gốc |
| Kỹ năng | Tối đa 6 active + 4 passive, cooldown theo Pokémon/save | Runtime chiến đấu mới, chưa đạt cân bằng/parity với toàn bộ skill Lua |
| Other | Cut, Rock Smash theo HM từng loài; 1.332 đối tượng không gắn cờ nhiệm vụ; hiệu ứng 119/154, biến thành 6216/2257 rồi hồi 15 giây; đến điểm trống và lure | Surf/Fly/Ride/Dig/Headbutt chưa port. Không tự bỏ qua đối tượng có aid/uid |
| Cầu thang/PC | Các floor-change đã import; cầu thang on-use 1386 ở nhà và PC trên lầu nhà/Oak | Các thang đặc biệt khác cần bám action Lua/aid, không suy diễn teleport |
| NPC | Lua cục bộ, Eltie/Shiko/Brock đã thử nhánh; 26/28 lời chào chạy trong audit cũ | 31 file Lua NPC trong thư mục nguồn, 30 được map importer tham chiếu; lời chào không chứng minh mọi nhánh chạy. heal/direction dùng adapter/không phải hội thoại |
| Items/kinh tế | Túi riêng, 6 ô nhanh, 4 ball, 5 potion, Mark mua/bán, loot journal, PC trữ Pokémon | Những item không có tác dụng đã triển khai chưa được quảng cáo là dùng được; cần chuyển medicine/revive/boost/form từng nhóm |
| Cốt truyện | 4 quest chain/7 mission metadata; một số nhánh đã có kiểm tra | Elite Four/Athena thiếu liên kết NPC trong nguồn cũ; cần phục dựng có chủ đích, không đánh dấu hoàn thành sẵn |

Thứ tự triển khai tiếp:

1. Action bản đồ: nhóm di chuyển Surf/Fly/Ride/Dig và điều kiện HM; test tuyến đi/về, save đang ở trạng thái đặc biệt, map gate và đồ vật aid/uid.
2. Dịch vụ/tiến hóa: medicine, revive, evolution/boost, dạng Pokémon, mỗi nhóm có save migration và chống nhân đôi item.
3. Đối chiếu monster/skill theo vùng: biến thể, hiệu ứng trạng thái và AI; giữ ngân sách 6 active/10 tổng do chủ dự án chọn, lập bảng khác biệt với bản gốc.
4. Chạy từng quest chain từ đầu đến cuối bằng save riêng, kiểm tra NPC thiếu, map gate, reward một lần, rồi mới mở vùng/cốt truyện tương ứng.

Kiểm kê có SHA-256 từng file tại `docs/generated/source-port.json`. Tái tạo: `python tools/audit-source-port.py "D:/3rd bbtk lvl"`. Đây là danh sách đầu vào và khoảng thiếu, không phải chứng nhận đã chuyển toàn bộ code.
