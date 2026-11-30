# TachRac — AI phân loại rác trên trình duyệt

Đồ án 2 — **CSC00004 Nhập môn Công nghệ Thông tin**, Khoa Công nghệ Thông tin, Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM.

TachRac dùng model huấn luyện bằng [Teachable Machine](https://teachablemachine.withgoogle.com/) để nhận diện rác qua **webcam** hoặc **ảnh tải lên**, hiện lớp AI đoán kèm tỉ lệ % và gợi ý bỏ đúng thùng. Mọi xử lý chạy ngay trên trình duyệt (TensorFlow.js), không gửi ảnh lên máy chủ.

## 🔗 Link website

- **Trang giới thiệu:** https://feurispt2.github.io/tachrac-waste-classifier/
- **Trang quét trực tiếp:** https://feurispt2.github.io/tachrac-waste-classifier/scanner.html

Mở trên điện thoại: quét mã QR dẫn tới link trên bằng camera điện thoại (hoặc tạo mã QR tại qr-code-generator.com từ link trên).

## Cấu trúc 2 trang & 5 phần

- **Trang giới thiệu (`index.html`)**:
  1. **Giới thiệu** — tên AI, việc nó làm, dành cho ai (kèm hiệu ứng WebGL `grain-gradient` & `cursor-spotlight`).
  2. **Hướng dẫn dùng** — đưa vật thể nào, đứng cách bao xa (20–40 cm), mẹo để AI đoán đúng (kèm hiệu ứng `edge-glow` & `counter-rolls`).
  3. **AI sai khi nào?** — các trường hợp AI hay sai mà nhóm tìm ra.
  4. **Thành viên nhóm**.
- **Trang quét rác (`scanner.html`)**:
  5. **Khung dùng thử riêng biệt** — bật camera (đổi camera trước/sau) hoặc tải ảnh, gắn link/3 tệp model Teachable Machine, hiện lớp AI đoán, tỉ lệ % và tra cứu nhanh 6 màu thùng rác.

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
