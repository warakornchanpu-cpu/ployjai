import React from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function AboutUsPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navbar />

      <main className="safe-x mx-auto w-full max-w-4xl flex-1 py-8 sm:py-12">
        <div className="glass-card overflow-hidden p-6 sm:p-10 space-y-8">
          <div className="space-y-3 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#D6C2FF]/30 bg-[#D6C2FF]/10 px-3.5 py-1 text-xs text-[#D6C2FF]">
              <Icon icon="solar:moon-stars-bold-duotone" className="h-4 w-4" />
              <span>เรื่องราวของปล่อยใจ</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#FAF7FF]">
              เกี่ยวกับ PloiJai (ปล่อยใจ)
            </h1>
          </div>

          {/* Official PloiJai Transparent Emblem Showcase */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/12 bg-gradient-to-b from-[#2E2256]/80 via-[#47367A]/75 to-[#3D2C5E]/75 px-4 py-8 sm:py-10">
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="PloiJai — พื้นที่ปลอดภัยสำหรับทุกเรื่องที่คุณอยากระบาย"
              className="max-h-24 sm:max-h-28 w-auto object-contain drop-shadow-[0_0_24px_rgba(244,235,255,0.45)]"
            />
          </div>

          <div className="space-y-4 text-sm sm:text-base leading-relaxed text-[#DCD2F5]">
            <p>
              <strong className="text-[#FAF7FF]">PloiJai (ปล่อยใจ)</strong>{' '}
              เริ่มต้นจากความตั้งใจเรียบง่ายว่า ในค่ำคืนที่ใครสักคนแบกความรู้สึกหนักอึ้งไว้เต็มบ่า
              แต่ไม่รู้จะหันไปเล่าให้คนใกล้ตัวฟังอย่างไรโดยไม่ต้องกังวลสายตาตัดสิน
              ควรจะมีมุมเงียบๆ สักมุมที่เปิดไฟอุ่นๆ รอรับฟังอยู่เสมอ
            </p>
            <p>
              เราออกแบบพื้นที่นี้ให้เป็นห้องสนทนาตัวต่อตัวแบบนิรนาม (1-on-1 Anonymous Active Listening)
              ที่ไม่ผูกมัด ไม่มีโปรไฟล์โซเชียล ไม่เก็บประวัติข้อความ และมีบรรยากาศผ่อนคลายเหมือนนั่งฟังเสียงฝนริมหน้าต่างยามพลบค่ำ
            </p>
            <div className="rounded-2xl border border-[#D6C2FF]/25 bg-[#D6C2FF]/8 p-5 text-xs sm:text-sm text-[#FAF7FF] flex items-start gap-3">
              <Icon icon="solar:stars-minimalistic-bold-duotone" className="mt-0.5 h-5 w-5 shrink-0 text-[#D6C2FF]" />
              <span>
                เพราะบางครั้ง สิ่งที่เยียวยาหัวใจได้ดีที่สุดอาจไม่ใช่คำแนะนำที่สมบูรณ์แบบ
                แต่เป็นแค่ใครสักคนที่พูดว่า “เราฟังอยู่นะ เล่ามาได้เลย”
              </span>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
