import { PRIORITY_OPTIONS, TICKET_CATALOG, formatCurrency, formatDateVN, formatTimeVN } from './data.js';

const STORAGE_KEY = 'ptit_parking_app_v1';

function addDays(baseDate, days) {
  const d = new Date(baseDate.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function inferMethodBadge(type) {
  switch (type) {
    case 'face':
      return 'Khuôn mặt';
    case 'payment':
      return 'VietQR';
    case 'priority':
      return 'Phòng CTSV';
    case 'ai':
      return 'Camera AI';
    default:
      return 'QR động';
  }
}

function normalizeLog(log) {
  return {
    id: log.id || `LOG-${Date.now()}`,
    type: log.type || 'entry',
    scope: log.scope || 'mine',
    methodBadge: log.methodBadge || inferMethodBadge(log.type),
    title: log.title || 'Hoạt động gửi xe',
    detail: log.detail || '',
    zoneId: log.zoneId || 'A1',
    slotCode: log.slotCode || '',
    plate: log.plate || '',
    timeLabel: log.timeLabel || 'Vừa xong',
    isNew: Boolean(log.isNew)
  };
}

const CAMPUS_SIM_TEMPLATES = {
  qr: [
    {
      type: 'entry',
      methodBadge: 'QR động',
      title: 'Sinh viên B23DCAT045 vào Khu A1',
      detail: 'Quét thẻ QR động kiểu HanoiBus | Biển số 29E1-714.22 | Ô A1-15',
      zoneId: 'A1',
      slotCode: 'A1-15',
      plate: '29E1-714.22'
    },
    {
      type: 'exit',
      methodBadge: 'QR động',
      title: 'Sinh viên B22DCCN214 ra cổng Khu A2',
      detail: 'Quét thẻ QR 30s tại barrier | Giải phóng ô A2-09 | Biển số 29P1-308.64',
      zoneId: 'A2',
      slotCode: 'A2-09',
      plate: '29P1-308.64'
    },
    {
      type: 'entry',
      methodBadge: 'QR động',
      title: 'Sinh viên B24DCDT112 vào Khu B1',
      detail: 'Vé tuần sinh viên | Xe đạp điện | Camera ghi nhận ô B1-07',
      zoneId: 'B1',
      slotCode: 'B1-07',
      plate: 'Xe đạp điện'
    },
    {
      type: 'exit',
      methodBadge: 'QR động',
      title: 'Sinh viên B22DCKT068 ra cổng Khu A1',
      detail: 'Quét thẻ QR lượt thành công | Giải phóng ô A1-22 | Biển số 29B1-418.92',
      zoneId: 'A1',
      slotCode: 'A1-22',
      plate: '29B1-418.92'
    },
    {
      type: 'entry',
      methodBadge: 'QR động',
      title: 'Sinh viên B23DCVT142 vào Khu A2',
      detail: 'Quét mã QR tại trạm cổng phụ | Gợi ý đỗ ô A2-18 | Biển số 29T1-509.31',
      zoneId: 'A2',
      slotCode: 'A2-18',
      plate: '29T1-509.31'
    },
    {
      type: 'exit',
      methodBadge: 'QR động',
      title: 'Sinh viên B24DCCN201 ra cổng Khu B1',
      detail: 'Vé tháng xe đạp | Giải phóng ô B1-14 | Thời gian gửi 3 giờ 20 phút',
      zoneId: 'B1',
      slotCode: 'B1-14',
      plate: 'Xe đạp thể thao'
    }
  ],
  face: [
    {
      type: 'face',
      methodBadge: 'Khuôn mặt',
      title: 'Sinh viên B22DCVT089 qua cổng bằng khuôn mặt',
      detail: 'Đồng bộ Thư viện PTIT | Độ khớp 99.1% | Vé tháng hợp lệ | Ô C1-05',
      zoneId: 'C1',
      slotCode: 'C1-05',
      plate: '29H1-925.10'
    },
    {
      type: 'face',
      methodBadge: 'Khuôn mặt',
      title: 'Sinh viên B23DCCN176 ra cổng Khu C1 bằng khuôn mặt',
      detail: 'Không cần quét QR | Barrier mở tự động trong 0.7 giây | Giải phóng ô C1-11',
      zoneId: 'C1',
      slotCode: 'C1-11',
      plate: '29D2-551.83'
    },
    {
      type: 'face',
      methodBadge: 'Khuôn mặt',
      title: 'Sinh viên B21DCPT033 vào Khu A2 bằng khuôn mặt',
      detail: 'Gói Vé tháng sinh trắc học | Độ khớp 98.8% | Gợi ý ô A2-12',
      zoneId: 'A2',
      slotCode: 'A2-12',
      plate: '29G1-618.49'
    },
    {
      type: 'face',
      methodBadge: 'Khuôn mặt',
      title: 'Sinh viên B22DCAT097 vào hầm Khu C1 bằng khuôn mặt',
      detail: 'Xác thực sinh trắc học LIB-PTIT | Độ khớp 99.3% | Ô C1-09',
      zoneId: 'C1',
      slotCode: 'C1-09',
      plate: '29C1-843.25'
    },
    {
      type: 'face',
      methodBadge: 'Khuôn mặt',
      title: 'Sinh viên B23DCQT019 ra cổng Khu A1 bằng khuôn mặt',
      detail: 'Vé học kỳ sinh viên | Mở barrier tự động | Giải phóng ô A1-10',
      zoneId: 'A1',
      slotCode: 'A1-10',
      plate: '29E2-674.08'
    },
    {
      type: 'face',
      methodBadge: 'Khuôn mặt',
      title: 'Sinh viên B24DCKH074 qua cổng Khu A2 bằng khuôn mặt',
      detail: 'Đối chiếu mẫu Thư viện Tầng 2 Nhà A2 | Độ khớp 98.9% | Ô A2-07',
      zoneId: 'A2',
      slotCode: 'A2-07',
      plate: '29L1-390.12'
    }
  ],
  ai: [
    {
      type: 'ai',
      methodBadge: 'Camera AI',
      title: 'Camera CAM-A1-01 cập nhật thêm 2 ô trống',
      detail: 'Máy chủ AI PTIT Vision phát hiện 2 xe rời bãi tại dãy A1-01 đến A1-06',
      zoneId: 'A1',
      slotCode: 'A1-03',
      plate: 'Hệ thống AI'
    },
    {
      type: 'ai',
      methodBadge: 'Camera AI',
      title: 'Camera CAM-A2-02 ghi nhận mật độ tăng nhẹ',
      detail: 'Khu A2 cạnh Thư viện còn 9 ô trống | Độ tin cậy nhận diện 97.6%',
      zoneId: 'A2',
      slotCode: 'A2-04',
      plate: 'Hệ thống AI'
    },
    {
      type: 'ai',
      methodBadge: 'Camera AI',
      title: 'Camera CAM-C1-01 phát hiện chỗ trống tầng hầm',
      detail: 'Khu C1 ưu tiên vé tháng vừa trống ô C1-08 | Đồng bộ 32 ms',
      zoneId: 'C1',
      slotCode: 'C1-08',
      plate: 'Hệ thống AI'
    },
    {
      type: 'ai',
      methodBadge: 'Camera AI',
      title: 'Camera CAM-B1-01 hoàn tất quét phân khu B1',
      detail: 'Xác nhận 11 ô trống khu sân sau Nhà A3 | Độ chính xác 98.4%',
      zoneId: 'B1',
      slotCode: 'B1-05',
      plate: 'Hệ thống AI'
    },
    {
      type: 'ai',
      methodBadge: 'Camera AI',
      title: 'Camera CAM-A1-01 cảnh báo giờ cao điểm ca sáng',
      detail: 'Lưu lượng xe vào Khu A1 tăng 18% | Gợi ý sinh viên chuyển sang Khu B1',
      zoneId: 'A1',
      slotCode: 'A1-19',
      plate: 'Hệ thống AI'
    },
    {
      type: 'ai',
      methodBadge: 'Camera AI',
      title: 'Camera CAM-A2-02 phát hiện ô A2-15 vừa trống',
      detail: 'Xe rời vị trí cạnh Hội trường | Đã đẩy dữ liệu về ứng dụng trong 29 ms',
      zoneId: 'A2',
      slotCode: 'A2-15',
      plate: 'Hệ thống AI'
    }
  ],
  payment: [
    {
      type: 'payment',
      methodBadge: 'VietQR',
      title: 'Gia hạn Vé tháng sinh viên - Xe số',
      detail: 'Sinh viên B23DCKH051 thanh toán VietQR 100.000 đ | Kích hoạt quét khuôn mặt',
      zoneId: 'A1',
      slotCode: '',
      plate: '29B1-740.15'
    },
    {
      type: 'priority',
      methodBadge: 'Phòng CTSV',
      title: 'Phê duyệt vé ưu đãi hoàn cảnh đặc biệt',
      detail: 'Giảm 50% phí vé tháng cho sinh viên B24DCCN094 theo hồ sơ CTSV PTIT',
      zoneId: 'A1',
      slotCode: '',
      plate: '29E2-119.80'
    },
    {
      type: 'payment',
      methodBadge: 'VietQR',
      title: 'Mua mới Vé học kỳ sinh viên (4 tháng)',
      detail: 'Sinh viên B22DCCN305 thanh toán 520.000 đ | Cộng 20 điểm P-Coin',
      zoneId: 'C1',
      slotCode: '',
      plate: '29M1-882.45'
    },
    {
      type: 'priority',
      methodBadge: 'Phòng CTSV',
      title: 'Cấp vé trợ giá miễn 100% hộ nghèo',
      detail: 'Sinh viên B23DCVT118 hoàn tất minh chứng Phòng CTSV | Hạn sử dụng 30 ngày',
      zoneId: 'A2',
      slotCode: '',
      plate: '29X1-214.07'
    },
    {
      type: 'payment',
      methodBadge: 'Ví PTIT',
      title: 'Mua Vé tuần sinh viên qua Ví điện tử',
      detail: 'Sinh viên B24DCDT063 thanh toán 25.000 đ | Kích hoạt thẻ QR động',
      zoneId: 'B1',
      slotCode: '',
      plate: 'Xe máy điện'
    },
    {
      type: 'payment',
      methodBadge: 'VietQR',
      title: 'Đăng ký Vé tháng xe tay ga kèm quét mặt',
      detail: 'Sinh viên B22DCAT155 thanh toán 150.000 đ | Mở khóa barrier Khu C1',
      zoneId: 'C1',
      slotCode: '',
      plate: '29E2-903.11'
    }
  ]
};

export function createDefaultState() {
  const now = new Date();
  const ticketStart = addDays(now, -2);
  const ticketEnd = addDays(now, 5);

  return {
    student: {
      fullName: 'Nguyễn Minh Hoàng',
      mssv: 'B22DCCN108',
      className: 'D22CQCN01-B',
      faculty: 'Công nghệ thông tin',
      phone: '0987 412 308',
      plate: '29E2-482.19',
      vehicleType: 'xe_tay_ga',
      pCoin: 120
    },
    priority: {
      status: 'none',
      optionId: '',
      optionLabel: 'Sinh viên tiêu chuẩn',
      discountRate: 0,
      documentName: '',
      approvedAt: ''
    },
    tickets: [
      {
        id: 'VE-PTIT-261108',
        packageId: 'sv_tuan',
        title: 'Vé tuần sinh viên PTIT',
        category: 'sv',
        isMonthly: false,
        pricePaid: 25000,
        startDate: ticketStart.toISOString(),
        endDate: ticketEnd.toISOString(),
        status: 'active',
        plate: '29E2-482.19',
        purchasedAt: ticketStart.toISOString()
      }
    ],
    faceAuth: {
      registered: false,
      librarySynced: false,
      syncCode: '',
      registeredAt: '',
      anglesCompleted: {
        front: false,
        left: false,
        right: false
      },
      confidenceScore: 0,
      gateEnabled: false
    },
    parkingSession: {
      isParked: false,
      zoneId: '',
      slotCode: '',
      enteredAt: '',
      method: ''
    },
    activityAutoSim: true,
    seedVersion: 2,
    logs: [
      {
        id: 'LOG-16',
        type: 'face',
        scope: 'campus',
        methodBadge: 'Khuôn mặt',
        title: 'Sinh viên B22DCVT089 qua cổng bằng khuôn mặt',
        detail: 'Đồng bộ Thư viện PTIT | Độ khớp 99.1% | Khu C1 - Ô C1-05',
        zoneId: 'C1',
        slotCode: 'C1-05',
        plate: '29H1-925.10',
        timeLabel: '2 phút trước',
        isNew: false
      },
      {
        id: 'LOG-15',
        type: 'ai',
        scope: 'campus',
        methodBadge: 'Camera AI',
        title: 'Camera CAM-A1-01 phát hiện thêm 2 ô trống',
        detail: 'Máy chủ AI PTIT Vision cập nhật trạng thái dãy A1-01 đến A1-06',
        zoneId: 'A1',
        slotCode: 'A1-03',
        plate: 'Hệ thống AI',
        timeLabel: '5 phút trước',
        isNew: false
      },
      {
        id: 'LOG-14',
        type: 'entry',
        scope: 'campus',
        methodBadge: 'QR động',
        title: 'Sinh viên B23DCAT045 vào cổng Khu A2',
        detail: 'Quét thẻ QR động 30s | Camera AI chỉ dẫn đỗ tại ô A2-04',
        zoneId: 'A2',
        slotCode: 'A2-04',
        plate: '29E1-714.22',
        timeLabel: '9 phút trước',
        isNew: false
      },
      {
        id: 'LOG-13',
        type: 'payment',
        scope: 'campus',
        methodBadge: 'VietQR',
        title: 'Sinh viên B22DCCN305 mua Vé học kỳ',
        detail: 'Thanh toán VietQR 520.000 đ | Kích hoạt đồng thời quét khuôn mặt',
        zoneId: 'C1',
        slotCode: '',
        plate: '29M1-882.45',
        timeLabel: '14 phút trước',
        isNew: false
      },
      {
        id: 'LOG-12',
        type: 'ai',
        scope: 'campus',
        methodBadge: 'Camera AI',
        title: 'Camera CAM-C1-01 cập nhật ô trống tầng hầm',
        detail: 'Khu C1 vừa giải phóng ô C1-08 | Độ trễ đồng bộ 31 ms',
        zoneId: 'C1',
        slotCode: 'C1-08',
        plate: 'Hệ thống AI',
        timeLabel: '18 phút trước',
        isNew: false
      },
      {
        id: 'LOG-11',
        type: 'priority',
        scope: 'campus',
        methodBadge: 'Phòng CTSV',
        title: 'Duyệt hồ sơ ưu đãi cho sinh viên B24DCCN094',
        detail: 'Áp dụng giảm 50% vé tháng theo diện hộ cận nghèo Phòng CTSV',
        zoneId: 'A1',
        slotCode: '',
        plate: '29E2-119.80',
        timeLabel: '26 phút trước',
        isNew: false
      },
      {
        id: 'LOG-10',
        type: 'exit',
        scope: 'mine',
        methodBadge: 'QR động',
        title: 'Ra cổng Khu A2 - Hoàn tất lượt gửi trưa',
        detail: 'Quét mã QR tại trạm cổng phụ | Thời gian gửi 4 giờ 10 phút | Ô A2-11',
        zoneId: 'A2',
        slotCode: 'A2-11',
        plate: '29E2-482.19',
        timeLabel: 'Hôm nay, 11:50',
        isNew: false
      },
      {
        id: 'LOG-09',
        type: 'ai',
        scope: 'mine',
        methodBadge: 'Camera AI',
        title: 'Camera AI gợi ý vị trí đỗ Khu A2',
        detail: 'Hệ thống chỉ dẫn vào ô trống A2-11 gần Thư viện & Hội trường',
        zoneId: 'A2',
        slotCode: 'A2-11',
        plate: '29E2-482.19',
        timeLabel: 'Hôm nay, 07:41',
        isNew: false
      },
      {
        id: 'LOG-08',
        type: 'entry',
        scope: 'mine',
        methodBadge: 'QR động',
        title: 'Vào cổng Khu A2 - Ca học sáng',
        detail: 'Quét thẻ QR động 30s tại barrier | Biển số 29E2-482.19',
        zoneId: 'A2',
        slotCode: 'A2-11',
        plate: '29E2-482.19',
        timeLabel: 'Hôm nay, 07:40',
        isNew: false
      },
      {
        id: 'LOG-07',
        type: 'exit',
        scope: 'mine',
        methodBadge: 'QR động',
        title: 'Ra cổng Khu A1 - Thành công',
        detail: 'Quét thẻ QR động | Biển số 29E2-482.19 | Giải phóng ô A1-08',
        zoneId: 'A1',
        slotCode: 'A1-08',
        plate: '29E2-482.19',
        timeLabel: 'Hôm qua, 17:42',
        isNew: false
      },
      {
        id: 'LOG-06',
        type: 'entry',
        scope: 'mine',
        methodBadge: 'QR động',
        title: 'Vào cổng Khu A1 - Thành công',
        detail: 'Quét thẻ QR động | Camera AI nhận diện ô A1-08',
        zoneId: 'A1',
        slotCode: 'A1-08',
        plate: '29E2-482.19',
        timeLabel: 'Hôm qua, 07:25',
        isNew: false
      },
      {
        id: 'LOG-05',
        type: 'payment',
        scope: 'mine',
        methodBadge: 'P-Coin',
        title: 'Nhận thưởng +15 P-Coin gửi xe xanh PTIT',
        detail: 'Hoàn thành 5 lượt gửi xe đúng giờ trong tuần | Tổng 120 P-Coin',
        zoneId: 'A1',
        slotCode: '',
        plate: '29E2-482.19',
        timeLabel: 'Hôm qua, 07:25',
        isNew: false
      },
      {
        id: 'LOG-04',
        type: 'exit',
        scope: 'mine',
        methodBadge: 'QR động',
        title: 'Ra cổng Khu B1 - Sân sau Nhà A3',
        detail: 'Quét thẻ QR tại barrier | Giải phóng ô B1-06 | Biển số 29E2-482.19',
        zoneId: 'B1',
        slotCode: 'B1-06',
        plate: '29E2-482.19',
        timeLabel: '2 ngày trước, 16:30',
        isNew: false
      },
      {
        id: 'LOG-03',
        type: 'entry',
        scope: 'mine',
        methodBadge: 'QR động',
        title: 'Vào cổng Khu B1 - Thực hành phòng máy',
        detail: 'Khu A1 đông nên hệ thống điều hướng sang Khu B1 | Ô B1-06',
        zoneId: 'B1',
        slotCode: 'B1-06',
        plate: '29E2-482.19',
        timeLabel: '2 ngày trước, 12:55',
        isNew: false
      },
      {
        id: 'LOG-02',
        type: 'payment',
        scope: 'mine',
        methodBadge: 'VietQR',
        title: 'Mua Vé tuần sinh viên PTIT',
        detail: 'Thanh toán VietQR thành công | 25.000 đ | Hạn 7 ngày',
        zoneId: 'A1',
        slotCode: '',
        plate: '29E2-482.19',
        timeLabel: `${formatDateVN(ticketStart)} - 08:15`,
        isNew: false
      },
      {
        id: 'LOG-01',
        type: 'payment',
        scope: 'mine',
        methodBadge: 'VietQR',
        title: 'Thanh toán Vé lượt sinh viên (Xe máy)',
        detail: 'Thanh toán VietQR 3.000 đ trước khi nâng cấp lên Vé tuần',
        zoneId: 'A1',
        slotCode: '',
        plate: '29E2-482.19',
        timeLabel: `${formatDateVN(addDays(now, -4))} - 07:10`,
        isNew: false
      }
    ]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const def = createDefaultState();
    let mergedLogs = Array.isArray(parsed.logs) ? parsed.logs.map(normalizeLog) : def.logs;
    if ((parsed.seedVersion || 1) < 2) {
      const existingTitles = new Set(mergedLogs.map((l) => l.title));
      const extraSeeds = def.logs.filter((l) => !existingTitles.has(l.title));
      mergedLogs = [...mergedLogs, ...extraSeeds].slice(0, 50);
    }
    return {
      ...def,
      ...parsed,
      seedVersion: 2,
      student: { ...def.student, ...(parsed.student || {}) },
      priority: { ...def.priority, ...(parsed.priority || {}) },
      faceAuth: {
        ...def.faceAuth,
        ...(parsed.faceAuth || {}),
        anglesCompleted: {
          ...def.faceAuth.anglesCompleted,
          ...((parsed.faceAuth && parsed.faceAuth.anglesCompleted) || {})
        }
      },
      parkingSession: { ...def.parkingSession, ...(parsed.parkingSession || {}) },
      activityAutoSim: typeof parsed.activityAutoSim === 'boolean' ? parsed.activityAutoSim : def.activityAutoSim,
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : def.tickets,
      logs: mergedLogs
    };
  } catch {
    return createDefaultState();
  }
}

class Store {
  constructor() {
    this.state = loadState();
    this.listeners = new Set();
    this.simCursor = 0;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }

  notify() {
    this.persist();
    for (const fn of this.listeners) fn(this.state);
  }

  pushLog(entry) {
    this.state.logs = this.state.logs.map((item) => ({ ...item, isNew: false }));
    this.state.logs.unshift(
      normalizeLog({
        id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        timeLabel: `Hôm nay, ${formatTimeVN(new Date()).slice(0, 5)}`,
        isNew: true,
        ...entry
      })
    );
    if (this.state.logs.length > 50) {
      this.state.logs.length = 50;
    }
  }

  addCustomActivity(entry) {
    this.pushLog({
      timeLabel: `Hôm nay, ${formatTimeVN(new Date())}`,
      ...entry
    });
    this.notify();
    return this.state.logs[0];
  }

  toggleActivityAutoSim() {
    this.state.activityAutoSim = !this.state.activityAutoSim;
    this.notify();
    return this.state.activityAutoSim;
  }

  simulateActivityEvent(kind = 'auto') {
    const groups = ['qr', 'face', 'ai', 'payment'];
    let pickedKind = kind;
    if (kind === 'auto') {
      pickedKind = groups[this.simCursor % groups.length];
      this.simCursor += 1;
    }
    const pool = CAMPUS_SIM_TEMPLATES[pickedKind] || CAMPUS_SIM_TEMPLATES.qr;
    const tpl = pool[(this.simCursor + Math.floor(Math.random() * pool.length)) % pool.length];
    this.simCursor += 1;

    this.pushLog({
      ...tpl,
      scope: 'campus',
      timeLabel: `Hôm nay, ${formatTimeVN(new Date())}`
    });
    this.notify();
    return this.state.logs[0];
  }

  getActiveTicket() {
    const now = Date.now();
    return (
      this.state.tickets.find(
        (t) => t.status === 'active' && new Date(t.endDate).getTime() >= now
      ) || null
    );
  }

  getActiveMonthlyTicket() {
    const now = Date.now();
    return (
      this.state.tickets.find(
        (t) => t.status === 'active' && t.isMonthly && new Date(t.endDate).getTime() >= now
      ) || null
    );
  }

  getRemainingDays(ticket) {
    if (!ticket) return 0;
    const diff = new Date(ticket.endDate).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  hasPaidFaceAccess() {
    return Boolean(this.state.faceAuth.registered && this.getActiveMonthlyTicket());
  }

  getTicketPrice(pkg) {
    if (!pkg) return 0;
    if (pkg.category === 'dac_biet') {
      if (pkg.id === 'db_thang_100') {
        if (this.state.priority.status === 'approved' && this.state.priority.discountRate === 100) return 0;
        return Math.round(pkg.basePrice * 0.5);
      }
      if (pkg.id === 'db_thang_50') {
        return Math.round(pkg.basePrice * 0.5);
      }
      return pkg.specialPrice ?? pkg.basePrice;
    }
    return pkg.basePrice;
  }

  updateStudent(partial) {
    this.state.student = { ...this.state.student, ...partial };
    this.notify();
  }

  approvePriority(optionId, documentName) {
    const opt = PRIORITY_OPTIONS.find((o) => o.id === optionId) || PRIORITY_OPTIONS[0];
    this.state.priority = {
      status: 'approved',
      optionId: opt.id,
      optionLabel: opt.label,
      discountRate: opt.discountRate,
      documentName: documentName || 'Giay_xac_nhan_CTSV_PTIT.pdf',
      approvedAt: new Date().toISOString()
    };
    this.pushLog({
      type: 'priority',
      scope: 'mine',
      methodBadge: 'Phòng CTSV',
      title: `Duyệt diện ưu tiên: ${opt.label}`,
      detail: `${opt.discountText} | Minh chứng: ${this.state.priority.documentName}`,
      plate: this.state.student.plate
    });
    this.notify();
  }

  purchaseTicket(packageId, paymentMethodLabel, enableFaceToo = false) {
    const pkg = TICKET_CATALOG.find((p) => p.id === packageId);
    if (!pkg) return null;
    const now = new Date();
    const end = addDays(now, pkg.durationDays);
    const finalPrice = this.getTicketPrice(pkg);

    if (pkg.isMonthly) {
      this.state.tickets = this.state.tickets.map((t) =>
        t.status === 'active' && t.isMonthly ? { ...t, status: 'replaced' } : t
      );
    }

    const newTicket = {
      id: `VE-PTIT-${String(Math.floor(100000 + Math.random() * 899999))}`,
      packageId: pkg.id,
      title: pkg.title,
      category: pkg.category,
      isMonthly: pkg.isMonthly,
      pricePaid: finalPrice,
      startDate: now.toISOString(),
      endDate: end.toISOString(),
      status: 'active',
      plate: this.state.student.plate,
      purchasedAt: now.toISOString()
    };

    this.state.tickets.unshift(newTicket);
    if (pkg.isMonthly && enableFaceToo && this.state.faceAuth.registered) {
      this.state.faceAuth.gateEnabled = true;
    }

    this.state.student.pCoin += pkg.isMonthly ? 20 : 5;
    this.pushLog({
      type: 'payment',
      scope: 'mine',
      methodBadge: paymentMethodLabel.includes('VietQR') ? 'VietQR' : 'Thanh toán',
      title: `Mua ${pkg.title}`,
      detail: `${paymentMethodLabel} | ${formatCurrency(finalPrice)} | Hạn đến ${formatDateVN(end)}`,
      plate: this.state.student.plate
    });
    this.notify();
    return newTicket;
  }

  completeFaceRegistration(syncLibrary = true) {
    const now = new Date();
    this.state.faceAuth = {
      registered: true,
      librarySynced: syncLibrary,
      syncCode: `LIB-PTIT-${this.state.student.mssv}`,
      registeredAt: now.toISOString(),
      anglesCompleted: { front: true, left: true, right: true },
      confidenceScore: 98.7,
      gateEnabled: Boolean(this.getActiveMonthlyTicket())
    };
    this.pushLog({
      type: 'face',
      scope: 'mine',
      methodBadge: 'Thư viện PTIT',
      title: 'Đăng ký khuôn mặt thành công (Liên kết Thư viện PTIT)',
      detail: `Mã đồng bộ: ${this.state.faceAuth.syncCode} | Độ khớp mẫu: 98.7%`,
      plate: this.state.student.plate
    });
    this.notify();
  }

  toggleFaceGate(enabled) {
    if (enabled && !this.getActiveMonthlyTicket()) return false;
    this.state.faceAuth.gateEnabled = Boolean(enabled);
    this.notify();
    return true;
  }

  toggleGatePass(methodLabel, zoneId, slotCode) {
    const isFace = methodLabel.toLowerCase().includes('khuôn mặt');
    const now = new Date();
    if (!this.state.parkingSession.isParked) {
      this.state.parkingSession = {
        isParked: true,
        zoneId,
        slotCode,
        enteredAt: now.toISOString(),
        method: methodLabel
      };
      this.pushLog({
        type: isFace ? 'face' : 'entry',
        scope: 'mine',
        methodBadge: isFace ? 'Khuôn mặt' : 'QR động',
        title: `Vào cổng Khu ${zoneId} - Mở barrier`,
        detail: `${methodLabel} | Biển số ${this.state.student.plate} | Ô ${slotCode}`,
        zoneId,
        slotCode,
        plate: this.state.student.plate
      });
      this.notify();
      return { action: 'in', zoneId, slotCode };
    }

    const prevZone = this.state.parkingSession.zoneId;
    const prevSlot = this.state.parkingSession.slotCode;
    this.state.parkingSession = {
      isParked: false,
      zoneId: '',
      slotCode: '',
      enteredAt: '',
      method: ''
    };
    this.pushLog({
      type: isFace ? 'face' : 'exit',
      scope: 'mine',
      methodBadge: isFace ? 'Khuôn mặt' : 'QR động',
      title: `Ra cổng Khu ${prevZone} - Mở barrier`,
      detail: `${methodLabel} | Giải phóng ô ${prevSlot} | Biển số ${this.state.student.plate}`,
      zoneId: prevZone,
      slotCode: prevSlot,
      plate: this.state.student.plate
    });
    this.notify();
    return { action: 'out', zoneId: prevZone, slotCode: prevSlot };
  }

  resetDemo() {
    this.state = createDefaultState();
    this.notify();
  }
}

export const store = new Store();
