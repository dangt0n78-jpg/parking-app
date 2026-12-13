import { icon } from '../icons.js';
import { store } from '../store.js';
import { aiServer } from '../ai-server.js';
import { escapeHtml } from '../utils.js';

export function renderAiParkingView(app) {
  const zoneId = app.selectedZoneId || 'A1';
  const zone = aiServer.getZone(zoneId);
  const stats = aiServer.getZoneStats(zoneId);
  const session = store.state.parkingSession;

  return `
    <section class="ai-server-bar mb-8">
      <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
        <span class="live-pulse"></span>
        <div style="min-width: 0;">
          <div class="fw-bold" style="font-size: 12px;">Máy chủ AI PTIT Vision - Trực tuyến</div>
          <div class="text-xs" style="opacity: 0.78;">Cập nhật: ${escapeHtml(aiServer.lastSync)} | Độ trễ ${aiServer.latencyMs} ms</div>
        </div>
      </div>
      <button type="button" class="btn btn-sm" id="syncServerNowBtn" style="background: rgba(255,255,255,0.14); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.22);">
        ${icon('refresh')}
        <span>Đồng bộ</span>
      </button>
    </section>

    <div class="chip-row mb-8">
      ${aiServer.zones
        .map((z) => {
          const zSt = aiServer.getZoneStats(z.id);
          return `
            <button type="button" class="chip ${z.id === zone.id ? 'is-active' : ''}" data-zone-tab="${z.id}">
              Khu ${z.id} (${zSt.empty} trống)
            </button>
          `;
        })
        .join('')}
    </div>

    <section class="ai-camera-wrapper mb-8">
      <div class="ai-camera-hud">
        <span>${escapeHtml(zone.cameraId)} | ${escapeHtml(zone.vehicleScope)}</span>
        <span>24 Khung hình/giây</span>
      </div>
      <canvas id="aiCameraCanvas" class="ai-camera-canvas"></canvas>
      <div class="ai-camera-footer">
        <span>Còn trống: <strong style="color: #86EFAC;">${stats.empty}</strong> / ${stats.total} chỗ</span>
        <span>Lấp đầy: <strong style="color: #FCA5A5;">${stats.rate}%</strong></span>
      </div>
    </section>

    <section class="card mb-8">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px;">
        <div>
          <div class="fw-bold" style="font-size: 13px;">Điều khiển mô phỏng Camera AI</div>
          <div class="text-xs text-muted">Thử nghiệm luồng nhận diện xe vào/ra gửi lên máy chủ</div>
        </div>
        <button type="button" class="badge ${aiServer.autoSimulate ? 'badge-green' : 'badge-dark'}" id="toggleAutoSimBtn">
          ${aiServer.autoSimulate ? 'Tự động: Bật' : 'Tự động: Tắt'}
        </button>
      </div>

      <div class="qr-action-pair" style="margin-top: 0;">
        <button type="button" class="btn btn-outline btn-sm" id="simCarInBtn">
          ${icon('plus')}
          <span>Mô phỏng 1 xe vào</span>
        </button>
        <button type="button" class="btn btn-outline btn-sm" id="simCarOutBtn">
          ${icon('minus')}
          <span>Mô phỏng 1 xe ra</span>
        </button>
      </div>
    </section>

    <section class="card mb-8">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px;">
        <div class="fw-bold" style="font-size: 13.5px;">Sơ đồ ô đỗ - ${escapeHtml(zone.name)}</div>
      </div>

      <div class="slot-legend">
        <span class="legend-item"><span class="legend-dot" style="background: #DCFCE7; border: 1px solid #BBF7D0;"></span> Ô trống (${stats.empty})</span>
        <span class="legend-item"><span class="legend-dot" style="background: #F3F4F6; border: 1px solid #E5E7EB;"></span> Đã đỗ (${stats.occupied})</span>
        <span class="legend-item"><span class="legend-dot" style="background: #DE221A;"></span> Xe của bạn</span>
      </div>

      <div class="slot-grid">
        ${zone.slots
          .map((s) => {
            const isMine = session.isParked && session.slotCode === s.code;
            const cls = isMine ? 'is-mine' : s.occupied ? 'is-occupied' : 'is-empty';
            return `<div class="slot-cell ${cls}" title="${escapeHtml(s.code)} - ${escapeHtml(s.vehicleLabel)}">${escapeHtml(s.code)}</div>`;
          })
          .join('')}
      </div>
    </section>

    <section class="card">
      <div class="fw-bold" style="font-size: 13px; margin-bottom: 8px;">Luồng bản tin từ Máy chủ AI</div>
      <div style="display: flex; flex-direction: column; gap: 6px;">
        ${aiServer.events
          .slice(0, 5)
          .map(
            (ev) => `
              <div class="text-xs" style="padding: 7px 9px; background: #F8FAFC; border: 1px solid #E5E9F2; border-radius: 9px; color: #374151; font-family: var(--font-mono);">
                ${escapeHtml(ev)}
              </div>
            `
          )
          .join('')}
      </div>
    </section>
  `;
}

export function drawAiCameraIfPresent(app) {
  const canvas = document.getElementById('aiCameraCanvas');
  if (canvas) {
    aiServer.renderCameraFrame(canvas, app.selectedZoneId || 'A1');
  }
}

export function bindAiParkingEvents(root, app) {
  drawAiCameraIfPresent(app);

  root.querySelectorAll('[data-zone-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.selectedZoneId = btn.dataset.zoneTab;
      app.render();
    });
  });

  const syncBtn = root.querySelector('#syncServerNowBtn');
  if (syncBtn) {
    syncBtn.addEventListener('click', () => {
      aiServer.manualSync();
      app.showToast('Đã đồng bộ số liệu ô trống mới nhất từ máy chủ AI', 'success');
    });
  }

  const autoBtn = root.querySelector('#toggleAutoSimBtn');
  if (autoBtn) {
    autoBtn.addEventListener('click', () => {
      const enabled = aiServer.toggleAuto();
      app.showToast(enabled ? 'Đã bật mô phỏng luồng Camera AI tự động' : 'Đã tạm dừng tự động mô phỏng', 'success');
    });
  }

  const inBtn = root.querySelector('#simCarInBtn');
  if (inBtn) {
    inBtn.addEventListener('click', () => {
      const res = aiServer.simulateVehicleDelta(app.selectedZoneId || 'A1', 'in');
      if (!res) {
        app.showToast('Khu vực này đã hết ô trống để mô phỏng xe vào', 'warning');
        return;
      }
      store.addCustomActivity({
        type: 'ai',
        scope: 'campus',
        methodBadge: 'Camera AI',
        title: `Camera ${res.cameraId} phát hiện xe vào ô ${res.code}`,
        detail: `Nhận diện ${res.vehicleLabel} đỗ vào Khu ${res.zoneId} | Đồng bộ máy chủ AI`,
        zoneId: res.zoneId,
        slotCode: res.code,
        plate: res.vehicleLabel
      });
    });
  }

  const outBtn = root.querySelector('#simCarOutBtn');
  if (outBtn) {
    outBtn.addEventListener('click', () => {
      const res = aiServer.simulateVehicleDelta(app.selectedZoneId || 'A1', 'out');
      if (!res) {
        app.showToast('Khu vực này đang trống hoàn toàn', 'warning');
        return;
      }
      store.addCustomActivity({
        type: 'ai',
        scope: 'campus',
        methodBadge: 'Camera AI',
        title: `Camera ${res.cameraId} giải phóng ô ${res.code}`,
        detail: `${res.vehicleLabel} vừa rời Khu ${res.zoneId} | Cộng thêm 1 chỗ trống`,
        zoneId: res.zoneId,
        slotCode: res.code,
        plate: 'Hệ thống AI'
      });
    });
  }
}
