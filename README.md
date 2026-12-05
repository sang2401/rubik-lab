# RUBIK LAB V3.2.11 — Instant Capture

## V3.2.11 — Instant Capture

- Chụp tay sử dụng ngay ảnh phân tích đã được xác nhận mới nhất (tối đa 1.8s) và những mẫu RGB/YOLO thực sự đã thu trước lúc bấm. Không tạo phiên tích lũy hoặc chờ thêm 12–16 khung, không xếp hàng, không hiện Hủy chụp. Nếu chưa có ảnh/lưới hợp lệ hoặc ảnh nhòe, báo ngay và người dùng tự bấm lại.
- Dùng một mẫu thật nếu chưa có bộ đệm; ít hơn 3 mẫu hoặc chưa ổn định đánh dấu đối chiếu. Mẫu hiện tại bị chặn không được mượn màu cũ: để trống ô ngoài tâm, giữ tâm quy ước nhưng báo lỗi, vô hiệu Xác nhận và yêu cầu Chụp lại. Không tạo mẫu giả hoặc ghép mặt khác. Giữ nguyên phân loại màu, AI, ngưỡng quang học và phơi sáng tự động trong lúc mở camera.
- Tự chụp vẫn chỉ kích hoạt khi đủ bộ đệm, lưới và tâm khớp, ánh sáng tốt và ổn định. Không còn vòng HDR lấy mẫu sau nút Chụp; điều chỉnh phơi sáng trước chụp được giữ nguyên. Bảo vệ dữ liệu ảnh đã chụp khỏi callback AE hoàn thành muộn.

## V3.2.10 — Reliable Shutter

- Nút Chụp ghi nhận một yêu cầu tối đa 12 giây, tự thực hiện khi lưới, độ nét, phơi sáng và mẫu đủ điều kiện. Bấm lần nữa hủy. Hủy yêu cầu khi đổi camera/mặt/lưới hoặc phát hiện mặt khác; nếu chưa có mẫu lúc bấm thì phải khớp tâm cần quét trước khi chụp. Giữ một dòng trạng thái ngắn.
- Đồng bộ thời hạn ảnh 1.8 giây với bộ theo dõi, bộ đệm trước chụp tối đa 15 giây/36 khung, vẫn kiểm tra ảnh mới và sự khớp màu từng ô. Không tạo mẫu giả. Không coi giới hạn phơi sáng là một lần điều chỉnh mới.
- Khi các vùng LAB chỉ khác độ sáng nhưng ít nhất 80% mẫu có tỷ lệ RGB và bão hòa tương đồng, cho phép lấy trung vị RGB đo thật. Không bỏ qua ngưỡng cháy sáng, tối, hai màu khác nhau hay lưới không ổn định. Giữ nguyên bộ phân loại màu V3.2.9.

## V3.2.9 — Robust Color Clustering

- Tích hợp thuật toán từ ductm54/rubik_solver và donsolo-khalifa/RubikSolver (MIT, xem THIRD_PARTY_COLOR.md). Chọn cụm pixel LAB chủ đạo, tối đa 25 mẫu/patch; giữ nguyên kiểm tra lóa/tối và không dùng cụm thiếu đồng thuận. Ô tâm lấy 9 vùng trên vòng tròn, tránh logo, cho cả lưới tự động và căn tay.
- Phân biệt đỏ/cam bằng ngưỡng từ tâm đáng tin hoặc hai cụm sắc độ đủ rõ; không tự tách một cụm đơn. LAB Chroma Capping bổ trợ điểm so màu sáng bạc, dùng trong phân loại và đối chiếu 54 ô. Màu xa mẫu tham chiếu hoặc trắng nghi bạc được đánh dấu cần kiểm tra, không tạo màu thứ bảy.
- Với đỏ bị nhạt hồng có kênh đỏ sát bão hòa, dùng mẫu tâm đỏ độc lập và chênh lệch sắc độ để đề xuất cam có điều kiện, vẫn đánh dấu cần kiểm tra. Mở rộng vùng màu bạc vừa phải, không đoán cam nếu thiếu mẫu đỏ tốt hoặc đã có mẫu cam thật.
- Giữ nguyên YOLO11n, Binary Vision, Glare Mask, Multi-Face, Smart Capture, đề xuất sửa phải được xác nhận. Không tải thêm model, không cần server Python.

## V3.2.8 — Adaptive Color Recovery

- So khớp LAB/RGB và hướng sắc độ còn lại của màu sáng bạc. Mẫu danh nghĩa chỉ làm dự đoán tạm khi thiếu tâm thật. Màu bạc vẫn đánh dấu kiểm tra, không tăng bão hòa nhân tạo hoặc phục hồi dữ liệu đã cháy.
- Chỉ dùng tâm đáng tin cậy để hiệu chuẩn. Khi thiếu tâm tốt, AutoFix dùng tham chiếu tạm và đánh dấu ô cần kiểm tra.
- Lưu phiếu YOLO sạch theo từng ô, dùng khi xem trước và đối chiếu 54 ô. Giữ 9 ô/màu, kiểm tra cấu trúc, giữ ô chỉnh tay và không tự áp dụng đề xuất. Dữ liệu lưu cũ tương thích.
- Thêm gợi ý hạ phơi sáng thật nếu tâm màu sáng bạc và nhiều ô tương tự, qua AE hiện tại nếu hỗ trợ. HDR ưu tiên nhóm mẫu ít bạc/lóa; chưa thêm vòng quét đa phơi sáng độc lập trước Chụp, bộ đệm vẫn đặt lại khi đổi phơi sáng để tránh trộn mặt. Giữ nhị phân, Multi-Face, YOLO và chụp tức thì.

## V3.2.7 — Adaptive Binary Vision + Glare Mask

- Giữ YOLO11n trên ảnh RGB gốc và ưu tiên YOLO/AI nhẹ/Tracking. Khi chưa tìm được lưới, nhánh nhị phân giới hạn 240px dùng ngưỡng thích nghi, biên Canny-style, morphology closing, thành phần liên thông và kiểm tra đường rãnh cả hai hướng. Chỉ dùng xác định hình học khi đủ chín ô quan sát; màu vẫn lấy RGB gốc. Không thay đổi model/cache.
- Mask phản chiếu trong từng vùng màu: loại pixel cháy sáng hoặc sáng lên đồng thời giảm bão hòa so với mẫu cùng sticker. Đối chiếu vùng nhỏ để loại phản chiếu cục bộ. Hai vùng cháy nặng trong chín vùng lấy mẫu phải quét lại (sửa lỗi hồi quy đã có từ trước). Giữ cảnh báo mẫu nghi ngờ; YOLO không bỏ qua bất định quang học, phiếu từ vùng lóa không được tính vào đồng thuận. Không thể suy ra màu đã mất hoàn toàn hoặc xác minh mọi trường hợp màu bị bạc đồng đều.
- Giữ Adaptive Exposure/HDR khi cần, tích lũy trước nút Chụp, Multi-Face và giao diện gọn. Không thêm quy trình phơi sáng nhiều mức mới trước Chụp; chưa đo hiệu năng camera thật.

## V3.2.6 — Smart Instant Capture

- Khi camera đang quét, tự tích lũy RGB từ các khung hình thật khác nhau cùng phiếu YOLO mới, không đợi nút Chụp. Cửa sổ cuộn tối đa 36 khung/6,5 giây; phải còn khung mới trong 700 ms. Đổi mặt, mất lưới, đổi hình học, phơi sáng hoặc mẫu không khớp sẽ loại dữ liệu cũ.
- Bấm Chụp: nếu đủ 12 mẫu/ô (16 khi khó) và các điều kiện an toàn hiện tại đạt thì đóng băng ngay; nếu thiếu, giữ mẫu đã có và chỉ thu thêm phần còn thiếu. Hình đóng băng là ảnh phân tích hợp lệ gần nhất, không phải ảnh đang chờ AI.
- Chỉ tính mỗi kết quả YOLO mới có confidence >= 0,80 một phiếu trên ô có mẫu quang học hợp lệ; đồng thuận ít nhất 3 phiếu và >= 80%. YOLO hỗ trợ màu RGB chưa chắc chắn; bất đồng luôn đánh dấu cần đối chiếu, không ghi đè màu RGB đáng tin cậy. Không huấn luyện lại model. Giữ V3.2.5 và quét bù/HDR có kiểm tra.
- Chưa đo tốc độ hay kiểm thử trên iPhone thật.

## V3.2.5 — Giao diện quét gọn

- Nút Chụp / Xác nhận / Chụp lại ngay dưới camera. Chỉ một dòng trạng thái hữu ích; chẩn đoán YOLO, FPS và cảnh báo kỹ thuật ở Cài đặt camera. Giữ kiểm tra an toàn và toàn bộ Worker V3.2.4.
- Ô tâm cố định: không hiện dấu hỏi khi xác minh đúng màu và ảnh đủ tốt, không cho đổi tâm. Các cảnh báo thực tế vẫn được giữ.
- Mở trang với lưới trống và sáu tâm. Tiến trình cũ chỉ khôi phục khi bấm Tiếp tục; dữ liệu mới thay tiến trình cũ khi có ô được lưu. Thử mẫu không tự lưu và không tiếp tục khi chuyển về Quét camera.

## V3.2.4 — Ưu tiên lưới YOLO qua nhiều khung hình

- Worker nhận diện giữ ảnh gốc/kết quả YOLO đã đối chiếu tối đa 2,5 giây. Mỗi khung hình mới phải kiểm tra lại cả 9 ô; hỗ trợ optical flow và dịch chuyển nhỏ trong phạm vi 0,3 ô (tối đa 24 px mỗi trục). Không lưu lưới không khớp hoặc hết hạn; xóa khi đổi mặt/camera/hướng hoặc tắt model.
- YOLO mới hoặc YOLO duy trì hợp lệ được ưu tiên trước AI nhẹ. Vẽ lưới vàng khi chưa ổn định, xanh khi đủ 3 khung hình hợp lệ; chỉ tính mỗi lần dự đoán YOLO mới một phiếu màu. Giữ nguyên xác nhận mặt, kiểm tra ánh sáng, độ nhòe, kiểm tra màu tâm và Multi-Face.
- Hiển thị lý do không dùng được lưới, phân biệt lần quét YOLO gần nhất với kết quả đã khớp ảnh hiện tại. Chưa xác nhận trên camera iPhone thật.

## V3.2.3 — YOLO không chặn camera

- ONNX dùng Worker riêng; nhận diện nhẹ và tracking tiếp tục trong Worker khác. Một lượt YOLO đang chạy, không dồn khung hình; timeout từ 30 giây, tự điều chỉnh tối đa 90 giây, nhịp quét phụ thuộc thiết bị.
- Kết quả YOLO được đối chiếu từng sticker với ảnh hiện tại, thử optical flow nếu vị trí đã đổi; bỏ kết quả cũ khi đổi mặt, hướng, camera hoặc dừng quét. Không tự tạo sticker thiếu. Giữ kiểm tra lưới, tâm, ánh sáng và xác nhận màu.
- Trạng thái phân biệt đã nạp, đang quét, số sticker/mặt, nguồn YOLO/tracking/AI nhẹ và lỗi. Giữ model 7 lớp, cache và lựa chọn đồng ý cũ. Chưa thử camera thật hoặc ONNX thật trên iPhone.

Phiên bản nâng cấp từ RUBIK LAB gốc, chạy hoàn toàn trên trình duyệt. Giữ phần quét 6 mặt, lấy mẫu nhiều khung hình, cân bằng trắng, hiệu chỉnh phơi sáng, phân bổ Hungarian và kiểm tra cấu trúc vật lý.

## V2.4.1 — Camera phủ kín khung trên điện thoại

- Camera dọc dùng khung 3:4; camera ngang dùng khung 4:3. Giới hạn chiều cao bằng cách giới hạn chiều rộng tương ứng để giữ đúng tỷ lệ. Màn hình nhỏ có thể còn khoảng trống bên ngoài khung.
- Cắt giữa ảnh khi cần, không kéo méo; dùng cùng phép biến đổi cho xem trước, nhận diện, ảnh chụp và cân bằng trắng. Lưới 3×3 dùng đúng tọa độ bitmap. Đổi hướng hoặc kích thước nguồn sẽ bỏ mẫu chưa xác nhận, lấy mẫu mới.
- Bố cục desktop, Smart Scan, bộ giải và nguồn camera được giữ nguyên. Chưa kiểm tra điện thoại thật.

## V2.4 — Friendly UI

- Quét camera là mặc định. Hiển thị mặt đang quét, tên/màu tâm, tiến trình 0–6 mặt, ảnh xem trước và nút Chụp/Xác nhận/Chụp lại. Chuyển mặt tự động vẫn theo quy ước F R B L U D.
- Cài đặt camera thu gọn mặc định (thiết bị, FPS, cỡ lưới, phơi sáng và lọc nhiễu). Tùy chọn tự chụp vẫn ở ngoài; chỉ hiện đèn pin nếu camera hỗ trợ.
- Xóa nút Tạo mã vì mã đồng bộ tự động; nhập mã 54 ký tự vẫn nằm trong Nâng cao. Chỉ một nút Làm lại có xác nhận. Thử mẫu vẫn giữ.
- Sơ đồ màu và cảnh báo lỗi được đặt cạnh nhau. Sửa màu mở chế độ tô; chạm vào sơ đồ khi quét không còn vô tình ghi đè màu. Giải nhanh và Học giải được bật khi có 54 ô/ký tự; vẫn kiểm tra tính hợp lệ trước khi giải. 3D mở tự động.
- Màn hình nhỏ dùng một cột, nút lớn; chế độ tô màu dùng lưới hai cột để dễ chạm. Laptop vẫn dùng bố cục nhiều cột, cuộn trang nếu cần thay vì ép nhỏ toàn trang.
- Giữ nguyên mã lấy khung trực tiếp/canvas V2.3.3, Smart Scan, thuật toán giải và định dạng tiến trình đã lưu. Chưa kiểm tra ngoại hình trên điện thoại thật.

## V2.3.3 — nguồn khung camera trực tiếp

Ưu tiên API lấy khung trực tiếp nếu trình duyệt hỗ trợ, fallback sang video ẩn. Khả năng tránh fullscreen phụ thuộc trình duyệt; chưa xác nhận trên thiết bị báo lỗi.

## Khung camera cố định (V2.3.2)

- Giới hạn khung xem trước trên điện thoại theo chiều cao màn hình, tối đa 245 px dọc hoặc 185 px ngang; camera dọc/ngang không còn quyết định chiều cao phần giao diện. Hai canvas cùng căn giữa và giữ tỷ lệ ảnh. Nút bật/tắt camera và đổi camera nằm phía trên khung.
- Giữ camera nguồn tách khỏi DOM, Smart Scan và luồng vẽ riêng của V2.3.1. Trình duyệt nhúng vẫn có thể áp đặt trình phát video toàn màn hình; thử mở trực tiếp Safari/Chrome nếu gặp trường hợp đó.

## Sửa lỗi tự mở video toàn màn hình (V2.3.1)

- Không gắn thẻ video vào giao diện, đặt playsinline/webkit-playsinline và tắt điều khiển video. Canvas xem trước cố định trong khung quét, vẽ bằng requestAnimationFrame và bỏ khung trùng. Canvas phân tích độc lập; không đọc pixel trên canvas xem trước. Mục tiêu 30 FPS, không bảo đảm trên mọi thiết bị.
- FPS hiển thị tính theo số khung vẽ thực; FPS quét đo riêng. Nếu callback video không cập nhật khi video không được gắn DOM, dùng media time làm phương án thay thế. Giữ Smart Scan, xoay, chọn camera và ảnh đóng băng khi chụp.
- Chưa thử trên điện thoại/trình duyệt thực báo lỗi toàn màn hình.

## Smart Camera (V2.3)

- Một chế độ Smart Scan thay hai nút Trong nhà/Ngoài trời; luôn kiểm tra chói/tối trên từng ô bằng 9 vùng mẫu. Tự chọn 12 khung khi ánh sáng tốt, 16 khi khó; giữ chế độ thận trọng đến khi có 6 mẫu sạch liên tiếp. Khung chói nặng vẫn bị chặn.
- Video nguồn yêu cầu camera 30 FPS; từ V2.3.1 xem trước qua canvas độc lập với canvas vẽ lưới. Nhận diện dùng canvas tối đa 480 px cạnh dài, đọc vùng lưới một lần mỗi mẫu, tự điều tiết nhịp xử lý theo chi phí (mục tiêu 10–15 mẫu/s; máy yếu có thể thấp hơn). Không còn lọc RGB toàn khung trên luồng chính. Video xem trước có chỉnh tone CSS nhẹ; hiệu chỉnh cân bằng trắng và làm mịn theo thời gian áp dụng cho dữ liệu màu.
- FPS hiển thị đo từ số khung vẽ thực; FPS quét đo riêng từ các lần xử lý. FPS thực phụ thuộc camera, CPU, trình duyệt và ánh sáng.
- Tự chụp là tùy chọn (mặc định tắt ở lần đầu; giữ lựa chọn đã lưu). Camera phải có khung mới, đủ ổn định, đủ sáng. Chụp xong giữ ảnh cuối và vẫn yêu cầu xác nhận. Giải nhanh, Học giải, 3D, camera trước/sau, xoay và torch giữ nguyên.
- Không thêm HDR, quét bù ô thiếu hoặc nhận diện biên tự động trong bản này.

## Camera trên điện thoại và laptop (V2.2)

- Mặc định Tự động ưu tiên camera sau. Chọn Camera trước/sau, bấm **Đổi cam**, hoặc chọn webcam cụ thể trong danh sách. Danh sách tên đầy đủ thường chỉ hiện sau khi cấp quyền. Nếu đổi không được, ứng dụng thử mở lại camera cũ.
- Xoay điện thoại ngang/dọc để đổi bố cục; lưới lấy mẫu theo kích thước video thực. Nút **Xoay ảnh** xoay 90° mỗi lần (không lật gương); hình ảnh, ô lấy mẫu và chạm cân bằng trắng sử dụng cùng hệ tọa độ. Căn lại hướng Rubik sau khi xoay.
- Bật/tắt đèn pin nếu camera đang chọn cung cấp điều khiển torch. Nếu trình duyệt không báo trạng thái thực, ứng dụng chỉ báo đã gửi yêu cầu. Đợi ảnh ổn định sau khi đổi đèn hoặc hướng.
- Xác nhận hoặc chụp lại mặt trước khi chuyển camera. Các mặt đã xác nhận, màu đã chỉnh và tiến trình được giữ; mẫu đang quét được xóa khi chuyển nguồn. Đổi camera/đèn có thể làm lệch hiệu chuẩn màu giữa các mặt: ưu tiên cùng một camera và ánh sáng, kiểm tra lại các ô nghi ngờ.
- Hỗ trợ API phụ thuộc trình duyệt và thiết bị. Không yêu cầu camera hoặc đèn tự bật khi mở trang. Chưa có HDR hay tích lũy ô quét thiếu.

## Chống nhiễu ánh sáng tự động (kế thừa V2.1)

Căn đúng 9 ô vào lưới, tránh nắng chiếu trực tiếp và chói phản xạ. Viền đỏ/dấu ! chặn chụp nếu ô bị chói, tối hoặc mẫu không đồng nhất nghiêm trọng. Viền vàng/dấu ? yêu cầu đối chiếu. Smart Scan tự điều chỉnh phơi sáng thật nếu camera hỗ trợ; không thể phục hồi màu đã cháy hoàn toàn. Tự hiệu chỉnh theo 6 tâm, kiểm tra cấu trúc và gợi ý sửa vẫn cần đối chiếu Rubik thật. Khi chuyển camera hoặc đổi nguồn sáng, nên quét lại các mặt chưa chắc chắn.

## Điểm mới của V2 (được giữ lại)

- Mô phỏng 3D theo đúng trạng thái 54 ô, kéo để đổi góc nhìn, zoom, tua bước, lùi/tiến, tự phát và chỉnh tốc độ.
- Giải nhanh bằng Kociemba (`cubejs@1.3.2` trong Web Worker). Đối chiếu lời giải với mô hình hình học trước khi hiển thị.
- Học giải bằng thuật toán chia 7 giai đoạn thực sự: dấu cộng tầng đầu, góc tầng đầu, tầng giữa, dấu cộng cuối, định hướng góc cuối, đặt góc, đặt cạnh. Mặc định tầng đầu là trắng (U), tầng cuối là vàng (D). Công thức hiển thị theo hệ trục ban đầu, không đổi khi kéo góc nhìn. Có thể dài hơn Kociemba. Chế độ này không cần tải thư viện bên ngoài.
- Đồng bộ sơ đồ và chuỗi 54 ký tự; loại bỏ kết quả cũ khi màu thay đổi. Nhập chuỗi thủ công sẽ sử dụng chuỗi đó, lần chỉnh sơ đồ tiếp theo sẽ quay lại dữ liệu sơ đồ. Cho phép tạm thời thừa màu để đổi hai ô nhận sai; bắt buộc mỗi màu đúng 9 ô khi giải.
- Kiểm tra hướng mặt khi cấu trúc sai: thử các phép xoay 0/90/180/270° trên từng mặt và đề xuất trạng thái có thể hợp lệ. Không tự áp dụng; có thể có nhiều ứng viên, cần so sánh với khối thật.
- RESET xóa tiến trình; nút thử Rubik ngẫu nhiên; cảnh báo tâm nghi ngờ rõ ràng.

## Triển khai GitHub Pages

1. Giải nén gói ZIP. Mở repository của bạn và tải **tất cả các tệp trong thư mục gói** vào thư mục gốc nhánh `main` (giữ tên file). Không chỉ tải `index.html`: V2.3 cần `outdoor.js`, `smart-camera.js` và các tệp JS/CSS của V2. Thư mục `tests/` và tài liệu kiểm thử là tùy chọn khi triển khai.
2. Chọn **Settings → Pages → Build and deployment**: Source `Deploy from a branch`; Branch `main`, folder `/(root)`; **Save**.
3. Mở địa chỉ HTTPS GitHub Pages, cấp quyền camera. Dùng nút **Thử Rubik ngẫu nhiên** để kiểm tra 3D và Học giải trước khi thử quét.

## Chạy thử trên máy tính

Tại thư mục gói, chạy `python -m http.server 8000` và mở `http://localhost:8000/`. Không nên mở HTML trực tiếp bằng file:// vì quyền camera và worker có thể bị hạn chế.

## Lưu ý

- Camera yêu cầu HTTPS hoặc localhost và cấp quyền. Điều khiển phơi sáng/khóa sáng phụ thuộc thiết bị và trình duyệt.
- Kociemba vẫn cần Internet để tải cubejs từ CDN. Khi không tải được, chọn Học giải (không phụ thuộc CDN). Chưa bổ sung service worker/PWA; mở lại website khi hoàn toàn mất mạng không được đảm bảo.
- Khung camera vẫn căn thủ công; chưa có nhận diện đường viền tự động hoặc theo dõi Rubik vật lý trong lúc xoay. Số lượng màu hợp lệ không đồng nghĩa quét đúng khối thật. Luôn đối chiếu các ô đánh dấu vàng/cam và kiểm tra hướng mặt.
- Tính năng 3D/timeline và học giải được lấy cảm hứng từ [Rubik's Rubrics](https://github.com/leereilly/rubiks-rubrics) (MIT), nhưng triển khai độc lập bằng Canvas 2D chiếu hình học 3D và thuật toán tìm kiếm theo từng tầng. Không sao chép mã nguồn repo vì không tải được toàn bộ mã trong môi trường thực hiện. Không nhúng Three.js.

## V2.5 — Smart Outdoor

Tích lũy mẫu từng ô (12–16 mẫu/ô), yêu cầu ít nhất năm ô trùng gồm tâm, chặn ghép khi đổi hướng rõ rệt; thời hạn 22 giây. Giữ đúng mặt Rubik và vị trí ô. Nút chụp đổi thành Hủy chụp khi đang lấy mẫu. Phơi sáng nhiều mức chỉ khi camera xác nhận điều khiển, tối đa ba mức bổ sung; trả phơi sáng sau xác nhận/hủy. Không phục hồi pixel cháy trắng; chọn vùng và mức phơi sáng có mẫu sạch. Cải thiện so màu theo độ sáng chuẩn hóa và sáu tâm; chỉ đề xuất hiệu chỉnh hợp lệ, không tự ghi đè màu đã xác nhận. Chưa kiểm tra nắng thật; đối chiếu ô dựa trên màu, không phải theo dõi hình học tự động, không thể phát hiện mọi chuyển động của mặt đối xứng.

## V3.0 — Hybrid AI beta

Tự phát hiện một mặt 3×3 khi thấy đủ 9 vùng sticker. Bộ phân loại logistic regression 7 đặc trưng được huấn luyện từ 160 ảnh tổng hợp (2.149 vùng đề xuất), không phải CNN/YOLO. `grid-model.js` chứa trọng số; `tests/grid-model.cjs` tái lập huấn luyện và kiểm thử. Hình học kiểm tra đủ 9 tâm, ước lượng phép biến đổi phối cảnh; 81 vùng lấy mẫu được ánh xạ về ảnh camera gốc cùng khung. Chỉ chụp khi lưới ổn định qua ít nhất 3 lần tìm; mất lưới thì tạm dừng, không ghép bằng tọa độ cũ. Tắt Tự tìm 9 ô để dùng lưới cố định và Smart Outdoor V2.5. Mô hình không gửi ảnh lên máy chủ; chưa có ảnh Rubik thật được gắn nhãn, chưa kiểm thử ngoài nắng hoặc FPS điện thoại. Không có bảo đảm nhận diện mọi Rubik, đặc biệt ô bóng lóa, sticker liền nhau và góc nghiêng lớn.

## V3.1 — Hybrid AI / YOLO local beta

Optional local ONNX loading in Camera Settings (stop camera first). Adapter targets the six-class YOLO11n export from https://github.com/Super-Morse/rubiks-visual-detector/tree/b2ed9246c3259dd684b69e36170292bc88a2e02c (W,Y,G,B,R,O; RGB 640 square, black letterbox; output 10 channels). Original repository provides MIT notice, but Ultralytics states its trained models are AGPL-3.0 by default or require Enterprise terms. No weights redistributed; check rights and obligations before use: https://www.ultralytics.com/license. Runtime uses pinned ONNX Runtime Web 1.22.0 WASM, single thread, via jsDelivr. No camera image or model upload; manual file loading is session-only. V3.1.1 adds optional automatic restoration. YOLO detections must pass geometry; RGB/Smart Outdoor determines colors, YOLO disagreements flag uncertainty without overriding user input. Worker uses light detector/tracking between periodic YOLO calls, falls back on error; one analysis at a time per camera loop, stale results rejected. Manual grid remains available. Sparse optical flow is bounded and revalidated; seam-based blur heuristic pauses sampling. Continuous autofocus requested if camera exposes support. Real-data training, continuous learning and new adaptive calibration are not included; existing center calibration remains. No voice guide.

## V3.1.1 — Auto Load YOLO

Open Camera Settings with camera stopped and press Bật YOLO tự động (10,7 MB). Confirm only if authorized under the applicable model license. The app downloads the pinned original model from GitHub, verifies its byte length and Git blob SHA-1, stores the model in IndexedDB, and remembers consent in localStorage on that browser profile. On subsequent visits the app tries the cached verified model first, downloading again only if unavailable or corrupt. The first automatic restore can be cancelled; AI light mode remains available if loading fails. Use Tắt YOLO tự động và xóa cache to revoke opt-in and remove cached weights. Manual ONNX loading remains available. No weights are redistributed in this repository. GitHub and jsDelivr are contacted for model/runtime downloads; camera frames stay on the device. Browser storage may be cleared or evicted. No new learning or recognition-model training is included.

## V3.2 — Multi-Face Detection beta

Find up to three separate, perspective-projected 3×3 sticker grids from one image (YOLO when loaded, learned region detector otherwise). Require nine distinct observed stickers per candidate; prevent shared sticker hypotheses, validate convex projected geometry, sample RGB from the original frame. Choose the required face using a reliable measured center and YOLO agreement if confident; do not select automatically if multiple plausible targets or ambiguous orientation. The app still scans and confirms one face at a time; maintain the displayed top/bottom orientation. Dashed blue outlines mark other detected faces, green marks the stable chosen face. Tracking updates the chosen face between full detections; other outlines are shown only from current-frame detections. Lock the selected geometry while accumulating and reject switches. AI fallback may try a 288-pixel analysis image. The engine status below the camera independently displays model readiness even when no grid is found. Existing YOLO opt-in/cache, HDR, anti-glare, manual grid, color processing, solver, and learning mode preserved. No Voice Guide. Not a simultaneous three-face capture and not a new model/training release. Real iPhone/ONNX and strong perspective testing remain outstanding.

## V3.2.1 — Detection troubleshooting and small-face search

Display the most recent YOLO sticker count (confidence >=0.35 after filtering and NMS), accepted face count and elapsed time beneath the camera independently of successful grid capture. After no valid YOLO face, alternate full frame and a central 65% crop, remapping all detections to original coordinates before geometry validation. Try confidence 0.35 when the original high-confidence fit fails, with precise geometric residual and nine distinct observed stickers required; no missing stickers are invented. If YOLO inference takes over one second, increase its interval to leave time for the light detector and tracking. Stale-frame safeguards remain. No new weights, training, or voice guide. Real browser/model and iPhone camera tests remain outstanding.

## V3.2.2 — Correct pretrained ONNX output contract

Inspected the exact pinned original ONNX blob `4d2b31725adaf1003d07aa1310c889c754df3cb4` via GitHub. Its metadata declares output0 `[1,11,8400]`, classes white, yellow, green, blue, red, orange, rubik_cube (7 classes), and AGPL-3.0 license metadata. The earlier adapter incorrectly assumed six classes and rejected the model during warmup. Decoder now accepts 10- or 11-channel tensors in both supported layouts; class 6 (whole cube) is excluded BEFORE sticker NMS and grid fitting. Unsupported dimensions report the actual shape. Existing opt-in/cache and all scanner features retained. No model redistribution. Actual model metadata inspected; actual ONNX inference/browser execution still unverified.
