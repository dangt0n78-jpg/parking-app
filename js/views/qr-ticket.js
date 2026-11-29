import { icon } from '../icons.js';
import { formatDateVN, VEHICLE_TYPES } from '../data.js';
import { store } from '../store.js';
import { aiServer } from '../ai-server.js';
import { renderQrToCanvas } from '../qr.js';
import { escapeHtml, getInitials } from '../utils.js';

export function getQrCycleInfo() {
  const nowSec = Math.floor(Date.now() / 1000);
  const slot = Math.floor(nowSec / 30);
  const remaining = 30 - (nowSec % 30);
  return { slot, remaining };
}

export function buildDynamicQrPayload(ticket, student, slot, manualNonce = 0) {
  const plateClean = String(student.plate || '').replace(/[^A-Z0-9]/gi, '');
  const token = ((slot * 7919 + manualNonce * 104729) % 900000) + 100000;
  return `PTIT|${student.mssv}|${ticket.id}|${plateClean}|${token}`;
}

export function renderQrTicketView(app) {
  const { student, priority, parkingSession } = store.state;
  const activeTicket = store.getActiveTicket();
  const remainingDays = store.getRemainingDays(activeTicket);
  const vehicleObj = VEHICLE_TYPES.find((v) => v.id === student.vehicleType) || VEHICLE_TYPES[0];
  const qrMode = app.qrSubTab || 'card'; // 'card' | 'scan'
  const { slot, remaining } = getQrCycleInfo();
  const payload = activeTicket
    ? buildDynamicQrPayload(activeTicket, student, slot, app.qrManualNonce || 0)
    : '';

  return `
    <div class="segmented mb-8">
      <button type="button" class="segmented-btn ${qrMode === 'card' ? 'is-active' : ''}" data-qrmode="card">
        Thẻ vé điện tử QR
      </button>
      <button type="button" class="segmented-btn ${qrMode === 'scan' ? 'is-active' : ''}" data-qrmode="scan">
        Quét mã QR tại cổng
      </button>
    </div>

    ${
      qrMode === 'card'
        ? activeTicket
          ? `
            <section class="hanoibus-card">
              <div class="hanoibus-card-banner">
                <div>
                  <div class="hanoibus-banner-title">Học viện Công nghệ Bưu chính Viễn thông</div>
                  <div class="hanoibus-banner-sub">THẺ VÉ GỬI XE ĐIỆN TỬ</div>
                </div>
                <span class="badge" style="background: rgba(255,255,255,0.2); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.35);">
                  Còn ${remainingDays} ngày
                </span>
              </div>

              <div class="hanoibus-identity">
                <div class="student-photo-box">
                  <svg viewBox="0 0 60 64" width="44" height="48" aria-hidden="true">
                    <circle cx="30" cy="22" r="11" fill="#DE221A" fill-opacity="0.22" stroke="#DE221A" stroke-width="2"/>
                    <path d="M12 54c0-10 8-16 18-16s18 6 18 16" fill="#DE221A" fill-opacity="0.16" stroke="#DE221A" stroke-width="2" stroke-linecap="round"/>
                    <text x="30" y="25" text-anchor="middle" font-size="9" font-weight="800" fill="#B51811">${escapeHtml(getInitials(student.fullName))}</text>
                  </svg>
                  <div class="student-photo-label">PTIT ID</div>
                </div>

                <div class="hanoibus-info-grid">
                  <div class="hanoibus-name">${escapeHtml(student.fullName)}</div>
                  <div class="hanoibus-detail-line">
                    <span>Mã sinh viên:</span>
                    <strong>${escapeHtml(student.mssv)}</strong>
                  </div>
                  <div class="hanoibus-detail-line">
                    <span>Đối tượng:</span>
                    <strong style="color: ${priority.status === 'approved' ? '#B45309' : '#B51811'};">
                      ${priority.status === 'approved' ? 'SV hoàn cảnh đặc biệt' : 'Sinh viên PTIT'}
                    </strong>
                  </div>
                  <div class="hanoibus-detail-line">
                    <span>Biển số xe:</span>
                    <strong>${escapeHtml(student.plate)} (${escapeHtml(vehicleObj.label)})</strong>
                  </div>
                  <div class="hanoibus-detail-line">
                    <span>Hạn sử dụng:</span>
                    <strong>${formatDateVN(activeTicket.startDate)} - ${formatDateVN(activeTicket.endDate)}</strong>
                  </div>
                </div>
              </div>

              <div class="hanoibus-qr-stage ${app.qrBright ? 'is-bright' : ''}">
                <div class="badge ${parkingSession.isParked ? 'badge-blue' : 'badge-green'}" style="margin-bottom: 10px;">
                  ${icon('check')}
                  <span>${parkingSession.isParked ? `Đang đỗ tại Khu ${escapeHtml(parkingSession.zoneId)} - Ô ${escapeHtml(parkingSession.slotCode)}` : `${escapeHtml(activeTicket.title)} - Sẵn sàng qua cổng`}</span>
                </div>

                <div class="qr-frame">
                  <div class="qr-canvas-box">
                    <canvas id="dynamicQrCanvas" data-payload="${escapeHtml(payload)}"></canvas>
                  </div>
                </div>

                <div class="qr-token-code" id="qrTokenText">${escapeHtml(activeTicket.id)} | MÃ ĐỘNG 30S</div>

                <div class="qr-countdown-wrap">
                  <div class="qr-countdown-text">
                    <span>Tự động làm mới mã QR</span>
                    <strong id="qrCountdownVal">${remaining} giây</strong>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" id="qrCountdownBar" style="width: ${Math.round((remaining / 30) * 100)}%; background: #DE221A;"></div>
                  </div>
                </div>

                <div class="qr-action-pair">
                  <button type="button" class="btn btn-outline btn-sm" id="refreshQrBtn">
                    ${icon('refresh')}
                    <span>Làm mới mã</span>
                  </button>
                  <button type="button" class="btn ${app.qrBright ? 'btn-dark' : 'btn-outline'} btn-sm" id="toggleBrightBtn">
                    ${icon('sun')}
                    <span>${app.qrBright ? 'Độ sáng: Cao' : 'Tăng độ sáng'}</span>
                  </button>
                </div>

                <div class="divider" style="width: 100%;"></div>

                <div class="field-group" style="width: 100%; text-align: left; margin-bottom: 10px;">
                  <label class="field-label" for="qrGateZoneSelect">Chọn cổng kiểm soát gửi xe (Mô phỏng đầu đọc)</label>
                  <select class="field-select" id="qrGateZoneSelect">
                    ${aiServer.zones
                      .map((z) => {
                        const st = aiServer.getZoneStats(z.id);
                        return `<option value="${z.id}" ${app.selectedZoneId === z.id ? 'selected' : ''}>${escapeHtml(z.name)} (Còn ${st.empty} chỗ)</option>`;
                      })
                      .join('')}
                  </select>
                </div>

                <button type="button" class="btn btn-primary btn-block" id="simGateQrTapBtn">
                  ${icon('scan')}
                  <span>${parkingSession.isParked ? 'Mô phỏng quét mã QR tại cổng ra' : 'Mô phỏng quét mã QR tại cổng vào'}</span>
                </button>
              </div>
            </section>
          `
          : `
            <section class="card" style="text-align: center; padding: 24px 16px;">
              <div style="width: 56px; height: 56px; border-radius: 16px; background: #FFF1F0; color: #DE221A; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px;">
                ${icon('ticket')}
              </div>
              <div class="fw-bold" style="font-size: 15px;">Bạn chưa có vé gửi xe đang hoạt động</div>
              <p class="text-sm text-muted" style="margin: 6px 0 16px;">
                Vui lòng mua vé lượt, vé tháng sinh viên hoặc đăng ký diện hoàn cảnh đặc biệt để kích hoạt thẻ QR điện tử.
              </p>
              <button type="button" class="btn btn-primary btn-block" id="goBuyFromQrBtn">
                ${icon('ticket')}
                <span>Đến trang Mua vé ngay</span>
              </button>
            </section>
          `
        : `
          <section class="card">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
              <div>
                <div class="fw-bold" style="font-size: 14px;">Máy quét mã QR trạm gửi xe PTIT</div>
                <div class="text-xs text-muted">Đưa mã QR dán tại cổng barrier vào khung hình để xác thực</div>
              </div>
              <span class="badge ${app.qrCameraActive ? 'badge-green' : 'badge-dark'}">
                ${app.qrCameraActive ? 'Camera thật' : 'Mô phỏng'}
              </span>
            </div>

            <div class="scanner-box">
              <video id="qrScannerVideo" class="scanner-video" autoplay playsinline muted style="display: ${app.qrCameraActive ? 'block' : 'none'};"></video>
              <div class="scanner-sim-bg" style="display: ${app.qrCameraActive ? 'none' : 'flex'};">
                <div class="text-xs" style="color: rgba(255,255,255,0.62); margin-bottom: 10px; font-family: var(--font-mono);">
                  BARRIER CỔNG VÀO - KHU ${escapeHtml(app.selectedZoneId || 'A1')}
                </div>
              </div>
              <div class="scanner-reticle">
                <span class="reticle-corner rc-tl"></span>
                <span class="reticle-corner rc-tr"></span>
                <span class="reticle-corner rc-bl"></span>
                <span class="reticle-corner rc-br"></span>
                <div class="scanner-laser"></div>
              </div>
              <div class="scanner-caption" id="scannerStatusCaption">
                ${
                  app.qrCameraActive
                    ? 'Đang bật camera thiết bị. Hướng ống kính vào mã QR tại trạm.'
                    : 'Đặt mã QR cổng vào bên trong khung đỏ hoặc bấm mô phỏng bên dưới'
                }
              </div>
            </div>

            <div class="qr-action-pair mt-12">
              <button type="button" class="btn btn-outline btn-sm" id="toggleRealQrCamBtn">
                ${icon('camera')}
                <span>${app.qrCameraActive ? 'Tắt camera thật' : 'Mở camera thật'}</span>
              </button>
              <button type="button" class="btn btn-outline btn-sm" id="switchToVirtualCardBtn">
                ${icon('qr')}
                <span>Hiện mã QR của tôi</span>
              </button>
            </div>

            <div class="divider"></div>

            <button type="button" class="btn btn-primary btn-block" id="simCameraScanGateBtn">
              ${icon('scan')}
              <span>${parkingSession.isParked ? 'Quét mã QR trạm ra (Mô phỏng)' : 'Quét mã QR trạm vào (Mô phỏng)'}</span>
            </button>
          </section>
        `
    }
  `;
}

export function drawQrCanvasIfPresent() {
  const canvas = document.getElementById('dynamicQrCanvas');
  if (!canvas) return;
  const payload = canvas.getAttribute('data-payload');
  if (payload) {
    renderQrToCanvas(canvas, payload, { sizePx: 196 });
  }
}

export function bindQrTicketEvents(root, app) {
  drawQrCanvasIfPresent();

  root.querySelectorAll('[data-qrmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.qrmode !== 'scan') app.stopAllCameras();
      app.qrSubTab = btn.dataset.qrmode;
      app.render();
    });
  });

  const refreshBtn = root.querySelector('#refreshQrBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      app.qrManualNonce = (app.qrManualNonce || 0) + 1;
      app.render();
      app.showToast('Đã làm mới mã QR bảo mật', 'success');
    });
  }

  const brightBtn = root.querySelector('#toggleBrightBtn');
  if (brightBtn) {
    brightBtn.addEventListener('click', () => {
      app.qrBright = !app.qrBright;
      app.render();
    });
  }

  const zoneSelect = root.querySelector('#qrGateZoneSelect');
  if (zoneSelect) {
    zoneSelect.addEventListener('change', () => {
      app.selectedZoneId = zoneSelect.value;
    });
  }

  const goBuyBtn = root.querySelector('#goBuyFromQrBtn');
  if (goBuyBtn) {
    goBuyBtn.addEventListener('click', () => app.navigate('tickets'));
  }

  const switchToCard = root.querySelector('#switchToVirtualCardBtn');
  if (switchToCard) {
    switchToCard.addEventListener('click', () => {
      app.stopAllCameras();
      app.qrSubTab = 'card';
      app.render();
    });
  }

  const toggleCamBtn = root.querySelector('#toggleRealQrCamBtn');
  if (toggleCamBtn) {
    toggleCamBtn.addEventListener('click', () => app.toggleQrCamera());
  }

  const handleGateTrigger = (methodLabel) => {
    const activeTicket = store.getActiveTicket();
    if (!activeTicket) {
      app.showToast('Chưa có vé hợp lệ. Vui lòng mua vé trước khi qua cổng.', 'warning');
      app.navigate('tickets');
      return;
    }

    const { parkingSession } = store.state;
    let zoneId = app.selectedZoneId || 'A1';
    let slotCode = '';

    if (!parkingSession.isParked) {
      const picked = aiServer.pickFirstEmptySlot(zoneId);
      zoneId = picked.zoneId;
      slotCode = picked.slotCode;
      aiServer.setMineSlot(zoneId, slotCode, true);
    } else {
      zoneId = parkingSession.zoneId;
      slotCode = parkingSession.slotCode;
      aiServer.setMineSlot(zoneId, slotCode, false);
    }

    const res = store.toggleGatePass(methodLabel, zoneId, slotCode);
    app.showGateResultModal({
      methodLabel,
      ticketTitle: activeTicket.title,
      action: res.action,
      zoneId: res.zoneId,
      slotCode: res.slotCode
    });
    app.render();
  };

  const simTapBtn = root.querySelector('#simGateQrTapBtn');
  if (simTapBtn) {
    simTapBtn.addEventListener('click', () => handleGateTrigger('Quét thẻ QR động'));
  }

  const simCamScanBtn = root.querySelector('#simCameraScanGateBtn');
  if (simCamScanBtn) {
    simCamScanBtn.addEventListener('click', () => handleGateTrigger('Quét mã QR tại trạm'));
  }
}
