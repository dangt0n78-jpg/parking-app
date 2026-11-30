import { icon } from './icons.js';
import { store } from './store.js';
import { aiServer } from './ai-server.js';
import { renderHomeView, bindHomeEvents } from './views/home.js';
import {
  renderQrTicketView,
  bindQrTicketEvents,
  getQrCycleInfo,
  buildDynamicQrPayload,
  drawQrCanvasIfPresent
} from './views/qr-ticket.js';
import { renderTicketsView, bindTicketsEvents } from './views/tickets.js';
import { renderAiParkingView, bindAiParkingEvents, drawAiCameraIfPresent } from './views/ai-parking.js';
import { renderFaceGateView, bindFaceGateEvents } from './views/face-gate.js';
import { renderProfileView, bindProfileEvents } from './views/profile.js';
import { renderActivityView, bindActivityEvents } from './views/activity.js';
import { escapeHtml, getInitials } from './utils.js';

class PtitParkingApp {
  constructor() {
    this.activeTab = 'home';
    this.qrSubTab = 'card';
    this.qrBright = false;
    this.qrManualNonce = 0;
    this.lastQrSlot = getQrCycleInfo().slot;
    this.ticketFilter = 'all';
    this.selectedZoneId = 'A1';
    this.homeActivityScope = 'all';
    this.activityFilter = 'all';
    this.faceCaptureStep = store.state.faceAuth.registered ? 3 : 0;
    this.qrCameraActive = false;
    this.faceCameraActive = false;
    this.activeStream = null;
    this.qrTimer = null;
    this.activityTimer = null;

    this.mainEl = document.getElementById('appMain');
    this.modalBackdrop = document.getElementById('modalBackdrop');
    this.modalSheet = document.getElementById('modalSheet');
    this.toastContainer = document.getElementById('toastContainer');
  }

  init() {
    this.hydrateNavIcons();
    this.bindChrome();
    this.render();
    this.startTimers();

    store.subscribe(() => {
      this.updateTopbar();
      if (this.activeTab === 'home' || this.activeTab === 'activity') this.render();
    });

    aiServer.subscribe(() => {
      if (this.activeTab === 'parking') {
        this.render();
      } else if (this.activeTab === 'home') {
        this.render();
      }
    });
    aiServer.start();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => null);
    }
  }

  hydrateNavIcons() {
    document.querySelectorAll('[data-icon]').forEach((el) => {
      el.innerHTML = icon(el.dataset.icon);
    });
  }

  bindChrome() {
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.navigate(btn.dataset.tab);
      });
    });

    const profileBtn = document.getElementById('openProfileBtn');
    if (profileBtn) {
      profileBtn.addEventListener('click', () => this.navigate('profile'));
    }

    const toggleFrameBtn = document.getElementById('toggleFrameBtn');
    const stage = document.getElementById('desktopStage');
    if (toggleFrameBtn && stage) {
      toggleFrameBtn.addEventListener('click', () => {
        const expanded = stage.classList.toggle('is-expanded');
        toggleFrameBtn.textContent = expanded ? 'Thu gọn khung điện thoại' : 'Mở rộng khung hình';
        if (this.activeTab === 'parking') drawAiCameraIfPresent(this);
      });
    }

    if (this.modalBackdrop) {
      this.modalBackdrop.addEventListener('click', (e) => {
        if (e.target === this.modalBackdrop) this.closeModal();
      });
    }
  }

  updateTopbar() {
    const { student } = store.state;
    const avatarEl = document.getElementById('topbarAvatar');
    const mssvEl = document.getElementById('topbarMssv');
    if (avatarEl) avatarEl.textContent = getInitials(student.fullName);
    if (mssvEl) mssvEl.textContent = student.mssv;
  }

  navigate(tab) {
    if (tab !== this.activeTab) {
      this.stopAllCameras();
    }
    this.activeTab = tab;
    this.render();
    if (this.mainEl) this.mainEl.scrollTop = 0;
  }

  render() {
    this.updateTopbar();

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === this.activeTab);
    });

    if (!this.mainEl) return;
    const prevScrollTop = this.mainEl.scrollTop;

    if (this.activeTab === 'home') {
      this.mainEl.innerHTML = renderHomeView(this);
      bindHomeEvents(this.mainEl, this);
    } else if (this.activeTab === 'qr') {
      this.mainEl.innerHTML = renderQrTicketView(this);
      bindQrTicketEvents(this.mainEl, this);
      this.attachActiveVideo();
    } else if (this.activeTab === 'tickets') {
      this.mainEl.innerHTML = renderTicketsView(this);
      bindTicketsEvents(this.mainEl, this);
    } else if (this.activeTab === 'parking') {
      this.mainEl.innerHTML = renderAiParkingView(this);
      bindAiParkingEvents(this.mainEl, this);
    } else if (this.activeTab === 'face') {
      this.mainEl.innerHTML = renderFaceGateView(this);
      bindFaceGateEvents(this.mainEl, this);
      this.attachActiveVideo();
    } else if (this.activeTab === 'activity') {
      this.mainEl.innerHTML = renderActivityView(this);
      bindActivityEvents(this.mainEl, this);
    } else if (this.activeTab === 'profile') {
      this.mainEl.innerHTML = renderProfileView();
      bindProfileEvents(this.mainEl, this);
    }

    this.mainEl.scrollTop = prevScrollTop;
  }

  startTimers() {
    if (!this.qrTimer) {
      this.qrTimer = window.setInterval(() => {
        if (this.activeTab !== 'qr' || this.qrSubTab !== 'card') return;
        const activeTicket = store.getActiveTicket();
        if (!activeTicket) return;

        const { slot, remaining } = getQrCycleInfo();
        const valEl = document.getElementById('qrCountdownVal');
        const barEl = document.getElementById('qrCountdownBar');
        if (valEl) valEl.textContent = `${remaining} giây`;
        if (barEl) barEl.style.width = `${Math.round((remaining / 30) * 100)}%`;

        if (slot !== this.lastQrSlot) {
          this.lastQrSlot = slot;
          const canvas = document.getElementById('dynamicQrCanvas');
          if (canvas) {
            const payload = buildDynamicQrPayload(activeTicket, store.state.student, slot, this.qrManualNonce);
            canvas.setAttribute('data-payload', payload);
            drawQrCanvasIfPresent();
          }
        }
      }, 1000);
    }

    if (!this.activityTimer) {
      this.activityTimer = window.setInterval(() => {
        if (!store.state.activityAutoSim) return;
        store.simulateActivityEvent('auto');
      }, 6500);
    }
  }

  async toggleQrCamera() {
    if (this.qrCameraActive) {
      this.stopAllCameras();
      this.render();
      return;
    }
    const stream = await this.requestCameraStream('environment');
    if (stream) {
      this.activeStream = stream;
      this.qrCameraActive = true;
      this.render();
    }
  }

  async toggleFaceCamera() {
    if (this.faceCameraActive) {
      this.stopAllCameras();
      this.render();
      return;
    }
    const stream = await this.requestCameraStream('user');
    if (stream) {
      this.activeStream = stream;
      this.faceCameraActive = true;
      this.render();
    }
  }

  async requestCameraStream(facingMode) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.showToast('Thiết bị không hỗ trợ truy cập camera. Hãy dùng nút mô phỏng.', 'warning');
      return null;
    }
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false
      });
    } catch {
      this.showToast('Không thể mở camera thật (chưa cấp quyền hoặc thiếu webcam). Dùng chế độ mô phỏng.', 'warning');
      return null;
    }
  }

  attachActiveVideo() {
    if (!this.activeStream) return;
    if (this.activeTab === 'qr' && this.qrCameraActive) {
      const video = document.getElementById('qrScannerVideo');
      if (video) video.srcObject = this.activeStream;
    }
    if (this.activeTab === 'face' && this.faceCameraActive) {
      const video = document.getElementById('faceCamVideo');
      if (video) video.srcObject = this.activeStream;
    }
  }

  stopAllCameras() {
    if (this.activeStream) {
      this.activeStream.getTracks().forEach((t) => t.stop());
      this.activeStream = null;
    }
    this.qrCameraActive = false;
    this.faceCameraActive = false;
  }

  openModal(html, onBind) {
    if (!this.modalBackdrop || !this.modalSheet) return;
    this.modalSheet.innerHTML = html;
    this.modalBackdrop.classList.remove('is-hidden');
    this.modalSheet.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeModal());
    });
    if (onBind) onBind(this.modalSheet);
  }

  closeModal() {
    if (!this.modalBackdrop) return;
    this.modalBackdrop.classList.add('is-hidden');
  }

  showGateResultModal({ methodLabel, ticketTitle, action, zoneId, slotCode }) {
    const { student } = store.state;
    const isEntry = action === 'in';
    const html = `
      <div class="modal-header">
        <h3 class="modal-title">${isEntry ? 'Xác nhận vào bãi xe thành công' : 'Xác nhận ra khỏi bãi xe'}</h3>
        <button type="button" class="modal-close" data-close-modal>${icon('close')}</button>
      </div>
      <div style="text-align: center; padding: 6px 4px 12px;">
        <div style="width: 60px; height: 60px; border-radius: 50%; background: #DCFCE7; color: #15803D; display: flex; align-items: center; justify-content: center; margin: 0 auto 10px;">
          ${icon('check')}
        </div>
        <div class="fw-bold" style="font-size: 16px; color: #14532D;">BARRIER CỔNG KHU ${escapeHtml(zoneId)} ĐÃ MỞ</div>
        <div class="text-sm text-muted" style="margin-top: 4px;">${escapeHtml(methodLabel)}</div>
      </div>
      <div class="card" style="background: #F8FAFC; margin-bottom: 12px;">
        <div class="list-row">
          <span class="text-xs text-muted">Sinh viên</span>
          <strong class="text-sm">${escapeHtml(student.fullName)} (${escapeHtml(student.mssv)})</strong>
        </div>
        <div class="list-row">
          <span class="text-xs text-muted">Biển số xe</span>
          <strong class="text-sm">${escapeHtml(student.plate)}</strong>
        </div>
        <div class="list-row">
          <span class="text-xs text-muted">Loại vé</span>
          <strong class="text-sm">${escapeHtml(ticketTitle)}</strong>
        </div>
        <div class="list-row">
          <span class="text-xs text-muted">${isEntry ? 'Camera AI gợi ý vị trí' : 'Vị trí vừa giải phóng'}</span>
          <strong class="text-sm" style="color: #DE221A;">Ô ${escapeHtml(slotCode)}</strong>
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-block" data-close-modal>
        <span>Hoàn tất</span>
      </button>
    `;
    this.openModal(html);
  }

  showToast(message, variant = 'default') {
    if (!this.toastContainer) return;
    this.toastContainer.innerHTML = '';
    const toast = document.createElement('div');
    const cls = variant === 'success' ? 'toast-success' : variant === 'warning' ? 'toast-warning' : variant === 'error' ? 'toast-error' : '';
    const ic = variant === 'success' ? 'check' : 'alert';
    toast.className = `toast ${cls}`;
    toast.innerHTML = `${icon(ic)}<span>${escapeHtml(message)}</span>`;
    this.toastContainer.appendChild(toast);
    window.setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 2400);
  }
}

const app = new PtitParkingApp();
window.ptitParkingApp = app;
app.init();
