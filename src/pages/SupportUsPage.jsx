import React, { useState } from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const ACCOUNT_NUMBER = '859-4-02351-8';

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
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4E2A84] text-xs font-bold text-white">
                  SCB
                </span>
                <div>
                  <div className="text-xs text-[#DCD2F5]">ธนาคารไทยพาณิชย์ (Siam Commercial Bank)</div>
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
                  โครงการปล่อยใจ (PloiJai Community Care)
                </div>
              </div>
            </div>

            {/* PromptPay QR Placeholder */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/12 bg-[#2E2256]/70 p-5 text-center md:col-span-5">
              <div className="mb-3 flex h-36 w-36 flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6C2FF]/45 bg-[#47367A]/60 p-3 text-[#D6C2FF]">
                <Icon icon="solar:qr-code-bold-duotone" className="h-16 w-16" />
                <span className="mt-2 text-[11px] text-[#DCD2F5]">PromptPay QR Placeholder</span>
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
