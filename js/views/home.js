import { icon } from '../icons.js';
import { formatDateVN, VEHICLE_TYPES } from '../data.js';
import { store } from '../store.js';
import { aiServer } from '../ai-server.js';
import { escapeHtml } from '../utils.js';
import { renderActivityItem, bindActivityItemClicks } from './activity.js';

export function renderHomeView(app) {
  const { student, priority, parkingSession, logs, activityAutoSim } = store.state;
  const activeTicket = store.getActiveTicket();
  const remainingDays = store.getRemainingDays(activeTicket);
  const globalStats = aiServer.getGlobalStats();
  const vehicleObj = VEHICLE_TYPES.find((v) => v.id === student.vehicleType) || VEHICLE_TYPES[0];
  const faceReady = store.hasPaidFaceAccess();
  const scopeFilter = app.homeActivityScope || 'all';
  const visibleLogs = logs
    .filter((l) => (scopeFilter === 'all' ? true : l.scope === scopeFilter))
    .slice(0, 4);

  return `
    <section class="hero-pass-card">
      <div class="hero-pass-top">
        <div>
          <span class="badge" style="background: rgba(255,255,255,0.18); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.28);">
            ${icon('shield')}
            <span>${priority.status === 'approved' ? 'SV hoàn cảnh đặc biệt' : 'Thẻ gửi xe sinh viên PTIT'}</span>
          </span>
          <div class="hero-student-name">${escapeHtml(student.fullName)}</div>
          <div class="hero-meta-row">
            <span>MSSV: <strong>${escapeHtml(student.mssv)}</strong></span>
            <span>Biển số: <strong>${escapeHtml(student.plate)}</strong></span>
            <span>${escapeHtml(vehicleObj.label)}</span>
          </div>
        </div>
        <button type="button" class="badge" data-action="go-tab" data-tab="profile" style="background: rgba(20,27,45,0.45); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.2);">
          <span>${student.pCoin} P-Coin</span>
        </button>
      </div>

      <div class="hero-status-box">
        <div>
          <div class="text-xs" style="opacity: 0.85;">
            ${activeTicket ? escapeHtml(activeTicket.title) : 'Chưa có vé đang hiệu lực'}
          </div>
          <div class="fw-bold" style="font-size: 13.5px; margin-top: 2px;">
            ${
              parkingSession.isParked
                ? `Đang gửi xe tại Khu ${escapeHtml(parkingSession.zoneId)} - Ô ${escapeHtml(parkingSession.slotCode)}`
                : activeTicket
                  ? `Còn ${remainingDays} ngày (Hạn ${formatDateVN(activeTicket.endDate)})`
                  : 'Mua vé để sử dụng cổng QR hoặc khuôn mặt'
            }
          </div>
        </div>
        <span class="badge" style="background: ${parkingSession.isParked ? '#DCFCE7' : '#FFFFFF'}; color: ${parkingSession.isParked ? '#15803D' : '#B51811'};">
          ${parkingSession.isParked ? 'Đang trong bãi' : activeTicket ? 'Hợp lệ' : 'Chưa kích hoạt'}
        </span>
      </div>

      <div class="hero-actions">
        <button type="button" class="hero-btn hero-btn-white" data-action="go-tab" data-tab="qr">
          ${icon('qr')}
          <span>Mở thẻ QR qua cổng</span>
        </button>
        <button type="button" class="hero-btn hero-btn-glass" data-action="go-tab" data-tab="face">
          ${icon('face')}
          <span>${faceReady ? 'Quét mặt qua cổng' : 'Đăng ký khuôn mặt'}</span>
        </button>
      </div>
    </section>

    <div class="section-header">
      <h2 class="section-title">Tiện ích nhanh</h2>
      <span class="text-xs text-muted">Cơ sở Hà Đông</span>
    </div>

    <div class="quick-grid">
      <button type="button" class="quick-tile" data-action="go-tab" data-tab="qr">
        <span class="quick-icon" style="background: #FFF1F0; color: #DE221A;">${icon('qr')}</span>
        <span>Thẻ vé QR</span>
      </button>
      <button type="button" class="quick-tile" data-action="go-tab" data-tab="tickets">
        <span class="quick-icon" style="background: #EFF6FF; color: #1D4ED8;">${icon('ticket')}</span>
        <span>Mua vé xe</span>
      </button>
      <button type="button" class="quick-tile" data-action="go-tab" data-tab="parking">
        <span class="quick-icon" style="background: #ECFDF3; color: #15803D;">${icon('camera')}</span>
        <span>Camera AI</span>
      </button>
      <button type="button" class="quick-tile" data-action="go-tab" data-tab="face">
        <span class="quick-icon" style="background: #FFFBEB; color: #B45309;">${icon('face')}</span>
        <span>Quét mặt</span>
      </button>
    </div>

    <div class="section-header">
      <h2 class="section-title">Ô trống theo Camera AI</h2>
      <button type="button" class="section-link" data-action="go-tab" data-tab="parking">Xem camera trực tiếp</button>
    </div>

    <section class="card">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px;">
        <div style="display: flex; align-items: center; gap: 7px;">
          <span class="live-pulse"></span>
          <span class="text-sm fw-bold">Máy chủ AI: Còn ${globalStats.empty} / ${globalStats.total} ô trống</span>
        </div>
        <span class="badge badge-blue">${aiServer.latencyMs} ms</span>
      </div>

      <div class="zone-mini-grid">
        ${aiServer.zones
          .map((zone) => {
            const st = aiServer.getZoneStats(zone.id);
            const cls = st.empty <= 3 ? 'is-full' : st.empty <= 8 ? 'is-busy' : '';
            const barColor = st.empty <= 3 ? '#DE221A' : st.empty <= 8 ? '#D97706' : '#16A34A';
            return `
              <button type="button" class="zone-mini-card" data-action="open-zone" data-zone="${zone.id}">
                <div class="zone-mini-name">Khu ${zone.id}</div>
                <div class="zone-mini-count ${cls}">${st.empty} <span class="text-xs text-muted" style="font-weight: 500;">chỗ trống</span></div>
                <div class="text-xs text-muted" style="margin-top: 2px;">${escapeHtml(zone.cameraId)} | ${st.occupied}/${st.total} đã đỗ</div>
                <div class="progress-track">
                  <div class="progress-fill" style="width: ${st.rate}%; background: ${barColor};"></div>
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
    </section>

    <div class="section-header">
      <div style="display: flex; align-items: center; gap: 7px;">
        <h2 class="section-title">Hoạt động gần đây</h2>
        <span class="badge ${activityAutoSim ? 'badge-green' : 'badge-dark'}">
          ${activityAutoSim ? '<span class="live-pulse"></span><span>Mô phỏng</span>' : '<span>Tạm dừng</span>'}
        </span>
      </div>
      <button type="button" class="section-link" data-action="go-tab" data-tab="activity">Xem chi tiết</button>
    </div>

    <section class="card">
      <div class="activity-sim-toolbar">
        <div class="chip-row">
          <button type="button" class="chip ${scopeFilter === 'all' ? 'is-active' : ''}" data-home-scope="all">Tất cả</button>
          <button type="button" class="chip ${scopeFilter === 'mine' ? 'is-active' : ''}" data-home-scope="mine">Của tôi</button>
          <button type="button" class="chip ${scopeFilter === 'campus' ? 'is-active' : ''}" data-home-scope="campus">Toàn bãi</button>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="homeSimActivityBtn" title="Thêm 1 hoạt động mô phỏng">
          ${icon('plus')}
          <span>Mô phỏng</span>
        </button>
      </div>

      <div class="activity-timeline">
        ${
          visibleLogs.length === 0
            ? `<div class="text-sm text-muted">Chưa có hoạt động nào trong nhóm này.</div>`
            : visibleLogs.map(renderActivityItem).join('')
        }
      </div>

      <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 10px; padding-top: 8px; border-top: 1px solid #E5E9F2;">
        <button type="button" class="text-xs fw-bold" id="homeToggleAutoActivityBtn" style="color: ${activityAutoSim ? '#15803D' : '#6B7280'};">
          ${activityAutoSim ? 'Tự động cập nhật: Đang bật' : 'Tự động cập nhật: Đang tắt'}
        </button>
        <button type="button" class="text-xs fw-bold" data-action="go-tab" data-tab="activity" style="color: #DE221A;">
          Mở nhật ký đầy đủ (${logs.length})
        </button>
      </div>
    </section>
  `;
}

export function bindHomeEvents(root, app) {
  root.querySelectorAll('[data-action="go-tab"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.navigate(btn.dataset.tab);
    });
  });

  root.querySelectorAll('[data-action="open-zone"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.selectedZoneId = btn.dataset.zone;
      app.navigate('parking');
    });
  });

  root.querySelectorAll('[data-home-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.homeActivityScope = btn.dataset.homeScope;
      app.render();
    });
  });

  const simBtn = root.querySelector('#homeSimActivityBtn');
  if (simBtn) {
    simBtn.addEventListener('click', () => {
      const ev = store.simulateActivityEvent('auto');
      app.showToast(`Hoạt động mới: ${ev.title}`, 'success');
    });
  }

  const toggleAutoBtn = root.querySelector('#homeToggleAutoActivityBtn');
  if (toggleAutoBtn) {
    toggleAutoBtn.addEventListener('click', () => {
      const on = store.toggleActivityAutoSim();
      app.showToast(on ? 'Đã bật mô phỏng hoạt động gần đây' : 'Đã tạm dừng mô phỏng hoạt động', 'success');
    });
  }

  bindActivityItemClicks(root, app);
}
