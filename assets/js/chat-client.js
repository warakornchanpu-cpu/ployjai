// PloiJai (ปล่อยใจ) — Pure Vanilla JS API & Polling Client for PHP 8 + PDO MySQL
(() => {
  const BASE = window.PloiJai ? window.PloiJai.BASE : (window.location.pathname.startsWith('/ploijai') ? '/ploijai' : '');

  const TAB_ID_KEY = 'ploijai_tab_client_id';
  const DEVICE_ID_KEY = 'ploijai_device_id';
  const ROOM_KEY = 'ploijai_active_room_id';
  const ROLE_KEY = 'ploijai_selected_role';
  const MOOD_KEY = 'ploijai_selected_mood';
  const NOTICE_KEY = 'ploijai_moderation_notice';

  const makeId = (prefix) =>
    window.crypto?.randomUUID
      ? `${prefix}_${window.crypto.randomUUID()}`
      : `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  const getClientId = () => {
    try {
      let id = sessionStorage.getItem(TAB_ID_KEY);
      if (!id) { id = makeId('tab'); sessionStorage.setItem(TAB_ID_KEY, id); }
      return id;
    } catch { return makeId('tab'); }
  };

  const getDeviceId = () => {
    try {
      let id = localStorage.getItem(DEVICE_ID_KEY);
      if (!id) { id = makeId('anon'); localStorage.setItem(DEVICE_ID_KEY, id); }
      return id;
    } catch { return getClientId(); }
  };

  const clientId = getClientId();
  const deviceId = getDeviceId();

  const apiFetch = async (endpoint, { method = 'GET', body, keepalive = false } = {}) => {
    const headers = { 'X-Client-Id': clientId, 'X-Device-Id': deviceId };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${BASE}${endpoint}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      keepalive,
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'INVALID_RESPONSE' }));
    return { status: res.status, ok: res.ok && data.ok !== false, data };
  };

  const getSavedRoomId = () => { try { return sessionStorage.getItem(ROOM_KEY) || null; } catch { return null; } };
  const setSavedRoomId = (id) => { try { if (id) sessionStorage.setItem(ROOM_KEY, id); else sessionStorage.removeItem(ROOM_KEY); } catch {} };

  const getRole = () => { try { return sessionStorage.getItem(ROLE_KEY) === 'listener' ? 'listener' : 'venter'; } catch { return 'venter'; } };
  const setRole = (r) => { try { sessionStorage.setItem(ROLE_KEY, r === 'listener' ? 'listener' : 'venter'); } catch {} };

  const getMood = () => { try { return sessionStorage.getItem(MOOD_KEY) || null; } catch { return null; } };
  const setMood = (m) => { try { if (m) sessionStorage.setItem(MOOD_KEY, m); else sessionStorage.removeItem(MOOD_KEY); } catch {} };

  const popNotice = () => {
    try {
      const raw = sessionStorage.getItem(NOTICE_KEY);
      if (!raw) return null;
      sessionStorage.removeItem(NOTICE_KEY);
      return JSON.parse(raw);
    } catch { return null; }
  };
  const setNotice = (obj) => {
    try {
      if (obj) sessionStorage.setItem(NOTICE_KEY, JSON.stringify(obj));
      else sessionStorage.removeItem(NOTICE_KEY);
    } catch {}
  };

  const getVoiceUrl = (roomId, voiceId) =>
    `${BASE}/api/chat/voice?roomId=${encodeURIComponent(roomId)}&id=${encodeURIComponent(voiceId)}&clientId=${encodeURIComponent(clientId)}`;

  const sendVoiceNote = async (roomId, blob, durationSec = 1) => {
    if (!blob || !roomId) return { ok: false, error: 'INVALID_STATE' };
    if (blob.size > 358400) return { ok: false, error: 'AUDIO_TOO_LARGE' };
    const ext = blob.type?.includes('mp4') ? 'm4a' : blob.type?.includes('ogg') ? 'ogg' : 'webm';
    const form = new FormData();
    form.append('roomId', roomId);
    form.append('durationSec', String(Math.max(1, Math.min(30, Math.round(durationSec)))));
    form.append('audio', blob, `voice.${ext}`);
    try {
      const res = await fetch(`${BASE}/api/chat/voice`, {
        method: 'POST',
        headers: { 'X-Client-Id': clientId, 'X-Device-Id': deviceId },
        body: form,
      });
      const data = await res.json().catch(() => ({ ok: false, error: 'INVALID_RESPONSE' }));
      return { status: res.status, ok: res.ok && data.ok !== false, data };
    } catch {
      return { status: 0, ok: false, data: { error: 'OFFLINE' } };
    }
  };

  // Managed polling loop with inFlight lock, jitter, and visibility pause when idle
  const createPoller = ({ getUrl, isFast, onData, onError }) => {
    let stopped = false;
    let inFlight = false;
    let rerun = false;
    let timer = null;

    const tick = async () => {
      if (stopped) return;
      if (inFlight) { rerun = true; return; }
      if (timer) { clearTimeout(timer); timer = null; }
      inFlight = true;
      rerun = false;
      try {
        const res = await apiFetch(getUrl());
        if (!stopped) {
          if (res.ok) onData(res.data);
          else onError?.(res.data?.hint || res.data?.error || 'SERVER_UNAVAILABLE');
        }
      } catch {
        if (!stopped) onError?.('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ PHP/MySQL ได้');
      } finally {
        inFlight = false;
      }
      if (!stopped) {
        if (rerun) {
          rerun = false;
          timer = setTimeout(tick, 0);
        } else {
          const fast = Boolean(isFast());
          if (fast || !document.hidden) {
            const delay = fast
              ? 1800 + Math.floor(Math.random() * 500)
              : 5500 + Math.floor(Math.random() * 1500);
            timer = setTimeout(tick, delay);
          }
        }
      }
    };

    const onVis = () => { if (!document.hidden && !stopped) tick(); };
    document.addEventListener('visibilitychange', onVis);
    tick();

    return {
      trigger: () => { if (!stopped) tick(); },
      stop: () => {
        stopped = true;
        document.removeEventListener('visibilitychange', onVis);
        if (timer) clearTimeout(timer);
      },
    };
  };

  window.PloiJaiClient = {
    clientId,
    deviceId,
    apiFetch,
    getSavedRoomId,
    setSavedRoomId,
    getRole,
    setRole,
    getMood,
    setMood,
    popNotice,
    setNotice,
    getVoiceUrl,
    sendVoiceNote,
    createPoller,
  };
})();
