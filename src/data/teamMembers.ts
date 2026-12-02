export interface TeamMember {
  id: string;
  name: string;
  role: string;
  contribution: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'duy-phong',
    name: 'Duy Phong',
    role: 'Code logic',
    contribution: 'Phụ trách luồng xử lý nhận diện AI, lưu trữ dữ liệu và logic vận hành ứng dụng.',
  },
  {
    id: 'hoang-tien',
    name: 'Hoàng Tiến',
    role: 'Train model AI (v1 & v2)',
    contribution: 'Thu thập ảnh mẫu, huấn luyện và cải tiến mô hình AI phân loại 7 nhóm (v1 & v2).',
  },
  {
    id: 'vinh-hung',
    name: 'Vĩnh Hưng',
    role: 'Nội dung & Thuyết trình',
    contribution: 'Biên soạn nội dung đồ án, tài liệu hướng dẫn và chuẩn bị phần thuyết trình.',
  },
  {
    id: 'phuong-nhi',
    name: 'Phương Nhi',
    role: 'Thiết kế poster',
    contribution: 'Thiết kế poster trình bày sản phẩm và đồng bộ hình ảnh trực quan cho đồ án.',
  },
  {
    id: 'phuc-toan',
    name: 'Phúc Toàn',
    role: 'Giao diện web',
    contribution: 'Xây dựng bố cục đa trang, hiệu ứng tương tác và tối ưu hiển thị đa thiết bị.',
  },
  {
    id: 'anh-khoa',
    name: 'Anh Khoa',
    role: 'Test số liệu',
    contribution: 'Kiểm thử thực tế độ chính xác của mô hình, đo đạc và tổng hợp số liệu đánh giá.',
  },
];
