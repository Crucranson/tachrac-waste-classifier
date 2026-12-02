import type { WasteCategoryId, WasteGuide } from '../types/waste';

export const WASTE_GUIDES: Record<WasteCategoryId, WasteGuide> = {
  plastic: {
    categoryId: 'plastic',
    labelVi: 'Rác nhựa tái chế',
    binName: 'Thùng tái chế (Xanh dương)',
    binColor: '#3b82f6',
    accentHex: '#3b82f6',
    thumb: 'demo/pet-bottle.svg',
    instructions: [
      'Đổ bỏ phần nước hoặc thức ăn còn sót bên trong chai, hộp.',
      'Bóp dẹp chai nhựa và tháo nắp rời nếu khác chất liệu.',
    ],
    tip: 'Tránh bỏ túi nilon dính dầu mỡ vào thùng tái chế vì dễ làm hỏng cả mẻ nhựa.',
  },
  paper: {
    categoryId: 'paper',
    labelVi: 'Giấy và bìa carton',
    binName: 'Thùng giấy / Tái chế (Vàng nhạt)',
    binColor: '#eab308',
    accentHex: '#eab308',
    thumb: 'demo/cardboard-box.svg',
    instructions: [
      'Gỡ bỏ băng keo, ghim bấm lớn và phần nhựa bọc ngoài hộp.',
      'Gấp phẳng thùng carton để tiết kiệm thể tích thùng thu gom.',
    ],
    tip: 'Giấy dính dầu mỡ hoặc khăn giấy đã sử dụng cần bỏ vào nhóm rác còn lại.',
  },
  glass: {
    categoryId: 'glass',
    labelVi: 'Thủy tinh',
    binName: 'Thùng thủy tinh (Xanh ngọc)',
    binColor: '#14b8a6',
    accentHex: '#14b8a6',
    thumb: 'demo/glass-jar.svg',
    instructions: [
      'Tráng sạch chai lọ thủy tinh trước khi bỏ vào thùng.',
      'Nếu thủy tinh bị vỡ, bọc kín bằng giấy báo và ghi chú bên ngoài.',
    ],
    tip: 'Không trộn gốm sứ vỡ hoặc gương kính cửa sổ vào luồng tái chế chai lọ thủy tinh.',
  },
  metal: {
    categoryId: 'metal',
    labelVi: 'Kim loại và vỏ lon',
    binName: 'Thùng kim loại (Xám bạc)',
    binColor: '#94a3b8',
    accentHex: '#94a3b8',
    thumb: 'demo/aluminum-can.svg',
    instructions: [
      'Tráng sơ lon nhôm, hộp thiếc để loại bỏ cặn đồ uống hoặc thực phẩm.',
      'Ấn dẹp vỏ lon nếu có thể và cẩn thận với mép nắp hộp sắc nhọn.',
    ],
    tip: 'Nhôm và sắt có thể tái chế nhiều lần mà không giảm chất lượng vật liệu.',
  },
  organic: {
    categoryId: 'organic',
    labelVi: 'Rác hữu cơ dễ phân hủy',
    binName: 'Thùng hữu cơ (Xanh lá)',
    binColor: '#22c55e',
    accentHex: '#22c55e',
    thumb: 'demo/organic-fruit.svg',
    instructions: [
      'Tách riêng thức ăn thừa, vỏ trái cây, bã cà phê khỏi túi nilon.',
      'Để ráo nước trước khi cho vào thùng ủ phân hoặc thùng rác hữu cơ.',
    ],
    tip: 'Rác hữu cơ sạch có thể ủ thành phân compost cho cây trồng trong 4 đến 8 tuần.',
  },
  hazardous: {
    categoryId: 'hazardous',
    labelVi: 'Pin',
    binName: 'Điểm thu gom pin (Đỏ)',
    binColor: '#ef4444',
    accentHex: '#ef4444',
    thumb: 'demo/used-battery.svg',
    instructions: [
      'Không bỏ chung pin cũ vào thùng rác sinh hoạt thông thường.',
      'Dán băng dính hai đầu cực pin cũ và mang tới điểm thu gom pin chuyên biệt.',
    ],
    tip: 'Một viên pin tiểu bị rò rỉ có thể gây ô nhiễm nguồn nước ngầm trong thời gian dài.',
  },
  other: {
    categoryId: 'other',
    labelVi: 'Nền / Vật lạ',
    binName: 'Không phân loại / Nền (Xám)',
    binColor: '#71717a',
    accentHex: '#71717a',
    thumb: 'demo/background-object.svg',
    instructions: [
      'Khung hình hiện là nền trống hoặc vật lạ không thuộc 6 loại rác cần phân loại.',
      'Đặt 1 món rác rõ nét vào giữa khung (cách camera 20–40 cm) để AI nhận diện lại.',
    ],
    tip: 'Nhóm Nền / Vật lạ giúp AI tránh đoán nhầm khi trước camera chưa có rác hoặc chỉ có tay và mặt bàn.',
  },
};

export const WASTE_GUIDE_LIST: WasteGuide[] = [
  WASTE_GUIDES.plastic,
  WASTE_GUIDES.paper,
  WASTE_GUIDES.glass,
  WASTE_GUIDES.metal,
  WASTE_GUIDES.organic,
  WASTE_GUIDES.hazardous,
  WASTE_GUIDES.other,
];

const KEYWORD_RULES: Array<{ categoryId: WasteCategoryId; keywords: string[] }> = [
  {
    categoryId: 'other',
    keywords: ['nen', 'vat la', 'background', 'khong co rac', 'empty', 'unknown', 'other', 'nothing'],
  },
  {
    categoryId: 'hazardous',
    keywords: ['hazard', 'battery', 'batteries', 'ewaste', 'e-waste', 'pin', 'nguy hai', 'dien tu', 'bong den', 'hoa chat'],
  },
  {
    categoryId: 'plastic',
    keywords: ['plastic', 'pet', 'hdpe', 'bottle', 'nhua', 'chai nhua', 'nilon', 'tui nhua', 'hop nhua'],
  },
  {
    categoryId: 'paper',
    keywords: ['paper', 'cardboard', 'carton', 'giay', 'bia', 'bao cu', 'tap chi'],
  },
  {
    categoryId: 'glass',
    keywords: ['glass', 'thuy tinh', 'chai lo', 'binh thuy tinh'],
  },
  {
    categoryId: 'metal',
    keywords: ['metal', 'aluminum', 'aluminium', 'tin', 'can', 'kim loai', 'nhom', 'sat', 'lon'],
  },
  {
    categoryId: 'organic',
    keywords: ['organic', 'bio', 'compost', 'food', 'huu co', 'thuc an', 'vo trai cay', 'la cay', 'rau cu'],
  },
];

function normalizeLabel(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveWasteGuide(className: string): WasteGuide {
  const normalized = normalizeLabel(className);
  if (!normalized) {
    return WASTE_GUIDES.other;
  }

  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      return WASTE_GUIDES[rule.categoryId];
    }
  }

  return WASTE_GUIDES.other;
}
