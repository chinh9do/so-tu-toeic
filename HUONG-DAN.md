# Hướng dẫn từng bước: Sổ từ TOEIC + đồng bộ Firebase

Dành cho người không biết lập trình. Làm lần lượt từ trên xuống, mỗi phần một lần duy nhất. Tổng thời gian khoảng 40 phút.

**Bạn cần:** một tài khoản Google (Gmail), một tài khoản GitHub (miễn phí), máy tính Windows có trình duyệt Chrome hoặc Edge, và file `so-tu-toeic.zip`.

**Kết quả:** app học từ vựng chạy trên iPhone, máy tính và Android. Cả ba dùng chung một sổ từ và tiến độ ôn. Sẵn 265 từ từ file Excel của bạn. Mọi thứ miễn phí.

> Giao diện Firebase và GitHub có thể đổi chữ một chút theo thời gian. Nếu không thấy đúng tên nút, tìm nút có ý nghĩa gần nhất.

---

## Phần A — Tạo Firebase (nơi lưu dữ liệu chung)

### A1. Tạo project

1. Mở **https://console.firebase.google.com** và đăng nhập bằng Gmail.
2. Bấm **Create a project** (hoặc **Get started by setting up a Firebase project**).
3. Đặt tên project: `so-tu-toeic`. Tích ô đồng ý điều khoản rồi bấm **Continue**.
4. Nếu được hỏi về Gemini hoặc **Google Analytics**: tắt cả hai, rồi bấm **Create project**.
5. Đợi khoảng 30 giây, bấm **Continue**.

Firebase có thể tự thêm vài chữ số vào cuối tên project. Không sao.

### A2. Bật đăng nhập bằng email

1. Menu bên trái: **Build › Authentication** (hoặc **Security › Authentication**). Bấm **Get started**.
2. Chọn tab **Sign-in method**, bấm **Email/Password**.
3. Bật công tắc **đầu tiên** (Email/Password). **Không** bật “Email link”. Bấm **Save**.

### A3. Tạo cơ sở dữ liệu Firestore

1. Menu bên trái: **Build › Firestore Database** (hoặc **Databases & Storage › Firestore**). Bấm **Create database**.
2. Nếu được hỏi phiên bản (edition), chọn **Standard**.
3. **Database ID**: để nguyên `(default)`.
4. **Location**: chọn **asia-southeast1 (Singapore)**, gần Việt Nam nên nhanh hơn. Mục này không đổi được về sau.
5. Chọn **Start in production mode**, rồi bấm **Create**.

### A4. Dán quy tắc bảo mật

Quy tắc này đảm bảo chỉ tài khoản của bạn đọc và ghi được dữ liệu của bạn.

1. Trong trang Firestore, mở tab **Rules**.
2. Xoá hết chữ đang có, dán đoạn dưới vào (cũng có trong file `firestore.rules`):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

3. Bấm **Publish**.

### A5. Lấy “cấu hình web”

1. Bấm biểu tượng **bánh răng ⚙** cạnh **Project Overview** (góc trên bên trái), chọn **Project settings**.
2. Kéo xuống mục **Your apps**, bấm biểu tượng **`</>`** (Web).
3. **App nickname**: `so-tu-toeic-web`. **Không** tích “Firebase Hosting”. Bấm **Register app**.
4. Firebase hiện một đoạn code. Tìm khối bắt đầu bằng `const firebaseConfig = {` và kết thúc bằng `};`. Ví dụ:

```
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "so-tu-toeic-xxxxx.firebaseapp.com",
  projectId: "so-tu-toeic-xxxxx",
  storageBucket: "so-tu-toeic-xxxxx.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};
```

5. **Sao chép cả khối** này, dán tạm vào Notepad. Bấm **Continue to console**.

Những dòng này **không phải mật khẩu**: Firebase thiết kế để chúng nằm công khai trong trang web. Lớp bảo vệ thật là quy tắc ở bước A4.

---

## Phần B — Đưa app lên mạng bằng GitHub Pages

Bỏ qua phần này nếu bạn đã làm theo README trước đó.

### B1. Tạo kho chứa (repository)

1. Đăng nhập **https://github.com**, bấm dấu **+** (góc trên phải) › **New repository**.
2. **Repository name**: `so-tu-toeic`.
3. Chọn **Public**. GitHub Pages chỉ miễn phí cho repo công khai.
4. Tích **Add a README file**, rồi bấm **Create repository**.

### B2. Bật GitHub Pages

1. Trong repo, vào **Settings › Pages**.
2. Ở mục **Build and deployment › Source**, chọn **GitHub Actions**.

### B3. Tải code lên

1. Giải nén `so-tu-toeic.zip` ra một thư mục trên máy tính.
2. Mở thư mục đó, bấm **Ctrl + A** để chọn **tất cả**, kể cả thư mục `.github`, `signing`, `www`, `tools`.
3. Trên trang repo GitHub, bấm **Add file › Upload files**. Kéo tất cả vào khung tải lên.
4. Đợi tải xong, kéo xuống bấm **Commit changes**.

### B4. Đợi app lên mạng

1. Vào tab **Actions**, đợi dòng **Deploy PWA to GitHub Pages** có dấu ✅ xanh (khoảng 1–2 phút).
   - Nếu có dấu ❌: mở dòng đó, bấm **Re-run all jobs**.
2. Địa chỉ app của bạn: **`https://<tên-github-của-bạn>.github.io/so-tu-toeic/`**

> **Lưu ý riêng tư:** repo công khai nên ai có đường link cũng xem được code, kể cả file `www/data/my-vocabulary.json` (bộ 265 từ của bạn). File này chỉ có từ vựng và câu ví dụ, không có thông tin cá nhân. Nếu không muốn để công khai, xoá file đó sau khi đã nạp từ ở Phần D. Dữ liệu học thật của bạn nằm trong Firebase, không nằm trên GitHub.

---

## Phần C — Gắn Firebase vào app

**Cách 1 (khuyên dùng): sửa file một lần, mọi máy tự nhận.**

1. Trong repo GitHub, mở lần lượt thư mục **www › js**, bấm file **`firebase-config.js`**.
2. Bấm biểu tượng **bút chì ✏️** (Edit) ở góc phải.
3. Thay các dòng trống bằng giá trị của bạn ở bước A5. Giữ nguyên dấu ngoặc kép và dấu phẩy. Kết quả trông như sau:

```
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSy...",
  authDomain: "so-tu-toeic-xxxxx.firebaseapp.com",
  projectId: "so-tu-toeic-xxxxx",
  storageBucket: "so-tu-toeic-xxxxx.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};
```

4. Bấm **Commit changes…**, rồi bấm **Commit changes** lần nữa.
5. Vào tab **Actions**, đợi dấu ✅ xanh (khoảng 1 phút).

**Cách 2: dán trong app, không sửa file.**

Trong app, bấm biểu tượng **đám mây ☁** ở trang chủ. Dán cả khối `const firebaseConfig = {…};` vào ô **Cấu hình Firebase**, bấm **Lưu và kết nối**. Cách này phải làm trên **từng máy**.

---

## Phần D — Cài trên iPhone và nạp 265 từ

1. Mở **Safari**, vào địa chỉ app ở bước B4. Bắt buộc dùng Safari, không dùng Chrome.
2. Bấm nút **Chia sẻ** (ô vuông có mũi tên lên) › **Thêm vào MH chính** › **Thêm**.
3. Mở app từ biểu tượng **Sổ từ TOEIC** vừa xuất hiện trên màn hình. Từ giờ luôn mở từ biểu tượng này.
4. Ở trang chủ, bấm biểu tượng **đám mây ☁** (góc trên phải).
5. Nhập **email** và **mật khẩu** (ít nhất 6 ký tự, nhớ kỹ để dùng cho các máy khác). Bấm **Tạo tài khoản**, rồi **Tạo tài khoản** lần nữa để xác nhận.
6. Thấy trạng thái **Đã đồng bộ** là xong. Kéo xuống, bấm **Nạp bộ từ có sẵn**.
   - Nút này cũng có ở trang chủ khi sổ từ đang trống.
7. Sau vài giây, Sổ từ có **265 từ, 22 chủ đề**, và mục Ngữ pháp › Ghi chú của tôi có 3 ghi chú.

**Kiểm tra dữ liệu đã lên mạng:** trên máy tính, vào Firebase › **Firestore Database › Data**. Bạn sẽ thấy `users › (một mã dài) › words`, bên trong có 265 mục.

Bộ từ có sẵn đã được sửa sẵn các lỗi trong file Excel gốc:

| Lỗi trong file gốc | Đã sửa thành |
|---|---|
| Chủ đề Maketing, Warreanties, Pentions, Ordering supplies | Marketing, Warranties, Pensions, Ordering Supplies |
| Nhóm “Applying and interviewing” (chữ i thường: conduct, hire, mentor…) | **Hiring and Training** (đúng bài 13 trong sheet “Trang tính4”) |
| Câu ví dụ của *fad* và *inspiration* bị đặt nhầm cho nhau | Đổi lại cho đúng từ |
| Từ “lookp up to”, câu “Many students loop upto…” | “look up to”, “Many students look up to their teachers.” |
| Từ “dispute + N / agure + about” | “dispute”, ghi chú “dispute + N = argue about + N” |
| Định nghĩa “a guarabtee” | “a guarantee” |

Các câu bạn tự đặt (cột H) được giữ nguyên. Hãy dùng nút **AI chấm** trong từng từ để tự sửa.

---

## Phần E — Dùng trên máy tính (Windows)

1. Mở **Chrome** hoặc **Edge**, vào địa chỉ app.
2. Nếu muốn có biểu tượng riêng như app: bấm biểu tượng **Cài đặt ứng dụng** ở cuối thanh địa chỉ (hình màn hình có mũi tên).
3. Bấm **đám mây ☁**, nhập **cùng email và mật khẩu**, bấm **Đăng nhập**.
4. Đợi vài giây, toàn bộ từ và tiến độ ôn từ iPhone sẽ hiện ra.

**Không bấm “Nạp bộ từ có sẵn” trên máy thứ hai**, vì dữ liệu đã có từ mạng. Lỡ bấm cũng không sao: app gộp theo từ nên không bị trùng.

---

## Phần F — Cài trên Android (tuỳ chọn)

1. GitHub › tab **Actions** › chọn **Build Android APK** (cột trái) › **Run workflow** › **Run workflow**.
2. Đợi khoảng 5–8 phút đến khi có dấu ✅. Bấm vào lần chạy đó, kéo xuống **Artifacts**, tải **so-tu-toeic-apk**.
3. Giải nén ra file `so-tu-toeic.apk`, chép sang điện thoại và mở để cài. Nếu máy hỏi, cho phép “cài ứng dụng không rõ nguồn gốc”.
4. Mở app › **đám mây ☁** › **Đăng nhập** cùng email.

Bản APK không cần dán cấu hình nếu bạn đã làm Phần C cách 1 **trước** khi build.

---

## Phần G — Khoá chặt chỉ cho email của bạn (nên làm)

Sau khi đã tạo tài khoản ở Phần D, có thể khoá để không ai khác tạo tài khoản trong project của bạn dùng ké hạn mức:

1. Firebase › **Firestore Database › Rules**.
2. Sửa dòng `allow read, write: …` thành dòng dưới (thay email của bạn vào):

```
      allow read, write: if request.auth != null && request.auth.uid == userId && request.auth.token.email == "email-cua-ban@gmail.com";
```

3. Bấm **Publish**.

---

## Phần H — Trợ lý AI miễn phí (tuỳ chọn)

1. Vào **https://aistudio.google.com**, đăng nhập Gmail, chọn **Get API key › Create API key**, rồi sao chép key.
2. Trong app: **Cài đặt › Trợ lý AI › Dịch vụ: Google Gemini**. Dán key, bấm **Kiểm tra**.

Mỗi máy nhập key một lần. Key không được đồng bộ lên mạng, để giữ an toàn.

---

## Dùng hằng ngày

- **Cứ học bình thường.** Mọi thay đổi tự gửi lên sau vài giây. Máy khác thấy ngay khi đang mở, hoặc ở lần mở app tiếp theo.
- **Mất mạng vẫn học được.** Có mạng lại app tự gửi bù.
- **Biểu tượng đám mây ở trang chủ:**
  - Xanh lá: đã đồng bộ.
  - Vàng: đang gửi hoặc đang offline.
  - Đỏ: có lỗi, bấm vào để xem.
- **Sao lưu dự phòng:** thỉnh thoảng vào **Cài đặt › Sao lưu đầy đủ**, lưu file `.json` vào Tệp/iCloud Drive.

## Giới hạn miễn phí

Gói Spark của Firebase **không cần thẻ thanh toán và không bao giờ tự tính tiền**.

- Hạn mức mỗi ngày: 50.000 lượt đọc, 20.000 lượt ghi, 1 GB dữ liệu.
- Một ngày ôn 100 thẻ chỉ dùng khoảng 200 lượt ghi.
- Nếu lỡ dùng quá, việc đồng bộ tạm dừng đến hôm sau. App vẫn chạy và dữ liệu trên máy không mất.

---

## Gặp lỗi?

| App báo | Cách sửa |
|---|---|
| Chưa bật đăng nhập Email/Password | Làm lại bước **A2**, nhớ bấm Save |
| Chưa tạo Firestore Database | Làm bước **A3** |
| Firestore từ chối truy cập | Bước **A4**: dán lại quy tắc, bấm Publish. Nếu đã làm Phần G, kiểm tra email trong quy tắc có đúng email đăng nhập không |
| apiKey không đúng | Dán lại khối cấu hình ở **C** cho đúng, không thiếu dấu ngoặc kép |
| Sai email hoặc mật khẩu | Bấm **Quên mật khẩu** để nhận email đặt lại (xem cả thư rác) |
| Trạng thái mãi “Chưa cấu hình Firebase” | Phần C cách 1: đợi Actions có dấu ✅, rồi đóng hẳn app và mở lại. Hoặc dùng cách 2 |
| iPhone không thấy bản mới sau khi sửa trên GitHub | Mở app, đợi thông báo **“Có phiên bản mới”** rồi bấm **Cập nhật**. Hoặc đóng hẳn app (vuốt lên) và mở lại 1–2 lần |
| Số từ bị nhân đôi | Có thể bạn đã nhập file Excel gốc **và** bộ từ có sẵn. Trong Sổ từ, xoá các từ trùng (thường là các bản có lỗi chính tả như “lookp up to”) |
