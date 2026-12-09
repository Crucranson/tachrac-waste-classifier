export interface AiMistakeCase {
  id: string;
  situation: string;
  cause: string;
  fix: string;
}

export const AI_MISTAKES: AiMistakeCase[] = [
  {
    id: 'plastic-cup-food',
    situation: 'Ly nhựa dính đồ ăn',
    cause: 'Màu thức ăn che mất đặc trưng ly nhựa.',
    fix: 'Đổ bỏ thức ăn thừa hoặc xoay mặt sạch về phía camera',
  },
  {
    id: 'crushed-can',
    situation: 'Lon nước bị bóp méo',
    cause: 'Bị biến dạng, méo mó.',
    fix: 'Giữ nguyên dáng lon hoặc xoay lộ phần vỏ kim loại rõ nét',
  },
  {
    id: 'backlit-or-overlapping',
    situation: 'Ngược sáng hoặc rác chồng chéo',
    cause: 'Thiếu chi tiết, bị che khuất. Model gộp đặc trưng của nhiều vật nên độ tin cậy giảm.',
    fix: 'Chiếu sáng đều từ phía trước và quét từng món rác riêng lẻ',
  },
];
