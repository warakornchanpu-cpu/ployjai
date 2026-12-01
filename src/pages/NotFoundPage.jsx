import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navbar />

      <main className="safe-x mx-auto flex w-full max-w-xl flex-1 items-center justify-center py-8 sm:py-12">
        <div className="glass-card w-full p-8 sm:p-10 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F2B5D4]/18 text-[#F2B5D4]">
            <Icon icon="solar:compass-bold-duotone" className="h-9 w-9" />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#D6C2FF]">
              404 · Lost in the Night Sky
            </div>
            <h1 className="text-2xl font-bold text-[#FAF7FF]">
              ดูเหมือนคุณจะเดินหลงเข้ามาในมุมมืดของท้องฟ้า
            </h1>
            <p className="text-sm leading-relaxed text-[#DCD2F5]">
              ไม่พบหน้าเว็บที่คุณกำลังมองหา แวะกลับไปนั่งพักรับแสงไฟอุ่นๆ ที่ริมหน้าต่างหน้าแรกกันก่อนนะ
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn-mint inline-flex items-center gap-2 px-6 py-3 text-sm cursor-pointer"
            >
              <Icon icon="solar:home-2-bold-duotone" className="h-4 w-4" />
              <span>กลับหน้าแรก</span>
            </button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
