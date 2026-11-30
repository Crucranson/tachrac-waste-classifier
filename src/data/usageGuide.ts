export interface UsageStep {
  id: string;
  title: string;
  summary: string;
}

export const USAGE_STEPS: UsageStep[] = [
  {
    id: 'what-object',
    title: 'Đưa vật thể nào',
    summary:
      'Đặt từng món rác riêng lẻ như chai nhựa, lon nhôm, bìa carton, lọ thủy tinh, vỏ trái cây hoặc pin cũ vào giữa khung hình.',
  },
  {
    id: 'distance',
    title: 'Đứng cách bao xa (20–40 cm)',
    summary:
      'Giữ vật thể cách camera khoảng 20 đến 40 cm sao cho món rác chiếm 50–70% khung hình và không bị cắt mất cạnh.',
  },
  {
    id: 'accuracy-tips',
    title: 'Mẹo để AI đoán đúng',
    summary:
      'Chiếu sáng đều từ phía trước, dùng nền trơn ít chi tiết rối và giữ tay ổn định khoảng 1 giây khi bật webcam.',
  },
];

export const USAGE_METRICS = [
  { label: 'Khoảng cách quét tối ưu', value: '20-40 cm' },
  { label: 'Kích thước ảnh đầu vào', value: '224 px' },
  { label: 'Chu kỳ nhận diện webcam', value: '250 ms' },
  { label: 'Ảnh gửi lên máy chủ', value: '0 MB' },
];
