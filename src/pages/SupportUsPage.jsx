import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const ACCOUNT_NUMBER = '186-8-75549-7';

function KBankLogo() {
  return (
    <svg
      viewBox="0 0 44 44"
      className="h-11 w-11 shrink-0 rounded-xl shadow-[0_6px_16px_rgba(19,143,45,0.38)]"
      role="img"
      aria-label="โลโก้ธนาคารกสิกรไทย K+"
    >
      <defs>
        <linearGradient id="kbankBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#19A936" />
          <stop offset="100%" stopColor="#0E7322" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="11" fill="url(#kbankBg)" />
      <rect x="0.75" y="0.75" width="42.5" height="42.5" rx="10.25" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      {/* Bold geometric K */}
      <path
        d="M11 12.5h4.2v8.2l7.2-8.2h5.2l-7.9 8.9 8.5 10.1h-5.4l-6.4-7.8-1.2 1.3v6.5H11V12.5z"
        fill="#FFFFFF"
      />
      {/* Signature K+ Plus Accent */}
      <path
        d="M31.6 14.2h2.6v3.6h3.6v2.6h-3.6V24h-2.6v-3.6H28v-2.6h3.6v-3.6z"
        fill="#A7F3B8"
      />
    </svg>
  );
}

const TRANSPARENCY_ITEMS = [
  { icon: 'solar:shield-check-bold-duotone', text: 'ค่าเช่าเซิร์ฟเวอร์ & ฐานข้อมูล' },
  { icon: 'solar:stars-minimalistic-bold-duotone', text: 'ค่าต่ออายุโดเมนรายปี' },
  { icon: 'solar:hand-heart-bold-duotone', text: 'แบ่งปันเป็นค่าอาหารให้น้องแมวจร' },
  { icon: 'solar:heart-bold-duotone', text: 'เปิดใช้ฟรี ไม่มีโฆษณา 100%' },
];

export default function SupportUsPage() {
  const [copyStatus, setCopyStatus] = useState('idle'); // 'idle' | 'copied' | 'failed'

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ACCOUNT_NUMBER.replace(/-/g, ''));
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
    setTimeout(() => setCopyStatus('idle'), 2400);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navbar />

      <main className="safe-x mx-auto w-full max-w-4xl flex-1 py-6 sm:py-10 lg:py-12">
        {/* Warm Editorial Header */}
        <div className="mb-7 sm:mb-9 text-center space-y-3">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl border border-[#F2B5D4]/30 bg-[#F2B5D4]/16 text-[#F2B5D4] shadow-[0_8px_24px_-6px_rgba(242,181,212,0.35)]">
            <Icon icon="solar:hand-heart-bold-duotone" className="h-7 w-7" />
          </div>
          <h1 className="text-balance text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#FAF7FF]">
            ร่วมต่อลมหายใจให้ <span className="text-[#D6C2FF]">PloiJai</span>
          </h1>
          <p className="mx-auto max-w-xl text-xs sm:text-sm lg:text-[15px] leading-relaxed text-[#DCD2F5]">
            ขอบคุณที่ร่วมเป็นส่วนหนึ่งในการดูแลพื้นที่รับฟังยามค่ำคืนแห่งนี้นะครับ
            ทุกยอดสนับสนุนจะถูกนำไปดูแลค่าเซิร์ฟเวอร์ ค่าโดเมน และแบ่งปันเป็นค่าอาหารให้น้องแมวจรด้วยครับ
          </p>
        </div>

        {/* Main Support Card */}
        <div className="glass-card overflow-hidden p-5 sm:p-8">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8">
            {/* Left: Bank Details & Transparency */}
            <div className="space-y-5 md:col-span-7">
              {/* Bank Identity */}
              <div className="inline-flex items-center gap-3.5 rounded-2xl border border-white/12 bg-[#2B2050]/75 px-4 py-2.5">
                <KBankLogo />
                <div>
                  <div className="text-sm sm:text-base font-semibold text-[#FAF7FF]">ธนาคารกสิกรไทย</div>
                  <div className="text-xs text-[#DCD2F5]">บัญชีออมทรัพย์ · K PLUS / PromptPay</div>
                </div>
              </div>

              {/* Account Number Highlight Box */}
              <div className="rounded-2xl border border-[#D6C2FF]/25 bg-[#2B2050]/65 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#DCD2F5]">เลขที่บัญชี</span>
                  <span className="text-[11px] text-[#D6C2FF]/85">พร้อมเพย์ / โอนผ่านแอป</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-2xl sm:text-[1.75rem] font-bold tracking-wider text-[#FAF7FF] tabular-nums">
                    {ACCOUNT_NUMBER}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="btn-mint inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Icon
                      icon={copyStatus === 'copied' ? 'solar:check-circle-bold-duotone' : 'solar:copy-bold-duotone'}
                      className="h-4 w-4 shrink-0"
                    />
                    <span>
                      {copyStatus === 'copied'
                        ? 'คัดลอกแล้ว!'
                        : copyStatus === 'failed'
                          ? 'คัดลอกไม่สำเร็จ'
                          : 'คัดลอกเลขบัญชี'}
                    </span>
                  </button>
                </div>

                <div className="border-t border-white/10 pt-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="text-[#DCD2F5]">ชื่อบัญชี</span>
                  <span className="font-semibold text-[#FAF7FF]">นาย วรากร จันทร์ภู่</span>
                </div>
              </div>

              {/* Quiet Transparency Points */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 text-xs text-[#DCD2F5]">
                {TRANSPARENCY_ITEMS.map(({ icon, text }) => (
                  <span key={text} className="inline-flex items-center gap-1.5">
                    <Icon icon={icon} className="h-4 w-4 text-[#D6C2FF] shrink-0" />
                    <span>{text}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Right: Tightly-Fitted High-Contrast PromptPay QR for Effortless Scanning */}
            <div className="flex flex-col items-center justify-center rounded-3xl border border-white/14 bg-gradient-to-b from-[#3A2B68]/75 to-[#261B49]/90 p-5 text-center md:col-span-5">
              <div className="mb-3.5 w-full max-w-[248px] overflow-hidden rounded-2xl bg-white shadow-[0_14px_34px_rgba(14,8,34,0.48)]">
                <div className="flex items-center justify-center gap-1.5 bg-[#113F67] px-3 py-2 text-[11px] font-semibold tracking-wide text-white">
                  <span className="inline-block h-2 w-2 rounded-xs bg-[#2AC79B]" aria-hidden="true" />
                  <span>THAI QR PAYMENT · PromptPay</span>
                </div>
                <div className="p-3">
                  <img
                    src={`${import.meta.env.BASE_URL}promptpay-qr-scan.png`}
                    alt="PromptPay QR ธนาคารกสิกรไทย นาย วรากร จันทร์ภู่"
                    className="mx-auto aspect-square w-full max-w-[216px] object-contain"
                  />
                </div>
              </div>

              <p className="text-xs font-medium text-[#FAF7FF]">สแกนได้ทุกแอปธนาคาร</p>
              <p className="mt-0.5 text-[11px] text-[#DCD2F5]/85">นาย วรากร จันทร์ภู่ · 186-8-75549-7</p>

              <a
                href={`${import.meta.env.BASE_URL}promptpay-qr.jpg`}
                download="ploijai-promptpay-qr.jpg"
                className="mt-3.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D6C2FF]/35 bg-[#D6C2FF]/12 px-4 py-1.5 text-xs font-medium text-[#FAF7FF] transition hover:bg-[#D6C2FF]/24"
              >
                <Icon icon="solar:square-top-down-bold-duotone" className="h-3.5 w-3.5 text-[#D6C2FF]" />
                <span>บันทึกรูป QR ไว้สแกน</span>
              </a>
            </div>
          </div>
        </div>

        {/* Gentle Closing Gratitude */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#2E2256]/55 px-5 py-4 text-center sm:text-left">
          <p className="text-xs sm:text-sm text-[#DCD2F5]">
            แค่แวะมาพักใจหรือบอกต่อพื้นที่นี้ให้เพื่อนที่กำลังเหนื่อย ก็เป็นกำลังใจที่ยิ่งใหญ่มากแล้วครับ
          </p>
          <Link
            to="/prechat"
            viewTransition
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium text-[#FAF7FF] transition hover:bg-white/15"
          >
            <Icon icon="solar:chat-round-dots-bold-duotone" className="h-4 w-4 text-[#D6C2FF]" />
            <span>ไปหน้าจับคู่แชท</span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
