import React, { useState } from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const CONTACT_EMAIL = 'ploijai.com@gmail.com';

export default function ContactUsPage() {
  const [copyStatus, setCopyStatus] = useState('idle'); // 'idle' | 'copied' | 'failed'

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
    setTimeout(() => setCopyStatus('idle'), 2400);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navbar />

      <main className="safe-x mx-auto flex w-full max-w-2xl flex-1 items-center py-8 sm:py-12">
        <div className="glass-card w-full p-7 sm:p-10 text-center space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D6C2FF]/18 text-[#D6C2FF]">
            <Icon icon="solar:letter-bold-duotone" className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#FAF7FF]">ติดต่อเรา</h1>
            <p className="text-sm text-[#DCD2F5]">
              พบปัญหาการใช้งาน ข้อเสนอแนะ หรือต้องการแจ้งเหตุไม่เหมาะสม สามารถติดต่อผู้ดูแลผ่านช่องทางด้านล่างได้เลยครับ
            </p>
          </div>

          {/* Email Box (No Contact Form per Specification) */}
          <div className="rounded-2xl border border-white/12 bg-[#2E2256]/70 p-5 space-y-3">
            <div className="text-xs text-[#DCD2F5]">อีเมลผู้ดูแลระบบ</div>
            <div className="text-lg sm:text-xl font-semibold text-[#D6C2FF] break-all">
              {CONTACT_EMAIL}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="btn-mint inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm"
              >
                <Icon icon="solar:letter-bold-duotone" className="h-4 w-4" />
                <span>ส่งอีเมลหาเรา</span>
              </a>
              <button
                type="button"
                onClick={copyEmail}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs sm:text-sm text-[#FAF7FF] transition hover:bg-white/12 cursor-pointer"
              >
                <Icon
                  icon={copyStatus === 'copied' ? 'solar:check-circle-bold-duotone' : 'solar:copy-bold-duotone'}
                  className="h-4 w-4 text-[#D6C2FF]"
                />
                <span>
                  {copyStatus === 'copied'
                    ? 'คัดลอกอีเมลแล้ว'
                    : copyStatus === 'failed'
                      ? 'คัดลอกไม่สำเร็จ'
                      : 'คัดลอกอีเมล'}
                </span>
              </button>
            </div>
          </div>

          <div className="pt-1">
            <a
              href="https://www.facebook.com/share/1A1EajdSsz/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-rose inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-[#F2B5D4] shrink-0" aria-hidden="true">
                <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02Z" />
              </svg>
              <span>ติดตามเพจ Facebook ของ PloiJai</span>
              <Icon icon="solar:square-top-down-bold-duotone" className="h-4 w-4 text-[#F2B5D4]" />
            </a>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
