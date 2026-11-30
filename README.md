# TachRac — AI phân loại rác trên trình duyệt

Đồ án 2 — **CSC00004 Nhập môn Công nghệ Thông tin**, Khoa Công nghệ Thông tin, Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM.

TachRac dùng model huấn luyện bằng [Teachable Machine](https://teachablemachine.withgoogle.com/) để nhận diện rác qua **webcam** hoặc **ảnh tải lên**, hiện lớp AI đoán kèm tỉ lệ % và gợi ý bỏ đúng thùng. Mọi xử lý chạy ngay trên trình duyệt (TensorFlow.js), không gửi ảnh lên máy chủ.

## 🔗 Link website

**https://&lt;tên-github&gt;.github.io/&lt;tên-repo&gt;/**  ← thay bằng link thật sau khi bật GitHub Pages

Mở trên điện thoại: dán link vào một trang tạo mã QR (ví dụ qr-code-generator.com) rồi quét bằng camera điện thoại.

## Website có 5 phần

1. **Giới thiệu** — tên AI, việc nó làm, dành cho ai.
2. **Khung dùng thử** — bật camera (đổi camera trước/sau) hoặc tải ảnh, hiện lớp AI đoán và tỉ lệ %.
3. **Hướng dẫn dùng** — đưa vật thể nào, đứng cách bao xa (20–40 cm), mẹo để AI đoán đúng.
4. **AI sai khi nào?** — các trường hợp AI hay sai mà nhóm tìm ra.
5. **Thành viên nhóm**.

Tính năng thêm: Chế độ Demo (dùng thử khi chưa có model), nạp model bằng link hoặc 3 tệp, cảnh báo khi độ tin cậy < 60%, lịch sử quét lưu trong trình duyệt.

## Gắn model Teachable Machine

Trong Teachable Machine (Image Project): **Export Model → TensorFlow.js**, sau đó:

- **Upload my model** → copy link → dán vào tab *Dán link TM* trên web; hoặc
- **Download my model** → giải nén → chọn cùng lúc `model.json`, `metadata.json`, `weights.bin` ở tab *Tải 3 tệp model*.

## Chạy trên máy

```bash
npm install
npm run dev     # mở trang ở localhost
npm test        # chạy unit test
npm run build   # build ra thư mục dist/
```

## Đưa lên GitHub Pages

1. Push code lên repo GitHub công khai (nhánh `main` hoặc `master`).
2. Vào **Settings → Pages → Source: GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` sẽ tự build và đăng web. Link hiện trong tab **Actions** / **Settings → Pages**.

## Mỗi thành viên commit thế nào (ít nhất 2 commit)

Sửa ngay trên trang GitHub (bấm biểu tượng ✏️ ở file → *Commit changes*):

- `src/data/teamMembers.ts` — điền họ tên, MSSV, vai trò của mình.
- `src/data/aiLimitations.ts` — thêm/sửa trường hợp AI đoán sai mà bạn thử được.
- `src/data/usageGuide.ts` — chỉnh mẹo dùng.
- `README.md` — bổ sung link web, mô tả.

Mỗi lần commit, web sẽ tự cập nhật sau 1–2 phút.
