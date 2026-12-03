import { useCallback, useEffect, useRef, useState } from 'react';
import { EMPATHY_ACTIONS } from '../services/chatEngine';
import { soundEngine } from '../services/soundEngine';

const TAB_CLIENT_ID_KEY = 'ploijai_tab_client_id';
const DEVICE_ID_KEY = 'ploijai_device_id';
const ACTIVE_ROOM_KEY = 'ploijai_active_room_id';
const API_BASE = (
  import.meta.env.VITE_API_BASE ||
  (typeof window !== 'undefined' && window.location.pathname.startsWith('/ploijai') ? '/ploijai' : '')
).replace(/\/$/, '');

export const REPORT_REASON_OPTIONS = [
  { id: 'harassment', label: 'คุกคามทางเพศ / ล่วงละเมิด' },
  { id: 'verbal_abuse', label: 'ใช้ถ้อยคำรุนแรง / ซ้ำเติม' },
  { id: 'privacy_violation', label: 'ขอข้อมูลส่วนตัว / นัดพบภายนอก' },
  { id: 'spam', label: 'โฆษณา / สแปมก่อกวน' },
];

function getOrCreateTabClientId() {
  try {
    let id = sessionStorage.getItem(TAB_CLIENT_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? `tab_${crypto.randomUUID()}`
          : `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(TAB_CLIENT_ID_KEY, id);
    }
    return id;
  } catch {
    return `tab_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getOrCreateDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? `anon_${crypto.randomUUID()}`
          : `anon_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return getOrCreateTabClientId();
  }
}

function getSavedRoomId() {
  try {
    return sessionStorage.getItem(ACTIVE_ROOM_KEY) || null;
  } catch {
    return null;
  }
}

function setSavedRoomId(roomId) {
  try {
    if (roomId) sessionStorage.setItem(ACTIVE_ROOM_KEY, roomId);
    else sessionStorage.removeItem(ACTIVE_ROOM_KEY);
  } catch {}
}

export function useChatService({ onMatched } = {}) {
  const [selectedRole, setSelectedRole] = useState('venter');
  const [selectedMood, setSelectedMood] = useState(null);
  const [queueState, setQueueState] = useState('idle'); // 'idle' | 'queuing' | 'matched'
  const [queueCounts, setQueueCounts] = useState({ venters: 0, listeners: 0 });
  const [activeRooms, setActiveRooms] = useState(0);
  const [soundAlertEnabled, setSoundAlertEnabled] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketError, setSocketError] = useState(null);
  const [rejoinChecked, setRejoinChecked] = useState(() => !getSavedRoomId());
  const [session, setSession] = useState(null);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [activeEmpathyGlow, setActiveEmpathyGlow] = useState(null);
  const [moderationNotice, setModerationNotice] = useState(null);

  const clientIdRef = useRef(getOrCreateTabClientId());
  const deviceIdRef = useRef(getOrCreateDeviceId());
  const glowTimerRef = useRef(null);
  const typingStopTimerRef = useRef(null);
  const lastTypingSentAtRef = useRef(0);
  const soundEnabledRef = useRef(soundAlertEnabled);
  const onMatchedRef = useRef(onMatched);
  const lastMsgIdRef = useRef(0);
  const activeRoomIdRef = useRef(getSavedRoomId());
  const queueStateRef = useRef(queueState);
  const sessionRef = useRef(session);
  const rejoinCheckedRef = useRef(rejoinChecked);
  const triggerPollRef = useRef(null);

  useEffect(() => {
    rejoinCheckedRef.current = rejoinChecked;
  }, [rejoinChecked]);

  useEffect(() => {
    soundEnabledRef.current = soundAlertEnabled;
  }, [soundAlertEnabled]);

  useEffect(() => {
    onMatchedRef.current = onMatched;
  }, [onMatched]);

  useEffect(() => {
    queueStateRef.current = queueState;
  }, [queueState]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const apiFetch = useCallback(async (endpoint, { method = 'GET', body, keepalive = false } = {}) => {
    const headers = {
      'X-Client-Id': clientIdRef.current,
      'X-Device-Id': deviceIdRef.current,
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      keepalive,
    });
    const json = await res.json().catch(() => ({ ok: false, error: 'INVALID_RESPONSE' }));
    return { status: res.status, ok: res.ok && json.ok !== false, data: json };
  }, []);

  const triggerGlow = useCallback((glow) => {
    if (!glow) return;
    if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
    setActiveEmpathyGlow(glow);
    glowTimerRef.current = setTimeout(() => {
      setActiveEmpathyGlow(null);
    }, 1850);
  }, []);

  // Poll PHP + MySQL backend for queue counts, match discovery, typing, and new messages
  useEffect(() => {
    let cancelled = false;
    let timerId = null;
    let inFlight = false;
    let rerunRequested = false;

    const runPoll = async () => {
      if (inFlight) {
        rerunRequested = true;
        return;
      }
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
      inFlight = true;
      rerunRequested = false;
      try {
        const roomId = activeRoomIdRef.current || '';
        const needsFullPoll = Boolean(
          roomId || queueStateRef.current === 'queuing' || !rejoinCheckedRef.current
        );
        const url = needsFullPoll
          ? `/api/poll?roomId=${encodeURIComponent(roomId)}&afterId=${lastMsgIdRef.current}`
          : '/api/queue/counts';

        const res = await apiFetch(url);
        if (cancelled) return;

        if (!res.ok) {
          setSocketConnected(false);
          setSocketError(res.data?.hint || res.data?.error || 'SERVER_UNAVAILABLE');
        } else {
          setSocketConnected(true);
          setSocketError(null);
          const data = res.data;

          if (data.counts && typeof data.counts.venters === 'number') {
            setQueueCounts(data.counts);
          }
          if (typeof data.activeRooms === 'number') {
            setActiveRooms(data.activeRooms);
          }

          if (data.banned) {
            setQueueState('idle');
            setSavedRoomId(null);
            activeRoomIdRef.current = null;
            setModerationNotice({
              type: 'banned',
              text: 'บัญชีหรือเซสชันของคุณถูกระงับการใช้งานชั่วคราวเนื่องจากถูกรายงานซ้ำ',
            });
          } else if (needsFullPoll) {
            const view = data.session;
            if (!view) {
              if (activeRoomIdRef.current) {
                setSavedRoomId(null);
                activeRoomIdRef.current = null;
              }
              setRejoinChecked(true);
            } else if (view.status === 'closed') {
              setSavedRoomId(null);
              activeRoomIdRef.current = null;
              setIsPartnerTyping(false);
              setQueueState('idle');
              setRejoinChecked(true);
              setSession((prev) => {
                if (!prev || prev.partnerLeft || prev.closedPermanently) return prev;
                const closeText =
                  view.closedReason === 'timeout'
                    ? 'คู่สนทนาขาดการเชื่อมต่อเกินเวลาที่กำหนด ห้องสนทนานี้ถูกปิดถาวรแล้ว'
                    : view.closedReason === 'admin_ban'
                      ? 'ห้องสนทนาถูกยุติเนื่องจากคู่สนทนาถูกระงับสิทธิ์การใช้งาน'
                      : 'คู่สนทนาได้ปิดห้องสนทนาแล้ว ข้อความในห้องนี้ถูกลบและไม่สามารถส่งต่อได้อีก';
                return {
                  ...prev,
                  connectionStatus: 'closed',
                  partnerLeft: true,
                  messages: [
                    ...prev.messages,
                    { id: `sys-closed-${Date.now()}`, sender: 'system', text: closeText, timestamp: '' },
                  ],
                };
              });
            } else {
              // Active room found (either newly matched or ongoing)
              const incoming = Array.isArray(data.messages) ? data.messages : [];
              for (const m of incoming) {
                if (m.numericId && m.numericId > lastMsgIdRef.current) {
                  lastMsgIdRef.current = m.numericId;
                }
              }

              const wasNewRoom = !sessionRef.current || sessionRef.current.roomId !== view.roomId;
              if (wasNewRoom) {
                setModerationNotice(null);
                setSavedRoomId(view.roomId);
                activeRoomIdRef.current = view.roomId;
                const nextSession = {
                  roomId: view.roomId,
                  myRole: view.myRole,
                  myPersona: view.myPersona,
                  partnerRole: view.partnerRole,
                  partnerPersona: view.partnerPersona,
                  venterMood: view.venterMood || null,
                  connectionStatus: view.partnerConnected ? 'connected' : 'reconnecting',
                  partnerLeft: false,
                  closedPermanently: false,
                  messages: incoming,
                };
                setSession(nextSession);
                setQueueState('matched');
                setRejoinChecked(true);
                if (soundEnabledRef.current) soundEngine.playNotification('match');
                if (onMatchedRef.current) onMatchedRef.current(view.myRole, nextSession);
              } else {
                setIsPartnerTyping(Boolean(view.partnerTyping));
                if (incoming.length > 0) {
                  let hasPartnerMsg = false;
                  let latestGlow = null;
                  for (const m of incoming) {
                    if (m.sender === 'partner') hasPartnerMsg = true;
                    if (m.sender === 'empathy' && m.glow) latestGlow = m.glow;
                  }
                  if (latestGlow) {
                    triggerGlow(latestGlow);
                    if (soundEnabledRef.current) soundEngine.playNotification('empathy');
                  } else if (hasPartnerMsg && soundEnabledRef.current) {
                    soundEngine.playNotification('message');
                  }
                }
                setSession((prev) => {
                  if (!prev || prev.closedPermanently) return prev;
                  const seenIds = new Set(prev.messages.map((x) => x.id));
                  const fresh = incoming.filter((m) => !seenIds.has(m.id));
                  const nextConn = view.partnerConnected ? 'connected' : 'reconnecting';
                  if (fresh.length === 0 && prev.connectionStatus === nextConn) return prev;
                  return {
                    ...prev,
                    connectionStatus: nextConn,
                    messages: fresh.length ? [...prev.messages, ...fresh] : prev.messages,
                  };
                });
                setRejoinChecked(true);
              }
            }
          }
        }
      } catch {
        if (!cancelled) {
          setSocketConnected(false);
          setSocketError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ PHP/MySQL ได้');
        }
      } finally {
        inFlight = false;
      }

      if (!cancelled) {
        if (rerunRequested) {
          rerunRequested = false;
          timerId = setTimeout(runPoll, 0);
        } else {
          const fast = Boolean(activeRoomIdRef.current || queueStateRef.current === 'queuing');
          // Pause idle 6s queue-count polling while tab is hidden; add random jitter to prevent synchronized bursts
          if (fast || typeof document === 'undefined' || !document.hidden) {
            const delay = fast
              ? 1800 + Math.floor(Math.random() * 500)
              : 5500 + Math.floor(Math.random() * 1500);
            timerId = setTimeout(runPoll, delay);
          }
        }
      }
    };

    triggerPollRef.current = () => {
      if (cancelled) return;
      if (inFlight) {
        rerunRequested = true;
        return;
      }
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
      runPoll();
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        triggerPollRef.current?.();
      }
    };
    const handlePageHide = () => {
      if (queueStateRef.current === 'queuing') {
        apiFetch('/api/queue/cancel', { method: 'POST', keepalive: true }).catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    runPoll();
    return () => {
      cancelled = true;
      triggerPollRef.current = null;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      if (timerId) clearTimeout(timerId);
      if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
    };
  }, [apiFetch, triggerGlow]);

  const startQueue = useCallback(
    async (role = selectedRole, mood = selectedMood) => {
      const cleanRole = role === 'listener' ? 'listener' : 'venter';
      setSelectedRole(cleanRole);
      if (mood !== undefined) setSelectedMood(mood);
      setModerationNotice(null);
      lastMsgIdRef.current = 0;
      setQueueState('queuing');

      try {
        const res = await apiFetch('/api/queue/join', {
          method: 'POST',
          body: { role: cleanRole, mood },
        });
        if (!res.ok) {
          setQueueState('idle');
          if (res.data?.error === 'BANNED') {
            setModerationNotice({
              type: 'banned',
              text: 'ไม่สามารถเข้าคิวได้ เนื่องจากบัญชีหรือเซสชันนี้ถูกระงับจากการถูกรายงานซ้ำ',
            });
          }
          return;
        }
        if (res.data?.counts) setQueueCounts(res.data.counts);
        if (res.data?.matched && res.data.roomId) {
          activeRoomIdRef.current = res.data.roomId;
          setSavedRoomId(res.data.roomId);
        }
        // Wake the poll loop immediately so matched rooms or active queues never wait on the 5s idle timer
        triggerPollRef.current?.();
      } catch {
        setQueueState('idle');
        setSocketConnected(false);
      }
    },
    [apiFetch, selectedMood, selectedRole]
  );

  const cancelQueue = useCallback(async () => {
    setQueueState('idle');
    try {
      const res = await apiFetch('/api/queue/cancel', { method: 'POST' });
      if (res.ok && res.data?.counts) setQueueCounts(res.data.counts);
    } catch {}
  }, [apiFetch]);

  const notifyTyping = useCallback(
    (isTyping) => {
      const roomId = session?.roomId;
      if (!roomId || session?.closedPermanently || session?.partnerLeft) return;

      const now = Date.now();
      if (isTyping) {
        // Throttle typing heartbeats to at most once every 1.8s instead of every keystroke
        if (now - lastTypingSentAtRef.current >= 1800) {
          lastTypingSentAtRef.current = now;
          apiFetch('/api/chat/typing', {
            method: 'POST',
            body: { roomId, isTyping: true },
          }).catch(() => {});
        }
        if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = setTimeout(() => {
          lastTypingSentAtRef.current = 0;
          apiFetch('/api/chat/typing', {
            method: 'POST',
            body: { roomId, isTyping: false },
          }).catch(() => {});
        }, 2000);
      } else {
        if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
        if (lastTypingSentAtRef.current !== 0) {
          lastTypingSentAtRef.current = 0;
          apiFetch('/api/chat/typing', {
            method: 'POST',
            body: { roomId, isTyping: false },
          }).catch(() => {});
        }
      }
    },
    [apiFetch, session?.closedPermanently, session?.partnerLeft, session?.roomId]
  );

  const sendMessage = useCallback(
    async (rawText) => {
      const trimmed = String(rawText || '').trim();
      const roomId = session?.roomId;
      if (!trimmed || !roomId || session?.closedPermanently || session?.partnerLeft) {
        return { ok: false, error: 'INVALID_STATE' };
      }

      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      try {
        const res = await apiFetch('/api/chat/message', {
          method: 'POST',
          body: { roomId, text: trimmed },
        });
        if (res.ok && res.data?.message) {
          const msg = res.data.message;
          if (msg.numericId && msg.numericId > lastMsgIdRef.current) {
            lastMsgIdRef.current = msg.numericId;
          }
          setSession((prev) => {
            if (!prev) return prev;
            if (prev.messages.some((m) => m.id === msg.id)) return prev;
            return { ...prev, messages: [...prev.messages, msg] };
          });
          return { ok: true, message: msg };
        }
        if (res.data?.error === 'RATE_LIMITED') {
          setSession((prev) =>
            prev
              ? {
                  ...prev,
                  messages: [
                    ...prev.messages,
                    {
                      id: `sys-rate-${Date.now()}`,
                      sender: 'system',
                      text: 'คุณส่งข้อความเร็วเกินไป กรุณาเว้นจังหวะสักครู่นะครับ',
                      timestamp: '',
                    },
                  ],
                }
              : prev
          );
        }
        return { ok: false, error: res.data?.error || 'SEND_FAILED' };
      } catch {
        return { ok: false, error: 'OFFLINE' };
      }
    },
    [apiFetch, session?.closedPermanently, session?.partnerLeft, session?.roomId]
  );

  const getVoiceUrl = useCallback((roomId, voiceId) => {
    if (!roomId || !voiceId) return '';
    return `${API_BASE}/api/chat/voice?roomId=${encodeURIComponent(roomId)}&id=${encodeURIComponent(
      voiceId
    )}&clientId=${encodeURIComponent(clientIdRef.current)}`;
  }, []);

  const sendVoiceNote = useCallback(
    async (blob, durationSec = 1) => {
      const roomId = session?.roomId;
      if (!blob || !roomId || session?.closedPermanently || session?.partnerLeft) {
        return { ok: false, error: 'INVALID_STATE' };
      }
      if (blob.size > 358400) {
        return { ok: false, error: 'AUDIO_TOO_LARGE' };
      }

      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      const ext = blob.type?.includes('mp4') ? 'm4a' : blob.type?.includes('ogg') ? 'ogg' : 'webm';
      const form = new FormData();
      form.append('roomId', roomId);
      form.append('durationSec', String(Math.max(1, Math.min(30, Math.round(durationSec)))));
      form.append('audio', blob, `voice.${ext}`);

      try {
        const res = await fetch(`${API_BASE}/api/chat/voice`, {
          method: 'POST',
          headers: {
            'X-Client-Id': clientIdRef.current,
            'X-Device-Id': deviceIdRef.current,
          },
          body: form,
        });
        const data = await res.json().catch(() => ({ ok: false, error: 'INVALID_RESPONSE' }));
        if (res.ok && data.ok && data.message) {
          const msg = data.message;
          if (msg.numericId && msg.numericId > lastMsgIdRef.current) {
            lastMsgIdRef.current = msg.numericId;
          }
          setSession((prev) => {
            if (!prev || prev.messages.some((m) => m.id === msg.id)) return prev;
            return { ...prev, messages: [...prev.messages, msg] };
          });
          return { ok: true, message: msg };
        }
        return { ok: false, error: data.error || 'VOICE_SEND_FAILED' };
      } catch {
        return { ok: false, error: 'OFFLINE' };
      }
    },
    [session?.closedPermanently, session?.partnerLeft, session?.roomId]
  );

  const sendEmpathy = useCallback(
    async (actionId) => {
      const roomId = session?.roomId;
      if (!roomId || session?.closedPermanently || session?.partnerLeft) return;

      try {
        const res = await apiFetch('/api/chat/empathy', {
          method: 'POST',
          body: { roomId, actionId },
        });
        if (res.ok) {
          if (res.data?.glow) triggerGlow(res.data.glow);
          if (res.data?.event) {
            const ev = res.data.event;
            if (ev.numericId && ev.numericId > lastMsgIdRef.current) {
              lastMsgIdRef.current = ev.numericId;
            }
            setSession((prev) => {
              if (!prev || prev.messages.some((m) => m.id === ev.id)) return prev;
              return { ...prev, messages: [...prev.messages, ev] };
            });
          }
          if (soundEnabledRef.current) soundEngine.playNotification('empathy');
        }
      } catch {}
    },
    [apiFetch, session?.closedPermanently, session?.partnerLeft, session?.roomId, triggerGlow]
  );

  const reportPartner = useCallback(
    async (reasonId, note = '') => {
      const roomId = session?.roomId || activeRoomIdRef.current || getSavedRoomId();
      setSavedRoomId(null);
      activeRoomIdRef.current = null;
      lastMsgIdRef.current = 0;
      setIsPartnerTyping(false);

      if (!roomId) return { ok: false };
      try {
        const res = await apiFetch('/api/room/report', {
          method: 'POST',
          body: { roomId, reasonId, note },
        });
        setSession((prev) =>
          prev ? { ...prev, connectionStatus: 'closed', closedPermanently: true } : null
        );
        setQueueState('idle');
        setModerationNotice({
          type: 'info',
          text: 'ส่งรายงานเรียบร้อยแล้ว ระบบได้ปิดห้อง ลบข้อความ และบล็อกไม่ให้คุณถูกจับคู่กับผู้ใช้นี้อีกครับ',
        });
        return res.data || { ok: true };
      } catch {
        return { ok: false };
      }
    },
    [apiFetch, session?.roomId]
  );

  const closeRoom = useCallback(async () => {
    const roomId = session?.roomId || activeRoomIdRef.current || getSavedRoomId();
    setSavedRoomId(null);
    activeRoomIdRef.current = null;
    lastMsgIdRef.current = 0;
    setIsPartnerTyping(false);
    setSession((prev) =>
      prev ? { ...prev, connectionStatus: 'closed', closedPermanently: true } : null
    );
    setQueueState('idle');
    if (roomId) {
      apiFetch('/api/room/close', { method: 'POST', body: { roomId }, keepalive: true }).catch(() => {});
    }
  }, [apiFetch, session?.roomId]);

  const clearModerationNotice = useCallback(() => setModerationNotice(null), []);

  return {
    selectedRole,
    setSelectedRole,
    selectedMood,
    setSelectedMood,
    queueState,
    queueCounts,
    activeRooms,
    soundAlertEnabled,
    setSoundAlertEnabled,
    socketConnected,
    socketError,
    rejoinChecked,
    session,
    isPartnerTyping,
    activeEmpathyGlow,
    moderationNotice,
    clearModerationNotice,
    empathyActions: EMPATHY_ACTIONS,
    reportReasons: REPORT_REASON_OPTIONS,
    startQueue,
    cancelQueue,
    notifyTyping,
    sendMessage,
    sendVoiceNote,
    getVoiceUrl,
    sendEmpathy,
    reportPartner,
    closeRoom,
  };
}
