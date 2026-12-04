# Rà source nhiệm vụ — 2026-12-04

Nguồn D:/3rd bbtk lvl được đọc, không chỉnh sửa. `tools/audit-quest-source.py` đối chiếu415 file đã lưu tư liệu (Lua/XML, map và asset đã cho phép): không file khác hash hoặc bị mất. Kiểm kê metadata1146 Lua/XML trong data/mods; không đọc database, account/config hoặc save server. Kết quả: `generated/quest-source-recheck-036.json`.

`quests.xml` có4 nhóm/7 mission: Lance50004, Bruno50007, Agatha50008, Lorelei/Jimmy50013, Eltie50005, Shiko50010, Athena50012. Cả7 storage có chương tương ứng trong runtime. Oak là hướng dẫn offline bổ sung, tạo thành8 mục UI; không phải8 quest gốc. XML Eltie ghi endvalue2 nhưng Lua NPC thật viết đến5: web theo Lua, không cắt nhiệm vụ ở bước2.

Bill/Time Maker/Helix/Champion/Casino/Safari là nhánh riêng ngoài XML nhiệm vụ.31 script NPC và53 script/210 action/movement bindings có trạng thái rõ trong ledger; sự hiện diện/mapping không chứng nhận mọi nhánh engine.

Chạy lại11 bộ browser liên quan: story, quest guide, quest return, map chests, NPC transactions/rewards, mastery/locks, source ownership, local routes/commerce, ship và Venom. Tất cả PASS trước lượt chỉnh hiển thị mới; full suite của checkpoint mới kiểm lại sau. Tuyến tàu đi2414 bước thật qua thang gốc, về nhận Dive/EXP; Venom111 bước từ vùng Poison. Các tuyến dùng fixture điểm bắt đầu/cấp100/vật phẩm và đồng hồ tăng tốc; không phải chứng nhận người chơi mới hoặc điện thoại thật.

## Những chỗ vẫn thiếu bằng chứng gốc

- Source không có NPC XML cho12 tên Lance, Bruno, Agatha, Lorelei, Captain Jimmy, Athena và6 võ sĩ của tháp. Web dùng liên kết/đội hình offline đã ghi rõ; tên/stage trong quests.xml không chứng minh đội hình hay địa lý nguyên bản.
- Original OTBM có5 vị trí rương quest đăng ký. Venom là binding web được chủ dự án xác nhận tại1273,964,9. UID1000 vẫn không có placement và thiếu thuộc tính phần thưởng Pokémon; không tự đổi thành Hitmonlee/Hitmonchan.
-24 điều kiện mở trang phục nguyên bản chưa tìm được writer.132 có luật all-current-Gym do chủ dự án duyệt;23 bộ khác vẫn chưa được cấp.
- Nguồn hiện có4 cặp huy hiệu/state được đăng ký. Đây là kết luận của bản source này, không phủ định ký ức server đầy đủ của chủ dự án. Không tự thêm bốn huy hiệu hoặc Champion còn thiếu định nghĩa.
- Đội hình/helper Helix gốc, phần source engine và các nhánh thiếu dữ liệu vẫn chưa chứng nhận nguyên bản.

Sửa ghi chú cũ còn ghi250ms hoặc coi132 chưa có adapter. Không thêm nhiệm vụ, phần thưởng, placement hoặc quyền trang phục khi chưa có chứng cứ.
