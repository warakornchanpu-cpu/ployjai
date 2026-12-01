import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { EMPATHY_ACTIONS } from '../services/chatEngine';
import { soundEngine } from '../services/soundEngine';

const TAB_CLIENT_ID_KEY = 'ploijai_tab_client_id';
const ACTIVE_ROOM_KEY = 'ploijai_active_room_id';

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

export function useChatService({ onMatched, idToken = null } = {}) {
  const [selectedRole, setSelectedRole] = useState('venter');
  const [selectedMood, setSelectedMood] = useState(null);
  const [queueState, setQueueState] = useState('idle'); // 'idle' | 'queuing' | 'matched'
  const [queueCounts, setQueueCounts] = useState({ venters: 0, listeners: 0 });
  const [soundAlertEnabled, setSoundAlertEnabled] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketError, setSocketError] = useState(null);
  const [rejoinChecked, setRejoinChecked] = useState(() => !getSavedRoomId());
  const [session, setSession] = useState(null);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [activeEmpathyGlow, setActiveEmpathyGlow] = useState(null);
  const [moderationNotice, setModerationNotice] = useState(null); // { type: 'info' | 'banned' | 'warn', text }

  const socketRef = useRef(null);
  const glowTimerRef = useRef(null);
  const typingStopTimerRef = useRef(null);
  const pendingQueueRef = useRef(null);
  const soundEnabledRef = useRef(soundAlertEnabled);
  const onMatchedRef = useRef(onMatched);

  useEffect(() => {
    soundEnabledRef.current = soundAlertEnabled;
  }, [soundAlertEnabled]);

  useEffect(() => {
    onMatchedRef.current = onMatched;
  }, [onMatched]);

  const triggerGlow = useCallback((glow) => {
    if (!glow) return;
    if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
    setActiveEmpathyGlow(glow);
    glowTimerRef.current = setTimeout(() => {
      setActiveEmpathyGlow(null);
    }, 1850);
  }, []);

  useEffect(() => {
    const clientId = getOrCreateTabClientId();
    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;
    const socket = io(socketUrl, {
      auth: { clientId, idToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 600,
      reconnectionAttempts: Infinity,
    });
    socketRef.current = socket;

    const emitQueuedIntent = () => {
      const intent = pendingQueueRef.current;
      if (!intent) return;
      socket.emit('queue:join', intent, (ack) => {
        if (ack && !ack.ok && ack.error === 'BANNED') {
          pendingQueueRef.current = null;
          setQueueState('idle');
          setModerationNotice({
            type: 'banned',
            text: 'ไม่สามารถเข้าคิวได้ เนื่องจากบัญชีหรือเซสชันนี้ถูกระงับจากการถูกรายงานซ้ำ',
          });
        }
      });
    };

    socket.on('connect', () => {
      setSocketConnected(true);
      setSocketError(null);
      const savedRoomId = getSavedRoomId();
      if (savedRoomId) {
        socket.emit('room:rejoin', { roomId: savedRoomId }, (res) => {
          if (res?.ok && res.session) {
            pendingQueueRef.current = null;
            const view = res.session;
            setSession((prev) => ({
              roomId: view.roomId,
              myRole: view.myRole,
              myPersona: view.myPersona,
              partnerRole: view.partnerRole,
              partnerPersona: view.partnerPersona,
              connectionStatus: view.partnerConnected ? 'connected' : 'reconnecting',
              partnerLeft: false,
              closedPermanently: false,
              messages: prev?.messages?.length ? prev.messages : [view.systemGreeting],
            }));
            setQueueState('matched');
          } else {
            setSavedRoomId(null);
            emitQueuedIntent();
          }
          setRejoinChecked(true);
        });
      } else {
        setRejoinChecked(true);
        emitQueuedIntent();
      }
    });

    socket.on('connect_error', (err) => {
      setSocketConnected(false);
      setSocketError(err?.message || 'CONNECT_ERROR');
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
      setSession((prev) =>
        prev && !prev.closedPermanently && !prev.partnerLeft
          ? { ...prev, connectionStatus: 'reconnecting' }
          : prev
      );
    });

    socket.on('queue:counts', (counts) => {
      if (counts && typeof counts.venters === 'number') {
        setQueueCounts(counts);
      }
    });

    socket.on('moderation:banned', ({ message } = {}) => {
      pendingQueueRef.current = null;
      setQueueState('idle');
      setSavedRoomId(null);
      setModerationNotice({
        type: 'banned',
        text: message || 'บัญชีของคุณถูกระงับการใช้งานชั่วคราวเนื่องจากถูกรายงานซ้ำ',
      });
    });

    socket.on('match:found', (view) => {
      pendingQueueRef.current = null;
      setModerationNotice(null);
      setSavedRoomId(view.roomId);
      setIsPartnerTyping(false);
      const nextSession = {
        roomId: view.roomId,
        myRole: view.myRole,
        myPersona: view.myPersona,
        partnerRole: view.partnerRole,
        partnerPersona: view.partnerPersona,
        connectionStatus: view.partnerConnected ? 'connected' : 'reconnecting',
        partnerLeft: false,
        closedPermanently: false,
        messages: [view.systemGreeting],
      };
      setSession(nextSession);
      setQueueState('matched');
      if (soundEnabledRef.current) {
        soundEngine.playNotification('match');
      }
      if (onMatchedRef.current) {
        onMatchedRef.current(view.myRole, nextSession);
      }
    });

    socket.on('partner:typing', ({ isTyping } = {}) => {
      setIsPartnerTyping(Boolean(isTyping));
    });

    socket.on('chat:message', (msg) => {
      if (!msg) return;
      setSession((prev) => {
        if (!prev || prev.closedPermanently) return prev;
        return {
          ...prev,
          messages: [...prev.messages, msg],
        };
      });
      if (soundEnabledRef.current) {
        soundEngine.playNotification('message');
      }
    });

    socket.on('chat:empathy', ({ event, glow } = {}) => {
      if (glow) triggerGlow(glow);
      if (event) {
        setSession((prev) => {
          if (!prev || prev.closedPermanently) return prev;
          return {
            ...prev,
            messages: [...prev.messages, event],
          };
        });
      }
      if (soundEnabledRef.current) {
        soundEngine.playNotification('empathy');
      }
    });

    socket.on('partner:connection', ({ connected, message } = {}) => {
      setSession((prev) => {
        if (!prev || prev.closedPermanently || prev.partnerLeft) return prev;
        return {
          ...prev,
          connectionStatus: connected ? 'connected' : 'reconnecting',
          messages: message ? [...prev.messages, message] : prev.messages,
        };
      });
      if (connected && message && soundEnabledRef.current) {
        soundEngine.playNotification('match');
      }
    });

    socket.on('room:closed', ({ message } = {}) => {
      setSavedRoomId(null);
      setIsPartnerTyping(false);
      setQueueState('idle');
      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          connectionStatus: 'closed',
          partnerLeft: true,
          messages: message ? [...prev.messages, message] : prev.messages,
        };
      });
    });

    return () => {
      if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [idToken, triggerGlow]);

  const startQueue = useCallback(
    (role = selectedRole, mood = selectedMood) => {
      const cleanRole = role === 'listener' ? 'listener' : 'venter';
      const intent = { role: cleanRole, mood };
      setSelectedRole(cleanRole);
      if (mood !== undefined) setSelectedMood(mood);
      setModerationNotice(null);
      pendingQueueRef.current = intent;
      setQueueState('queuing');
      if (socketRef.current?.connected) {
        socketRef.current.emit('queue:join', intent, (ack) => {
          if (ack && !ack.ok && ack.error === 'BANNED') {
            pendingQueueRef.current = null;
            setQueueState('idle');
            setModerationNotice({
              type: 'banned',
              text: 'ไม่สามารถเข้าคิวได้ เนื่องจากบัญชีหรือเซสชันนี้ถูกระงับจากการถูกรายงานซ้ำ',
            });
          }
        });
      }
    },
    [selectedMood, selectedRole]
  );

  const cancelQueue = useCallback(() => {
    pendingQueueRef.current = null;
    socketRef.current?.emit('queue:cancel');
    setQueueState('idle');
  }, []);

  const notifyTyping = useCallback(
    (isTyping) => {
      const roomId = session?.roomId;
      if (!roomId || session?.closedPermanently || session?.partnerLeft) return;

      socketRef.current?.emit('chat:typing', { roomId, isTyping: Boolean(isTyping) });

      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      if (isTyping) {
        typingStopTimerRef.current = setTimeout(() => {
          socketRef.current?.emit('chat:typing', { roomId, isTyping: false });
        }, 1400);
      }
    },
    [session?.closedPermanently, session?.partnerLeft, session?.roomId]
  );

  const sendMessage = useCallback(
    (rawText) => {
      const trimmed = String(rawText || '').trim();
      const roomId = session?.roomId;
      if (!trimmed || !roomId || session?.closedPermanently || session?.partnerLeft) {
        return Promise.resolve({ ok: false, error: 'INVALID_STATE' });
      }
      if (!socketRef.current?.connected) {
        return Promise.resolve({ ok: false, error: 'OFFLINE' });
      }

      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      socketRef.current.emit('chat:typing', { roomId, isTyping: false });

      return new Promise((resolve) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve({ ok: false, error: 'TIMEOUT' });
          }
        }, 8000);

        socketRef.current.emit('chat:message', { roomId, text: trimmed }, (ack) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (ack?.ok && ack.message) {
            setSession((prev) =>
              prev
                ? {
                    ...prev,
                    messages: [...prev.messages, ack.message],
                  }
                : prev
            );
            resolve({ ok: true, message: ack.message });
          } else {
            if (ack?.error === 'RATE_LIMITED') {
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
            resolve({ ok: false, error: ack?.error || 'SEND_FAILED' });
          }
        });
      });
    },
    [session?.closedPermanently, session?.partnerLeft, session?.roomId]
  );

  const sendEmpathy = useCallback(
    (actionId) => {
      const roomId = session?.roomId;
      if (!roomId || session?.closedPermanently || session?.partnerLeft) return;

      socketRef.current?.emit('chat:empathy', { roomId, actionId }, (ack) => {
        if (ack?.ok) {
          if (ack.glow) triggerGlow(ack.glow);
          if (ack.event) {
            setSession((prev) =>
              prev
                ? {
                    ...prev,
                    messages: [...prev.messages, ack.event],
                  }
                : prev
            );
          }
          if (soundEnabledRef.current) {
            soundEngine.playNotification('empathy');
          }
        }
      });
    },
    [session?.closedPermanently, session?.partnerLeft, session?.roomId, triggerGlow]
  );

  const reportPartner = useCallback(
    (reasonId, note = '') => {
      const roomId = session?.roomId || getSavedRoomId();
      pendingQueueRef.current = null;
      setSavedRoomId(null);
      setIsPartnerTyping(false);

      return new Promise((resolve) => {
        if (!roomId) {
          resolve({ ok: false });
          return;
        }
        socketRef.current?.emit('room:report', { roomId, reasonId, note }, (ack) => {
          setSession((prev) =>
            prev
              ? {
                  ...prev,
                  connectionStatus: 'closed',
                  closedPermanently: true,
                }
              : null
          );
          setQueueState('idle');
          setModerationNotice({
            type: 'info',
            text: 'ส่งรายงานเรียบร้อยแล้ว ระบบได้ปิดห้องและบล็อกไม่ให้คุณถูกจับคู่กับผู้ใช้นี้อีกครับ',
          });
          resolve(ack || { ok: true });
        });
      });
    },
    [session?.roomId]
  );

  const closeRoom = useCallback(() => {
    const roomId = session?.roomId || getSavedRoomId();
    pendingQueueRef.current = null;
    setSavedRoomId(null);
    setIsPartnerTyping(false);
    if (roomId) {
      socketRef.current?.emit('room:close', { roomId });
    }
    setSession((prev) =>
      prev
        ? {
            ...prev,
            connectionStatus: 'closed',
            closedPermanently: true,
          }
        : null
    );
    setQueueState('idle');
  }, [session?.roomId]);

  const clearModerationNotice = useCallback(() => setModerationNotice(null), []);

  return {
    selectedRole,
    setSelectedRole,
    selectedMood,
    setSelectedMood,
    queueState,
    queueCounts,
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
    sendEmpathy,
    reportPartner,
    closeRoom,
  };
}
