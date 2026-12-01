import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@iconify/react';

export default function Footer() {
  const [shareOpen, setShareOpen] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? encodeURIComponent(window.location.origin)
      : 'https%3A%2F%2Fploijai.space';
  const shareText = encodeURIComponent(
    'PloiJai (ปล่อยใจ) — พื้นที่ปลอดภัยสำหรับระบายความในใจและรับฟังแบบนิรนาม 1 ต่อ 1'
  );

  return (
    <footer className="safe-bottom mt-auto border-t border-white/10 bg-[#2B2050]/80 backdrop-blur-lg">
      <div className="safe-x mx-auto max-w-7xl py-6 sm:py-7">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          {/* Left: Social & Expandable Share */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href="https://www.facebook.com/share/1A1EajdSsz/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs sm:text-sm text-[#FAF7FF] transition hover:border-[#D6C2FF]/50 hover:bg-white/10"
            >
              <Icon icon="ri:facebook-circle-fill" className="h-4 w-4 text-[#D6C2FF] shrink-0" />
              <span>Facebook Page</span>
              <Icon icon="solar:square-top-down-bold-duotone" className="h-3.5 w-3.5 text-[#D6C2FF] shrink-0" />
            </a>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setShareOpen((prev) => !prev)}
                aria-expanded={shareOpen}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B5D4]/35 bg-[#F2B5D4]/12 px-3.5 py-1.5 text-xs sm:text-sm text-[#FAF7FF] transition hover:bg-[#F2B5D4]/22 cursor-pointer"
              >
                <Icon icon="solar:share-circle-bold-duotone" className="h-4 w-4 text-[#F2B5D4] shrink-0" />
                <span>แชร์พื้นที่ดีๆ</span>
              </button>

              {shareOpen && (
                <div className="flex items-center gap-1 rounded-full border border-white/15 bg-[#47367A]/95 px-2.5 py-1 shadow-lg">
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-[#D6C2FF] hover:bg-white/10"
                  >
                    <Icon icon="ri:facebook-circle-fill" className="h-3.5 w-3.5" />
                    <span>Facebook</span>
                  </a>
                  <span className="text-white/20">|</span>
                  <a
                    href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-[#FAF7FF] hover:bg-white/10"
                  >
                    <Icon icon="ri:twitter-x-fill" className="h-3.5 w-3.5" />
                    <span>X</span>
                  </a>
                  <span className="text-white/20">|</span>
                  <a
                    href={`https://social-plugins.line.me/lineit/share?url=${shareUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-[#D6C2FF] hover:bg-white/10"
                  >
                    <Icon icon="ri:line-fill" className="h-3.5 w-3.5" />
                    <span>LINE</span>
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Right: Secondary & Legal Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-xs sm:text-sm text-[#DCD2F5]">
            <Link to="/contactus" viewTransition className="transition hover:text-[#D6C2FF]">
              ติดต่อเรา
            </Link>
            <span className="text-white/20">·</span>
            <Link to="/tos" viewTransition className="transition hover:text-[#D6C2FF]">
              เงื่อนไขการใช้งาน
            </Link>
            <span className="text-white/20">·</span>
            <Link to="/privacy" viewTransition className="transition hover:text-[#D6C2FF]">
              นโยบายความเป็นส่วนตัว
            </Link>
          </div>
        </div>

        <div className="mt-5 border-t border-white/8 pt-3.5 text-center text-[11px] sm:text-xs text-[#DCD2F5]/80">
          © 2026 PloiJai (ปล่อยใจ) — พื้นที่รับฟังและแบ่งปันความสบายใจยามค่ำคืน · สายด่วนสุขภาพจิตโทร 1323
        </div>
      </div>
    </footer>
  );
}
