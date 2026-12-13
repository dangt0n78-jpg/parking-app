import { icon } from '../icons.js';
import { store } from '../store.js';
import { escapeHtml } from '../utils.js';

function getActivityVisual(type) {
  switch (type) {
    case 'entry':
      return {
        iconName: 'qr',
        iconStyle: 'background: #ECFDF3; color: #15803D;',
        badgeClass: 'badge-green'
      };
    case 'exit':
      return {
        iconName: 'qr',
        iconStyle: 'background: #EFF6FF; color: #1D4ED8;',
        badgeClass: 'badge-blue'
      };
    case 'face':
      return {
        iconName: 'face',
        iconStyle: 'background: #FFFBEB; color: #B45309;',
        badgeClass: 'badge-amber'
      };
    case 'ai':
      return {
        iconName: 'camera',
        iconStyle: 'background: #EFF6FF; color: #1D4ED8;',
        badgeClass: 'badge-blue'
      };
    case 'priority':
      return {
        iconName: 'shield',
        iconStyle: 'background: #FFF1F0; color: #DE221A;',
        badgeClass: 'badge-red'
      };
    default:
      return {
        iconName: 'creditCard',
        iconStyle: 'background: #FFF1F0; color: #DE221A;',
        badgeClass: 'badge-red'
      };
  }
}

export function renderActivityItem(log) {
  const vis = getActivityVisual(log.type);
  const scopeLabel = log.scope === 'mine' ? 'Của bạn' : 'Toàn bãi';
  return `
    <button type="button" class="activity-item ${log.isNew ? 'is-new' : ''}" data-activity-id="${escapeHtml(log.id)}">
      <span class="activity-icon-wrap" style="${vis.iconStyle}">${icon(vis.iconName)}</span>
      <div class="activity-body">
        <div class="activity-head">
          <div class="activity-title">${escapeHtml(log.title)}</div>
          <span class="badge ${vis.badgeClass}">${escapeHtml(log.methodBadge || 'QR động')}</span>
        </div>
        <div class="list-sub">${escapeHtml(log.detail)}</div>
        <div class="activity-meta-row">
          <span class="text-xs text-muted">${escapeHtml(log.timeLabel)}</span>
          <span class="text-xs fw-bold" style="color: ${log.scope === 'mine' ? '#DE221A' : '#4B5563'};">${scopeLabel}</span>
        </div>
      </div>
    </button>
  `;
}

export function openActivityDetailModal(app, logId) {
  const log = store.state.logs.find((item) => item.id === logId);
  if (!log) return;
  const vis = getActivityVisual(log.type);
  const scopeText = log.scope === 'mine' ? 'Tài khoản cá nhân của bạn' : 'Mô phỏng dòng xe tại bãi PTIT';

  const html = `
    <div class="modal-header">
      <h3 class="modal-title">Chi tiết hoạt động</h3>
      <button type="button" class="modal-close" data-close-modal>${icon('close')}</button>
    </div>

    <div style="display: flex; align-items: center; gap: 11px; margin-bottom: 12px;">
      <span class="activity-icon-wrap" style="${vis.iconStyle} width: 42px; height: 42px;">${icon(vis.iconName)}</span>
      <div style="flex: 1; min-width: 0;">
        <div class="fw-bold" style="font-size: 14px;">${escapeHtml(log.title)}</div>
        <div class="text-xs text-muted" style="margin-top: 2px;">${escapeHtml(log.timeLabel)}</div>
      </div>
    </div>

    <div class="card" style="background: #F8FAFC; margin-bottom: 12px;">
      <div class="list-row">
        <span class="text-xs text-muted">Phạm vi</span>
        <strong class="text-xs">${scopeText}</strong>
      </div>
      <div class="list-row">
        <span class="text-xs text-muted">Phương thức</span>
        <span class="badge ${vis.badgeClass}">${escapeHtml(log.methodBadge || 'QR động')}</span>
      </div>
      <div class="list-row">
        <span class="text-xs text-muted">Khu vực</span>
        <strong class="text-xs">Khu ${escapeHtml(log.zoneId || 'A1')}</strong>
      </div>
      ${
        log.slotCode
          ? `
            <div class="list-row">
              <span class="text-xs text-muted">Vị trí ô đỗ</span>
              <strong class="text-xs" style="color: #DE221A;">${escapeHtml(log.slotCode)}</strong>
            </div>
          `
          : ''
      }
      ${
        log.plate
          ? `
            <div class="list-row">
              <span class="text-xs text-muted">Phương tiện / Nguồn</span>
              <strong class="text-xs">${escapeHtml(log.plate)}</strong>
            </div>
          `
          : ''
      }
      <div class="list-row">
        <span class="text-xs text-muted">Mô tả sự kiện</span>
        <strong class="text-xs" style="text-align: right; max-width: 65%;">${escapeHtml(log.detail)}</strong>
      </div>
    </div>

    <button type="button" class="btn btn-primary btn-block" data-close-modal>
      <span>Đóng</span>
    </button>
  `;

  app.openModal(html);
}

export function bindActivityItemClicks(root, app) {
  root.querySelectorAll('[data-activity-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openActivityDetailModal(app, btn.dataset.activityId);
    });
  });
}

function matchesActivityFilter(log, filter) {
  if (filter === 'all') return true;
  if (filter === 'mine') return log.scope === 'mine';
  if (filter === 'campus') return log.scope === 'campus';
  if (filter === 'gate') return log.type === 'entry' || log.type === 'exit';
  if (filter === 'face') return log.type === 'face';
  if (filter === 'ai') return log.type === 'ai';
  if (filter === 'payment') return log.type === 'payment' || log.type === 'priority';
  return true;
}

export function renderActivityView(app) {
  const { logs, activityAutoSim } = store.state;
  const filter = app.activityFilter || 'all';
  const filtered = logs.filter((l) => matchesActivityFilter(l, filter));

  const qrCount = logs.filter((l) => l.type === 'entry' || l.type === 'exit').length;
  const faceCount = logs.filter((l) => l.type === 'face').length;
  const aiCount = logs.filter((l) => l.type === 'ai').length;
  const payCount = logs.filter((l) => l.type === 'payment' || l.type === 'priority').length;

  return `
    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
      <button type="button" class="btn btn-outline btn-sm" id="backFromActivityBtn">
        <span>Quay lại</span>
      </button>
      <span class="badge ${activityAutoSim ? 'badge-green' : 'badge-dark'}">
        ${activityAutoSim ? '<span class="live-pulse"></span><span>Mô phỏng trực tiếp</span>' : '<span>Đã tạm dừng</span>'}
      </span>
    </div>

    <div class="activity-stats-grid mb-8">
      <div class="activity-stat-box">
        <div class="text-xs text-muted">Qua cổng bằng QR</div>
        <div class="activity-stat-value">${qrCount} <span class="text-xs text-muted" style="font-weight: 500;">lượt</span></div>
      </div>
      <div class="activity-stat-box">
        <div class="text-xs text-muted">Qua cổng Khuôn mặt</div>
        <div class="activity-stat-value" style="color: #B45309;">${faceCount} <span class="text-xs text-muted" style="font-weight: 500;">lượt</span></div>
      </div>
      <div class="activity-stat-box">
        <div class="text-xs text-muted">Cảnh báo Camera AI</div>
        <div class="activity-stat-value" style="color: #1D4ED8;">${aiCount} <span class="text-xs text-muted" style="font-weight: 500;">bản tin</span></div>
      </div>
      <div class="activity-stat-box">
        <div class="text-xs text-muted">Giao dịch & Ưu đãi</div>
        <div class="activity-stat-value" style="color: #15803D;">${payCount} <span class="text-xs text-muted" style="font-weight: 500;">mục</span></div>
      </div>
    </div>

    <section class="card mb-8">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px;">
        <div>
          <div class="fw-bold" style="font-size: 13.5px;">Điều khiển luồng hoạt động mô phỏng</div>
          <div class="text-xs text-muted">Tạo nhanh sự kiện để quan sát nhật ký cập nhật theo thời gian thực</div>
        </div>
        <button type="button" class="badge ${activityAutoSim ? 'badge-green' : 'badge-dark'}" id="toggleActivityAutoBtn">
          ${activityAutoSim ? 'Tự động: Bật' : 'Tự động: Tắt'}
        </button>
      </div>

      <div class="chip-row">
        <button type="button" class="btn btn-secondary btn-sm" data-sim-kind="qr">+ Qua cổng QR</button>
        <button type="button" class="btn btn-outline btn-sm" data-sim-kind="face">+ Quét khuôn mặt</button>
        <button type="button" class="btn btn-outline btn-sm" data-sim-kind="ai">+ Camera AI</button>
        <button type="button" class="btn btn-outline btn-sm" data-sim-kind="payment">+ Thanh toán</button>
        <button type="button" class="btn btn-primary btn-sm" id="openCustomActivityBtn">+ Ghi vào nhật ký</button>
      </div>
    </section>

    <div class="chip-row mb-8">
      <button type="button" class="chip ${filter === 'all' ? 'is-active' : ''}" data-act-filter="all">Tất cả (${logs.length})</button>
      <button type="button" class="chip ${filter === 'mine' ? 'is-active' : ''}" data-act-filter="mine">Của tôi</button>
      <button type="button" class="chip ${filter === 'campus' ? 'is-active' : ''}" data-act-filter="campus">Toàn bãi xe</button>
      <button type="button" class="chip ${filter === 'gate' ? 'is-active' : ''}" data-act-filter="gate">Cổng QR</button>
      <button type="button" class="chip ${filter === 'face' ? 'is-active' : ''}" data-act-filter="face">Khuôn mặt</button>
      <button type="button" class="chip ${filter === 'ai' ? 'is-active' : ''}" data-act-filter="ai">Camera AI</button>
      <button type="button" class="chip ${filter === 'payment' ? 'is-active' : ''}" data-act-filter="payment">Thanh toán</button>
    </div>

    <section class="card">
      <div class="fw-bold" style="font-size: 13.5px; margin-bottom: 8px;">Dòng thời gian hoạt động (${filtered.length})</div>
      <div class="activity-timeline">
        ${
          filtered.length === 0
            ? `<div class="text-sm text-muted">Không có hoạt động nào trong mục đã chọn.</div>`
            : filtered.map(renderActivityItem).join('')
        }
      </div>
    </section>
  `;
}

export function bindActivityEvents(root, app) {
  const backBtn = root.querySelector('#backFromActivityBtn');
  if (backBtn) {
    backBtn.addEventListener('click', () => app.navigate('home'));
  }

  const autoBtn = root.querySelector('#toggleActivityAutoBtn');
  if (autoBtn) {
    autoBtn.addEventListener('click', () => {
      const enabled = store.toggleActivityAutoSim();
      app.showToast(
        enabled ? 'Đã bật mô phỏng hoạt động gần đây tự động' : 'Đã tạm dừng tự động mô phỏng hoạt động',
        'success'
      );
      app.render();
    });
  }

  root.querySelectorAll('[data-sim-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const created = store.simulateActivityEvent(btn.dataset.simKind);
      app.showToast(`Đã ghi nhận: ${created.title}`, 'success');
      app.render();
    });
  });

  root.querySelectorAll('[data-act-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.activityFilter = btn.dataset.actFilter;
      app.render();
    });
  });

  const customBtn = root.querySelector('#openCustomActivityBtn');
  if (customBtn) {
    customBtn.addEventListener('click', () => openCustomActivityModal(app));
  }

  bindActivityItemClicks(root, app);
}

export function openCustomActivityModal(app) {
  const { student } = store.state;
  const html = `
    <div class="modal-header">
      <h3 class="modal-title">Thêm hoạt động vào nhật ký</h3>
      <button type="button" class="modal-close" data-close-modal>${icon('close')}</button>
    </div>

    <form id="customActivityForm">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
        <div class="field-group">
          <label class="field-label" for="actTypeSelect">Loại hoạt động</label>
          <select class="field-select" id="actTypeSelect">
            <option value="entry">Vào cổng QR động</option>
            <option value="exit">Ra cổng QR động</option>
            <option value="face">Quét khuôn mặt</option>
            <option value="ai">Camera AI ô trống</option>
            <option value="payment">Thanh toán vé</option>
            <option value="priority">Ưu đãi CTSV</option>
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="actScopeSelect">Phạm vi</label>
          <select class="field-select" id="actScopeSelect">
            <option value="mine">Của tôi</option>
            <option value="campus">Toàn bãi xe</option>
          </select>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
        <div class="field-group">
          <label class="field-label" for="actZoneSelect">Khu vực</label>
          <select class="field-select" id="actZoneSelect">
            <option value="A1">Khu A1 - Cổng chính</option>
            <option value="A2">Khu A2 - Thư viện</option>
            <option value="B1">Khu B1 - Nhà A3</option>
            <option value="C1">Khu C1 - Hầm A1</option>
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="actSlotInput">Mã ô đỗ (nếu có)</label>
          <input class="field-input" id="actSlotInput" value="A1-08" placeholder="VD: A1-08" />
        </div>
      </div>

      <div class="field-group">
        <label class="field-label" for="actTitleInput">Tiêu đề hoạt động</label>
        <input class="field-input" id="actTitleInput" value="Vào cổng Khu A1 - Quét thẻ QR động" required />
      </div>

      <div class="field-group">
        <label class="field-label" for="actDetailInput">Nội dung chi tiết</label>
        <input class="field-input" id="actDetailInput" value="Biển số ${escapeHtml(student.plate)} | Kiểm soát barrier thành công" required />
      </div>

      <button type="submit" class="btn btn-primary btn-block">
        ${icon('check')}
        <span>Lưu vào nhật ký hoạt động</span>
      </button>
    </form>
  `;

  app.openModal(html, (sheet) => {
    const form = sheet.querySelector('#customActivityForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const type = sheet.querySelector('#actTypeSelect').value;
      const scope = sheet.querySelector('#actScopeSelect').value;
      const zoneId = sheet.querySelector('#actZoneSelect').value;
      const slotCode = sheet.querySelector('#actSlotInput').value.trim().toUpperCase();
      const title = sheet.querySelector('#actTitleInput').value.trim();
      const detail = sheet.querySelector('#actDetailInput').value.trim();
      if (!title) return;

      store.addCustomActivity({
        type,
        scope,
        title,
        detail,
        zoneId,
        slotCode,
        plate: scope === 'mine' ? student.plate : 'Hệ thống PTIT'
      });
      app.closeModal();
      app.showToast('Đã thêm hoạt động mới vào nhật ký', 'success');
      app.render();
    });
  });
}
