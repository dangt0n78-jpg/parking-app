import { icon } from '../icons.js';
import { TICKET_CATALOG, PRIORITY_OPTIONS, formatCurrency, formatDateVN } from '../data.js';
import { store } from '../store.js';
import { renderQrToCanvas } from '../qr.js';
import { escapeHtml } from '../utils.js';

export function renderTicketsView(app) {
  const { priority, tickets } = store.state;
  const filter = app.ticketFilter || 'all'; // 'all' | 'sv' | 'dac_biet' | 'owned'

  const filteredPackages = TICKET_CATALOG.filter((p) => {
    if (filter === 'sv') return p.category === 'sv';
    if (filter === 'dac_biet') return p.category === 'dac_biet';
    return true;
  });

  return `
    <section class="alert-box ${priority.status === 'approved' ? 'alert-green' : 'alert-amber'} mb-8">
      ${icon(priority.status === 'approved' ? 'check' : 'shield')}
      <div style="flex: 1;">
        <div class="fw-bold">
          ${
            priority.status === 'approved'
              ? `Đã xác nhận ưu đãi: ${escapeHtml(priority.optionLabel)} (Giảm ${priority.discountRate}%)`
              : 'Chính sách vé ưu đãi cho sinh viên hoàn cảnh đặc biệt'
          }
        </div>
        <div class="text-xs" style="margin-top: 3px;">
          ${
            priority.status === 'approved'
              ? `Minh chứng đã duyệt: ${escapeHtml(priority.documentName)}`
              : 'Sinh viên thuộc diện hộ nghèo, cận nghèo, khuyết tật hoặc vùng khó khăn được giảm 50% - 100% giá vé.'
          }
        </div>
        <button type="button" class="btn btn-sm ${priority.status === 'approved' ? 'btn-outline' : 'btn-primary'} mt-8" id="openPriorityModalBtn">
          ${icon('upload')}
          <span>${priority.status === 'approved' ? 'Cập nhật hồ sơ ưu tiên' : 'Xác thực hồ sơ hoàn cảnh đặc biệt'}</span>
        </button>
      </div>
    </section>

    <div class="chip-row mb-8">
      <button type="button" class="chip ${filter === 'all' ? 'is-active' : ''}" data-tfilter="all">Tất cả gói vé</button>
      <button type="button" class="chip ${filter === 'sv' ? 'is-active' : ''}" data-tfilter="sv">Vé sinh viên</button>
      <button type="button" class="chip ${filter === 'dac_biet' ? 'is-active' : ''}" data-tfilter="dac_biet">Hoàn cảnh đặc biệt</button>
      <button type="button" class="chip ${filter === 'owned' ? 'is-active' : ''}" data-tfilter="owned">Vé đã mua (${tickets.length})</button>
    </div>

    ${
      filter === 'owned'
        ? `
          <div style="display: flex; flex-direction: column; gap: 10px;">
            ${tickets
              .map((t) => {
                const isActive = t.status === 'active' && new Date(t.endDate).getTime() >= Date.now();
                const rem = store.getRemainingDays(t);
                return `
                  <div class="ticket-package-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                      <span class="badge ${isActive ? 'badge-green' : 'badge-dark'}">${isActive ? `Đang hiệu lực (${rem} ngày)` : 'Đã hết hạn / Đã đổi'}</span>
                      <span class="text-xs text-muted">${escapeHtml(t.id)}</span>
                    </div>
                    <div class="fw-bold" style="font-size: 14px;">${escapeHtml(t.title)}</div>
                    <div class="text-xs text-muted">
                      Biển số: ${escapeHtml(t.plate)} | Hiệu lực: ${formatDateVN(t.startDate)} - ${formatDateVN(t.endDate)}
                    </div>
                    <div class="ticket-price-row">
                      <span class="ticket-price">${formatCurrency(t.pricePaid)}</span>
                      ${
                        isActive
                          ? `<button type="button" class="btn btn-secondary btn-sm" data-action="view-qr">Mở thẻ QR</button>`
                          : ''
                      }
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        : `
          <div style="display: flex; flex-direction: column; gap: 10px;">
            ${filteredPackages
              .map((pkg) => {
                const isSpecial = pkg.category === 'dac_biet';
                const price = store.getTicketPrice(pkg);
                const needsApproval = isSpecial && priority.status !== 'approved';
                return `
                  <article class="ticket-package-card ${isSpecial ? 'is-priority' : ''}">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                      <span class="badge ${isSpecial ? 'badge-amber' : 'badge-red'}">${escapeHtml(pkg.badge)}</span>
                      <span class="badge ${pkg.isMonthly ? 'badge-blue' : 'badge-dark'}">
                        ${pkg.isMonthly ? 'Hỗ trợ quét khuôn mặt' : 'Chỉ quét mã QR'}
                      </span>
                    </div>

                    <div>
                      <div class="fw-bold" style="font-size: 14px;">${escapeHtml(pkg.title)}</div>
                      <div class="text-xs text-muted" style="margin-top: 3px;">${escapeHtml(pkg.subtitle)}</div>
                      <div class="text-xs" style="margin-top: 4px; color: #374151;">Thời hạn: <strong>${escapeHtml(pkg.durationLabel)}</strong></div>
                    </div>

                    <div class="ticket-price-row">
                      <div>
                        ${
                          isSpecial && pkg.basePrice > price
                            ? `<span class="ticket-price-old">${formatCurrency(pkg.basePrice)}</span>`
                            : ''
                        }
                        <span class="ticket-price">${formatCurrency(price)}</span>
                      </div>
                      <button type="button" class="btn btn-sm ${needsApproval ? 'btn-outline' : 'btn-primary'}" data-buy-pkg="${pkg.id}">
                        <span>${needsApproval ? 'Xác thực & Mua' : 'Mua vé ngay'}</span>
                      </button>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        `
    }
  `;
}

export function bindTicketsEvents(root, app) {
  root.querySelectorAll('[data-tfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.ticketFilter = btn.dataset.tfilter;
      app.render();
    });
  });

  const openPriorityBtn = root.querySelector('#openPriorityModalBtn');
  if (openPriorityBtn) {
    openPriorityBtn.addEventListener('click', () => openPriorityModal(app));
  }

  root.querySelectorAll('[data-action="view-qr"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.qrSubTab = 'card';
      app.navigate('qr');
    });
  });

  root.querySelectorAll('[data-buy-pkg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pkg = TICKET_CATALOG.find((p) => p.id === btn.dataset.buyPkg);
      if (!pkg) return;
      if (pkg.category === 'dac_biet' && store.state.priority.status !== 'approved') {
        openPriorityModal(app, pkg.id);
        return;
      }
      openCheckoutModal(app, pkg);
    });
  });
}

export function openPriorityModal(app, pendingPackageId = null) {
  const { priority } = store.state;
  const html = `
    <div class="modal-header">
      <h3 class="modal-title">Xác thực sinh viên hoàn cảnh đặc biệt</h3>
      <button type="button" class="modal-close" data-close-modal>${icon('close')}</button>
    </div>

    <div class="alert-box alert-blue mb-8">
      ${icon('book')}
      <div class="text-xs">
        Hồ sơ được đối chiếu theo chính sách hỗ trợ sinh viên Phòng Công tác Sinh viên (CTSV) PTIT. Sau khi duyệt, giá vé ưu đãi sẽ được áp dụng ngay.
      </div>
    </div>

    <div class="field-group">
      <label class="field-label" for="priorityOptionSelect">Chọn diện đối tượng ưu tiên</label>
      <select class="field-select" id="priorityOptionSelect">
        ${PRIORITY_OPTIONS.map(
          (o) => `<option value="${o.id}" ${priority.optionId === o.id ? 'selected' : ''}>${escapeHtml(o.label)} (${escapeHtml(o.discountText)})</option>`
        ).join('')}
      </select>
    </div>

    <div class="field-group">
      <label class="field-label" for="priorityFileInput">Đính kèm giấy xác nhận / minh chứng (Ảnh hoặc PDF)</label>
      <input type="file" id="priorityFileInput" class="field-input" accept="image/*,.pdf" />
      <div class="text-xs text-muted mt-8" id="priorityFileStatus">
        Chưa chọn tệp từ máy. Bạn có thể chọn tệp thật hoặc dùng minh chứng mẫu bên dưới.
      </div>
    </div>

    <button type="button" class="btn btn-outline btn-block btn-sm mb-8" id="useSampleProofBtn">
      ${icon('check')}
      <span>Sử dụng giấy xác nhận mẫu Phòng CTSV PTIT</span>
    </button>

    <button type="button" class="btn btn-primary btn-block" id="submitPriorityBtn">
      ${icon('shield')}
      <span>Gửi hồ sơ xét duyệt ngay</span>
    </button>
  `;

  app.openModal(html, (sheet) => {
    let selectedDocName = '';
    const fileInput = sheet.querySelector('#priorityFileInput');
    const fileStatus = sheet.querySelector('#priorityFileStatus');
    const sampleBtn = sheet.querySelector('#useSampleProofBtn');

    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files[0]) {
        selectedDocName = fileInput.files[0].name;
        fileStatus.textContent = `Đã chọn tệp: ${selectedDocName}`;
      }
    });

    sampleBtn.addEventListener('click', () => {
      selectedDocName = `Giay_xac_nhan_uu_tien_${store.state.student.mssv}.pdf`;
      fileStatus.textContent = `Đã đính kèm minh chứng mẫu: ${selectedDocName}`;
      app.showToast('Đã đính kèm minh chứng mẫu PTIT', 'success');
    });

    sheet.querySelector('#submitPriorityBtn').addEventListener('click', () => {
      const optionId = sheet.querySelector('#priorityOptionSelect').value;
      if (!selectedDocName) {
        selectedDocName = `Ho_so_CTSV_${store.state.student.mssv}.pdf`;
      }
      store.approvePriority(optionId, selectedDocName);
      app.closeModal();
      app.showToast('Đã duyệt hồ sơ sinh viên hoàn cảnh đặc biệt', 'success');
      app.render();
      if (pendingPackageId) {
        const pkg = TICKET_CATALOG.find((p) => p.id === pendingPackageId);
        if (pkg) openCheckoutModal(app, pkg);
      }
    });
  });
}

export function openCheckoutModal(app, pkg, options = {}) {
  const { student, faceAuth } = store.state;
  const price = store.getTicketPrice(pkg);
  const payPayload = `PTITPAY|${student.mssv}|${pkg.id}|${price}`;

  const html = `
    <div class="modal-header">
      <h3 class="modal-title">Thanh toán vé gửi xe</h3>
      <button type="button" class="modal-close" data-close-modal>${icon('close')}</button>
    </div>

    <div class="card" style="background: #F8FAFC; margin-bottom: 12px;">
      <div class="fw-bold" style="font-size: 13.5px;">${escapeHtml(pkg.title)}</div>
      <div class="text-xs text-muted" style="margin-top: 3px;">
        Sinh viên: ${escapeHtml(student.fullName)} (${escapeHtml(student.mssv)}) | Biển số: ${escapeHtml(student.plate)}
      </div>
      <div class="divider"></div>
      <div style="display: flex; justify-content: space-between; font-size: 13px;">
        <span>Thời hạn sử dụng</span>
        <strong>${escapeHtml(pkg.durationLabel)}</strong>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 14px; margin-top: 6px;">
        <span>Tổng thanh toán</span>
        <strong style="color: #DE221A; font-size: 16px;">${formatCurrency(price)}</strong>
      </div>
    </div>

    ${
      pkg.isMonthly
        ? `
          <label style="display: flex; align-items: center; gap: 8px; font-size: 12px; margin-bottom: 12px; background: #EFF6FF; padding: 9px 10px; border-radius: 10px; border: 1px solid #BFDBFE;">
            <input type="checkbox" id="enableFaceCheck" ${faceAuth.registered || options.fromFace ? 'checked' : ''} />
            <span>Mở khóa quyền <strong>quét khuôn mặt tại cổng</strong> bằng vé tháng này</span>
          </label>
        `
        : ''
    }

    <div class="field-group">
      <label class="field-label" for="paymentMethodSelect">Phương thức thanh toán</label>
      <select class="field-select" id="paymentMethodSelect">
        <option value="Chuyển khoản VietQR">Chuyển khoản QR Ngân hàng (VietQR)</option>
        <option value="Ví sinh viên PTIT">Ví điện tử sinh viên PTIT</option>
        <option value="Thẻ ATM nội địa">Thẻ ngân hàng nội địa (Napas)</option>
      </select>
    </div>

    ${
      price > 0
        ? `
          <div id="vietQrBox" style="text-align: center; padding: 10px; border: 1px dashed #D1D8E5; border-radius: 14px; margin-bottom: 12px;">
            <div class="text-xs fw-bold" style="margin-bottom: 6px;">Quét mã VietQR bằng ứng dụng ngân hàng</div>
            <canvas id="checkoutQrCanvas" style="margin: 0 auto;"></canvas>
            <div class="text-xs text-muted mt-8">Nội dung: PTITXE ${escapeHtml(student.mssv)}</div>
          </div>
        `
        : `
          <div class="alert-box alert-green mb-8">
            ${icon('check')}
            <div class="text-xs">Vé thuộc diện miễn phí 100% cho sinh viên hoàn cảnh đặc biệt. Bấm xác nhận để kích hoạt ngay.</div>
          </div>
        `
    }

    <button type="button" class="btn btn-primary btn-block" id="confirmCheckoutBtn">
      ${icon('check')}
      <span>${price === 0 ? 'Kích hoạt vé ưu đãi (0 đ)' : `Xác nhận thanh toán ${formatCurrency(price)}`}</span>
    </button>
  `;

  app.openModal(html, (sheet) => {
    const qrCanvas = sheet.querySelector('#checkoutQrCanvas');
    if (qrCanvas) renderQrToCanvas(qrCanvas, payPayload, { sizePx: 146 });

    const paySelect = sheet.querySelector('#paymentMethodSelect');
    const qrBox = sheet.querySelector('#vietQrBox');
    if (paySelect && qrBox) {
      paySelect.addEventListener('change', () => {
        qrBox.style.display = paySelect.value === 'Chuyển khoản VietQR' ? 'block' : 'none';
      });
    }

    sheet.querySelector('#confirmCheckoutBtn').addEventListener('click', () => {
      const methodLabel = paySelect ? paySelect.value : 'Miễn giảm 100%';
      const faceCheck = sheet.querySelector('#enableFaceCheck');
      const enableFaceToo = faceCheck ? faceCheck.checked : false;
      store.purchaseTicket(pkg.id, methodLabel, enableFaceToo);
      app.closeModal();
      app.showToast(`Đã kích hoạt ${pkg.title}`, 'success');
      if (options.onComplete) options.onComplete();
      app.render();
    });
  });
}
