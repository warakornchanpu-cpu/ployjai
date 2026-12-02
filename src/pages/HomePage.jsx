import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import LofiWindowScene from '../components/LofiWindowScene';
import VentToVoidModal from '../components/VentToVoidModal';
import { useApp } from '../context/AppContext';

const MOOD_TAGS = [
  { label: 'เหนื่อย', icon: 'solar:battery-low-minimalistic-bold-duotone' },
  { label: 'เหงา', icon: 'solar:cloudy-moon-bold-duotone' },
  { label: 'เครียด', icon: 'solar:cloud-storm-bold-duotone' },
];

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour >= 22 || hour < 5) {
    return 'ดึกแล้วยังไม่นอนเหรอ แวะมานั่งพักริมหน้าต่าง ฟังเสียงฝนเบาๆ แล้วปล่อยใจเล่าให้คนแปลกหน้าที่พร้อมรับฟังโดยไม่ตัดสิน หรืออาสาเป็นเพื่อนรับฟังใครสักคน';
  }
  if (hour < 12) {
    return 'เช้านี้มีเรื่องค้างคาใจอยู่ไหม แวะมาพักหายใจสักครู่ แล้วเล่าให้คนแปลกหน้าที่พร้อมรับฟังโดยไม่ตัดสิน หรืออาสาเป็นเพื่อนรับฟังใครสักคน';
  }
  if (hour < 18) {
    return 'วันนี้เหนื่อยมากไหม แวะมานั่งพักใจสักแป๊บ ฟังเสียงฝนเบาๆ แล้วปล่อยใจเล่าให้คนแปลกหน้าที่พร้อมรับฟังโดยไม่ตัดสิน หรืออาสาเป็นเพื่อนรับฟังใครสักคน';
  }
  return 'ไม่ว่าวันนี้จะเหนื่อยล้ามาจากไหน แวะมานั่งพักริมหน้าต่าง ฟังเสียงฝนเบาๆ แล้วปล่อยใจเล่าให้คนแปลกหน้าที่พร้อมรับฟังโดยไม่ตัดสิน หรืออาสาเป็นเพื่อนรับฟังใครสักคน';
}

export default function HomePage() {
  const navigate = useNavigate();
  const { chat } = useApp();
  const [voidModalOpen, setVoidModalOpen] = useState(false);

  const {
    selectedRole,
    setSelectedRole,
    selectedMood,
    setSelectedMood,
    queueCounts,
    activeRooms,
    session,
    moderationNotice,
    clearModerationNotice,
  } = chat;

  const hasActiveRoom = Boolean(session && !session.closedPermanently && !session.partnerLeft);

  const handleStartChat = () => {
    if (hasActiveRoom) {
      navigate(session.myRole === 'listener' ? '/vchat' : '/chat', { viewTransition: true });
      return;
    }
    navigate('/prechat', { viewTransition: true });
  };

  const toggleMood = (tag) => {
    setSelectedMood(selectedMood === tag ? null : tag);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navbar />

      <main className="safe-x compact-short-vh mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center py-3 sm:py-6 lg:py-8">
        {moderationNotice && (
          <div
            role="status"
            className={`mb-5 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm backdrop-blur-md ${
              moderationNotice.type === 'banned'
                ? 'border-[#F2B5D4]/55 bg-[#F2B5D4]/18 text-[#FAF7FF]'
                : 'border-[#D6C2FF]/45 bg-[#D6C2FF]/14 text-[#FAF7FF]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon
                icon={
                  moderationNotice.type === 'banned'
                    ? 'solar:danger-triangle-bold-duotone'
                    : 'solar:shield-check-bold-duotone'
                }
                className={`h-5 w-5 shrink-0 ${
                  moderationNotice.type === 'banned' ? 'text-[#F2B5D4]' : 'text-[#D6C2FF]'
                }`}
              />
              <span>{moderationNotice.text}</span>
            </div>
            <button
              type="button"
              onClick={clearModerationNotice}
              aria-label="ปิดข้อความแจ้งเตือน"
              className="group inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#DCD2F5] transition hover:bg-white/16 hover:text-[#FAF7FF] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-90" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        )}

        {/* Adaptive 2-Column Hero (Mobile & Tablet < 1024px: Headline -> Role/CTA -> Scene; Desktop lg+: 2-Column) */}
        <section className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-4">
          {/* Headline */}
          <div className="space-y-2.5 lg:col-span-7 lg:row-start-1">
            <h1 className="text-balance text-[clamp(1.5rem,2.6vw,2.35rem)] font-bold leading-snug tracking-tight text-[#FAF7FF]">
              พื้นที่ปลอดภัย...{' '}
              <span className="text-[#D6C2FF]">สำหรับทุกเรื่องที่พูดกับใครไม่ได้</span>
            </h1>

            <p className="max-w-2xl text-xs sm:text-sm lg:text-[15px] leading-relaxed text-[#DCD2F5]">
              {getTimeGreeting()}
            </p>
          </div>

          {/* Role & Mood CTA Card — stacks cleanly on mobile/tablet, right column on lg+ */}
          <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:row-span-2 lg:self-center">
            <div className="glass-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-semibold text-[#FAF7FF]">
                  คืนนี้คุณอยากเข้ามาในบทบาทไหน?
                </h2>
                {activeRooms > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6C2FF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#D6C2FF] tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D6C2FF]" />
                    กำลังคุยอยู่ {activeRooms} คู่
                  </span>
                )}
              </div>

              {/* Role Selection Cards */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                <button
                  type="button"
                  onClick={() => setSelectedRole('venter')}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition duration-200 cursor-pointer ${
                    selectedRole === 'venter'
                      ? 'border-[#D6C2FF]/75 bg-gradient-to-br from-[#D6C2FF]/18 to-[#58468C]/28 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_12px_28px_-8px_rgba(214,194,255,0.25)]'
                      : 'glass-subcard hover:border-[#C8B6FF]/30'
                  }`}
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D6C2FF]/20 text-[#D6C2FF]">
                    <Icon icon="solar:user-speak-rounded-bold-duotone" className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-sm sm:text-base font-semibold text-[#FAF7FF]">
                        อยากระบาย
                      </span>
                      {queueCounts.venters > 0 && (
                        <span className="rounded-full bg-[#D6C2FF]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#D6C2FF] tabular-nums">
                          รอคุย {queueCounts.venters} คน
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#DCD2F5]">
                      เล่าเรื่องหนักใจแบบนิรนาม 1 ต่อ 1 ไม่มีการบันทึกประวัติ
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedRole('listener')}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition duration-200 cursor-pointer ${
                    selectedRole === 'listener'
                      ? 'border-[#F2B5D4]/75 bg-gradient-to-br from-[#F2B5D4]/20 to-[#58468C]/28 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_12px_28px_-8px_rgba(242,181,212,0.28)]'
                      : 'glass-subcard hover:border-[#C8B6FF]/30'
                  }`}
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F2B5D4]/20 text-[#F2B5D4]">
                    <Icon icon="solar:headphones-round-sound-bold-duotone" className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-sm sm:text-base font-semibold text-[#FAF7FF]">
                        พร้อมรับฟัง
                      </span>
                      {queueCounts.listeners > 0 && (
                        <span className="rounded-full bg-[#F2B5D4]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#F2B5D4] tabular-nums">
                          รอรับฟัง {queueCounts.listeners} คน
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#DCD2F5]">
                      ส่งต่อความอบอุ่นด้วยการเป็นเพื่อนรับฟังอย่างเข้าใจและไม่ตัดสิน
                    </p>
                  </div>
                </button>
              </div>

              {/* Optional Mood Tags */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[#DCD2F5]">
                  <span>ความรู้สึกตอนนี้ (ไม่บังคับ)</span>
                  {selectedMood && (
                    <button
                      type="button"
                      onClick={() => setSelectedMood(null)}
                      className="text-[#D6C2FF] hover:underline cursor-pointer"
                    >
                      ล้างค่า
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {MOOD_TAGS.map(({ label, icon }) => {
                    const active = selectedMood === label;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => toggleMood(label)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'bg-[#F2B5D4] text-[#18122B] shadow-[0_6px_16px_-4px_rgba(242,181,212,0.45)]'
                            : 'glass-subcard text-[#FAF7FF] hover:border-[#C8B6FF]/35'
                        }`}
                      >
                        <Icon icon={icon} className="h-3.5 w-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary Action + Quiet Secondary Action */}
              <div className="space-y-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleStartChat}
                  className="btn-mint w-full flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base cursor-pointer"
                >
                  <Icon icon="solar:chat-round-dots-bold-duotone" className="h-5 w-5 shrink-0" />
                  <span>
                    {hasActiveRoom
                      ? 'กลับเข้าห้องสนทนาที่คุยค้างอยู่'
                      : selectedRole === 'listener'
                        ? 'เริ่มจับคู่ในฐานะผู้รับฟัง'
                        : 'เริ่มแชทเลย'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setVoidModalOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs text-[#DCD2F5] transition hover:bg-white/6 hover:text-[#FAF7FF] cursor-pointer"
                >
                  <Icon icon="solar:balloon-bold-duotone" className="h-4 w-4 text-[#F2B5D4] shrink-0" />
                  <span>หรือลองปล่อยลอยฟ้าคนเดียว (ไม่ต้องจับคู่)</span>
                </button>
              </div>

              {/* Trust Footnote */}
              <div className="flex items-center justify-center gap-2 border-t border-[#C8B6FF]/12 pt-3 text-[11px] sm:text-xs text-[#DCD2F5] text-center">
                <Icon icon="solar:shield-check-bold-duotone" className="h-4 w-4 text-[#D6C2FF] shrink-0" />
                <span>ไม่ต้องสมัครสมาชิก · ปกปิดตัวตน 100% · ปิดห้องแล้วข้อความหายถาวร</span>
              </div>
            </div>
          </div>

          {/* Companion Cats Ambient Window Scene */}
          <div className="lg:col-span-7 lg:row-start-2">
            <LofiWindowScene />
          </div>
        </section>

        {/* Support Us Callout Banner */}
        <section className="mt-8 sm:mt-10 lg:mt-12">
          <div className="glass-card flex flex-col items-center justify-between gap-4 px-5 py-5 sm:flex-row sm:px-7">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F2B5D4]/20 text-[#F2B5D4]">
                <Icon icon="solar:hand-heart-bold-duotone" className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-[#FAF7FF]">
                  ร่วมต่อลมหายใจให้พื้นที่ปลอดภัยแห่งนี้เปิดอยู่ได้ทุกคืน
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-[#DCD2F5]">
                  PloiJai เปิดให้ใช้งานฟรีโดยไม่มีโฆษณา ทุกการสนับสนุนถูกนำไปใช้เป็นค่าเซิร์ฟเวอร์ ค่าโดเมน และแบ่งปันเป็นค่าอาหารให้น้องแมวจรครับ
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/supportus', { viewTransition: true })}
              className="btn-rose w-full sm:w-auto shrink-0 px-6 py-2.5 text-xs sm:text-sm font-medium cursor-pointer"
            >
              สนับสนุนเรา
            </button>
          </div>
        </section>
      </main>

      <Footer />

      <VentToVoidModal isOpen={voidModalOpen} onClose={() => setVoidModalOpen(false)} />
    </div>
  );
}
