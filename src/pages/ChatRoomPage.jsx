import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { useApp } from '../context/AppContext';
import AmbientSoundControls from '../components/AmbientSoundControls';
import VentToVoidModal from '../components/VentToVoidModal';
import { useFocusTrap } from '../hooks/useFocusTrap';

const EMPATHY_ICON_IDS = {
  hug: 'solar:heart-bold-duotone',
  pat: 'solar:hand-heart-bold-duotone',
  cocoa: 'solar:cup-hot-bold-duotone',
};

const ICEBREAKER_PROMPTS = {
  listener: {
    default: [
      'สวัสดีนะ วันนี้เป็นยังไงบ้าง เหนื่อยมากไหม ค่อยๆ เล่าได้เลยนะ เราอยู่ฟังตรงนี้',
      'คืนนี้มีเรื่องอะไรที่ค้างคาใจอยู่ไหม อยากระบายเรื่องไหนก่อนเริ่มได้เลยนะ',
      'ไม่ต้องรีบเรียบเรียงคำพูดก็ได้นะ อยากพิมพ์อะไรออกมาก่อนก็ได้เลย เราไม่ตัดสินนะ',
      'สวัสดีนะ แวะมาพักหายใจด้วยกันก่อนได้ พร้อมเล่าเมื่อไรพิมพ์มาได้เลย',
    ],
    เหนื่อย: [
      'วันนี้คงเหนื่อยมากเลยใช่ไหม พักหายใจก่อนนะ อยากเล่าเรื่องที่ทำให้หมดแรงให้ฟังไหม',
      'เก่งมากเลยนะที่ผ่านวันนี้มาได้ มีเรื่องไหนที่หนักใจที่สุดวันนี้ เล่าออกมาได้เลยนะ',
      'ไม่ต้องฝืนเข้มแข็งก็ได้นะ คืนนี้เราอยู่เป็นเพื่อนรับฟังให้เอง ค่อยๆ พิมพ์ได้เลย',
    ],
    เหงา: [
      'สวัสดีนะ คืนนี้เราอยู่เป็นเพื่อนคุยด้วยแล้วนะ อยากชวนคุยเรื่องอะไรดี',
      'ช่วงนี้รู้สึกเหงาๆ อยู่ใช่ไหม ไม่ต้องอยู่คนเดียวนะ เล่าเรื่องวันนี้ให้เราฟังได้เลย',
      'คืนนี้ยังไม่ง่วงเหมือนกันเลย มาคุยเล่นหรือระบายเรื่องในใจด้วยกันก่อนนะ',
    ],
    เครียด: [
      'มีเรื่องที่กำลังกดดันหรือคิดไม่ตกอยู่ใช่ไหม ค่อยๆ แกะออกมาเล่าทีละเรื่องก็ได้นะ',
      'ตอนนี้ในหัวคงมีเรื่องวิ่งเต็มไปหมดเลยใช่ไหม ลองพิมพ์ระบายออกมาให้เบาลงก่อนได้นะ',
      'ไม่ต้องรีบหาทางออกคืนนี้ก็ได้นะ เราอยู่รับฟังแบบไม่ตัดสินตรงนี้เลย',
    ],
  },
  venter: {
    default: [
      'สวัสดีนะ ขอบคุณที่มารับฟังกันในคืนนี้นะ',
      'ขออนุญาตระบายหน่อยนะ ช่วงนี้รู้สึกหนักใจอยู่หลายเรื่องเลย',
      'ไม่รู้จะทักยังไงดี แต่อยากขอบคุณล่วงหน้านะที่อยู่รับฟังตรงนี้',
    ],
    เหนื่อย: [
      'สวัสดีนะ วันนี้เหนื่อยมากเลย หมดแรงไปหมด ขอระบายหน่อยได้ไหม',
      'วันนี้เจอเรื่องหนักมาทั้งวันเลย แค่อยากมีใครสักคนรับฟังเฉยๆ',
      'รู้สึกเหนื่อยใจบอกไม่ถูก ไม่รู้จะเริ่มเล่าจากตรงไหนดีเลย',
    ],
    เหงา: [
      'สวัสดีนะ ช่วงนี้รู้สึกเหงาๆ บอกไม่ถูก แค่อยากมีใครสักคนคุยเป็นเพื่อนคืนนี้',
      'คืนนี้เงียบมากเลย ขอบคุณนะที่เข้ามาคุยเป็นเพื่อนกัน',
      'รู้สึกเหมือนไม่มีใครให้คุยด้วยเลย ดีใจที่มีคนมารับฟังตรงนี้นะ',
    ],
    เครียด: [
      'สวัสดีนะ ช่วงนี้เครียดมากเลย มีเรื่องที่คิดวนในหัวไม่หยุด ขอระบายหน่อยได้ไหม',
      'รู้สึกกดดันหลายเรื่องพร้อมกันเลย อยากลองเล่าออกมาเผื่อหัวจะโล่งขึ้น',
      'วันนี้เจอเรื่องที่ทำให้เครียดและไม่สบายใจมากเลย ขอเล่าให้ฟังหน่อยนะ',
    ],
  },
};

export default function ChatRoomPage() {
  const navigate = useNavigate();
  const { chat } = useApp();
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [isUploadingVoice, setIsUploadingVoice] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [hasReported, setHasReported] = useState(false);
  const [postChatOpen, setPostChatOpen] = useState(false);
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [hasUnreadBelow, setHasUnreadBelow] = useState(false);
  const [reportReason, setReportReason] = useState('harassment');
  const [reportNote, setReportNote] = useState('');
  const bottomRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const textareaRef = useRef(null);
  const reportModalRef = useRef(null);
  const exitModalRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const recordStartAtRef = useRef(0);
  const shouldSendVoiceRef = useRef(false);

  const canRecordVoice =
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  useFocusTrap(reportModalOpen, reportModalRef);
  useFocusTrap(confirmExitOpen, exitModalRef);

  const {
    session,
    socketConnected,
    socketError,
    rejoinChecked,
    soundAlertEnabled,
    setSoundAlertEnabled,
    isPartnerTyping,
    activeEmpathyGlow,
    empathyActions,
    reportReasons,
    notifyTyping,
    sendMessage,
    sendVoiceNote,
    getVoiceUrl,
    sendEmpathy,
    reportPartner,
    closeRoom,
  } = chat;

  const handleMessagesScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    isNearBottomRef.current = nearBottom;
    if (nearBottom) setHasUnreadBelow(false);
  };

  useEffect(() => {
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      setHasUnreadBelow(false);
    } else if (session?.messages?.length) {
      setHasUnreadBelow(true);
    }
  }, [session?.messages?.length]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (session && !session.closedPermanently && !session.partnerLeft) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [session]);

  useEffect(() => {
    if (!reportModalOpen && !confirmExitOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setReportModalOpen(false);
        setConfirmExitOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [reportModalOpen, confirmExitOpen]);

  const isEnded = Boolean(session?.partnerLeft);

  // Immediately stop microphone recording if partner closes the room mid-recording
  useEffect(() => {
    if (!isEnded) return;
    shouldSendVoiceRef.current = false;
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setIsRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch {}
    } else if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, [isEnded]);

  useEffect(() => {
    return () => {
      shouldSendVoiceRef.current = false;
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try { mediaRecorderRef.current.stop(); } catch {}
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  if (!rejoinChecked) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm text-[#DCD2F5]">
          {socketError
            ? 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ห้องสนทนาได้ กำลังลองเชื่อมต่อใหม่...'
            : 'กำลังเชื่อมต่อห้องสนทนา...'}
        </p>
        {socketError && (
          <button
            type="button"
            onClick={() => navigate('/', { replace: true })}
            className="rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs text-[#FAF7FF] transition hover:bg-white/12 cursor-pointer"
          >
            กลับหน้าแรก
          </button>
        )}
      </div>
    );
  }

  if (postChatOpen) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-4 py-8">
        <div className="modal-card-enter glass-card w-full max-w-md p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D6C2FF]/20 text-[#D6C2FF]">
            <Icon icon="solar:moon-stars-bold-duotone" className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#FAF7FF]">
              ขอบคุณที่แวะมาปล่อยใจคืนนี้นะ
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed text-[#DCD2F5]">
              ข้อความทั้งหมดในห้องสนทนาถูกลบออกเรียบร้อยแล้ว หวังว่าหัวใจของคุณจะเบาลงอีกนิดนะ
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => navigate('/prechat', { replace: true, viewTransition: true })}
              className="btn-mint min-h-[46px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm cursor-pointer"
            >
              <Icon icon="solar:stars-minimalistic-bold-duotone" className="h-4 w-4" />
              <span>จับคู่คุยกับเพื่อนใหม่</span>
            </button>
            <button
              type="button"
              onClick={() => setVoidModalOpen(true)}
              className="btn-rose min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm cursor-pointer"
            >
              <Icon icon="solar:balloon-bold-duotone" className="h-4 w-4 text-[#F2B5D4]" />
              <span>ปล่อยลอยฟ้า (Vent to the Void)</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/', { replace: true, viewTransition: true })}
              className="min-h-[42px] w-full rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs sm:text-sm text-[#DCD2F5] transition hover:bg-white/12 hover:text-[#FAF7FF] cursor-pointer"
            >
              กลับหน้าแรก
            </button>
          </div>
          <p className="border-t border-white/10 pt-3 text-[11px] text-[#DCD2F5]/85">
            หากยังรู้สึกไม่ไหว โทร{' '}
            <a href="tel:1323" className="font-semibold text-[#D6C2FF] underline">
              สายด่วนสุขภาพจิต 1323
            </a>{' '}
            ได้ตลอด 24 ชม.
          </p>
        </div>
        <VentToVoidModal isOpen={voidModalOpen} onClose={() => setVoidModalOpen(false)} />
      </div>
    );
  }

  if (!session || session.closedPermanently) {
    return <Navigate to="/prechat" replace />;
  }

  const isReconnecting = !isEnded && session.connectionStatus === 'reconnecting';

  const handleDraftChange = (e) => {
    const next = e.target.value;
    setDraft(next);
    notifyTyping(next.trim().length > 0);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 128)}px`;
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!draft.trim() || isEnded || isSending) return;
    setIsSending(true);
    setSendError(null);
    isNearBottomRef.current = true;
    try {
      const res = await sendMessage(draft);
      if (res?.ok) {
        setDraft('');
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
        }
      } else if (res?.error && res.error !== 'RATE_LIMITED') {
        setSendError('ส่งข้อความไม่สำเร็จ กรุณาลองกดส่งอีกครั้ง');
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleTextareaKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handlePickIcebreaker = () => {
    const roleBank = ICEBREAKER_PROMPTS[session.myRole === 'listener' ? 'listener' : 'venter'];
    const moodPool = session.venterMood && roleBank[session.venterMood] ? roleBank[session.venterMood] : null;
    const pool = moodPool ? [...moodPool, ...roleBank.default] : roleBank.default;
    const candidates = pool.filter((p) => p !== draft);
    // Prefer mood-matched prompts when picking from a fresh draft
    const preferredPool = !draft && moodPool ? moodPool : candidates;
    const chosen = preferredPool[Math.floor(Math.random() * preferredPool.length)] || pool[0];
    setDraft(chosen);
    notifyTyping(true);
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 128)}px`;
      }
    });
  };

  const stopRecording = (shouldSend = true) => {
    shouldSendVoiceRef.current = shouldSend;
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setIsRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    } else if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  const startRecording = async () => {
    if (!canRecordVoice || isRecording || isUploadingVoice || isEnded || !socketConnected) return;
    setSendError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const preferred = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ].find((t) => window.MediaRecorder.isTypeSupported?.(t));

      let recorder;
      try {
        recorder = new window.MediaRecorder(
          stream,
          preferred ? { mimeType: preferred, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 }
        );
      } catch {
        // Fallback for older iOS Safari builds that reject audioBitsPerSecond or specific mimeType options
        recorder = preferred ? new window.MediaRecorder(stream, { mimeType: preferred }) : new window.MediaRecorder(stream);
      }
      mediaRecorderRef.current = recorder;
      recordChunksRef.current = [];
      shouldSendVoiceRef.current = true;
      recordStartAtRef.current = Date.now();
      setRecordSec(0);
      setIsRecording(true);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const elapsed = Math.max(1, Math.min(30, Math.round((Date.now() - recordStartAtRef.current) / 1000)));
        const chunks = recordChunksRef.current;
        recordChunksRef.current = [];
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        if (!shouldSendVoiceRef.current) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || preferred || 'audio/webm' });
        if (chunks.length === 0 || blob.size < 200) {
          setSendError('ข้อความเสียงสั้นเกินไป ลองอัดอย่างน้อย 1 วินาทีนะ');
          return;
        }

        setIsUploadingVoice(true);
        isNearBottomRef.current = true;
        try {
          const res = await sendVoiceNote(blob, elapsed);
          if (!res?.ok) {
            setSendError(
              res?.error === 'AUDIO_TOO_LARGE'
                ? 'ไฟล์เสียงใหญ่เกินกำหนด กรุณาอัดให้สั้นลงเล็กน้อย'
                : res?.error === 'RATE_LIMITED'
                  ? 'ส่งข้อความเสียงเร็วเกินไป กรุณารอสัก 5 วินาทีครับ'
                  : 'ส่งข้อความเสียงไม่สำเร็จ กรุณาลองอีกครั้ง'
            );
          }
        } finally {
          setIsUploadingVoice(false);
        }
      };

      // Omit timeslice so iOS Safari (MP4) and Chrome (WebM) write complete container headers on stop()
      recorder.start();
      recordTimerRef.current = setInterval(() => {
        const sec = Math.floor((Date.now() - recordStartAtRef.current) / 1000);
        setRecordSec(sec);
        if (sec >= 30) {
          stopRecording(true);
        }
      }, 250);
    } catch {
      setSendError('ไม่สามารถเข้าถึงไมโครโฟนได้ กรุณาอนุญาตสิทธิ์ไมโครโฟนในเบราว์เซอร์');
    }
  };

  const handleConfirmClose = () => {
    stopRecording(false);
    setConfirmExitOpen(false);
    setPostChatOpen(true);
    closeRoom();
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    stopRecording(false);
    await reportPartner(reportReason, reportNote);
    setHasReported(true);
    setReportModalOpen(false);
    setReportNote('');
    navigate('/', { replace: true, viewTransition: true });
  };

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden">
      {/* Subtle Full-Screen Empathy Warm Glow Animation */}
      {activeEmpathyGlow && (
        <div
          key={activeEmpathyGlow.id}
          className="empathy-glow-overlay fixed inset-0 z-30"
          style={{
            background: `radial-gradient(circle at center, ${activeEmpathyGlow.color} 0%, rgba(30,27,46,0) 72%)`,
          }}
        />
      )}

      {/* Chat Header */}
      <header className="safe-top z-20 border-b border-white/12 bg-[#2B2050]/90 backdrop-blur-xl">
        <div className="safe-x mx-auto flex max-w-3xl items-center justify-between gap-2 py-2.5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            {/* Partner Avatar with Live Status Dot */}
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-br from-[#D6C2FF]/22 to-[#F2B5D4]/18">
              <Icon
                icon={
                  session.partnerRole === 'listener'
                    ? 'solar:headphones-round-sound-bold-duotone'
                    : 'solar:user-speak-rounded-bold-duotone'
                }
                className={`h-5 w-5 ${
                  session.partnerRole === 'listener' ? 'text-[#F2B5D4]' : 'text-[#D6C2FF]'
                }`}
              />
              <span
                aria-hidden="true"
                className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#2B2050] ${
                  isEnded
                    ? 'bg-[#DCD2F5]/45'
                    : isReconnecting
                      ? 'animate-ping bg-[#F2B5D4]'
                      : 'bg-[#8CE99A]'
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="truncate text-sm sm:text-base font-semibold text-[#FAF7FF]">
                  {session.partnerPersona}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-medium ${
                    session.partnerRole === 'listener'
                      ? 'bg-[#F2B5D4]/16 text-[#F2B5D4]'
                      : 'bg-[#D6C2FF]/16 text-[#D6C2FF]'
                  }`}
                >
                  {session.partnerRole === 'listener' ? 'ผู้รับฟัง' : 'ผู้ระบาย'}
                </span>
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#DCD2F5]/85">
                <span className={isEnded ? 'text-[#DCD2F5]/70' : isReconnecting ? 'text-[#F2B5D4]' : 'text-[#D6C2FF]'}>
                  {isEnded
                    ? 'จบการสนทนาแล้ว'
                    : isReconnecting
                      ? 'กำลังเชื่อมต่อใหม่...'
                      : 'กำลังออนไลน์'}
                </span>
                {session.myPersona && (
                  <span className="hidden sm:inline text-[#DCD2F5]/70">
                    · คุณคือ {session.myPersona}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Controls: Ambient Sound (sm+), Alert Sound, Report, Close */}
          <div className="flex shrink-0 items-center gap-1.5">
            <div className="hidden sm:block">
              <AmbientSoundControls compact />
            </div>

            <button
              type="button"
              onClick={() => setSoundAlertEnabled(!soundAlertEnabled)}
              aria-pressed={soundAlertEnabled}
              aria-label={soundAlertEnabled ? 'ปิดเสียงแจ้งเตือนข้อความ' : 'เปิดเสียงแจ้งเตือนข้อความ'}
              title={soundAlertEnabled ? 'ปิดเสียงแจ้งเตือน' : 'เปิดเสียงแจ้งเตือน'}
              className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-full border px-2.5 text-xs transition cursor-pointer ${
                soundAlertEnabled
                  ? 'border-[#D6C2FF]/35 bg-[#D6C2FF]/14 text-[#FAF7FF]'
                  : 'border-white/12 bg-white/5 text-[#DCD2F5]'
              }`}
            >
              <Icon
                icon={soundAlertEnabled ? 'solar:bell-bing-bold-duotone' : 'solar:bell-off-bold-duotone'}
                className={`h-4 w-4 ${soundAlertEnabled ? 'text-[#D6C2FF]' : ''}`}
              />
            </button>

            {!hasReported && (
              <button
                type="button"
                onClick={() => setReportModalOpen(true)}
                aria-label="รายงานพฤติกรรมไม่เหมาะสม"
                title="รายงานพฤติกรรมไม่เหมาะสม"
                className="inline-flex h-9 min-w-[36px] items-center justify-center gap-1 rounded-full border border-white/12 bg-white/5 px-2.5 text-xs text-[#DCD2F5] transition hover:border-[#FF8FA3]/50 hover:text-[#FAF7FF] cursor-pointer"
              >
                <Icon icon="solar:flag-2-bold-duotone" className="h-4 w-4 text-[#FF8FA3] shrink-0" />
                <span className="hidden md:inline">รายงาน</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => (isEnded ? handleConfirmClose() : setConfirmExitOpen(true))}
              aria-label={isEnded ? 'กลับหน้าจับคู่' : 'ปิดห้องสนทนา'}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#FF8FA3]/50 bg-[#FF8FA3]/16 px-3 sm:px-3.5 text-xs font-medium text-[#FAF7FF] whitespace-nowrap transition hover:bg-[#FF8FA3]/30 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-3.5 w-3.5 text-[#FF8FA3] shrink-0" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              <span>{isEnded ? 'ออก' : 'ปิดห้อง'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Chat Message Area */}
      <main
        ref={scrollContainerRef}
        onScroll={handleMessagesScroll}
        className="safe-x relative z-10 flex-1 overflow-y-auto py-4 sm:py-6"
      >
        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          className="mx-auto flex max-w-3xl flex-col"
        >
          {session.messages.map((msg, idx) => {
            const prevMsg = idx > 0 ? session.messages[idx - 1] : null;
            const sameSenderAsPrev =
              prevMsg && prevMsg.sender === msg.sender && (msg.sender === 'me' || msg.sender === 'partner');

            if (msg.sender === 'system') {
              return (
                <div key={msg.id} className="chat-msg-enter my-2.5 flex justify-center">
                  <div className="max-w-full rounded-2xl sm:rounded-full border border-white/10 bg-[#2B2050]/82 px-4 py-1.5 text-center text-[11px] sm:text-xs text-[#DCD2F5]">
                    {msg.text}
                  </div>
                </div>
              );
            }

            if (msg.sender === 'empathy') {
              return (
                <div key={msg.id} className="chat-msg-enter my-2 flex justify-center">
                  <div className="max-w-full rounded-2xl sm:rounded-full border border-[#F2B5D4]/40 bg-gradient-to-r from-[#F2B5D4]/16 via-[#D6C2FF]/16 to-[#F2B5D4]/16 px-4 py-1.5 text-center text-[11px] sm:text-xs font-medium text-[#FAF7FF] shadow-[0_4px_18px_rgba(242,181,212,0.18)]">
                    ✦ {msg.text} · <span className="tabular-nums opacity-85">{msg.timestamp}</span>
                  </div>
                </div>
              );
            }

            const isMe = msg.sender === 'me';
            return (
              <div
                key={msg.id}
                className={`chat-msg-enter flex flex-col ${isMe ? 'items-end' : 'items-start'} ${
                  sameSenderAsPrev ? 'mt-1.5' : 'mt-3.5 first:mt-0'
                }`}
              >
                {!isMe && !sameSenderAsPrev && (
                  <span className="mb-1 px-1.5 text-[11px] font-medium text-[#DCD2F5]/80">
                    {session.partnerPersona}
                  </span>
                )}
                <div
                  className={`max-w-[85%] sm:max-w-[76%] rounded-[20px] px-4 py-2.5 text-sm leading-relaxed ${
                    isMe
                      ? 'rounded-br-[6px] bg-gradient-to-br from-[#E2CEFF] to-[#CEB5FF] text-[#231645] font-medium shadow-[0_6px_20px_-6px_rgba(214,194,255,0.38)]'
                      : 'rounded-bl-[6px] border border-white/14 bg-[#443375]/92 text-[#FAF7FF] shadow-[0_6px_18px_-8px_rgba(16,10,38,0.45)]'
                  }`}
                >
                  {msg.isVoice ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] opacity-85">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                            <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a1 1 0 1 1 2 0 7 7 0 0 1-6 6.93V20h2a1 1 0 1 1 0 2H9a1 1 0 1 1 0-2h2v-2.07A7 7 0 0 1 5 11a1 1 0 1 1 2 0 5 5 0 1 0 10 0Z" />
                          </svg>
                          <span>ข้อความเสียง</span>
                        </span>
                        <span className="tabular-nums">
                          0:{String(msg.durationSec || 1).padStart(2, '0')}
                        </span>
                      </div>
                      <audio
                        controls
                        preload="metadata"
                        controlsList="nodownload noplaybackrate"
                        src={getVoiceUrl(session.roomId, msg.voiceId)}
                        className="h-9 w-52 sm:w-60 max-w-full"
                      />
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                  )}
                </div>
                <span className="mt-1 px-1.5 text-[10px] text-[#DCD2F5]/65 tabular-nums">
                  {msg.timestamp}
                </span>
              </div>
            );
          })}

          {isPartnerTyping && !isEnded && (
            <div className="mt-3 flex items-start">
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-white/12 bg-[#443375]/80 px-3.5 py-2 text-xs text-[#DCD2F5]">
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D6C2FF] animate-bounce [animation-delay:0ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F2B5D4] animate-bounce [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#CBEBFF] animate-bounce [animation-delay:300ms]" />
                </span>
                <span>{session.partnerPersona} กำลังพิมพ์...</span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {hasUnreadBelow && (
          <div className="sticky bottom-2 z-20 flex justify-center pointer-events-none">
            <button
              type="button"
              onClick={() => {
                isNearBottomRef.current = true;
                setHasUnreadBelow(false);
                bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="pointer-events-auto rounded-full border border-[#D6C2FF]/45 bg-[#2B2050]/95 px-4 py-1.5 text-xs font-medium text-[#FAF7FF] shadow-lg cursor-pointer"
            >
              ข้อความใหม่ ↓
            </button>
          </div>
        )}
      </main>

      {/* Quick Empathy Bar + Unified Pill Compose Dock */}
      <div
        className="z-20 border-t border-white/12 bg-[#2B2050]/92 backdrop-blur-xl"
        style={{ paddingBottom: 'max(0.7rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="safe-x mx-auto max-w-3xl pt-2.5 space-y-2.5">
          {isEnded ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 py-1.5">
              <span className="text-xs sm:text-sm text-[#DCD2F5]">
                ห้องสนทนานี้สิ้นสุดลงแล้ว คุณสามารถกลับไปเข้าคิวจับคู่ใหม่ได้ทุกเมื่อ
              </span>
              <button
                type="button"
                onClick={handleConfirmClose}
                className="btn-mint w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
              >
                กลับไปหน้าแรก / จับคู่ใหม่ →
              </button>
            </div>
          ) : (
            <>
              <div className="no-scrollbar flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5">
                {empathyActions.map((act) => {
                  const iconId = EMPATHY_ICON_IDS[act.id] || 'solar:heart-bold-duotone';
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => sendEmpathy(act.id)}
                      className="shrink-0 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#F2B5D4]/30 bg-[#F2B5D4]/10 px-3 py-1 text-xs text-[#FAF7FF] whitespace-nowrap transition hover:bg-[#F2B5D4]/24 cursor-pointer"
                    >
                      <Icon icon={iconId} className="h-3.5 w-3.5 text-[#F2B5D4] shrink-0" />
                      <span>{act.label}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handlePickIcebreaker}
                  title="สุ่มประโยคทักทายหรือคำถามเริ่มต้นให้เติมลงกล่องพิมพ์"
                  className="shrink-0 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D6C2FF]/35 bg-[#D6C2FF]/12 px-3 py-1 text-xs font-medium text-[#FAF7FF] whitespace-nowrap transition hover:bg-[#D6C2FF]/24 cursor-pointer"
                >
                  <Icon icon="solar:stars-minimalistic-bold-duotone" className="h-3.5 w-3.5 text-[#D6C2FF] shrink-0" />
                  <span>{session.venterMood ? `สุ่มคำทักทาย (#${session.venterMood})` : 'สุ่มคำทักทาย'}</span>
                </button>

                <div className="shrink-0 sm:hidden">
                  <AmbientSoundControls compact />
                </div>
              </div>

              {sendError && (
                <p role="alert" className="text-xs text-[#FF8FA3]">
                  {sendError}
                </p>
              )}

              {isRecording ? (
                <div className="flex items-center justify-between gap-2 rounded-[26px] border border-[#FF8FA3]/55 bg-[#3D2E6B]/95 px-4 py-2 shadow-[0_0_0_3px_rgba(255,143,163,0.14)]">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#FAF7FF]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FF8FA3] animate-ping" />
                    <span className="font-medium">กำลังอัดเสียง</span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs tabular-nums text-[#F2B5D4]">
                      0:{String(recordSec).padStart(2, '0')} / 0:30
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stopRecording(false)}
                      className="inline-flex h-9 items-center rounded-full border border-white/15 bg-white/8 px-3.5 text-xs text-[#DCD2F5] transition hover:bg-white/15 hover:text-[#FAF7FF] cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="button"
                      onClick={() => stopRecording(true)}
                      className="btn-mint inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold cursor-pointer"
                    >
                      <span>ส่งเสียง</span>
                      <Icon icon="solar:plain-2-bold-duotone" className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex items-end gap-1.5 sm:gap-2 rounded-[26px] border border-white/15 bg-[#3D2E6B]/85 p-1.5 pl-4 transition focus-within:border-[#D6C2FF]/65 focus-within:shadow-[0_0_0_3px_rgba(214,194,255,0.14)]"
                >
                  <div className="relative min-w-0 flex-1 py-1.5">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={draft}
                      onChange={handleDraftChange}
                      onKeyDown={handleTextareaKeyDown}
                      maxLength={1000}
                      placeholder={isUploadingVoice ? 'กำลังส่งข้อความเสียง...' : 'พิมพ์ความในใจของคุณตรงนี้...'}
                      disabled={isUploadingVoice}
                      className="block max-h-32 w-full resize-none bg-transparent text-base sm:text-sm text-[#FAF7FF] placeholder-[#DCD2F5]/60 outline-none disabled:opacity-60"
                    />
                    {draft.length > 800 && (
                      <span className="pointer-events-none absolute right-1 bottom-0.5 text-[10px] text-[#DCD2F5]/75 tabular-nums">
                        {draft.length}/1000
                      </span>
                    )}
                  </div>
                  {canRecordVoice && (
                    <button
                      type="button"
                      onClick={startRecording}
                      disabled={isUploadingVoice || !socketConnected}
                      aria-label="อัดข้อความเสียง (สูงสุด 30 วินาที)"
                      title="ส่งข้อความเสียง (สูงสุด 30 วิ)"
                      className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#F2B5D4] transition hover:bg-[#F2B5D4]/20 hover:text-[#FAF7FF] disabled:opacity-40 cursor-pointer"
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4.5 w-4.5" aria-hidden="true">
                        <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a1 1 0 1 1 2 0 7 7 0 0 1-6 6.93V20h2a1 1 0 1 1 0 2H9a1 1 0 1 1 0-2h2v-2.07A7 7 0 0 1 5 11a1 1 0 1 1 2 0 5 5 0 1 0 10 0Z" />
                      </svg>
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!draft.trim() || isSending || isUploadingVoice || !socketConnected}
                    aria-label="ส่งข้อความ"
                    className="btn-mint shrink-0 inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs sm:text-sm font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <span>ส่ง</span>
                    <Icon icon="solar:plain-2-bold-duotone" className="h-4 w-4 shrink-0" />
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* Report Partner Modal */}
      {reportModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setReportModalOpen(false);
          }}
          className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[#1E153B]/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
        >
          <form
            ref={reportModalRef}
            onSubmit={handleReportSubmit}
            className="modal-card-enter glass-card max-h-[90dvh] w-full max-w-md overflow-y-auto p-5 sm:p-7 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F2B5D4]/20 text-[#F2B5D4]">
                  <Icon icon="solar:flag-2-bold-duotone" className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="report-modal-title" className="text-base sm:text-lg font-semibold text-[#FAF7FF]">
                    รายงานพฤติกรรมไม่เหมาะสม
                  </h2>
                  <p className="text-xs text-[#DCD2F5]">
                    ห้องจะถูกปิดทันที และระบบจะไม่จับคู่คุณกับผู้ใช้นี้อีก
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                aria-label="ปิดหน้าต่างรายงาน"
                className="group inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/18 bg-white/8 text-[#DCD2F5] transition hover:bg-white/16 hover:text-[#FAF7FF] cursor-pointer"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div className="space-y-2">
              {reportReasons.map((r) => (
                <label
                  key={r.id}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm cursor-pointer transition ${
                    reportReason === r.id
                      ? 'border-[#F2B5D4] bg-[#F2B5D4]/15 text-[#FAF7FF]'
                      : 'border-white/12 bg-white/5 text-[#DCD2F5]'
                  }`}
                >
                  <input
                    type="radio"
                    name="reportReason"
                    value={r.id}
                    checked={reportReason === r.id}
                    onChange={() => setReportReason(r.id)}
                    className="accent-[#F2B5D4]"
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>

            <textarea
              rows={2}
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              maxLength={240}
              placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ)..."
              className="w-full rounded-2xl border border-white/15 bg-[#2E2256]/75 px-3.5 py-2.5 text-base sm:text-sm text-[#FAF7FF] placeholder-[#DCD2F5]/60 outline-none focus:border-[#F2B5D4]"
            />

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-[#FAF7FF] hover:bg-white/12 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#FF8FA3] px-5 py-2 text-sm font-semibold text-[#2E2256] hover:brightness-105 cursor-pointer"
              >
                ส่งรายงานและปิดห้อง
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Exit Modal */}
      {confirmExitOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmExitOpen(false);
          }}
          className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[#1E153B]/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-modal-title"
        >
          <div ref={exitModalRef} className="modal-card-enter glass-card max-h-[90dvh] w-full max-w-md overflow-y-auto p-5 sm:p-7 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FF8FA3]/20 text-[#FF8FA3]">
                <Icon icon="solar:danger-triangle-bold-duotone" className="h-6 w-6" />
              </div>
              <div>
                <h2 id="exit-modal-title" className="text-base sm:text-lg font-semibold text-[#FAF7FF]">
                  ยืนยันการปิดห้องสนทนา?
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#DCD2F5]">
                  เมื่อปิดห้องสนทนาแล้ว ข้อความทั้งหมดจะถูกลบทันที และคุณจะไม่สามารถกลับเข้ามาคุยกับคู่สนทนาคนเดิมในห้องนี้ได้อีก
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="rounded-full border border-white/15 bg-white/5 px-5 py-2 text-sm text-[#FAF7FF] transition hover:bg-white/12 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmClose}
                className="rounded-full bg-[#FF8FA3] px-5 py-2 text-sm font-semibold text-[#2E2256] transition hover:brightness-105 cursor-pointer"
              >
                ยืนยันปิดห้อง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
