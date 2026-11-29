import { icon } from '../icons.js';
import { TICKET_CATALOG, formatDateVN } from '../data.js';
import { store } from '../store.js';
import { aiServer } from '../ai-server.js';
import { openCheckoutModal } from './tickets.js';
import { escapeHtml } from '../utils.js';

export function renderFaceGateView(app) {
  const { student, faceAuth, parkingSession } = store.state;
  const monthlyTicket = store.getActiveMonthlyTicket();
  const faceStep = app.faceCaptureStep ?? 0; // 0: nhìn thẳng, 1: trái, 2: phải, 3: hoàn tất
  const isReadyToUseGate = faceAuth.registered && Boolean(monthlyTicket) && faceAuth.gateEnabled;

  return `
    <section class="alert-box alert-blue mb-8">
      ${icon('book')}
      <div>
        <div class="fw-bold">Đồng bộ nhận diện khuôn mặt Thư viện PTIT</div>
        <div class="text-xs" style="margin-top: 2px;">
          Quy trình đăng ký sinh trắc học giống hệ thống cổng Thư viện PTIT (Tầng 2 - Nhà A2). Khuôn mặt sau khi đăng ký được dùng để mở barrier nhà xe mà không cần quét mã QR.
        </div>
      </div>
    </section>

    <section class="alert-box ${monthlyTicket ? 'alert-green' : 'alert-amber'} mb-8">
      ${icon(monthlyTicket ? 'check' : 'lock')}
      <div style="flex: 1;">
        <div class="fw-bold">
          ${
            monthlyTicket
              ? `Đã đủ điều kiện phí vé tháng: ${escapeHtml(monthlyTicket.title)}`
              : 'Yêu cầu trả phí gói Vé tháng để mở khóa quét khuôn mặt'
          }
        </div>
        <div class="text-xs" style="margin-top: 3px;">
          ${
            monthlyTicket
              ? `Hiệu lực vé tháng đến ${formatDateVN(monthlyTicket.endDate)}. Có thể sử dụng khuôn mặt qua cổng ngay sau khi đăng ký.`
              : 'Sinh viên sử dụng nhận diện khuôn mặt qua cổng gửi xe cần thanh toán mức phí tương đương Vé tháng (hoặc vé tháng ưu đãi hoàn cảnh đặc biệt).'
          }
        </div>
        ${
          !monthlyTicket
            ? `
              <button type="button" class="btn btn-primary btn-sm mt-8" id="buyMonthlyForFaceBtn">
                ${icon('creditCard')}
                <span>Đăng ký & Thanh toán Vé tháng ngay</span>
              </button>
            `
            : ''
        }
      </div>
    </section>

    <section class="face-terminal-card mb-8">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
        <div>
          <div class="text-xs" style="opacity: 0.78;">CỔNG SINH TRẮC HỌC KHUÔN MẶT PTIT</div>
          <div class="fw-bold" style="font-size: 14.5px; margin-top: 2px;">
            ${faceAuth.registered ? 'Đã đăng ký mẫu khuôn mặt' : 'Đăng ký khuôn mặt (3 góc độ)'}
          </div>
        </div>
        <span class="badge ${faceAuth.registered ? 'badge-green' : 'badge-amber'}">
          ${faceAuth.registered ? `Khớp ${faceAuth.confidenceScore}%` : `Bước ${Math.min(faceStep + 1, 3)}/3`}
        </span>
      </div>

      <div class="face-oval-stage ${app.faceScanningNow ? 'is-scanning' : faceAuth.registered ? 'is-verified' : ''}">
        <video id="faceCamVideo" class="face-video" autoplay playsinline muted style="display: ${app.faceCameraActive ? 'block' : 'none'};"></video>
        <svg class="face-mesh-overlay" viewBox="0 0 140 170" fill="none" aria-hidden="true">
          <ellipse cx="70" cy="82" rx="44" ry="58" stroke="${faceAuth.registered ? '#22C55E' : '#FACC15'}" stroke-width="1.8" stroke-dasharray="5 4"/>
          <path d="M46 70 Q54 64 62 70" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
          <path d="M78 70 Q86 64 94 70" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
          <circle cx="54" cy="76" r="2.5" fill="#93C5FD"/>
          <circle cx="86" cy="76" r="2.5" fill="#93C5FD"/>
          <path d="M70 76 L67 95 L74 96" stroke="#93C5FD" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M56 112 Q70 122 84 112" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
          <circle cx="70" cy="40" r="2" fill="#F87171"/>
          <circle cx="38" cy="84" r="2" fill="#F87171"/>
          <circle cx="102" cy="84" r="2" fill="#F87171"/>
          <circle cx="70" cy="134" r="2" fill="#F87171"/>
        </svg>
      </div>

      <div class="text-xs" style="text-align: center; color: rgba(255,255,255,0.88);">
        ${
          faceAuth.registered
            ? `Mã đồng bộ Thư viện PTIT: ${escapeHtml(faceAuth.syncCode)} | Sinh viên: ${escapeHtml(student.fullName)}`
            : faceStep === 0
              ? 'Hướng dẫn: Giữ khuôn mặt nhìn thẳng vào chính giữa khung hình'
              : faceStep === 1
                ? 'Hướng dẫn: Xoay nhẹ khuôn mặt sang bên trái khoảng 15 độ'
                : 'Hướng dẫn: Xoay nhẹ khuôn mặt sang bên phải khoảng 15 độ'
        }
      </div>

      <div class="step-pills">
        <div class="step-pill ${faceAuth.registered || faceStep > 0 ? 'is-done' : faceStep === 0 ? 'is-current' : ''}">1. Nhìn thẳng</div>
        <div class="step-pill ${faceAuth.registered || faceStep > 1 ? 'is-done' : faceStep === 1 ? 'is-current' : ''}">2. Nghiêng trái</div>
        <div class="step-pill ${faceAuth.registered || faceStep > 2 ? 'is-done' : faceStep === 2 ? 'is-current' : ''}">3. Nghiêng phải</div>
      </div>

      <div class="qr-action-pair mt-12">
        <button type="button" class="btn btn-sm" id="toggleRealFaceCamBtn" style="background: rgba(255,255,255,0.14); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.22);">
          ${icon('camera')}
          <span>${app.faceCameraActive ? 'Tắt camera thật' : 'Mở camera thật'}</span>
        </button>

        ${
          !faceAuth.registered
            ? `
              <button type="button" class="btn btn-primary btn-sm" id="captureFaceStepBtn">
                ${icon('face')}
                <span>${faceStep < 2 ? 'Chụp góc này' : 'Hoàn tất đăng ký'}</span>
              </button>
            `
            : `
              <button type="button" class="btn btn-sm" id="reRegisterFaceBtn" style="background: rgba(255,255,255,0.14); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.22);">
                ${icon('refresh')}
                <span>Quét lại mẫu mặt</span>
              </button>
            `
        }
      </div>
    </section>

    <section class="card">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px;">
        <div>
          <div class="fw-bold" style="font-size: 13.5px;">Sử dụng khuôn mặt tại cổng gửi xe</div>
          <div class="text-xs text-muted">Thay thế hoàn toàn việc mở điện thoại quét mã QR</div>
        </div>
        <span class="badge ${isReadyToUseGate ? 'badge-green' : 'badge-red'}">
          ${isReadyToUseGate ? 'Đã kích hoạt' : 'Chưa kích hoạt'}
        </span>
      </div>

      ${
        faceAuth.registered && monthlyTicket
          ? `
            <label style="display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; background: #F8FAFC; border: 1px solid #E5E9F2; border-radius: 12px; margin-bottom: 12px; font-size: 12.5px; font-weight: 600;">
              <span>Cho phép mở barrier bằng khuôn mặt</span>
              <input type="checkbox" id="toggleFaceGateSwitch" ${faceAuth.gateEnabled ? 'checked' : ''} />
            </label>
          `
          : ''
      }

      <div class="field-group">
        <label class="field-label" for="faceGateZoneSelect">Chọn làn kiểm soát khuôn mặt (Mô phỏng thiết bị cổng)</label>
        <select class="field-select" id="faceGateZoneSelect">
          ${aiServer.zones
            .map((z) => {
              const st = aiServer.getZoneStats(z.id);
              return `<option value="${z.id}" ${app.selectedZoneId === z.id ? 'selected' : ''}>${escapeHtml(z.name)} (Còn ${st.empty} chỗ)</option>`;
            })
            .join('')}
        </select>
      </div>

      <button type="button" class="btn ${isReadyToUseGate ? 'btn-green' : 'btn-outline'} btn-block" id="simFaceGatePassBtn">
        ${icon('face')}
        <span>
          ${
            parkingSession.isParked
              ? 'Mô phỏng quét khuôn mặt tại cổng ra'
              : 'Mô phỏng quét khuôn mặt tại cổng vào'
          }
        </span>
      </button>
    </section>
  `;
}

export function bindFaceGateEvents(root, app) {
  const buyMonthlyBtn = root.querySelector('#buyMonthlyForFaceBtn');
  if (buyMonthlyBtn) {
    buyMonthlyBtn.addEventListener('click', () => {
      const { student, priority } = store.state;
      let defaultPkg = TICKET_CATALOG.find((p) => p.id === 'sv_thang_ga');
      if (priority.status === 'approved') {
        defaultPkg =
          TICKET_CATALOG.find((p) => p.id === (priority.discountRate === 100 ? 'db_thang_100' : 'db_thang_50')) ||
          defaultPkg;
      } else if (student.vehicleType === 'xe_so') {
        defaultPkg = TICKET_CATALOG.find((p) => p.id === 'sv_thang_so');
      } else if (student.vehicleType === 'xe_dap') {
        defaultPkg = TICKET_CATALOG.find((p) => p.id === 'sv_thang_dap');
      }
      openCheckoutModal(app, defaultPkg, {
        fromFace: true,
        onComplete: () => {
          store.toggleFaceGate(true);
        }
      });
    });
  }

  const camBtn = root.querySelector('#toggleRealFaceCamBtn');
  if (camBtn) {
    camBtn.addEventListener('click', () => app.toggleFaceCamera());
  }

  const captureBtn = root.querySelector('#captureFaceStepBtn');
  if (captureBtn) {
    captureBtn.addEventListener('click', () => {
      const step = app.faceCaptureStep ?? 0;
      if (step < 2) {
        app.faceCaptureStep = step + 1;
        app.showToast(`Đã ghi nhận góc khuôn mặt ${step + 1}/3`, 'success');
        app.render();
      } else {
        store.completeFaceRegistration(true);
        app.faceCaptureStep = 3;
        app.stopAllCameras();
        if (store.getActiveMonthlyTicket()) {
          app.showToast('Đăng ký khuôn mặt và đồng bộ Thư viện PTIT thành công', 'success');
        } else {
          app.showToast('Đã lưu mẫu khuôn mặt. Vui lòng mua Vé tháng để dùng qua cổng.', 'warning');
        }
        app.render();
      }
    });
  }

  const reRegBtn = root.querySelector('#reRegisterFaceBtn');
  if (reRegBtn) {
    reRegBtn.addEventListener('click', () => {
      store.state.faceAuth.registered = false;
      store.state.faceAuth.gateEnabled = false;
      app.faceCaptureStep = 0;
      store.notify();
      app.render();
    });
  }

  const gateSwitch = root.querySelector('#toggleFaceGateSwitch');
  if (gateSwitch) {
    gateSwitch.addEventListener('change', () => {
      const ok = store.toggleFaceGate(gateSwitch.checked);
      if (!ok) {
        gateSwitch.checked = false;
        app.showToast('Cần có Vé tháng đang hiệu lực để bật tính năng này', 'warning');
      } else {
        app.showToast(
          gateSwitch.checked ? 'Đã bật mở barrier bằng khuôn mặt' : 'Đã tạm tắt mở barrier bằng khuôn mặt',
          'success'
        );
      }
      app.render();
    });
  }

  const zoneSelect = root.querySelector('#faceGateZoneSelect');
  if (zoneSelect) {
    zoneSelect.addEventListener('change', () => {
      app.selectedZoneId = zoneSelect.value;
    });
  }

  const simFacePassBtn = root.querySelector('#simFaceGatePassBtn');
  if (simFacePassBtn) {
    simFacePassBtn.addEventListener('click', () => {
      const { faceAuth, parkingSession } = store.state;
      const monthly = store.getActiveMonthlyTicket();
      if (!faceAuth.registered) {
        app.showToast('Bạn chưa đăng ký khuôn mặt. Hãy hoàn tất 3 bước quét mẫu ở trên.', 'warning');
        return;
      }
      if (!monthly) {
        app.showToast('Chưa thanh toán Vé tháng. Tính năng quét khuôn mặt yêu cầu trả phí vé tháng.', 'error');
        return;
      }
      if (!faceAuth.gateEnabled) {
        store.toggleFaceGate(true);
      }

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

      const res = store.toggleGatePass('Nhận diện khuôn mặt (Thư viện PTIT)', zoneId, slotCode);
      app.showGateResultModal({
        methodLabel: 'Nhận diện khuôn mặt (Độ khớp 98.9%)',
        ticketTitle: monthly.title,
        action: res.action,
        zoneId: res.zoneId,
        slotCode: res.slotCode
      });
      app.render();
    });
  }
}
