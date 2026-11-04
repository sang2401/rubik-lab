# Rubik LAB — Giải Rubik 3×3 bằng camera

Website tĩnh một trang: tô màu, quét camera, tự động điều chỉnh phơi sáng (nếu thiết bị hỗ trợ), xác minh khối và giải Rubik 3×3.

## Deploy GitHub Pages

1. Tạo repository **public** `rubik-lab`.
2. Trên trang repo: **Add file → Upload files**; tải lên **index.html**, **.nojekyll** và **README.md** trong gói (giải nén ZIP trước).
3. **Commit changes** vào nhánh `main`.
4. Vào **Settings → Pages → Build and deployment**: Source `Deploy from a branch`; Branch `main`, folder `/(root)`; chọn **Save**.
5. Truy cập `https://<username>.github.io/rubik-lab/` sau khi GitHub Pages triển khai xong.

## Lưu ý

- Camera yêu cầu HTTPS và cấp quyền camera trên trình duyệt điện thoại.
- Khả năng chỉnh phơi sáng phần cứng phụ thuộc thiết bị/trình duyệt.
- Bộ giải dùng thư viện cubejs từ CDN; cần Internet để tải thư viện khi mở ứng dụng.
