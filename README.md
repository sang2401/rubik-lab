# RUBIK LAB V2.2 — Camera linh hoạt, Outdoor và học giải Rubik 3×3

Phiên bản nâng cấp từ RUBIK LAB gốc, chạy hoàn toàn trên trình duyệt. Giữ phần quét 6 mặt, lấy mẫu nhiều khung hình, cân bằng trắng, hiệu chỉnh phơi sáng, phân bổ Hungarian và kiểm tra cấu trúc vật lý.

## Camera trên điện thoại và laptop (V2.2)

- Mặc định Tự động ưu tiên camera sau. Chọn Camera trước/sau, bấm **Đổi cam**, hoặc chọn webcam cụ thể trong danh sách. Danh sách tên đầy đủ thường chỉ hiện sau khi cấp quyền. Nếu đổi không được, ứng dụng thử mở lại camera cũ.
- Xoay điện thoại ngang/dọc để đổi bố cục; lưới lấy mẫu theo kích thước video thực. Nút **Xoay ảnh** xoay 90° mỗi lần (không lật gương); hình ảnh, ô lấy mẫu và chạm cân bằng trắng sử dụng cùng hệ tọa độ. Căn lại hướng Rubik sau khi xoay.
- Bật/tắt đèn pin nếu camera đang chọn cung cấp điều khiển torch. Nếu trình duyệt không báo trạng thái thực, ứng dụng chỉ báo đã gửi yêu cầu. Đợi ảnh ổn định sau khi đổi đèn hoặc hướng.
- Xác nhận hoặc chụp lại mặt trước khi chuyển camera. Các mặt đã xác nhận, màu đã chỉnh và tiến trình được giữ; mẫu đang quét được xóa khi chuyển nguồn. Đổi camera/đèn có thể làm lệch hiệu chuẩn màu giữa các mặt: ưu tiên cùng một camera và ánh sáng, kiểm tra lại các ô nghi ngờ.
- Hỗ trợ API phụ thuộc trình duyệt và thiết bị. Không yêu cầu camera hoặc đèn tự bật khi mở trang. Chưa có HDR hay tích lũy ô quét thiếu.

## Chế độ Outdoor (V2.1)

1. Chọn **Ngoài trời** trong phần Quét camera, rồi bấm Bật camera. Trong nhà vẫn dùng cấu hình cũ (12 khung hình).
2. Căn đúng 9 ô vào khung, giữ yên Rubik và ưu tiên ánh sáng tản đều, ví dụ dưới mái che. Outdoor lấy 9 vùng mẫu trên mỗi sticker và 16 khung hình cho mỗi lần chụp. Kiểm tra từng ô trên ảnh thô trước khi lọc.
3. Viền đỏ và dấu `!`: có ô cháy sáng, quá tối hoặc mẫu không đồng nhất nghiêm trọng; không được chụp cho đến khi đổi góc/ánh sáng hoặc căn lại. Viền vàng và dấu `?`: cần đối chiếu màu thật; số ô dự đoán ổn không phải tỷ lệ chính xác đã được đo.
4. Tùy chọn **Tự chụp khi ổn định** (tắt mặc định): chỉ kích hoạt ở mặt chưa quét, sau khi ảnh ổn định, tâm dự đoán khớp mặt yêu cầu và không có ô bị chặn. Vẫn kiểm tra và bấm Xác nhận trước khi lưu mặt/chuyển mặt. Có thể tắt tự chụp bất cứ lúc nào hoặc chụp lại thủ công.
5. Khi ánh sáng thay đổi hoặc Rubik di chuyển trong lúc lấy mẫu, ứng dụng hủy lần chụp. Nếu trình duyệt và camera hỗ trợ, Outdoor điều chỉnh phơi sáng thực, không tự khóa sáng cố định; nếu không hỗ trợ, vẫn kiểm tra chói/tối nhưng không thể phục hồi màu đã cháy. Không tăng/giảm phơi sáng theo hai yêu cầu trái ngược (cùng có ô cháy và ô tối). Với một điểm chói cục bộ, ưu tiên đổi góc trước khi chỉnh phơi sáng.
6. Nhận diện màu ngoài trời dùng RGB tương đối, giảm trọng số độ sáng Lab, không dùng mức bù sáng của ảnh xem trước để phân loại. Cân bằng trắng tự tham chiếu tâm trắng đã quét khi mẫu đủ tin cậy; người dùng cũng có thể chạm một ô trắng thật không lóa để cân bằng trắng có giới hạn. Không giả định những mặt quét trong điều kiện ánh sáng khác nhau là tương đương: quét lại nếu ánh sáng thay đổi rõ.
7. Kiểm tra ô viền vàng/cam sau hiệu chỉnh 6 tâm. Hợp lệ về cấu trúc không đảm bảo đúng màu khối thật.

Cấu hình môi trường và tùy chọn tự chụp được lưu cục bộ trên thiết bị. Không có AI nhận diện biên tự động; khung vẫn phải căn thủ công. Không sử dụng mô hình đánh giá độ tin cậy đã được hiệu chuẩn trên camera thực.

## Điểm mới của V2 (được giữ lại)

- Mô phỏng 3D theo đúng trạng thái 54 ô, kéo để đổi góc nhìn, zoom, tua bước, lùi/tiến, tự phát và chỉnh tốc độ.
- Giải nhanh bằng Kociemba (`cubejs@1.3.2` trong Web Worker). Đối chiếu lời giải với mô hình hình học trước khi hiển thị.
- Học giải bằng thuật toán chia 7 giai đoạn thực sự: dấu cộng tầng đầu, góc tầng đầu, tầng giữa, dấu cộng cuối, định hướng góc cuối, đặt góc, đặt cạnh. Mặc định tầng đầu là trắng (U), tầng cuối là vàng (D). Công thức hiển thị theo hệ trục ban đầu, không đổi khi kéo góc nhìn. Có thể dài hơn Kociemba. Chế độ này không cần tải thư viện bên ngoài.
- Đồng bộ sơ đồ và chuỗi 54 ký tự; loại bỏ kết quả cũ khi màu thay đổi. Nhập chuỗi thủ công sẽ sử dụng chuỗi đó, lần chỉnh sơ đồ tiếp theo sẽ quay lại dữ liệu sơ đồ. Cho phép tạm thời thừa màu để đổi hai ô nhận sai; bắt buộc mỗi màu đúng 9 ô khi giải.
- Kiểm tra hướng mặt khi cấu trúc sai: thử các phép xoay 0/90/180/270° trên từng mặt và đề xuất trạng thái có thể hợp lệ. Không tự áp dụng; có thể có nhiều ứng viên, cần so sánh với khối thật.
- RESET xóa tiến trình; nút thử Rubik ngẫu nhiên; cảnh báo tâm nghi ngờ rõ ràng.

## Triển khai GitHub Pages

1. Giải nén gói ZIP. Mở repository của bạn và tải **tất cả các tệp trong thư mục gói** vào thư mục gốc nhánh `main` (giữ tên file). Không chỉ tải `index.html`: V2.2 cần `outdoor.js` cùng các tệp JS/CSS của V2. Thư mục `tests/` và tài liệu kiểm thử là tùy chọn khi triển khai.
2. Chọn **Settings → Pages → Build and deployment**: Source `Deploy from a branch`; Branch `main`, folder `/(root)`; **Save**.
3. Mở địa chỉ HTTPS GitHub Pages, cấp quyền camera. Dùng nút **Thử Rubik ngẫu nhiên** để kiểm tra 3D và Học giải trước khi thử quét.

## Chạy thử trên máy tính

Tại thư mục gói, chạy `python -m http.server 8000` và mở `http://localhost:8000/`. Không nên mở HTML trực tiếp bằng file:// vì quyền camera và worker có thể bị hạn chế.

## Lưu ý

- Camera yêu cầu HTTPS hoặc localhost và cấp quyền. Điều khiển phơi sáng/khóa sáng phụ thuộc thiết bị và trình duyệt.
- Kociemba vẫn cần Internet để tải cubejs từ CDN. Khi không tải được, chọn Học giải (không phụ thuộc CDN). Chưa bổ sung service worker/PWA; mở lại website khi hoàn toàn mất mạng không được đảm bảo.
- Khung camera vẫn căn thủ công; chưa có nhận diện đường viền tự động hoặc theo dõi Rubik vật lý trong lúc xoay. Số lượng màu hợp lệ không đồng nghĩa quét đúng khối thật. Luôn đối chiếu các ô đánh dấu vàng/cam và kiểm tra hướng mặt.
- Tính năng 3D/timeline và học giải được lấy cảm hứng từ [Rubik's Rubrics](https://github.com/leereilly/rubiks-rubrics) (MIT), nhưng triển khai độc lập bằng Canvas 2D chiếu hình học 3D và thuật toán tìm kiếm theo từng tầng. Không sao chép mã nguồn repo vì không tải được toàn bộ mã trong môi trường thực hiện. Không nhúng Three.js.
