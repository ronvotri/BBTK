# v010 — tối đa 6 active + 4 passive, tổng 10

Mỗi profile có tối đa6 chiêu kích hoạt và4 bị động, tối đa10. Không bịa thêm cho loài ít chiêu. Pikachu: Thunder Shock, Quick Attack, Thunder Wave, Iron Tail, Thunder, Thunder Bolt (cấp18). Chỉ đủ cấp mới dùng được. Các loài khác ưu tiên chiêu sớm, control/support và finisher.

Bị động chọn tối đa4 từ phần còn lại, ưu tiên cân đối support/control/damage rồi cấp thấp; charge +3% sức mạnh, ward giảm5% damage, pressure làm chậm ngắn/hồi nội bộ8s. Trần cũ12%/15% vẫn giữ. Extra learnset ở reserve để đối chiếu, không cộng bất kỳ chỉ số hay skill ẩn nào.

Active support hồi20% HP hoặc giảm20% damage8s; control damage thấp và chậm. Đây là luật prototype cần cân bằng thêm theo loài/hệ. Chưa phải bản sao tất cả hiệu ứng Lua gốc.

Đổi Pokémon khóa1s, cooldown riêng theo thành viên/dạng biến hình và giữ qua save; thêm ô6 không xóa CD cũ vì bank theo original move index. Ditto có Transform rồi nhận profile của dạng, không cộng cả hai passive. NPC hồi phục chủ động reset CD.

Test151 profile phân hoạch active/passive/reserve không trùng, tổng active+passive≤10, cast slot6, chặn slot7, buff trần/support/cooldown swap/save. Chưa có kết luận DPS/TTK cân bằng toàn game; tham chiếu gốc ở docs/generated/original-skill-sample.json.
