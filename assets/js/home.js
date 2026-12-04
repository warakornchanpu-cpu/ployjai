// PloiJai (ปล่อยใจ) — Home Page Controller
(() => {
  const { renderNavbar, renderFooter, pageUrl, sound, openVoidModal, escapeHtml } = window.PloiJai;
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

  // Cozy Tea & Lamp Interactive Corner (2 Scenes + Lamp + 4-4-6 Breathing + Comfort Note Jar)
  const cozyStage = document.getElementById('cozy-stage');
  const cozyImg = document.getElementById('cozy-img');
  const stageCaption = document.getElementById('stage-caption');
  const sceneSwitchBtn = document.getElementById('scene-switch-btn');
  const lampAmbient = document.getElementById('lamp-ambient');
  const lampBtn = document.getElementById('lamp-btn');
  const breatheBtn = document.getElementById('breathe-btn');
  const jarBtn = document.getElementById('jar-btn');
  const noteCard = document.getElementById('note-card');
  const breatheOverlay = document.getElementById('breathe-overlay');
  const breatheRing = document.getElementById('breathe-ring');
  const breatheCount = document.getElementById('breathe-count');
  const breathePhase = document.getElementById('breathe-phase');

  const SCENES = [
    {
      file: 'cozy-beanbag.jpg',
      caption: 'มุมบีนแบ็ก & ชาอุ่น (1/2)',
      alt: 'มุมพักใจบีนแบ็ก โต๊ะชาญี่ปุ่น โคมไฟพระจันทร์ และขวดโหลโน้ตกำลังใจ',
      lampX: '68%',
      lampY: '58%',
    },
    {
      file: 'cozy-cloud.jpg',
      caption: 'มุมโซฟาก้อนเมฆ & โคมไฟเห็ด (2/2)',
      alt: 'มุมพักใจโซฟาก้อนเมฆ โคมไฟเห็ดพาสเทล แก้วโกโก้ และขวดโหลโน้ตกำลังใจ',
      lampX: '79%',
      lampY: '43%',
    },
  ];
  const SCENE_KEY = 'ploijai_cozy_scene';
  let sceneIdx = Number(localStorage.getItem(SCENE_KEY) || 0) % SCENES.length;
  if (Number.isNaN(sceneIdx) || sceneIdx < 0) sceneIdx = 0;

  const applyScene = () => {
    const sc = SCENES[sceneIdx];
    if (cozyImg) {
      cozyImg.src = window.PloiJai.imgUrl(sc.file);
      cozyImg.alt = sc.alt;
    }
    if (stageCaption) stageCaption.textContent = sc.caption;
    if (lampAmbient) {
      lampAmbient.style.setProperty('--lamp-x', sc.lampX);
      lampAmbient.style.setProperty('--lamp-y', sc.lampY);
    }
  };
  applyScene();

  sceneSwitchBtn?.addEventListener('click', () => {
    sceneIdx = (sceneIdx + 1) % SCENES.length;
    try { localStorage.setItem(SCENE_KEY, String(sceneIdx)); } catch {}
    applyScene();
    sound.playLampClick(true);
  });

  // 1. Warm Table Lamp (pure CSS lighting, zero image-swap flicker)
  let lampOn = true;
  lampBtn?.addEventListener('click', () => {
    lampOn = !lampOn;
    cozyStage?.classList.toggle('lamp-off', !lampOn);
    lampBtn.classList.toggle('active-lofi', lampOn);
    lampBtn.setAttribute('aria-pressed', String(lampOn));
    sound.playLampClick(lampOn);
  });

  // 2. Comfort Note Jar (non-repeating warm Thai notes)
  const notes = [
    'วันนี้คุณเก่งมากแล้วนะ ที่ผ่านมาได้จนถึงตรงนี้',
    'ไม่เป็นไรเลยถ้าวันนี้จะรู้สึกเหนื่อย พักวางทุกอย่างลงก่อนนะ',
    'คุณไม่จำเป็นต้องเข้มแข็งตลอดเวลา อ่อนแอบ้างก็ได้',
    'บางความรู้สึกแค่ได้เล่าออกมาให้ใครสักคนฟัง ก็เบาลงไปครึ่งหนึ่งแล้ว',
    'ค่อยๆ ไปทีละก้าวก็พอนะ ไม่ต้องรีบเก่งกว่าเมื่อวานทุกวันก็ได้',
    'คืนนี้ดื่มน้ำอุ่นๆ หายใจลึกๆ แล้วอนุญาตให้ตัวเองได้พักนะ',
  ];
  let noteIdx = 0;
  let noteTimer = null;

  const hideNote = () => {
    if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; }
    noteCard?.classList.add('hidden');
  };

  noteCard?.addEventListener('click', hideNote);

  jarBtn?.addEventListener('click', () => {
    stopBreathing();
    sound.playCelestialChime();
    if (!noteCard) return;
    noteCard.textContent = `“${notes[noteIdx++ % notes.length]}”`;
    noteCard.classList.remove('hidden');
    if (noteTimer) clearTimeout(noteTimer);
    noteTimer = setTimeout(hideNote, 6000);
  });

  // 3. Calm 4-4-6 Breathing Exercise
  const PHASES = [
    { cls: 'inhale', label: 'หายใจเข้าช้าๆ', secs: 4 },
    { cls: 'hold', label: 'กลั้นไว้เบาๆ', secs: 4 },
    { cls: 'exhale', label: 'ผ่อนลมหายใจออกช้าๆ', secs: 6 },
  ];
  let breathing = false;
  let breatheTimer = null;
  let phaseIdx = 0;
  let remaining = 4;

  const renderBreath = () => {
    const p = PHASES[phaseIdx];
    if (breatheRing) breatheRing.className = `breathe-ring ${p.cls}`;
    if (breathePhase) breathePhase.textContent = p.label;
    if (breatheCount) breatheCount.textContent = String(remaining);
  };

  const stopBreathing = () => {
    breathing = false;
    if (breatheTimer) { clearInterval(breatheTimer); breatheTimer = null; }
    breatheOverlay?.classList.add('hidden');
    if (breatheBtn) {
      breatheBtn.classList.remove('active-rain');
      breatheBtn.setAttribute('aria-pressed', 'false');
    }
  };

  const startBreathing = () => {
    hideNote();
    breathing = true;
    phaseIdx = 0;
    remaining = PHASES[0].secs;
    breatheOverlay?.classList.remove('hidden');
    if (breatheBtn) {
      breatheBtn.classList.add('active-rain');
      breatheBtn.setAttribute('aria-pressed', 'true');
    }
    sound.playTone([396, 528], 0.5, 'sine', 0.045);
    renderBreath();
    breatheTimer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        phaseIdx = (phaseIdx + 1) % PHASES.length;
        remaining = PHASES[phaseIdx].secs;
        if (phaseIdx === 0) sound.playTone([396, 528], 0.5, 'sine', 0.04);
      }
      renderBreath();
    }, 1000);
  };

  breatheBtn?.addEventListener('click', () => {
    if (breathing) stopBreathing();
    else startBreathing();
  });

  breatheOverlay?.addEventListener('click', stopBreathing);

  window.addEventListener('pagehide', stopBreathing);
})();
