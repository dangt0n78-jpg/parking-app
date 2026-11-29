// Dữ liệu cấu hình chuẩn cho sinh viên PTIT - Cơ sở Hà Đông

export const VEHICLE_TYPES = [
  { id: 'xe_tay_ga', label: 'Xe tay ga' },
  { id: 'xe_so', label: 'Xe số / Xe máy điện' },
  { id: 'xe_dap', label: 'Xe đạp / Xe đạp điện' }
];

export const PRIORITY_OPTIONS = [
  {
    id: 'ho_ngheo',
    label: 'Sinh viên thuộc hộ nghèo',
    discountRate: 100,
    discountText: 'Miễn 100% phí vé ưu đãi'
  },
  {
    id: 'can_ngheo',
    label: 'Sinh viên thuộc hộ cận nghèo',
    discountRate: 50,
    discountText: 'Giảm 50% phí vé tháng'
  },
  {
    id: 'chinh_sach',
    label: 'Con thương binh, liệt sĩ / Khuyết tật',
    discountRate: 100,
    discountText: 'Miễn 100% phí vé ưu đãi'
  },
  {
    id: 'vung_kho_khan',
    label: 'Sinh viên vùng đặc biệt khó khăn',
    discountRate: 50,
    discountText: 'Giảm 50% phí vé tháng'
  }
];

export const TICKET_CATALOG = [
  {
    id: 'sv_luot_may',
    category: 'sv',
    isMonthly: false,
    title: 'Vé lượt sinh viên (Xe máy)',
    subtitle: 'Áp dụng cho xe số, xe tay ga và xe máy điện trong ngày',
    durationLabel: '1 ngày (06:00 - 22:00)',
    durationDays: 1,
    basePrice: 3000,
    badge: 'Vé lượt'
  },
  {
    id: 'sv_tuan',
    category: 'sv',
    isMonthly: false,
    title: 'Vé tuần sinh viên PTIT',
    subtitle: 'Ra vào không giới hạn lượt tại các nhà xe sinh viên',
    durationLabel: '7 ngày liên tiếp',
    durationDays: 7,
    basePrice: 25000,
    badge: 'Tiết kiệm'
  },
  {
    id: 'sv_thang_dap',
    category: 'sv',
    isMonthly: true,
    title: 'Vé tháng sinh viên - Xe đạp / Điện',
    subtitle: 'Bao gồm quyền kích hoạt nhận diện khuôn mặt tại cổng',
    durationLabel: '30 ngày',
    durationDays: 30,
    basePrice: 25000,
    badge: 'Vé tháng'
  },
  {
    id: 'sv_thang_so',
    category: 'sv',
    isMonthly: true,
    title: 'Vé tháng sinh viên - Xe số / Xe máy điện',
    subtitle: 'Bao gồm thẻ QR động và quyền quét khuôn mặt qua cổng',
    durationLabel: '30 ngày',
    durationDays: 30,
    basePrice: 100000,
    badge: 'Phổ biến'
  },
  {
    id: 'sv_thang_ga',
    category: 'sv',
    isMonthly: true,
    title: 'Vé tháng sinh viên - Xe tay ga',
    subtitle: 'Bao gồm thẻ QR động và quyền quét khuôn mặt qua cổng',
    durationLabel: '30 ngày',
    durationDays: 30,
    basePrice: 150000,
    badge: 'Vé tháng'
  },
  {
    id: 'sv_hoc_ky',
    category: 'sv',
    isMonthly: true,
    title: 'Vé học kỳ sinh viên (4 tháng)',
    subtitle: 'Ưu đãi cả học kỳ, kèm mở khóa quét khuôn mặt toàn thời gian',
    durationLabel: '120 ngày',
    durationDays: 120,
    basePrice: 520000,
    badge: 'Học kỳ'
  },
  {
    id: 'db_luot',
    category: 'dac_biet',
    isMonthly: false,
    title: 'Vé lượt hỗ trợ hoàn cảnh đặc biệt',
    subtitle: 'Mức phí trợ giá dành cho sinh viên đã duyệt hồ sơ ưu tiên',
    durationLabel: '1 ngày (06:00 - 22:00)',
    durationDays: 1,
    basePrice: 3000,
    specialPrice: 1000,
    badge: 'Trợ giá'
  },
  {
    id: 'db_thang_50',
    category: 'dac_biet',
    isMonthly: true,
    title: 'Vé tháng ưu đãi hoàn cảnh khó khăn (Giảm 50%)',
    subtitle: 'Áp dụng cho hộ cận nghèo, vùng khó khăn; mở khóa quét khuôn mặt',
    durationLabel: '30 ngày',
    durationDays: 30,
    basePrice: 150000,
    specialPrice: 75000,
    badge: 'Giảm 50%'
  },
  {
    id: 'db_thang_100',
    category: 'dac_biet',
    isMonthly: true,
    title: 'Vé tháng trợ giá toàn phần (Miễn phí 100%)',
    subtitle: 'Dành cho hộ nghèo, khuyết tật, con chính sách; dùng được quét mặt',
    durationLabel: '30 ngày',
    durationDays: 30,
    basePrice: 150000,
    specialPrice: 0,
    badge: 'Hỗ trợ 100%'
  }
];

export const INITIAL_ZONES = [
  {
    id: 'A1',
    name: 'Khu A1 - Cổng chính (Sau nhà A2)',
    cameraId: 'CAM-A1-01',
    vehicleScope: 'Xe máy sinh viên',
    totalSlots: 36,
    initialEmpty: 14,
    cols: 6
  },
  {
    id: 'A2',
    name: 'Khu A2 - Cạnh Thư viện & Hội trường',
    cameraId: 'CAM-A2-02',
    vehicleScope: 'Xe máy & Xe máy điện',
    totalSlots: 30,
    initialEmpty: 9,
    cols: 6
  },
  {
    id: 'B1',
    name: 'Khu B - Sân sau Nhà A3',
    cameraId: 'CAM-B1-01',
    vehicleScope: 'Xe đạp & Xe số',
    totalSlots: 24,
    initialEmpty: 11,
    cols: 6
  },
  {
    id: 'C1',
    name: 'Khu C - Hầm A1 (Ưu tiên vé tháng)',
    cameraId: 'CAM-C1-01',
    vehicleScope: 'Vé tháng & Quét khuôn mặt',
    totalSlots: 24,
    initialEmpty: 6,
    cols: 6
  }
];

export function formatCurrency(amount) {
  if (amount === 0) return '0 đ';
  return `${Number(amount).toLocaleString('vi-VN')} đ`;
}

export function formatDateVN(isoOrDate) {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatTimeVN(isoOrDate) {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mi}:${ss}`;
}
