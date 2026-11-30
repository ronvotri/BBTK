# Lộ trình

## Giai đoạn nền hiện tại — prototype

Giữ một bản build chạy được trên GitHub để tiếp tục cộng tác. Cấu trúc source đã tách core/render/touch/UI/data; build một HTML offline, không dựng server game.

## UI kế tiếp

- Cảnh chơi chiếm chính màn hình. Chỉ giữ HP, Pokémon đang dùng, mục tiêu/ngữ cảnh và 5 ô active.
- Menu mở đội hình, Pokédex, nhật ký, tùy chọn và quản lý lưu; không để sidebar chứa mọi bảng thường trực.
- Nhiệm vụ chỉ hiện một dòng theo dõi, bấm mới mở đầy đủ.
- Thanh kỹ năng có tên/level/cooldown rõ; bị động nằm trong bảng Pokémon, không chiếm phím chiến đấu.
- Kiểm tra cả dọc/ngang, hai ngón tay và máy thật sau khi có link web.

## Combat kế tiếp

Giải quyết ngữ nghĩa chiêu trước: hiện prototype cho mọi chiêu cùng một công thức sát thương, kể cả chiêu vốn là hỗ trợ. Không chỉ giấu nút dư rồi gọi chúng là passive. Cần slot vai trò, hiệu ứng hỗ trợ thật, giới hạn cộng dồn, cooldown nội bộ và dữ liệu để điều chỉnh.

## Nội dung

Chuyển từng nhóm NPC/quest, đổi tầng, tiến hóa và hệ vật phẩm. Mỗi đợt phải có một vòng chơi kiểm tra được, migration save và bàn giao rõ phần đã/chưa chuyển.
