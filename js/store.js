import { PRIORITY_OPTIONS, TICKET_CATALOG, formatCurrency, formatDateVN, formatTimeVN } from './data.js';

const STORAGE_KEY = 'ptit_parking_app_v1';

function addDays(baseDate, days) {
  const d = new Date(baseDate.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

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
      status: 'none', // 'none' | 'approved'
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
    logs: [
      {
        id: 'LOG-03',
        type: 'exit',
        title: 'Ra cổng Khu A1 - Thành công',
        detail: 'Quét thẻ QR động | Biển số 29E2-482.19 | Ô A1-08',
        timeLabel: 'Hôm qua, 17:42'
      },
      {
        id: 'LOG-02',
        type: 'entry',
        title: 'Vào cổng Khu A1 - Thành công',
        detail: 'Quét thẻ QR động | Camera AI nhận diện ô A1-08',
        timeLabel: 'Hôm qua, 07:25'
      },
      {
        id: 'LOG-01',
        type: 'payment',
        title: 'Mua Vé tuần sinh viên PTIT',
        detail: 'Thanh toán VietQR thành công | 25.000 đ',
        timeLabel: `${formatDateVN(ticketStart)} - 08:15`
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
    return {
      ...def,
      ...parsed,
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
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : def.tickets,
      logs: Array.isArray(parsed.logs) ? parsed.logs : def.logs
    };
  } catch {
    return createDefaultState();
  }
}

class Store {
  constructor() {
    this.state = loadState();
    this.listeners = new Set();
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
    this.state.logs.unshift({
      id: `LOG-${Date.now()}`,
      type: 'priority',
      title: `Duyệt diện ưu tiên: ${opt.label}`,
      detail: `${opt.discountText} | Minh chứng: ${this.state.priority.documentName}`,
      timeLabel: `Hôm nay, ${formatTimeVN(new Date()).slice(0, 5)}`
    });
    this.notify();
  }

  purchaseTicket(packageId, paymentMethodLabel, enableFaceToo = false) {
    const pkg = TICKET_CATALOG.find((p) => p.id === packageId);
    if (!pkg) return null;
    const now = new Date();
    const end = addDays(now, pkg.durationDays);
    const finalPrice = this.getTicketPrice(pkg);

    // Đánh dấu các vé cũ cùng loại là đã thay thế nếu mua vé tháng mới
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
    this.state.logs.unshift({
      id: `LOG-${Date.now()}`,
      type: 'payment',
      title: `Mua ${pkg.title}`,
      detail: `${paymentMethodLabel} | ${formatCurrency(finalPrice)} | Hạn đến ${formatDateVN(end)}`,
      timeLabel: `Hôm nay, ${formatTimeVN(now).slice(0, 5)}`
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
    this.state.logs.unshift({
      id: `LOG-${Date.now()}`,
      type: 'face',
      title: 'Đăng ký khuôn mặt thành công (Liên kết Thư viện PTIT)',
      detail: `Mã đồng bộ: ${this.state.faceAuth.syncCode} | Độ khớp mẫu: 98.7%`,
      timeLabel: `Hôm nay, ${formatTimeVN(now).slice(0, 5)}`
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
    const now = new Date();
    const hhmm = formatTimeVN(now).slice(0, 5);
    if (!this.state.parkingSession.isParked) {
      this.state.parkingSession = {
        isParked: true,
        zoneId,
        slotCode,
        enteredAt: now.toISOString(),
        method: methodLabel
      };
      this.state.logs.unshift({
        id: `LOG-${Date.now()}`,
        type: 'entry',
        title: `Vào cổng Khu ${zoneId} - Mở barrier`,
        detail: `${methodLabel} | Biển số ${this.state.student.plate} | Ô ${slotCode}`,
        timeLabel: `Hôm nay, ${hhmm}`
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
    this.state.logs.unshift({
      id: `LOG-${Date.now()}`,
      type: 'exit',
      title: `Ra cổng Khu ${prevZone} - Mở barrier`,
      detail: `${methodLabel} | Giải phóng ô ${prevSlot} | Biển số ${this.state.student.plate}`,
      timeLabel: `Hôm nay, ${hhmm}`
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
