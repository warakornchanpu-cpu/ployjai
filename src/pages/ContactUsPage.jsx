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
              <Icon icon="ri:facebook-circle-fill" className="h-4 w-4 text-[#F2B5D4]" />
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
