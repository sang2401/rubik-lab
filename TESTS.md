# Kiểm tra trước khi bàn giao

- Node.js: 400 khối xáo trộn ngẫu nhiên có seed, mỗi khối 25 lượt xoay; xác minh cấu trúc bằng bộ kiểm tra của RUBIK LAB gốc, chạy thuật toán học 7 giai đoạn và kiểm tra trạng thái cuối. Tất cả đạt. Trường hợp xoay sai một mặt 90° cũng được tìm thấy trong các đề xuất hợp lệ.
- Chromium headless: kiểm tra giao diện với mã HTML/CSS/JS nội tuyến trong môi trường mô phỏng, ở kích thước desktop 1366×900 và mobile 390×844. Thử tạo Rubik ngẫu nhiên, học giải, điều khiển trước/sau và về đầu/cuối, đồng bộ khi chỉnh màu, xử lý màu không hợp lệ, RESET, nhập chuỗi trực tiếp. Không ghi nhận lỗi JS ở các bước thử này.
- Chưa kiểm thử camera vật lý và Kociemba tải từ CDN vì môi trường không có mạng/camera thực tế. Kiểm tra trên website GitHub Pages bằng thiết bị thật trước khi dùng trong lớp.

## Kiểm thử bổ sung V2.1 Outdoor

- `node tests/outdoor.test.cjs`: 20 assertion đạt (ánh sáng bình thường, một ô bị cháy trắng, một ô tối, chói và tối đồng thời, phản chiếu cục bộ, vùng mẫu không đều, màu bão hòa, chuyển động, giới hạn phơi sáng và cân bằng trắng).
- Chromium headless với luồng camera Canvas mô phỏng 640×480: từ chối chụp khi riêng một ô bị cháy sáng; đánh dấu đúng vị trí; phát lệnh giảm EV trên track giả lập có API hỗ trợ; phát hiện ô tối; hủy lần lấy mẫu nếu xuất hiện vùng chói trong quá trình chụp. Quét tự động đủ 6 mặt với mức sáng khác nhau và xác nhận thủ công từng mặt. Kết quả 54/54 ô khớp trạng thái Rubik xáo trộn đã biết, hợp lệ về cấu trúc; thuật toán học giải đưa trạng thái về khối đã giải. Kiểm tra khôi phục cấu hình/dữ liệu qua storage mô phỏng, chuyển lại Trong nhà (12 khung) và bố cục mobile 390×844; không có lỗi JavaScript ở các bước đã thử.
- Kiểm thử dùng ảnh tổng hợp, track và storage giả lập; chưa dùng camera vật lý, ánh nắng thực, CDN hoặc máy chủ GitHub Pages. Không suy diễn tỷ lệ chính xác ngoài trời từ ca thử mô phỏng.

## V2.2 — camera switching

- Inline JavaScript syntax checked.
- 17 simulated checks: default rear preference; explicit front camera; explicit webcam; camera starts; device options; switch rear to front and release old stream; confirmed scan data preserved; switch blocked during confirmation; switch blocked during capture; torch enabled; exposure update preserves torch; torch disabled; 90 degree rotation swaps sampling dimensions; rotated pixel transform; switch front to rear; restore prior camera after failure; stop preserves confirmation.
- Mock MediaDevices/MediaStreamTrack and DOM: no physical iPhone/Android/webcam, real torch, or visual landscape browser testing. Existing Outdoor and solver code retained; previous test counts apply to V2.1, not a new end-to-end physical test.

## V2.3 — Smart Camera

- 11 pure-helper checks (frame dimensions, rotation, fit, single readback, light profile, hysteresis, adaptive cadence, FPS calculation).
- 15 integration checks with simulated DOM, canvas pixels and media stream: single Smart Scan UI; old CPU preview loop removed; native 30 FPS requested, helper included; mock camera starts; clear light, downscaled sampling; one analysis readback per frame, none on preview; duplicate frame ignored; clean capture starts with 12; 12-frame capture freezes last preview; retake resumes live preview and retains confirmed face; single glare cell blocked; glare prevents capture; clean light recovers automatically; camera rotation keeps overlay and analysis aligned; stop retains confirmed face.
- Inline JavaScript syntax checked. Native video and CSS composition not visually benchmarked on real mobile hardware; FPS and color accuracy require real-device validation. Existing solver algorithms are unchanged.

- 10 additional simulated checks passed: frame callback; nonblocking difficult light; 16-frame start and completion; no premature freeze; clear-light 12-frame recovery; motion cancellation; optional auto capture; presented-frame FPS calculation; observer cancellation.
- Total V2.3 simulated checks: 36 (11 helper + 15 integration + 10 additional); not a physical performance benchmark.

## V2.3.1 — inline camera preview hotfix

- 14 mock-media / DOM checks: video detached, fixed preview canvas; detached video starts; no native player mounted, inline flags set; preview independently draws ~30 frames/s in simulation; no preview pixel reads; display FPS measured from paint count; duplicate frame not painted; frame callback available; stale detached callback falls back to media time; capture starts; freeze hides only preview canvas; freeze halts preview drawing; retake resumes preview; retains scanned face; rotation matches canvas dimensions; stop cancels preview and preserves progress.
- Syntax checked. Not a real Safari/Android/in-app browser fullscreen reproduction or physical FPS test.

## V2.3.2 — bounded camera viewport

- 8 static source checks: source dimensions no longer resize viewport; portrait and landscape height limits; same contained rectangle for both canvases; start/stop always above preview; detached video retained; no duplicated button; separate preview and analysis retained; white balance uses contained mapping. Inline JS syntax checked. No physical phone/browser visual verification; no claim that an embedded browser's native fullscreen policy is overridden.

## V2.4 — Friendly UI

- 19 static checks passed: unique static HTML ids; removed redundant create-code control; single reset action; settings contains cameraDevice; settings contains cameraFps; settings contains sGr; settings contains sNoise; settings contains aeAuto; settings contains aeManual; settings contains aeRange; settings contains btnLock; settings contains exposureStatus; settings contains outdoorQuality; advanced manual code retained; direct camera frame source unchanged; Smart Scan tick unchanged; solver validation unchanged; all literal JS element IDs present: ; mobile paint layout and touch sizing. Inline JS syntax checked.
- Main camera source, Smart Scan sampling loop and solver validation unchanged. No physical device visual/accessibility or FPS benchmark yet.

- 17 simulated UI/state checks: incomplete cube disables both solvers; initial progress and face; camera off hides torch and disables capture; progress follows real scan order; camera mode prevents accidental color edits; edit colors opens palette and review; paint mode edits stickers; return to scan mode; engine ready but incomplete cube; complete cube enables both solvers; unneeded color repair hidden; uncertain colors expose repair; learn solution opens 3D; manual partial code blocks solve; full manual code enables solve; restore scan input source; single confirmed reset clears state. No real-browser screenshot or phone test.

## V2.4.1 — ratio-matched camera frame

- 13 checks passed: portrait 3:4; landscape 4:3; rotate portrait; wide crop; tall crop; desktop unchanged; small source; 28 source/rotation combinations fill without distortion; center crop portrait; shared transform; pointer mapping remains aligned; geometry invalidates unfinished capture; fullscreen protection retained. JS syntax checked. Geometry checked for 28 source/rotation combinations. No real-phone or visual browser verification yet.

## V2.5

12 accumulation helper simulations passed; inline JS and outdoor module syntax checked. No real device sunlight/HDR benchmark.

Four additional simulated capture integration checks passed: partial capture starts, six clean cells retained, nine clean cells freeze for confirmation, previously confirmed face preserved. No actual camera exposure or browser UI testing.

## V3.0 synthetic AI validation

160 synthetic training images, 2,149 proposal samples (1,080 positive, 1,069 negative). Separate 48 synthetic validation images: proposal TP 311, TN 245, FP 74, FN 13; 26/36 Rubik images localized correctly, 0/12 non-Rubik images returned a grid. Mean center localization error among successful detections 0.01525 sticker widths. Synthetic validation only.

Nine integration checks passed using a synthetic held-out face and simulated DOM/canvas: detection, nine RGB samples, negative image, initial detection does not enable capture, three detections enable capture, loss clears geometry and sample time, brief loss pauses, prolonged loss cancels, manual fallback clears AI state. No real browser or camera testing.

## V3.1 synthetic / mocked integration validation

14 checks passed: RGB NCHW letterboxing, black padding/normalization, duplicate suppression, class mapping and inverse coordinates, projective nine-point fitting, both tensor layouts, V3.0 detector regression (26/36 correct, 0/12 false grids), synthetic face availability, YOLO-map input to raw optical sampling, same-frame labels, stale worker result rejection, worker load acknowledgement, model error fallback flag, and worker/page JavaScript syntax. Tensor outputs and worker events are simulated; no actual ONNX inference, real-camera, real-browser or phone performance test. Weights not bundled. Earlier synthetic optical-flow test 14/26 successful, all within 1.5 px on small 3,-2 px shifts.

## V3.1.1 — Auto Load simulated tests

12 checks passed with injected browser API mocks: default off, persistent opt-in, opt-out, download/cache, cache restoration without network, corrupt cache replacement, integrity rejection, cancellation before request, cancellation during fetch, quota failure fallback, wrong byte count rejection, HTTP error. Inline page script syntax and static DOM IDs checked. These tests use simulated network/cache and AbortController, not live ONNX inference or browser IndexedDB. Actual model download, runtime initialization, Safari/iPhone and camera behavior remain to be tested.

## V3.2 Multi-Face synthetic checks

Run `node tests/multi-face.cjs`. 12 checks passed using simulated sticker candidates and rendered affine cube faces: three distinct planes, no mixing, two planes, incomplete grid rejection, center-color selection for three faces, missing expected color, capture switch rejection, ambiguous orientation rejection, two rendered side faces via the light detector, and the previous 48-scene synthetic regression (26/36 positive scenes detected, 0/12 negative scenes detected). Page syntax, static DOM IDs and propagation of expected color/capture flag to mock worker also passed. Three-face test injects simulated YOLO-like candidates, not real ONNX predictions. Light detector found two of the three rendered faces. Real photos, screen photos, camera performance and actual ONNX execution not verified.

## V3.2.1 — Diagnostic and crop tests

`node tests/yolo-diagnostic.cjs` covers eight checks using simulated tensors: crop size, pixel origin, strong nine-sticker face, full-frame coordinate remapping, precise lower-score grid, count at both confidence thresholds, incomplete-grid rejection, and low-confidence rejection. Four additional mocked worker checks passed: sticker count/time, slow-inference backoff, full-frame/crop alternation, and resetting to full-frame. Static JavaScript syntax and DOM IDs passed. No real ONNX model output or iPhone camera was used. These results do not measure recognition accuracy.

## V3.2.2 — Pretrained model shape correction

Actual pinned model metadata was inspected (7 classes, `[1,11,8400]`). `node tests/yolo-contract.cjs` passes 7 synthetic-tensor checks: real shape accepted, overlapping whole-cube class cannot suppress sticker, only six colors, valid grid, transposed 11-channel output, empty warmup output, informative unsupported-shape error. Previous `node tests/yolo-diagnostic.cjs` passes all 8 checks (15 total). Syntax checks passed. Not real inference or iPhone testing.


## V3.2.3 — YOLO song song

- Kiểm tra cú pháp JavaScript và script nội tuyến; chạy lại bộ test tensor YOLO, diagnostic và Multi-Face, cùng `node tests/yolo-parallel.cjs` (Worker giả lập): 8 kiểm tra đạt. Kiểm tra quét nhẹ khi YOLO chưa trả kết quả, chỉ một job YOLO, tiêu thụ seed một lần, reset bỏ kết quả cũ, so khớp sticker và lỗi YOLO không làm mất AI nhẹ.
- Chưa thử model ONNX thật, tốc độ thực hoặc camera iPhone. Kiểm tra trên thiết bị thật trước khi sử dụng.


## V3.2.4 — Duy trì lưới YOLO

- Kiểm tra cú pháp JS và chạy lại YOLO contract, diagnostic, Multi-Face và YOLO song song. `node tests/yolo-hold.cjs`: 23 kiểm tra đạt trên ảnh tổng hợp, bao gồm duy trì 5 khung hình, ổn định ít nhất 3 khung, dịch chuyển nhỏ, đổi sticker, hết hạn, reset, đổi mặt, tắt model và từ chối kết quả không khớp.
- Chưa kiểm thử camera iPhone thật hoặc ONNX thật. Giữ chặn ảnh nhòe, sai mặt và xác nhận màu.


## V3.2.5 — Giao diện quét gọn

- Kiểm tra cú pháp script và 25 kiểm tra cấu trúc/logic: thứ tự nút, ID duy nhất, chẩn đoán thu gọn, xác minh tâm độc lập, trạng thái khởi động, không lưu mẫu. Chưa thử giao diện hoặc camera trên iPhone thật.


## V3.2.6 — Smart Instant Capture

- Kiểm tra cú pháp JS và script nội tuyến, 20 kiểm tra `node tests/pre-capture.cjs`, 2 kiểm tra mô phỏng luồng nút Chụp thực tế (đủ mẫu kết thúc ngay, thiếu mẫu tiếp tục); chạy lại 58 kiểm tra YOLO/Multi-Face. Chưa kiểm thử camera, ONNX thực hoặc độ trễ thực trên iPhone.


## V3.2.7 — Adaptive Binary Vision

- Kiểm tra cú pháp và 20 kiểm tra mới (`node tests/binary-vision.cjs`): ngưỡng, biên, lưới đủ 9 ô, nền/sọc âm tính, ưu tiên YOLO, giữ RGB, lóa cục bộ, trắng/đỏ không lóa, mất dữ liệu và chặn phiếu YOLO khi quang học nghi ngờ. Chạy lại bộ pre-capture, YOLO, Multi-Face và 20 assert outdoor.test. Sửa lỗi hồi quy cũ: hai vùng cháy nặng vẫn được phục hồi ở V3.2.6. Chưa xác nhận ONNX/camera thật hoặc ảnh lóa 100% của người dùng.


## V3.2.8 — Adaptive Color Recovery

- 30 kiểm tra mới, 5 kiểm tra phân loại LAB/RGB thật của app trên 65% màn sương trung tính, 20 pre-capture, 20 binary-vision và 20 assert outdoor; kiểm tra cú pháp. Chưa đo ảnh thực iPhone hoặc ONNX thật.


## V3.2.9 — Robust Color Clustering

- `node tests/robust-color.cjs`: cụm pixel, độ đồng nhất, giới hạn chi phí, lấy mẫu tâm vòng tròn tự động/căn tay, phân biệt đỏ/cam, capped LAB và cờ không chắc chắn. Không khôi phục màu mất hoàn toàn.

- Replay 6 JPEG thật của bộ `stickered-robot` (ảnh webcam dư sáng, source dwalton76/rubiks-cube-tracker via ductm54/rubik_solver, MIT), dùng góc lưới có nhãn và chỉ đếm 48 ô không phải tâm. V3.2.8: 33/48 dự đoán thô, 26/34 ô không bị chặn; V3.2.9 tinh chỉnh: 39/48 dự đoán thô, 32/34 ô không bị chặn. 14 ô không đủ chất lượng ở cả hai bản. 18/18 ca màu tổng hợp ở 0%, 35%, 65% pha sáng trắng. Đã dùng chính bộ ảnh này để tinh chỉnh nên không phải kiểm thử độc lập. Không kiểm thử phát hiện lưới, ONNX thật hay camera iPhone bằng replay này.
- Chạy lại: Node 18+, `npm install --no-save --no-package-lock jpeg-js`, `node tests/replay-color.cjs`. Chỉ phụ thuộc dev, không dùng khi chạy web app. Replay tải fixture từ revision cố định.


## V3.2.10 — Reliable Shutter

- `node tests/shutter-ready.cjs`: bóng đổ cùng màu, màu trộn/cháy sáng, bộ đệm khung hình chậm. Kiểm tra thêm luồng nút Chụp bằng mock. Chưa đo trên iPhone.


## V3.2.11 — Instant Capture

- `node tests/instant-capture.cjs`: một mẫu, bộ đệm thiếu/đủ, không nhân bản mẫu, đổi mặt, cảnh báo quang học, ô cháy sáng/tối không dùng lại màu cũ. Kiểm thử thêm luồng Chụp/Xác nhận và hồi quy. Chưa kiểm thử camera iPhone thật.
