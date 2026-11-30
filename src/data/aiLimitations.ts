export interface AiMistakeCase {
  id: string;
  situation: string;
  cause: string;
  fix: string;
}

export const AI_MISTAKES: AiMistakeCase[] = [
  {
    id: 'low-light',
    situation: 'Thiếu sáng hoặc chụp ngược sáng',
    cause: 'Vùng tối làm mất chi tiết màu sắc, dễ nhầm nhựa tối màu với kim loại.',
    fix: 'Hướng vật thể về phía nguồn sáng',
  },
  {
    id: 'transparent-plastic-glass',
    situation: 'Chai nhựa trong và chai thủy tinh',
    cause: 'Bề mặt phản chiếu ánh sáng giống nhau khiến hai lớp dễ chia % gần bằng nhau.',
    fix: 'Xoay nghiêng chai để lộ nắp hoặc nhãn',
  },
  {
    id: 'multiple-items',
    situation: 'Nhiều loại rác trong cùng khung hình',
    cause: 'Model gộp đặc trưng của cả hai vật làm độ tin cậy tụt xuống dưới 60%.',
    fix: 'Quét từng món rác riêng lẻ',
  },
  {
    id: 'crushed-or-dirty',
    situation: 'Vật thể bị bóp méo, ướt hoặc dính bẩn',
    cause: 'Hình dạng khác xa ảnh mẫu lúc huấn luyện trên Teachable Machine.',
    fix: 'Bổ sung ảnh biến dạng vào tập train',
  },
  {
    id: 'too-far-cluttered',
    situation: 'Đưa quá xa (> 60 cm) hoặc nền quá rối',
    cause: 'AI học nhầm chi tiết bàn, tay hoặc đồ vật xung quanh thay vì món rác.',
    fix: 'Đưa gần 20–40 cm trên nền trơn',
  },
];
