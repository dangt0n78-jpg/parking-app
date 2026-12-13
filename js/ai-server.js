import { INITIAL_ZONES, formatTimeVN } from './data.js';
import { store } from './store.js';

const VEHICLE_LABELS = ['Xe tay ga', 'Xe số', 'Xe máy điện', 'Xe đạp điện'];

function buildZoneSlots(zone) {
  const slots = [];
  const occupiedCount = zone.totalSlots - zone.initialEmpty;
  // Phân bố đều vị trí trống và đã đỗ để sơ đồ trực quan
  const step = zone.totalSlots / Math.max(1, zone.initialEmpty);
  const emptySet = new Set();
  for (let i = 0; i < zone.initialEmpty; i += 1) {
    emptySet.add(Math.floor(i * step) % zone.totalSlots);
  }
  let idx = 0;
  while (emptySet.size < zone.initialEmpty) {
    if (!emptySet.has(idx)) emptySet.add(idx);
    idx += 1;
  }

  for (let i = 0; i < zone.totalSlots; i += 1) {
    const num = String(i + 1).padStart(2, '0');
    const occupied = !emptySet.has(i) && occupiedCount > 0;
    slots.push({
      code: `${zone.id}-${num}`,
      occupied,
      vehicleLabel: occupied ? VEHICLE_LABELS[(i + zone.id.charCodeAt(0)) % VEHICLE_LABELS.length] : 'Trống',
      confidence: occupied ? 95 + ((i * 7) % 5) : 98,
      updatedAt: formatTimeVN(new Date())
    });
  }
  return slots;
}

class AiParkingServer {
  constructor() {
    this.zones = INITIAL_ZONES.map((z) => ({
      ...z,
      slots: buildZoneSlots(z)
    }));
    this.autoSimulate = true;
    this.latencyMs = 36;
    this.lastSync = formatTimeVN(new Date());
    this.events = [
      `[${this.lastSync}] Máy chủ AI đồng bộ 4 camera thành công`,
      `[${this.lastSync}] ${this.zones[0].cameraId}: Phát hiện ${this.getZoneStats('A1').empty} ô trống tại Khu A1`
    ];
    this.listeners = new Set();
    this.timer = null;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn();
  }

  start() {
    if (this.timer) return;
    this.timer = window.setInterval(() => {
      if (!this.autoSimulate) return;
      this.simulateRandomTick();
    }, 4500);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  toggleAuto() {
    this.autoSimulate = !this.autoSimulate;
    this.notify();
    return this.autoSimulate;
  }

  getZone(zoneId) {
    return this.zones.find((z) => z.id === zoneId) || this.zones[0];
  }

  getZoneStats(zoneId) {
    const zone = this.getZone(zoneId);
    const session = store.state.parkingSession;
    let empty = 0;
    let occupied = 0;
    for (const slot of zone.slots) {
      const isMine = session.isParked && session.slotCode === slot.code;
      if (slot.occupied || isMine) occupied += 1;
      else empty += 1;
    }
    const rate = Math.round((occupied / zone.totalSlots) * 100);
    return {
      total: zone.totalSlots,
      empty,
      occupied,
      rate
    };
  }

  getGlobalStats() {
    let total = 0;
    let empty = 0;
    let occupied = 0;
    for (const z of this.zones) {
      const st = this.getZoneStats(z.id);
      total += st.total;
      empty += st.empty;
      occupied += st.occupied;
    }
    return { total, empty, occupied };
  }

  pickFirstEmptySlot(preferredZoneId = 'A1') {
    const zone = this.getZone(preferredZoneId);
    const emptySlot = zone.slots.find((s) => !s.occupied);
    if (emptySlot) return { zoneId: zone.id, slotCode: emptySlot.code };
    for (const z of this.zones) {
      const alt = z.slots.find((s) => !s.occupied);
      if (alt) return { zoneId: z.id, slotCode: alt.code };
    }
    return { zoneId: zone.id, slotCode: `${zone.id}-01` };
  }

  setMineSlot(zoneId, slotCode, occupied) {
    const zone = this.getZone(zoneId);
    const slot = zone.slots.find((s) => s.code === slotCode);
    if (slot) {
      slot.occupied = occupied;
      slot.vehicleLabel = occupied ? 'Xe của bạn' : 'Trống';
      slot.confidence = 99;
      slot.updatedAt = formatTimeVN(new Date());
      this.pushEvent(
        `${zone.cameraId}: Cập nhật ô ${slotCode} (${occupied ? 'Đã đỗ' : 'Vừa trống'})`
      );
      this.notify();
    }
  }

  pushEvent(msg) {
    const ts = formatTimeVN(new Date());
    this.lastSync = ts;
    this.latencyMs = 28 + Math.floor(Math.random() * 24);
    this.events.unshift(`[${ts}] ${msg}`);
    if (this.events.length > 8) this.events.length = 8;
  }

  simulateVehicleDelta(zoneId, mode) {
    const zone = this.getZone(zoneId);
    const mineCode = store.state.parkingSession.isParked ? store.state.parkingSession.slotCode : '';
    const candidates = zone.slots.filter((s) => {
      if (s.code === mineCode) return false;
      return mode === 'in' ? !s.occupied : s.occupied;
    });
    if (candidates.length === 0) return null;

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const prevLabel = chosen.vehicleLabel;
    chosen.occupied = mode === 'in';
    chosen.vehicleLabel = chosen.occupied
      ? VEHICLE_LABELS[Math.floor(Math.random() * VEHICLE_LABELS.length)]
      : 'Trống';
    chosen.confidence = 95 + Math.floor(Math.random() * 5);
    chosen.updatedAt = formatTimeVN(new Date());

    this.pushEvent(
      mode === 'in'
        ? `${zone.cameraId}: Phát hiện ${chosen.vehicleLabel} đỗ vào ô ${chosen.code}`
        : `${zone.cameraId}: Phát hiện xe rời ô ${chosen.code} (+1 chỗ trống)`
    );
    this.notify();
    return {
      zoneId: zone.id,
      cameraId: zone.cameraId,
      code: chosen.code,
      vehicleLabel: chosen.occupied ? chosen.vehicleLabel : prevLabel
    };
  }

  simulateRandomTick() {
    const zone = this.zones[Math.floor(Math.random() * this.zones.length)];
    const stats = this.getZoneStats(zone.id);
    const mode = stats.empty <= 3 ? 'out' : stats.empty >= zone.totalSlots - 4 ? 'in' : Math.random() > 0.48 ? 'in' : 'out';
    this.simulateVehicleDelta(zone.id, mode);
  }

  manualSync() {
    this.latencyMs = 24 + Math.floor(Math.random() * 20);
    this.lastSync = formatTimeVN(new Date());
    this.pushEvent(`Đồng bộ thủ công từ Máy chủ AI PTIT (${this.latencyMs} ms)`);
    this.notify();
  }

  // Vẽ khung hình Camera AI mô phỏng trực tiếp lên canvas
  renderCameraFrame(canvas, zoneId) {
    if (!canvas) return;
    const zone = this.getZone(zoneId);
    const session = store.state.parkingSession;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width || 360));
    const cssH = 220;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
      canvas.width = cssW * dpr;
      canvas.height = cssH * dpr;
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    // Nền sân bê tông góc nhìn camera trên cao
    ctx.fillStyle = '#182032';
    ctx.fillRect(0, 0, cssW, cssH);

    // Lưới mặt sân nhẹ
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < cssW; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cssH);
      ctx.stroke();
    }
    for (let y = 0; y < cssH; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cssW, y);
      ctx.stroke();
    }

    // Làn đường giữa hai hàng đỗ xe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(10, 96, cssW - 20, 28);
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.beginPath();
    ctx.moveTo(14, 110);
    ctx.lineTo(cssW - 14, 110);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vẽ 12 ô quan sát chính trong tầm camera AI (6 ô hàng trên, 6 ô hàng dưới)
    const visibleSlots = zone.slots.slice(0, 12);
    const cols = 6;
    const padX = 12;
    const gapX = 6;
    const slotW = (cssW - padX * 2 - gapX * (cols - 1)) / cols;
    const slotH = 74;

    visibleSlots.forEach((slot, idx) => {
      const row = idx < 6 ? 0 : 1;
      const col = idx % 6;
      const x = padX + col * (slotW + gapX);
      const y = row === 0 ? 14 : 132;
      const isMine = session.isParked && session.slotCode === slot.code;
      const isOcc = slot.occupied || isMine;

      // Vạch kẻ ô đỗ xe
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, slotW, slotH);

      if (isOcc) {
        // Vẽ hình mô phỏng xe nhìn từ trên xuống
        ctx.fillStyle = isMine ? '#DE221A' : '#64748B';
        const vx = x + slotW * 0.26;
        const vy = y + 12;
        const vw = slotW * 0.48;
        const vh = slotH - 28;
        const rad = 6;
        ctx.beginPath();
        ctx.moveTo(vx + rad, vy);
        ctx.lineTo(vx + vw - rad, vy);
        ctx.quadraticCurveTo(vx + vw, vy, vx + vw, vy + rad);
        ctx.lineTo(vx + vw, vy + vh - rad);
        ctx.quadraticCurveTo(vx + vw, vy + vh, vx + vw - rad, vy + vh);
        ctx.lineTo(vx + rad, vy + vh);
        ctx.quadraticCurveTo(vx, vy + vh, vx, vy + vh - rad);
        ctx.lineTo(vx, vy + rad);
        ctx.quadraticCurveTo(vx, vy, vx + rad, vy);
        ctx.closePath();
        ctx.fill();

        // Yên xe & đầu xe
        ctx.fillStyle = isMine ? '#991B1B' : '#334155';
        ctx.fillRect(vx + 3, vy + 10, vw - 6, vh - 20);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(vx + 4, vy + 3, vw - 8, 4);

        // Khung nhận diện AI (Bounding box)
        ctx.strokeStyle = isMine ? '#FACC15' : '#F87171';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 2, y + 2, slotW - 4, slotH - 4);

        // Nhãn tin cậy AI
        ctx.fillStyle = isMine ? '#FACC15' : '#EF4444';
        ctx.fillRect(x + 2, y + 2, slotW - 4, 13);
        ctx.fillStyle = isMine ? '#111827' : '#FFFFFF';
        ctx.font = 'bold 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isMine ? 'XE BẠN' : `${slot.confidence}%`, x + slotW / 2, y + 11);
      } else {
        // Khung AI đánh dấu ô trống
        ctx.fillStyle = 'rgba(34, 197, 94, 0.14)';
        ctx.fillRect(x + 2, y + 2, slotW - 4, slotH - 4);
        ctx.strokeStyle = '#22C55E';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(x + 2, y + 2, slotW - 4, slotH - 4);
        ctx.setLineDash([]);

        ctx.fillStyle = '#86EFAC';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TRỐNG', x + slotW / 2, y + slotH / 2 + 2);
      }

      // Mã ô bên dưới
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(slot.code, x + slotW / 2, y + slotH - 4);
    });

    // Nhãn góc dưới camera
    ctx.fillStyle = 'rgba(13, 19, 33, 0.85)';
    ctx.fillRect(10, 100, 175, 19);
    ctx.fillStyle = '#93C5FD';
    ctx.font = 'bold 9.5px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`AI VISION: ${zone.cameraId} | 12 Ô MẪU`, 15, 113);

    ctx.restore();
  }
}

export const aiServer = new AiParkingServer();
