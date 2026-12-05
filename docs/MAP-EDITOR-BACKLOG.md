# Danh sách để chủ dự án chỉnh map

Cập nhật2026-12-05. Chủ dự án sẽ tự vào map editor xử lý phần bản đồ thiếu. Codex ghi bằng chứng và điểm cần nối lại; **không tự xây làng, đặt NPC/rương hoặc chỉnh client/server gốc**.

## Cinnabar — chủ dự án báo đang thiếu

**Trạng thái:** đã ghi nhận theo quan sát của chủ dự án; chưa chốt tọa độ khu làng cần thêm/sửa. Dữ liệu town/teleport hiện tại không có tên hoặc alias `Cinnabar`. Điều này chưa chứng minh không có địa hình tương ứng: các town gốc còn dùng tên `City1`–`City4`.

Sau khi chủ map chọn vùng đảo Cinnabar theo sơ đồ Kanto đã cung cấp, cần kiểm:

- Khu làng, bờ biển, ô nước và luật block; lối đến bằng Surf/Fly và ô hạ cánh hợp lệ. Không cho đi bộ xuống biển.
- Town node và temple hồi phục ở đúng tầng, một ô tiếp cận hợp lệ. Giữ nguyên các town-ID cũ; nếu là town mới thì chọn ID chưa dùng.
- Nơi hồi phục và cửa hàng: vị trí Nurse Joy/Mark, lối vào, cầu thang và các ô đứng tương tác. Nếu có Heather thì bố trí riêng tầng trên như thiết kế đã chốt.
- Gym tại Cinnabar: cần vị trí, NPC và đội hình/phần thưởng được chốt riêng. Hiện local chưa có đội Blaine được xác minh; không coi tên làng hoặc một sprite NPC là đủ dữ liệu một Gym.
- Tên Cinnabar trên map, dấu shop/heal, đường dẫn tới dịch vụ, điểm Teleport và save-home sau hồi phục.

**Chưa tự gán tọa độ hay đổi tên một đảo khác thành Cinnabar.** Chủ map có thể bổ sung địa hình trước; tên town/temple/NPC và script liên kết cần xuất lại cùng lượt để Web nhận đúng.

## Các điểm khác cần ghi lại

| Hạng mục | Tình trạng và việc cần chủ map/source quyết định |
| --- | --- |
| Tên các thành phố | OTBM có các tên chung; cần chủ map xác nhận town-ID nào ứng với Pallet/Pewter/Cerulean… Không suy tên chỉ từ vị trí tương đối. |
| Bốn Gym bổ sung | Local chỉ xác minh Brock/Koga/Lt.Surge/Erika. Các Gym còn lại cần vị trí, NPC, đội hình và phần thưởng; dữ liệu tham khảo mới phải được tách khỏi source gốc. |
| League/Champion | Chưa có toàn tuyến đấu League/Champion hoàn chỉnh. NPC Champion đổi Booster hiện có không phải bằng chứng của một trận Champion. Cần khu đấu, lối vào/ra và các điều kiện được chốt. |
| Khu clan và các trainer rank | Chưa tìm được placement/script nhiệm vụ chín clan rank1–5 trong local. Lộ trình offline đang nối qua bảng Nhân vật, không tự đặt Grandmaster/Trainer vào map. Nếu chủ map tạo khu clan thì ghi tên, tọa độ và chức năng từng NPC để nối sau. |
| UID1000 / `000.lua` | Chưa tìm được placement; script thưởng còn thiếu dữ liệu Pokémon đầy đủ. Không tự gắn vào rương hoặc biến thành phần thưởng Hitmonlee/Hitmonchan của tháp võ sĩ. Athena hiện có thưởng Tyrogue theo source riêng. |
| Lối về PvP | Lua death-handler PvP dùng tọa độ1,1,1, chưa phải lối về đã xác minh. Cần xác định ô/lobby an toàn trước khi dùng cho PvP mới; không dẫn người chơi vào ô này mặc định. |

Các mục sau **không phải yêu cầu tự thêm vào map**:

- Venom55003 đã được chủ dự án xác nhận ở rương hiện có1273,964,9/SID1748, đã có binding Web. Không tạo thêm rương Venom hoặc quyền nhận thưởng thứ hai.
- Clefable không có spawn tự nhiên trong pack hiện tại; vẫn có đường tiến hóa Clefairy. Lộ trình clan Gardestrike đang dùng đường này để tránh yêu cầu bắt một loài không được đặt trên map. Chỉ thêm spawn nếu chủ map chủ động muốn thay đổi thiết kế.
- Không đưa toàn bộ XML quái chưa đăng ký thành spawn. Kanto vẫn là phạm vi hiện tại; XML tồn tại không tự chứng minh vị trí hoặc độ cân bằng.

## Town/temple hiện có để đối chiếu trong editor

| ID | Tên source | X,Y,Z |
| --- | --- | --- |
| 1 | First Town |1006,1014,7|
| 2 | Thap Xinh Dep |1008,944,4|
| 3 | City 1 |1081,925,3|
| 4 | City 2 |1191,811,7|
| 5 | City 3 |978,800,7|
| 6 | Thi tran linh hon |1135,718,7|
| 7 | City 4 |1211,656,5|
| 8 | Mt.Moon |1332,876,7|
| 9 | Thanh pho do nat |1351,745,7|

Nguồn: [town/temple/teleport đã xuất](../assets/map-places-036/places.json), [manifest OTBM](../assets/map-places-036/manifest.json), [giới hạn tên map](INFO-MAP-036.md), [quest và Venom đã xác nhận](OWNER-QUEST-RESTORATION-036.md).

## Dữ liệu đồ rơi cần đối chiếu ngoài map editor

Hai ID đang được Lua gốc `creaturescripts/scripts/addoption.lua` thả nhưng không có tên/định nghĩa tương ứng trong `items.xml`; `itemsExport.xml` có node tên trống:

| Item-ID | Nơi source đang thả | Cần xử lý |
| --- | --- | --- |
|12911|Squirtle/Wartortle/Blastoise, dòng43/48/54|Xác nhận vật phẩm dự định và tên thật. Không tự đổi thành12991 chỉ vì nghi là mai rùa.|
|13143|Arbok/Zubat/Golbat, dòng111/194/199|Đối chiếu icon/ý đồ loot và bổ sung định nghĩa đúng nếu cần.|

![Icon đang có của hai item chưa có tên, phóng to để đối chiếu](previews/source-unnamed-loot-036.png)

Web đang giữ ID/count cũ với nhãn `Vật phẩm <ID>`; không xóa đồ trong túi/kho hoặc âm thầm thay thành món khác. Các phí clan mới không yêu cầu hai ID này. Đây là dữ liệu Lua/XML, không thể sửa đủ chỉ bằng đặt tile trong OTBM.

Đã so SHA256 read-only: `Client/bbtk.dat` và `Client/tibia.dat` đều khớp DAT đang dùng từ OTClient (`0126481a…71e4e`); hai SPR tương ứng cũng khớp (`302b69d0…2064`). Chưa tìm được bộ sprite khác trong `2.5 tile`. Không có căn cứ cho rằng đổi sang bản Client này sẽ tự sửa hai icon/tên trên.

## Khi nhận bản map đã chỉnh

Giữ nguyên tọa độ của các khu cũ, UID/AID, town-ID1–9 và temple cũ để bảo toàn save/home/quest. Không dời toàn bộ bản đồ chỉ để thêm đảo. Chỉnh trên bản sao có backup, không dùng bản client online đang chạy làm nơi thử nghiệm.

Codex sẽ nhập asset/map ở nhánh riêng, ghi checksum/manifest trước và sau, xuất lại world/towns/spawn/NPC/action registrations. Khi OTBM đổi hash phải rà lại binding Venom theo map mới; vẫn giữ storage55003 đã nhận trong save cũ, không reset quyền thưởng. Kiểm đường đi thật, cầu thang/tầng, Surf/Fly/hạ cánh, hồi phục/Teleport, shop/Heather, rương và nạp lại save1 trước khi đưa lên Web. Phần thiếu do source hay placement được cập nhật vào bảng này; không đánh dấu hoàn tất chỉ vì đã có nhãn trên minimap.
