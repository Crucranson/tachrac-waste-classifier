# Thiết kế: Nâng cấp bộ phân loại rác TachRac từ RealWaste (Phương án B)

**Branch:** `feat/realwaste-model`  
**Ngày:** 2026-12-04  
**Trạng thái:** Đã duyệt triển khai  

## 1. Bối cảnh & Mục tiêu

- **Vấn đề:** Mô hình Teachable Machine hiện tại (`public/model/`, MobileNetV2 α=0.35) bị thiên lệch mạnh sang lớp `Nền / Vật lạ` (ảnh chai nước thật ngoài đời bị chấm `Nền / Vật lạ` 99.4%, `Nhựa tái chế` 0.1%) và dễ nhầm chai nhựa trong suốt với thủy tinh.
- **Mục tiêu:** Huấn luyện lại một mô hình **Image Classification** mạnh hơn (`MobileNetV2 α=0.75` mặc định cho mobile ~2.8 MB FP16, tùy chọn `α=1.0` + 2 giai đoạn fine-tune + `CategoricalCrossentropy(label_smoothing=0.08)` + Data Augmentation sát webcam + `class_weight`) từ bộ dữ liệu thực tế **RealWaste** (4.752 ảnh từ nhà máy xử lý rác Whyte's Gully) trộn đều với ảnh gia đình trên Hugging Face và ảnh nền trống.
- **Giữ nguyên kiến trúc web:** Xuất mô hình dưới dạng TensorFlow.js `LayersModel` (lượng tử hóa FP16 ~4–5 MB) gồm `model.json`, các tệp trọng số `.bin`, và `metadata.json` — chép thẳng vào `public/model/` để chạy 100% tĩnh trên GitHub Pages, tương thích trực tiếp với pipeline `COCO-SSD` + `tmModel.ts` hiện có mà không cần sửa kiến trúc giao diện.

## 2. Phương án đã cân nhắc

1. **Phương án A (Auto-label + YOLOv8n → TF.js FP16):** Tự động vẽ khung bao cho 4.752 ảnh RealWaste rồi train 1 model Object Detection thay thế `COCO-SSD`. Cho kết quả 1 model duy nhất nhưng thời gian chuẩn bị dữ liệu và độ phức tạp tích hợp cao hơn.
2. **Phương án B (Train Classification trực tiếp từ RealWaste → thay `public/model/`) — Đã chọn:** Tận dụng ngay thư mục ảnh theo lớp sẵn có của `RealWaste`, train ~10 phút trên Google Colab T4 GPU miễn phí, xuất chuẩn `LayersModel` FP16 tương thích `@tensorflow/tfjs@4.22.0` và thả thẳng vào `public/model/`.

## 3. Ánh xạ nhãn (RealWaste 9 lớp + Pin → 7 nhóm TachRac)

Thứ tự nhãn chuẩn trong `metadata.json`:

| Index | Nhãn TachRac | Nguồn dữ liệu train |
| :---: | :--- | :--- |
| 0 | `Nhựa tái chế` | `RealWaste/Plastic` (921) + 350 ảnh `plastic` từ Hugging Face (`omasteam/waste-garbage-management-dataset`) + ảnh Drive (tùy chọn) |
| 1 | `Giấy & Carton` | `RealWaste/Cardboard` (461) + `RealWaste/Paper` (500) + 350 ảnh `cardboard`/`paper` từ Hugging Face |
| 2 | `Thủy tinh` | `RealWaste/Glass` (420) + 300 ảnh `glass` từ Hugging Face |
| 3 | `Kim loại / Vỏ lon` | `RealWaste/Metal` (790) + 300 ảnh `metal` từ Hugging Face |
| 4 | `Rác hữu cơ` | `RealWaste/Food Organics` (411) + `RealWaste/Vegetation` (436) + 350 ảnh `biological` từ Hugging Face |
| 5 | `Pin` | Tải tự động (streaming) tối đa 750 ảnh lớp `battery` từ Hugging Face (fallback Wikimedia Commons) |
| 6 | `Nền / Vật lạ` | Trộn 50/50: tối đa 225 ảnh bàn/tường/phòng trống (`Background_Empty` + Drive) + tối đa 225 ảnh `RealWaste/Miscellaneous Trash` & `Textile Trash` |

## 4. Kiến trúc huấn luyện & tương thích trình duyệt

- **Framework:** `tf_keras` với `TF_USE_LEGACY_KERAS=1` để bảo đảm tệp `model.json` xuất ra chuẩn Keras 2 `tfjs-layers`, chạy mượt trên `@tensorflow/tfjs@4.22.0` (WebGL & CPU fallback).
- **Augmentation tách khỏi đồ thị suy luận:** Lật ngang, xoay ngẫu nhiên ±20° (`RandomRotation` trong `tf.data` batch), zoom/crop 82–100%, đổi sáng/tương phản/độ bão hòa, làm mờ nhẹ 3×3 (25%), nhiễu Gaussian nhẹ (35%), và **Random Erasing / Cutout** (40%, che 10–20% để mô phỏng bàn tay cầm) chỉ chạy khi train — đồ thị xuất ra chỉ chứa `MobileNetV2 (224×224, α=0.75)` + `GlobalAveragePooling2D` + `Dense(128, relu)` + `Dense(7, softmax)`.
- **Tiền xử lý & Loss:** Chuẩn hóa pixel `(pixel / 127.5) - 1.0` ở cả Colab và `src/services/tmModel.ts`; dùng `CategoricalCrossentropy(label_smoothing=0.08)` với nhãn one-hot để hạn chế quá tự tin ảo.
- **Chiến lược 2 giai đoạn:**
  - Giai đoạn 1 (8 epoch): Đóng băng backbone MobileNetV2, train head với `Adam(1e-3)` và `class_weight`.
  - Giai đoạn 2 (tối đa 12 epoch): Mở khóa 40 lớp cuối (giữ `BatchNormalization` đóng băng), fine-tune với `Adam(5e-5)`, `ReduceLROnPlateau` và `EarlyStopping`.
- **Lượng tử hóa FP16:** Giảm dung lượng trọng số xuống ~2.8 MB (`α=0.75`) khi deploy GitHub Pages.

## 5. Kiểm chứng & Tích hợp trên Web

- `notebooks/train_realwaste_tfjs.ipynb`: Colab Notebook chạy từ đầu đến cuối, tự tải RealWaste + ảnh Pin, đánh giá Classification Report & Confusion Matrix, đóng gói `tachrac-realwaste-model.zip`.
- `scripts/verify-model.mjs`: Script Node.js đọc `public/model/metadata.json`, `model.json` và tự ghép mọi shard `.bin` (hỗ trợ cả `weights.bin` đơn lẫn `group1-shard*.bin` FP16) để kiểm chứng nhanh độ chính xác trên 18 ảnh mẫu `public/demo/*.jpg`.
- `src/services/tmModel.ts` & `src/components/BuiltinModelCard.tsx`: Đọc và hiển thị thêm `modelName` từ `metadata.json` để xác nhận ngay phiên bản model đang chạy trên giao diện.
