# v006 — 5 active và passive

Runtime đã thay: tối đa năm active, không bịa đủ năm cho loài ít chiêu. Pikachu: Thunder Shock, Quick Attack, Thunder Wave, Iron Tail, Thunder; vẫn cần đủ cấp để mở chiêu. Các loài khác ưu tiên chiêu sớm + control/support + finisher; cần duyệt và điều chỉnh từng profile.

Mọi chiêu dư chuyển thành một đặc tính: charge +3% sức mạnh (tổng tối đa 12%), ward giảm 5% damage (tổng 15%), hoặc pressure làm chậm ngắn có cooldown nội bộ 8s. Chỉ chiêu dư đã học và Pokémon đang ra sân có tác dụng. Không tự phóng hàng loạt chiêu phụ.

Active support hồi 20% HP hoặc giảm 20% damage 8s, thay cho việc tính mọi chiêu như damage. Control có damage nhỏ và làm chậm. Đây là các tác dụng đã thiết kế lại cho prototype, không chép nguyên từng hiệu ứng Lua gốc; nhiều chiêu đang dùng chung mẫu và cần cân bằng theo loài/hệ.

Đổi Pokémon khóa 1s và không xóa CD. Cooldown được lưu riêng theo Pokémon và dạng biến hình, xuất/nạp save giữ thời gian còn lại. Ditto có Transform trước khi đổi dạng, không cộng cả hai bộ passive. Hồi phục ở NPC chủ động reset CD.

Kiểm tra đủ 151 profile, tổng active/passive giữ đầy đủ learnset, trần buff, support không gây damage và chống reset CD qua đổi/save. Chưa có nghiên cứu DPS/TTK 10/30/60s hoặc kết luận cân bằng toàn game. Mẫu power Pikachu gốc vẫn được giữ ở docs/generated/original-skill-sample.json.
