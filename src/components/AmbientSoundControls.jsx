import React from 'react';
import { Icon } from '@iconify/react';
import { useApp } from '../context/AppContext';

export default function AmbientSoundControls({ compact = false }) {
  const { rainOn, lofiOn, toggleRain, toggleLofi } = useApp();

  return (
    <div
      className="flex items-center gap-0.5 sm:gap-1 rounded-full border border-white/15 bg-[#47367A]/75 p-0.5 sm:p-1"
      role="group"
      aria-label="เครื่องผสมเสียงบรรยากาศ"
    >
      {!compact && (
        <Icon
          icon="solar:volume-loud-bold-duotone"
          className="ml-1.5 hidden xl:inline h-4 w-4 text-[#DCD2F5]"
        />
      )}
      <button
        type="button"
        onClick={toggleRain}
        aria-pressed={rainOn}
        aria-label={rainOn ? 'ปิดเสียงฝนตกริมหน้าต่าง' : 'เปิดเสียงฝนตกริมหน้าต่าง'}
        title="เปิด/ปิดเสียงฝนตกริมหน้าต่าง"
        className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2 sm:px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
          rainOn
            ? 'bg-[#D6C2FF] text-[#2E2256] shadow-[0_0_14px_rgba(214,194,255,0.4)]'
            : 'text-[#DCD2F5] hover:text-[#FAF7FF]'
        }`}
      >
        <Icon icon="solar:cloud-rain-bold-duotone" className="h-4 w-4 shrink-0" />
        {!compact && <span className="hidden lg:inline">เสียงฝน</span>}
      </button>

      <button
        type="button"
        onClick={toggleLofi}
        aria-pressed={lofiOn}
        aria-label={lofiOn ? 'ปิดเสียงดนตรี Lofi' : 'เปิดเสียงดนตรี Lofi'}
        title="เปิด/ปิดเสียงดนตรี Lofi Synth Pad"
        className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2 sm:px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
          lofiOn
            ? 'bg-[#F2B5D4] text-[#2E2256] shadow-[0_0_14px_rgba(242,181,212,0.4)]'
            : 'text-[#DCD2F5] hover:text-[#FAF7FF]'
        }`}
      >
        <Icon icon="solar:headphones-round-bold-duotone" className="h-4 w-4 shrink-0" />
        {!compact && <span className="hidden lg:inline">Lofi</span>}
      </button>
    </div>
  );
}
