// PloiJai (ปล่อยใจ) — Home Page Controller
(() => {
  const { renderNavbar, renderFooter, pageUrl, imgUrl, sound, openVoidModal, escapeHtml } = window.PloiJai;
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

  // Companion Cats interactive stage
  const catsImg = document.getElementById('cats-img');
  const lampBtn = document.getElementById('lamp-btn');
  const moonBtn = document.getElementById('moon-btn');
  const rainBtn = document.getElementById('rain-btn');
  const rainOverlay = document.getElementById('rain-overlay');
  const moonQuoteEl = document.getElementById('moon-quote');

  let lampOn = false;
  lampBtn?.addEventListener('click', () => {
    lampOn = !lampOn;
    if (catsImg) catsImg.src = imgUrl(lampOn ? 'lofi-cats-lit.webp' : 'lofi-cats-dark.webp');
    lampBtn.classList.toggle('active-lofi', lampOn);
    lampBtn.setAttribute('aria-pressed', String(lampOn));
    sound.playLampClick(lampOn);
  });

  const quotes = [
    'วันนี้คุณเก่งมากแล้วนะ ที่ผ่านมาได้จนถึงตรงนี้',
    'ไม่เป็นไรเลยถ้าวันนี้จะรู้สึกเหนื่อย พักหายใจสักครู่ก่อนนะ',
    'ท้องฟ้ายามค่ำคืนไม่เคยเร่งให้ใครต้องเข้มแข็งตลอดเวลา',
    'บางความรู้สึกแค่ได้เล่าออกมาให้ใครสักคนฟัง ก็เบาลงไปครึ่งหนึ่งแล้ว',
    'คุณไม่จำเป็นต้องแบกทุกอย่างไว้คนเดียวคืนนี้นะ',
  ];
  let quoteIdx = 0;
  let quoteTimer = null;

  moonBtn?.addEventListener('click', () => {
    sound.playCelestialChime();
    if (!moonQuoteEl) return;
    moonQuoteEl.textContent = `“${quotes[quoteIdx++ % quotes.length]}”`;
    moonQuoteEl.classList.remove('hidden');
    if (quoteTimer) clearTimeout(quoteTimer);
    quoteTimer = setTimeout(() => moonQuoteEl.classList.add('hidden'), 5500);
  });

  const syncRainStage = (on) => {
    if (rainOverlay) rainOverlay.classList.toggle('hidden', !on);
    if (rainBtn) {
      rainBtn.classList.toggle('active-rain', on);
      rainBtn.setAttribute('aria-pressed', String(on));
    }
  };

  rainBtn?.addEventListener('click', () => {
    const next = !sound.rainEnabled;
    sound.setRain(next);
    // Sync navbar mixer buttons too
    document.querySelectorAll('[data-sound="rain"]').forEach((b) => {
      b.classList.toggle('active-rain', next);
      b.setAttribute('aria-pressed', String(next));
    });
    syncRainStage(next);
  });

  window.addEventListener('ploijai:sound', (e) => {
    syncRainStage(Boolean(e.detail?.rain));
  });
})();
