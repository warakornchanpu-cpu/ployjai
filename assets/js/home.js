// PloiJai (ปล่อยใจ) — Home Page Controller
(() => {
  const { renderNavbar, renderFooter, pageUrl, openVoidModal, escapeHtml } = window.PloiJai;
  const { getRole, setRole, getMood, setMood, popNotice, createPoller } = window.PloiJaiClient;

  renderNavbar('home');
  renderFooter();

  // Time-of-day greeting
  const greetingEl = document.getElementById('hero-greeting');
  if (greetingEl) {
    const h = new Date().getHours();
    greetingEl.textContent =
      h >= 5 && h < 12 ? 'สวัสดีตอนเช้า — เริ่มต้นวันใหม่แบบเบาใจนะ' :
      h >= 12 && h < 17 ? 'สวัสดีตอนบ่าย — พักวางเรื่องหนักใจไว้ตรงนี้ก่อนได้นะ' :
      h >= 17 && h < 21 ? 'เย็นแล้วนะ — วันนี้เหนื่อยมาพอแล้ว ให้เราอยู่เป็นเพื่อน' :
      'ค่ำคืนนี้มีคนพร้อมฟังคุณเสมอ';
  }

  // Moderation notice banner (if redirected from chat/prechat)
  const notice = popNotice();
  const noticeEl = document.getElementById('moderation-notice');
  if (notice && noticeEl) {
    noticeEl.innerHTML = `<span>${escapeHtml(notice.message || 'ระบบได้จบการสนทนาเพื่อความปลอดภัย')}</span>`;
    noticeEl.classList.remove('hidden');
  }

  // Role & Mood state
  let role = getRole();
  let mood = getMood();

  const roleBtns = document.querySelectorAll('[data-role]');
  const moodRow = document.getElementById('mood-row');
  const moodBtns = document.querySelectorAll('[data-mood]');

  const syncRoleUi = () => {
    roleBtns.forEach((btn) => {
      const active = btn.dataset.role === role;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (moodRow) moodRow.classList.toggle('hidden', role !== 'venter');
    moodBtns.forEach((btn) => {
      const active = btn.dataset.mood === mood;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  };

  roleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      role = btn.dataset.role === 'listener' ? 'listener' : 'venter';
      setRole(role);
      syncRoleUi();
    });
  });

  moodBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mood = mood === btn.dataset.mood ? null : btn.dataset.mood;
      setMood(mood);
      syncRoleUi();
    });
  });

  syncRoleUi();

  document.getElementById('start-chat-btn')?.addEventListener('click', () => {
    window.location.href = pageUrl('/prechat');
  });

  document.getElementById('open-void-btn')?.addEventListener('click', () => {
    openVoidModal();
  });

  // Live queue / active rooms poller (hides 0 counts)
  const liveBadge = document.getElementById('live-status-text');
  createPoller({
    getUrl: () => '/api/queue/counts',
    isFast: () => false,
    onData: (data) => {
      if (!liveBadge) return;
      const c = data.counts || data;
      const parts = [];
      if (data.activeRooms > 0) parts.push(`กำลังคุยอยู่ ${data.activeRooms} คู่`);
      if (c.venters > 0) parts.push(`รอระบาย ${c.venters}`);
      if (c.listeners > 0) parts.push(`รอรับฟัง ${c.listeners}`);
      liveBadge.textContent = parts.length ? parts.join(' · ') : 'พร้อมรับฟังคุณตลอด 24 ชม.';
    },
    onError: () => {
      if (liveBadge) liveBadge.textContent = 'พร้อมรับฟังคุณตลอด 24 ชม.';
    },
  });

  // Frameless Cozy Corner Auto-Slideshow (Beanbag <-> Cloud Loveseat every 5.5s)
  const slides = document.querySelectorAll('.cozy-slide');
  const dots = document.querySelectorAll('.cozy-dot');
  if (slides.length > 1) {
    let idx = 0;
    const show = (next) => {
      idx = next % slides.length;
      slides.forEach((el, i) => el.classList.toggle('active', i === idx));
      dots.forEach((el, i) => el.classList.toggle('active', i === idx));
    };
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      setInterval(() => {
        if (!document.hidden) show(idx + 1);
      }, 5500);
    }
  }
})();
