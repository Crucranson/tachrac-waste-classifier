export interface TeamMember {
  id: string;
  name: string;
  studentId: string;
  role: string;
  contribution: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'member-1',
    name: 'Thành viên 1',
    studentId: 'Frontend & Deploy',
    role: 'Giao diện & Tối ưu web',
    contribution: 'Thiết kế luồng đa trang, hiệu ứng chuyển động và kiểm thử đa thiết bị.',
  },
  {
    id: 'member-2',
    name: 'Thành viên 2',
    studentId: 'AI & Dataset',
    role: 'Huấn luyện model Teachable Machine',
    contribution: 'Thu thập ảnh mẫu, gắn nhãn 7 nhóm phân loại và huấn luyện mô hình AI tích hợp sẵn trên web.',
  },
  {
    id: 'member-3',
    name: 'Thành viên 3',
    studentId: 'QA & UX Research',
    role: 'Kiểm thử sai sót AI & Hướng dẫn dùng',
    contribution: 'Thử nghiệm ánh sáng, khoảng cách và tổng hợp các trường hợp AI dễ đoán sai.',
  },
  {
    id: 'member-4',
    name: 'Thành viên 4',
    studentId: 'Docs & Mobile',
    role: 'Tài liệu & Trải nghiệm di động',
    contribution: 'Hoàn thiện hướng dẫn sử dụng, QR truy cập nhanh và kiểm tra trên điện thoại.',
  },
];
