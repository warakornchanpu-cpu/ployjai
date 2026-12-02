import React, { useEffect, useRef } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { useApp } from '../context/AppContext';
import { soundEngine } from '../services/soundEngine';
import AmbientSoundControls from '../components/AmbientSoundControls';

export default function PreChatPage() {
  const navigate = useNavigate();
  const { chat } = useApp();

  const {
    selectedRole,
    setSelectedRole,
    selectedMood,
    queueState,
    queueCounts,
    soundAlertEnabled,
    setSoundAlertEnabled,
    socketConnected,
    socketError,
    session,
    moderationNotice,
    startQueue,
    cancelQueue,
  } = chat;

  const hasActiveRoom = Boolean(session && !session.closedPermanently && !session.partnerLeft);
  const isBanned = moderationNotice?.type === 'banned';
  const isQueuing = queueState === 'queuing';

  // Cancel matchmaking queue if user hits browser Back or navigates away while still waiting
  const stillQueuingRef = useRef(false);
  stillQueuingRef.current = isQueuing && !hasActiveRoom;
  useEffect(() => {
    return () => {
      if (stillQueuingRef.current) {
        cancelQueue();
      }
    };
  }, [cancelQueue]);

  if (hasActiveRoom) {
    return <Navigate to={session.myRole === 'listener' ? '/vchat' : '/chat'} replace />;
  }

  const handleSelectRole = (nextRole) => {
    if (nextRole === selectedRole) return;
    if (isQueuing) {
      startQueue(nextRole, selectedMood);
    } else {
      setSelectedRole(nextRole);
    }
  };

  const handleReadyToMatch = () => {
    if (!socketConnected) return;
    // Unlock Web Audio on explicit user gesture so match chime plays reliably on iOS/Safari
    soundEngine.ensureContext();
    startQueue(selectedRole, selectedMood);
  };

  const handleCancelQueue = () => {
    cancelQueue();
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {/* Minimal Top Bar ONLY */}
      <header className="safe-top border-b border-[#C8B6FF]/12 bg-[#291E4E]/75 backdrop-blur-xl">
        <div className="safe-x mx-auto flex max-w-6xl items-center justify-between gap-2 py-3">
          <Link
            to="/"
            onClick={() => cancelQueue()}
            aria-label="PloiJai หน้าแรก"
            className="inline-flex min-w-0 items-center text-[#FAF7FF]"
          >
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="PloiJai"
              className="h-8 sm:h-9 w-auto shrink-0 object-contain drop-shadow-[0_0_12px_rgba(244,235,255,0.55)]"
            />
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <AmbientSoundControls compact />

            <Link
              to="/"
              viewTransition
              onClick={() => cancelQueue()}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/6 px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-[#FAF7FF] transition hover:bg-white/12"
            >
              <Icon icon="solar:home-2-bold-duotone" className="h-4 w-4 text-[#D6C2FF]" />
              <span>หน้าแรก</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="safe-x safe-bottom compact-short-vh mx-auto flex w-full max-w-xl flex-1 items-center justify-center py-6 sm:py-10">
        {isBanned ? (
          <div className="glass-card w-full p-6 sm:p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2B5D4]/20 text-[#F2B5D4]">
              <Icon icon="solar:danger-triangle-bold-duotone" className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-bold text-[#FAF7FF]">ไม่สามารถเข้าคิวจับคู่ได้</h1>
            <p className="text-xs sm:text-sm leading-relaxed text-[#DCD2F5]">
              {moderationNotice.text}
            </p>
            <button
              type="button"
              onClick={() => navigate('/', { replace: true })}
              className="btn-mint px-6 py-2.5 text-sm cursor-pointer"
            >
              กลับหน้าแรก
            </button>
          </div>
        ) : (
          /* Single Streamlined Matchmaking Lounge Card */
          <div className="glass-card w-full p-6 sm:p-8 text-center space-y-6">
            {/* Inline 1-Click Role Switcher Pill */}
            <div className="inline-flex w-full sm:w-auto rounded-full border border-[#C8B6FF]/16 bg-[#32245E]/70 p-1">
              <button
                type="button"
                onClick={() => handleSelectRole('venter')}
                className={`flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
                  selectedRole === 'venter'
                    ? 'bg-[#D6C2FF] text-[#291E4E] shadow-[0_4px_14px_rgba(214,194,255,0.35)]'
                    : 'text-[#DCD2F5] hover:text-[#FAF7FF]'
                }`}
              >
                <Icon icon="solar:user-speak-rounded-bold-duotone" className="h-4 w-4" />
                <span>ผู้ระบาย ({queueCounts.venters})</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectRole('listener')}
                className={`flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
                  selectedRole === 'listener'
                    ? 'bg-[#F2B5D4] text-[#291E4E] shadow-[0_4px_14px_rgba(242,181,212,0.35)]'
                    : 'text-[#DCD2F5] hover:text-[#FAF7FF]'
                }`}
              >
                <Icon icon="solar:headphones-round-sound-bold-duotone" className="h-4 w-4" />
                <span>ผู้รับฟัง ({queueCounts.listeners})</span>
              </button>
            </div>

            {/* Status Orb */}
            <div className="relative mx-auto flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center">
              {isQueuing && (
                <>
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#D6C2FF]/20" />
                  <span className="absolute inset-3 animate-pulse rounded-full bg-[#F2B5D4]/20" />
                </>
              )}
              <div className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border border-[#D6C2FF]/45 bg-[#291E4E] text-[#D6C2FF]">
                {isQueuing ? (
                  <Icon icon="solar:refresh-bold-duotone" className="h-7 w-7 sm:h-8 sm:w-8 animate-spin" />
                ) : (
                  <Icon
                    icon={selectedRole === 'listener' ? 'solar:headphones-round-sound-bold-duotone' : 'solar:user-speak-rounded-bold-duotone'}
                    className={`h-7 w-7 sm:h-8 sm:w-8 ${
                      selectedRole === 'listener' ? 'text-[#F2B5D4]' : 'text-[#D6C2FF]'
                    }`}
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-lg sm:text-2xl font-bold text-[#FAF7FF]">
                {!socketConnected
                  ? socketError
                    ? 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้'
                    : 'กำลังเชื่อมต่อเซิร์ฟเวอร์...'
                  : isQueuing
                    ? `กำลังค้นหา${selectedRole === 'listener' ? 'ผู้ระบาย' : 'ผู้รับฟัง'}ให้คุณ...`
                    : 'พร้อมเริ่มการสนทนาแล้วหรือยัง?'}
              </h1>
              <p className="text-xs sm:text-sm text-[#DCD2F5]">
                {!socketConnected
                  ? 'ระบบกำลังลองเชื่อมต่อใหม่อัตโนมัติ เมื่อเชื่อมต่อสำเร็จคุณสามารถกดพร้อมจับคู่ได้ทันที'
                  : isQueuing
                    ? `จัดลำดับตามคิวก่อน-หลัง (FIFO)${selectedMood ? ` · ความรู้สึกของคุณ: #${selectedMood}` : ''} · พาเข้าห้องสนทนาอัตโนมัติทันทีที่จับคู่สำเร็จ`
                    : `บทบาทที่เลือก: ${selectedRole === 'listener' ? 'ผู้รับฟัง' : 'ผู้ระบาย'}${selectedMood ? ` · #${selectedMood}` : ''} · กดปุ่มด้านล่างเพื่อเข้าคิวจับคู่แบบนิรนาม 1 ต่อ 1`}
              </p>
            </div>

            {/* Live Queue Counters */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl glass-subcard p-3.5 sm:p-4">
              <div className="space-y-1 border-r border-[#C8B6FF]/12 pr-2">
                <div className="text-xs text-[#DCD2F5]">ผู้ระบายรอ</div>
                <div className="text-lg sm:text-xl font-bold text-[#D6C2FF] tabular-nums">
                  {queueCounts.venters} คน
                </div>
              </div>
              <div className="space-y-1 pl-2">
                <div className="text-xs text-[#DCD2F5]">ผู้รับฟังรอ</div>
                <div className="text-lg sm:text-xl font-bold text-[#F2B5D4] tabular-nums">
                  {queueCounts.listeners} คน
                </div>
              </div>
            </div>

            {/* Primary Ready / Cancel Action + Notification Sound Toggle */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 pt-1">
              {!isQueuing ? (
                <button
                  type="button"
                  disabled={!socketConnected}
                  onClick={handleReadyToMatch}
                  className="btn-mint w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold disabled:opacity-45 cursor-pointer"
                >
                  <Icon icon="solar:stars-minimalistic-bold-duotone" className="h-4 w-4" />
                  <span>พร้อมจับคู่</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCancelQueue}
                  className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full border border-[#F2B5D4]/45 bg-[#F2B5D4]/15 px-5 py-2.5 text-xs sm:text-sm font-medium text-[#FAF7FF] transition hover:bg-[#F2B5D4]/30 cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4 text-[#F2B5D4] shrink-0" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                  <span>ยกเลิกคิว</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSoundAlertEnabled(!soundAlertEnabled)}
                aria-pressed={soundAlertEnabled}
                className={`w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs sm:text-sm transition cursor-pointer ${
                  soundAlertEnabled
                    ? 'border-[#D6C2FF]/45 bg-[#D6C2FF]/15 text-[#FAF7FF]'
                    : 'glass-subcard text-[#DCD2F5]'
                }`}
              >
                <Icon
                  icon={soundAlertEnabled ? 'solar:bell-bing-bold-duotone' : 'solar:bell-off-bold-duotone'}
                  className={`h-4 w-4 ${soundAlertEnabled ? 'text-[#D6C2FF]' : 'text-[#DCD2F5]'}`}
                />
                <span>เสียงเตือนจับคู่: {soundAlertEnabled ? 'เปิด' : 'ปิด'}</span>
              </button>
            </div>

            {/* Quick Listener Guide — helps new listeners give warm, non-judgmental support */}
            {selectedRole === 'listener' && (
              <div className="rounded-2xl border border-[#F2B5D4]/25 bg-[#F2B5D4]/8 p-3.5 text-left space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F2B5D4]">
                  <Icon icon="solar:heart-bold-duotone" className="h-4 w-4 shrink-0" />
                  <span>แนวทางรับฟังสั้นๆ 3 ข้อ</span>
                </div>
                <ul className="space-y-1 text-[11px] sm:text-xs leading-relaxed text-[#DCD2F5]">
                  <li>· รับฟังอย่างตั้งใจโดยไม่ตัดสินหรือเปรียบเทียบกับเรื่องของใคร</li>
                  <li>· ไม่ต้องรีบแนะนำทางออก แค่สะท้อนว่าเข้าใจความรู้สึกเขาก็ช่วยได้มากแล้ว</li>
                  <li>· หากอีกฝ่ายส่งสัญญาณเสี่ยงทำร้ายตัวเอง แนะนำให้โทรสายด่วน 1323 อย่างอ่อนโยน</li>
                </ul>
              </div>
            )}

            {/* Compact Mental Health Safety Notice */}
            <p className="border-t border-white/10 pt-3.5 text-[11px] leading-relaxed text-[#DCD2F5]/85">
              พื้นที่รับฟังระหว่างผู้ใช้งานทั่วไป ไม่ใช่บริการทางการแพทย์ · หากต้องการความช่วยเหลือเร่งด่วน โทร{' '}
              <a href="tel:1323" className="font-semibold text-[#D6C2FF] underline">
                สายด่วนสุขภาพจิต 1323
              </a>{' '}
              (24 ชม.)
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
