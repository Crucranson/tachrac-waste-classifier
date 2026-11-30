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
    studentId: 'Cập nhật MSSV tại src/data/teamMembers.ts',
    role: 'Nhóm trưởng · Giao diện & GitHub Pages',
    contribution: 'Thiết kế luồng trang web, kiểm thử đa thiết bị và triển khai GitHub Pages.',
  },
  {
    id: 'member-2',
    name: 'Thành viên 2',
    studentId: 'Cập nhật MSSV tại src/data/teamMembers.ts',
    role: 'Huấn luyện model Teachable Machine',
    contribution: 'Thu thập ảnh mẫu, gắn nhãn các lớp rác và xuất model TensorFlow.js.',
  },
  {
    id: 'member-3',
    name: 'Thành viên 3',
    studentId: 'Cập nhật MSSV tại src/data/teamMembers.ts',
    role: 'Kiểm thử sai sót AI & Hướng dẫn dùng',
    contribution: 'Thử nghiệm ánh sáng, khoảng cách và tổng hợp các trường hợp AI dễ đoán sai.',
  },
  {
    id: 'member-4',
    name: 'Thành viên 4',
    studentId: 'Cập nhật MSSV tại src/data/teamMembers.ts',
    role: 'Tài liệu README & Kiểm thử di động',
    contribution: 'Viết tài liệu hướng dẫn sử dụng, tạo mã QR và kiểm tra hiển thị trên điện thoại.',
  },
];
