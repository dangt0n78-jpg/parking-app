import { icon } from '../icons.js';
import { VEHICLE_TYPES } from '../data.js';
import { store } from '../store.js';
import { escapeHtml } from '../utils.js';
import { renderActivityItem, bindActivityItemClicks } from './activity.js';

export function renderProfileView() {
  const { student, priority, logs, faceAuth } = store.state;
  const activeTicket = store.getActiveTicket();
  const personalLogs = logs.filter((l) => l.scope === 'mine');

  return `
    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
      <button type="button" class="btn btn-outline btn-sm" id="backFromProfileBtn">
        <span>Quay lại</span>
      </button>
      <span class="badge badge-red">${escapeHtml(student.mssv)}</span>
    </div>

    <section class="card mb-8">
      <div class="fw-bold" style="font-size: 15px; margin-bottom: 10px;">Thông tin sinh viên & Phương tiện</div>
      <form id="profileForm">
        <div class="field-group">
          <label class="field-label" for="profName">Họ và tên sinh viên</label>
          <input class="field-input" id="profName" value="${escapeHtml(student.fullName)}" required />
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
          <div class="field-group">
            <label class="field-label" for="profMssv">Mã sinh viên</label>
            <input class="field-input" id="profMssv" value="${escapeHtml(student.mssv)}" required />
          </div>
          <div class="field-group">
            <label class="field-label" for="profClass">Lớp hành chính</label>
            <input class="field-input" id="profClass" value="${escapeHtml(student.className)}" required />
          </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
          <div class="field-group">
            <label class="field-label" for="profPlate">Biển số xe</label>
            <input class="field-input" id="profPlate" value="${escapeHtml(student.plate)}" required />
          </div>
          <div class="field-group">
            <label class="field-label" for="profVehicle">Loại xe</label>
            <select class="field-select" id="profVehicle">
              ${VEHICLE_TYPES.map(
                (v) => `<option value="${v.id}" ${student.vehicleType === v.id ? 'selected' : ''}>${escapeHtml(v.label)}</option>`
              ).join('')}
            </select>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-block btn-sm">
          ${icon('check')}
          <span>Lưu thông tin hồ sơ</span>
        </button>
      </form>
    </section>

    <section class="card mb-8">
      <div class="fw-bold" style="font-size: 13.5px; margin-bottom: 8px;">Trạng thái định danh & Quyền lợi</div>
      <div class="list-row">
        <span class="text-sm text-muted">Diện đối tượng</span>
        <strong class="text-sm">${escapeHtml(priority.optionLabel)}</strong>
      </div>
      <div class="list-row">
        <span class="text-sm text-muted">Vé đang sử dụng</span>
        <strong class="text-sm">${activeTicket ? escapeHtml(activeTicket.title) : 'Chưa có'}</strong>
      </div>
      <div class="list-row">
        <span class="text-sm text-muted">Sinh trắc học Thư viện</span>
        <strong class="text-sm">${faceAuth.registered ? escapeHtml(faceAuth.syncCode) : 'Chưa đồng bộ'}</strong>
      </div>
    </section>

    <section class="card mb-8">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
        <div class="fw-bold" style="font-size: 13.5px;">Nhật ký cá nhân (${personalLogs.length})</div>
        <button type="button" class="section-link" id="openFullActivityBtn">Bảng mô phỏng (${logs.length})</button>
      </div>
      <div class="activity-timeline">
        ${personalLogs.slice(0, 10).map(renderActivityItem).join('')}
      </div>
    </section>

    <button type="button" class="btn btn-outline btn-block btn-sm" id="resetDemoBtn">
      ${icon('refresh')}
      <span>Khôi phục dữ liệu mẫu ban đầu</span>
    </button>
  `;
}

export function bindProfileEvents(root, app) {
  const backBtn = root.querySelector('#backFromProfileBtn');
  if (backBtn) {
    backBtn.addEventListener('click', () => app.navigate('home'));
  }

  const form = root.querySelector('#profileForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      store.updateStudent({
        fullName: root.querySelector('#profName').value.trim() || 'Sinh viên PTIT',
        mssv: root.querySelector('#profMssv').value.trim().toUpperCase() || 'B22DCCN108',
        className: root.querySelector('#profClass').value.trim() || 'D22CQCN01-B',
        plate: root.querySelector('#profPlate').value.trim().toUpperCase() || '29E2-482.19',
        vehicleType: root.querySelector('#profVehicle').value
      });
      app.showToast('Đã cập nhật thông tin sinh viên', 'success');
      app.render();
    });
  }

  const fullActBtn = root.querySelector('#openFullActivityBtn');
  if (fullActBtn) {
    fullActBtn.addEventListener('click', () => app.navigate('activity'));
  }

  bindActivityItemClicks(root, app);

  const resetBtn = root.querySelector('#resetDemoBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      store.resetDemo();
      app.faceCaptureStep = 0;
      app.showToast('Đã khôi phục toàn bộ dữ liệu mẫu', 'success');
      app.render();
    });
  }
}
