import React, { useEffect, useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import { soundEngine } from '../services/soundEngine';
import { useFocusTrap } from '../hooks/useFocusTrap';

export default function VentToVoidModal({ isOpen, onClose }) {
  const [text, setText] = useState('');
  const [floatingItems, setFloatingItems] = useState([]);
  const [releasedCount, setReleasedCount] = useState(0);
  const dialogRef = useRef(null);

  useFocusTrap(isOpen, dialogRef);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRelease = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    const item = {
      id: `${Date.now()}-${Math.random()}`,
      content: trimmed,
      left: 22 + Math.random() * 56,
    };

    setFloatingItems((prev) => [...prev, item]);
    setReleasedCount((c) => c + 1);
    setText('');
    soundEngine.playCelestialChime();

    setTimeout(() => {
      setFloatingItems((prev) => prev.filter((v) => v.id !== item.id));
    }, 3900);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[#1E153B]/80 p-3 sm:p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="void-modal-title"
    >
      <div ref={dialogRef} className="modal-card-enter glass-card relative max-h-[92dvh] w-full max-w-xl overflow-y-auto p-4 sm:p-7">
        {/* Starry Sky Stage */}
        <div className="relative mb-4 h-36 sm:h-48 max-h-[34dvh] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#131024] via-[#221C3D] to-[#342652] p-3 sm:p-4">
          <div className="pointer-events-none absolute inset-0 opacity-75">
            <span className="star-twinkle absolute top-5 left-10 h-1.5 w-1.5 rounded-full bg-[#FAF7FF]" />
            <span className="star-twinkle absolute top-8 right-14 h-2 w-2 rounded-full bg-[#D6C2FF]" />
            <span className="star-twinkle absolute top-16 left-1/3 h-1 w-1 rounded-full bg-[#FAF7FF]" />
            <span className="star-twinkle absolute top-12 right-1/3 h-1.5 w-1.5 rounded-full bg-[#F2B5D4]" />
            <span className="star-twinkle absolute bottom-10 left-16 h-1.5 w-1.5 rounded-full bg-[#D6C2FF]" />
          </div>

          {floatingItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs sm:text-sm text-[#DCD2F5] px-2">
              <Icon icon="solar:stars-minimalistic-bold-duotone" className="mb-1.5 h-6 w-6 sm:h-7 sm:w-7 text-[#D6C2FF]/85" />
              <p>พิมพ์เรื่องหนักใจข้างล่าง แล้วกดปล่อยให้ลอยหายไปกับหมู่ดาว...</p>
              <p className="mt-1 text-[11px] text-[#DCD2F5]/75">
                ข้อความจะไม่ถูกบันทึกไว้ที่ไหนเลย ลอยหายไปแล้วหายไปลับตา
              </p>
            </div>
          ) : (
            floatingItems.map((item) => (
              <div
                key={item.id}
                style={{ left: `${item.left}%` }}
                className="vent-lantern absolute bottom-3 -translate-x-1/2 max-w-[230px] rounded-2xl border border-[#F2B5D4]/40 bg-[#47367A]/92 px-3.5 py-2 text-center text-xs sm:text-sm text-[#FAF7FF] shadow-[0_0_24px_rgba(242,181,212,0.35)]"
              >
                <div className="mb-0.5 text-[10px] text-[#D6C2FF]">✦ กำลังลอยสู่ท้องฟ้า...</div>
                <p className="break-words">{item.content}</p>
              </div>
            ))
          )}
        </div>

        {/* Header & Close */}
        <div className="mb-3 flex items-start justify-between gap-2.5">
          <div>
            <h2 id="void-modal-title" className="text-base sm:text-xl font-semibold text-[#FAF7FF] flex items-center gap-2">
              <Icon icon="solar:balloon-bold-duotone" className="h-5 w-5 sm:h-6 sm:w-6 text-[#D6C2FF] shrink-0" />
              <span>ปล่อยลอยฟ้า (Vent to the Void)</span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#DCD2F5]">
              สำหรับวันที่ยังไม่อยากคุยกับใคร แต่อยากวางความหนักอึ้งลงตรงนี้
              {releasedCount > 0 && (
                <span className="ml-1.5 text-[#D6C2FF]">· ปล่อยไปแล้ว {releasedCount} เรื่อง</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างปล่อยลอยฟ้า"
            className="group shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/18 bg-white/8 text-[#DCD2F5] transition hover:bg-white/16 hover:text-[#FAF7FF] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleRelease} className="space-y-3">
          <textarea
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={280}
            placeholder="พิมพ์ความเครียด ความเหนื่อย หรือสิ่งที่ค้างคาใจ..."
            className="w-full rounded-2xl border border-white/15 bg-[#2E2256]/75 px-3.5 py-2.5 text-base sm:text-sm text-[#FAF7FF] placeholder-[#DCD2F5]/60 outline-none focus:border-[#D6C2FF]"
          />
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs text-[#DCD2F5]">{text.length}/280 ตัวอักษร · ไม่บันทึกข้อมูล</span>
            <button
              type="submit"
              disabled={!text.trim()}
              className="btn-mint inline-flex items-center gap-1.5 px-5 py-2.5 text-sm disabled:opacity-45 cursor-pointer"
            >
              <span>ปล่อยให้ลอยหายไป</span>
              <Icon icon="solar:stars-minimalistic-bold-duotone" className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
