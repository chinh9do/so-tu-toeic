# Sổ từ TOEIC

> **Người không biết code: đọc file `HUONG-DAN.md`** — hướng dẫn từng bước từ tạo Firebase, đưa app lên mạng, cài trên iPhone/máy tính/Android đến nạp sẵn 265 từ của bạn.

App học từ vựng TOEIC cá nhân: sổ từ nhập từ Excel, ôn tập lặp lại ngắt quãng (FSRS), luyện tập, bài đọc song ngữ, ngữ pháp & từ loại, trợ lý AI miễn phí khi có mạng. Dữ liệu lưu trên máy (IndexedDB), không cần máy chủ.

- **iPhone:** PWA chạy trên GitHub Pages, cài bằng “Thêm vào MH chính”.
- **Android:** file APK build tự động bằng GitHub Actions (Capacitor).

## Cấu trúc

```
www/                  Toàn bộ app (HTML/CSS/JS thuần, không cần build)
  js/views/           Các màn hình
  js/data/            Nội dung ngữ pháp, bài đọc có sẵn
  vendor/             ts-fsrs, exceljs, capacitor (đã kèm sẵn để chạy offline)
  sw.js               Service worker (offline)
.github/workflows/    pages.yml (deploy PWA), android.yml (build APK)
signing/debug.keystore  Khoá ký APK cố định (để cài đè không mất dữ liệu)
www/js/firebase-config.js  Cấu hình Firebase (đồng bộ đám mây) — dán thông tin project vào đây
www/data/my-vocabulary.json  265 từ từ file Excel của bạn (đã sửa lỗi) — nút “Nạp bộ từ có sẵn”
firestore.rules       Quy tắc bảo mật dán vào Firestore
tools/excel-to-seed.cjs  Script tạo lại my-vocabulary.json từ file Excel (không bắt buộc)
package.json, capacitor.config.json   Cấu hình build Android
```

## 1. Đưa lên GitHub

1. Tạo repo **public** mới trên GitHub, ví dụ `so-tu-toeic` (GitHub Pages miễn phí chỉ cho repo public).
2. Giải nén zip, upload **toàn bộ** nội dung (kể cả thư mục `.github` và `signing`). Dùng GitHub Desktop hoặc `git push` sẽ chắc ăn hơn kéo thả trên web.
3. Vào **Settings › Pages › Build and deployment › Source** chọn **GitHub Actions**.
4. Vào tab **Actions**, đợi workflow “Deploy PWA to GitHub Pages” chạy xong (khoảng 1 phút). Địa chỉ app: `https://<tên-github>.github.io/so-tu-toeic/`

## 2. Cài trên iPhone

1. Mở địa chỉ trên bằng **Safari** (không dùng Chrome trên iPhone).
2. Bấm nút **Chia sẻ › Thêm vào MH chính**.
3. Mở app từ biểu tượng mới, vào **Sổ từ › nút tải lên** để nhập file `Vocabulary.xlsx`.

Lưu ý iOS:
- Dữ liệu của app ở Màn hình chính **tách riêng** với Safari. Xoá biểu tượng app là mất dữ liệu → nên **Cài đặt › Sao lưu đầy đủ** định kỳ (lưu vào Tệp/iCloud Drive).
- Giọng đọc hay hơn: Cài đặt iPhone › Trợ năng › Nội dung được đọc › Giọng nói › Tiếng Anh, tải bản “Nâng cao”.
- Nhắc học: dùng app **Phím tắt › Tự động hoá** (hướng dẫn có trong Cài đặt của app).

## 3. Build APK Android

1. Tab **Actions › Build Android APK › Run workflow** (hoặc tự chạy khi bạn sửa thư mục `www`).
2. Chạy xong (khoảng 5–8 phút), mở lần chạy đó, tải **so-tu-toeic-apk** ở mục Artifacts, giải nén ra `so-tu-toeic.apk`.
3. Chép sang điện thoại Android và cài (cho phép “Cài ứng dụng không rõ nguồn gốc”).

Các bản build sau ký cùng một khoá nên cài đè được, không mất dữ liệu. Khoá trong `signing/` là khoá debug công khai, đủ cho app cá nhân. Muốn dùng khoá riêng: tạo keystore, mã hoá base64 rồi lưu vào secret `DEBUG_KEYSTORE_B64` (Settings › Secrets and variables › Actions) — workflow sẽ ưu tiên dùng nó. Đổi khoá thì phải gỡ app cũ (sao lưu trước).

## 4. Trợ lý AI miễn phí (tuỳ chọn)

Cài đặt › Trợ lý AI:
- **Google Gemini** (khuyên dùng): lấy key tại aistudio.google.com › Get API key. Model mặc định `gemini-flash-latest`.
- **Groq / OpenRouter**: dự phòng, dùng giao diện OpenAI-compatible.
- Không có key: app dùng dịch máy MyMemory (giới hạn mỗi ngày).

API key chỉ lưu trên máy, không nằm trong file sao lưu.

## 5. Đồng bộ đám mây (Firebase, miễn phí)

Xem Phần A, C, D, E trong `HUONG-DAN.md`. Tóm tắt kỹ thuật: Firebase Auth (email/mật khẩu) + Firestore, dữ liệu ở `users/{uid}/{words|cards|readings|notes|logdays|state}`. App vẫn lưu chính trong IndexedDB; thay đổi được xếp hàng (outbox) rồi gửi theo lô, kéo về theo `srv` (serverTimestamp) tăng dần; xung đột giải bằng `updated` mới hơn theo từng bản ghi; xoá dùng tombstone `deleted: true`.

## 6. Chuyển dữ liệu không dùng đám mây

Máy cũ: Cài đặt › **Sao lưu đầy đủ** → gửi file `.json` sang máy mới → Cài đặt › **Khôi phục bản sao lưu**. File sao lưu giữ cả tiến độ ôn; file Excel xuất ra chỉ để xem/sửa từ vựng.

## 7. Sửa app

Sửa file trong `www/` rồi push. Workflow tự đổi phiên bản service worker; lần mở app tiếp theo sẽ hiện “Có phiên bản mới › Cập nhật”. Nếu thêm file JS mới, nhớ thêm đường dẫn vào danh sách `SHELL` trong `www/sw.js`.

Chạy thử trên máy tính (Windows): `npx http-server www -p 8080 -c-1` rồi mở `http://localhost:8080`.

## Thư viện

ts-fsrs (MIT), ExcelJS (MIT), Capacitor (MIT) — giấy phép trong `www/vendor/`. Từ điển: Free Dictionary API (dictionaryapi.dev).
