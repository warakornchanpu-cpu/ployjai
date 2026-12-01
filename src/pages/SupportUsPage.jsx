import React, { useState } from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const ACCOUNT_NUMBER = '186-8-75549-7';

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

      <main className="safe-x mx-auto w-full max-w-3xl flex-1 py-8 sm:py-12">
        <div className="mb-8 text-center space-y-2.5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2B5D4]/20 text-[#F2B5D4]">
            <Icon icon="solar:hand-heart-bold-duotone" className="h-7 w-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#FAF7FF]">สนับสนุน PloiJai (ปล่อยใจ)</h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#DCD2F5]">
            ขอบคุณที่ร่วมเป็นส่วนหนึ่งในการดูแลพื้นที่รับฟังแห่งนี้นะครับ ทุกยอดสนับสนุนจะถูกนำไปใช้เป็นค่าเช่าเซิร์ฟเวอร์
            ค่าโดเมน และการพัฒนาระบบให้เปิดใช้งานได้ฟรีโดยไม่มีโฆษณาคั่นใจ
          </p>
        </div>

        {/* Donation Card */}
        <div className="glass-card p-6 sm:p-8">
          <div className="grid grid-cols-1 items-center gap-7 md:grid-cols-12">
            {/* Bank Info */}
            <div className="space-y-4 md:col-span-7">
              <div className="inline-flex items-center gap-3 rounded-2xl border border-white/12 bg-[#2E2256]/65 px-4 py-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#138F2D] text-[11px] font-bold text-white shadow-sm">
                  K+
                </span>
                <div>
                  <div className="text-xs text-[#DCD2F5]">ธนาคารกสิกรไทย (Kasikornbank)</div>
                  <div className="text-sm font-semibold text-[#FAF7FF]">ประเภทออมทรัพย์</div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-[#DCD2F5]">เลขที่บัญชี</div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-2xl font-bold tracking-wider text-[#D6C2FF] tabular-nums">
                    {ACCOUNT_NUMBER}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D6C2FF]/40 bg-[#D6C2FF]/15 px-3.5 py-1.5 text-xs font-medium text-[#FAF7FF] transition hover:bg-[#D6C2FF]/28 cursor-pointer"
                  >
                    <Icon
                      icon={copyStatus === 'copied' ? 'solar:check-circle-bold-duotone' : 'solar:copy-bold-duotone'}
                      className="h-4 w-4 text-[#D6C2FF]"
                    />
                    <span>
                      {copyStatus === 'copied'
                        ? 'คัดลอกแล้ว!'
                        : copyStatus === 'failed'
                          ? 'คัดลอกไม่สำเร็จ (กรุณาคัดลอกเอง)'
                          : 'คัดลอกเลขบัญชี'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-0.5 pt-1">
                <div className="text-xs text-[#DCD2F5]">ชื่อบัญชี</div>
                <div className="text-base font-medium text-[#FAF7FF]">
                  นาย วรากร จันทร์ภู่
                </div>
              </div>
            </div>

            {/* Real PromptPay QR Image */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/15 bg-[#2E2256]/70 p-4 text-center md:col-span-5">
              <div className="mb-3 overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_10px_28px_rgba(18,12,42,0.45)]">
                <img
                  src={`${import.meta.env.BASE_URL}promptpay-qr.jpg`}
                  alt="PromptPay QR ธนาคารกสิกรไทย นาย วรากร จันทร์ภู่"
                  className="w-48 sm:w-52 h-auto rounded-xl object-contain"
                />
              </div>
              <span className="text-xs text-[#DCD2F5]">สแกนผ่านแอปธนาคารได้ทุกธนาคาร</span>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
