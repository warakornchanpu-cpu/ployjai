// PloiJai (ปล่อยใจ) — Pre-Chat Queue & Matchmaking Controller
(() => {
  const { renderNavbar, renderFooter, pageUrl, sound, escapeHtml } = window.PloiJai;
  const {
    apiFetch,
    getRole,
    setRole,
    getMood,
    getSavedRoomId,
    setSavedRoomId,
    setNotice,
    createPoller,
  } = window.PloiJaiClient;

  renderNavbar('home');
  renderFooter();

  let role = getRole();
  const mood = getMood();
  let waiting = false;
  let notifySound = true;
  let waitSeconds = 0;
  let waitTimer = null;

  const roleBtns = document.querySelectorAll('[data-role]');
  const listenerGuide = document.getElementById('listener-guide');
  const moodTag = document.getElementById('prechat-mood-tag');
  const statusOrb = document.getElementById('status-orb');
  const statusTitle = document.getElementById('status-title');
  const statusDesc = document.getElementById('status-desc');
  const queueStats = document.getElementById('queue-stats');
  const joinBtn = document.getElementById('join-btn');
  const cancelBtn = document.getElementById('cancel-btn');
  const soundToggle = document.getElementById('notify-sound-toggle');
  const alertBox = document.getElementById('prechat-alert');

  const showAlert = (msg) => {
    if (!alertBox) return;
    if (!msg) { alertBox.classList.add('hidden'); alertBox.textContent = ''; return; }
    alertBox.textContent = msg;
    alertBox.classList.remove('hidden');
  };

  const syncUi = () => {
    roleBtns.forEach((btn) => {
      const active = btn.dataset.role === role;
      btn.classList.toggle('active', active);
      btn.disabled = waiting;
      btn.setAttribute('aria-pressed', String(active));
    });
    if (listenerGuide) listenerGuide.classList.toggle('hidden', role !== 'listener');
    if (moodTag) {
      if (role === 'venter' && mood) {
        moodTag.textContent = `ความรู้สึกที่เลือก: #${mood}`;
        moodTag.classList.remove('hidden');
      } else {
        moodTag.classList.add('hidden');
      }
    }
    if (statusOrb) statusOrb.classList.toggle('waiting', waiting);
    if (joinBtn) joinBtn.classList.toggle('hidden', waiting);
    if (cancelBtn) cancelBtn.classList.toggle('hidden', !waiting);

    if (waiting) {
      const m = Math.floor(waitSeconds / 60);
      const s = String(waitSeconds % 60).padStart(2, '0');
      if (statusTitle) statusTitle.textContent = role === 'venter' ? 'กำลังหาเพื่อนรับฟังให้คุณ...' : 'กำลังรอคนที่อยากระบาย...';
      if (statusDesc) statusDesc.textContent = `รอในคิวมาแล้ว ${m}:${s} — เปิดหน้านี้ค้างไว้ได้เลย ระบบจะพาเข้าห้องอัตโนมัติ`;
    } else {
      if (statusTitle) statusTitle.textContent = role === 'venter' ? 'พร้อมเริ่มต้นระบายความในใจ' : 'พร้อมเป็นพื้นที่ปลอดภัยในการรับฟัง';
      if (statusDesc) statusDesc.textContent = 'กดปุ่มด้านล่างเพื่อเข้าคิวจับคู่ 1 ต่อ 1 แบบไม่ระบุตัวตน';
    }
  };

  roleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (waiting) return;
      role = btn.dataset.role === 'listener' ? 'listener' : 'venter';
      setRole(role);
      syncUi();
    });
  });

  soundToggle?.addEventListener('change', () => {
    notifySound = Boolean(soundToggle.checked);
  });

  const startWaitClock = () => {
    waitSeconds = 0;
    if (waitTimer) clearInterval(waitTimer);
    waitTimer = setInterval(() => {
      waitSeconds += 1;
      if (waiting) syncUi();
    }, 1000);
  };

  const stopWaitClock = () => {
    if (waitTimer) { clearInterval(waitTimer); waitTimer = null; }
  };

  const goToChat = (roomId) => {
    setSavedRoomId(roomId);
    stopWaitClock();
    poller.stop();
    if (notifySound) sound.playNotification('match');
    setTimeout(() => { window.location.href = pageUrl('/chat'); }, 180);
  };

  const poller = createPoller({
    getUrl: () => {
      const saved = getSavedRoomId();
      return saved ? `/api/poll?roomId=${encodeURIComponent(saved)}` : '/api/poll';
    },
    isFast: () => waiting,
    onData: (data) => {
      showAlert(null);
      if (data.queueCounts && queueStats) {
        const parts = [];
        if (data.queueCounts.activeRooms > 0) parts.push(`กำลังคุยอยู่ ${data.queueCounts.activeRooms} คู่`);
        if (data.queueCounts.venters > 0) parts.push(`รอระบาย ${data.queueCounts.venters}`);
        if (data.queueCounts.listeners > 0) parts.push(`รอรับฟัง ${data.queueCounts.listeners}`);
        queueStats.innerHTML = parts.length
          ? `<span class="pulse-dot"></span><span>${escapeHtml(parts.join(' · '))}</span>`
          : `<span class="pulse-dot"></span><span>ระบบพร้อมจับคู่แบบเรียลไทม์</span>`;
      }

      if (data.status === 'banned') {
        waiting = false;
        stopWaitClock();
        setNotice({ message: data.reason || 'บัญชีหรืออุปกรณ์นี้ถูกระงับการใช้งานชั่วคราว' });
        showAlert(data.reason || 'บัญชีหรืออุปกรณ์นี้ถูกระงับการใช้งาน');
        syncUi();
        return;
      }

      if (data.status === 'matched' && data.roomId) {
        goToChat(data.roomId);
        return;
      }

      if (data.status === 'waiting') {
        if (!waiting) {
          waiting = true;
          startWaitClock();
        }
        syncUi();
      } else if (waiting && data.status === 'idle') {
        waiting = false;
        stopWaitClock();
        syncUi();
      }
    },
    onError: (msg) => showAlert(msg),
  });

  joinBtn?.addEventListener('click', async () => {
    showAlert(null);
    sound.ensureContext();
    joinBtn.disabled = true;
    try {
      const res = await apiFetch('/api/queue/join', {
        method: 'POST',
        body: { role, mood: role === 'venter' ? mood : null },
      });
      if (!res.ok) {
        showAlert(res.data?.reason || res.data?.hint || 'ไม่สามารถเข้าคิวได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }
      if (res.data.status === 'matched' && res.data.roomId) {
        goToChat(res.data.roomId);
        return;
      }
      waiting = true;
      startWaitClock();
      syncUi();
      poller.trigger();
    } finally {
      joinBtn.disabled = false;
    }
  });

  cancelBtn?.addEventListener('click', async () => {
    cancelBtn.disabled = true;
    try {
      await apiFetch('/api/queue/cancel', { method: 'POST', body: {} });
      waiting = false;
      stopWaitClock();
      syncUi();
    } finally {
      cancelBtn.disabled = false;
    }
  });

  window.addEventListener('pagehide', () => {
    if (waiting) {
      apiFetch('/api/queue/cancel', { method: 'POST', body: {}, keepalive: true }).catch(() => {});
    }
  });

  syncUi();
})();
