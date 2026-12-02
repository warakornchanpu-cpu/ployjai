import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@iconify/react';

function FacebookGlyph({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02Z" />
    </svg>
  );
}

function XGlyph({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function LineGlyph({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
    </svg>
  );
}

export default function Footer() {
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const rawOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://chainatlib.com';
  const shareUrl = encodeURIComponent(rawOrigin);
  const shareText = encodeURIComponent(
    'PloiJai (ปล่อยใจ) — พื้นที่ปลอดภัยสำหรับระบายความในใจและรับฟังแบบนิรนาม 1 ต่อ 1'
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(rawOrigin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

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
              <FacebookGlyph className="h-4 w-4 text-[#D6C2FF] shrink-0" />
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
                <div className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/15 bg-[#47367A]/95 px-2.5 py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-[#FAF7FF] hover:bg-white/10 cursor-pointer"
                  >
                    <Icon
                      icon={copied ? 'solar:check-circle-bold-duotone' : 'solar:copy-bold-duotone'}
                      className="h-3.5 w-3.5 text-[#D6C2FF]"
                    />
                    <span>{copied ? 'คัดลอกแล้ว!' : 'คัดลอกลิงก์'}</span>
                  </button>
                  <span className="text-white/20">|</span>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-[#D6C2FF] hover:bg-white/10"
                  >
                    <FacebookGlyph className="h-3.5 w-3.5" />
                    <span>Facebook</span>
                  </a>
                  <span className="text-white/20">|</span>
                  <a
                    href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-[#FAF7FF] hover:bg-white/10"
                  >
                    <XGlyph className="h-3 w-3" />
                    <span>X</span>
                  </a>
                  <span className="text-white/20">|</span>
                  <a
                    href={`https://social-plugins.line.me/lineit/share?url=${shareUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-[#D6C2FF] hover:bg-white/10"
                  >
                    <LineGlyph className="h-3.5 w-3.5" />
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
