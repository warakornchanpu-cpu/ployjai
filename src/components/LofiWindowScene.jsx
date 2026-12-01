import React, { useState } from 'react';
import { Icon } from '@iconify/react';
import { soundEngine } from '../services/soundEngine';
import { useApp } from '../context/AppContext';

const MOON_QUOTES = [
  '“วันนี้เก่งมากแล้วนะ พรุ่งนี้ค่อยว่ากันใหม่ก็ได้”',
  '“อนุญาตให้ตัวเองเหนื่อยและพักบ้างนะ ไม่ต้องสมบูรณ์แบบทุกวันหรอก”',
  '“แม้ในคืนที่มืดที่สุด ดาวดวงเล็กๆ และแก๊งเหมียวก็ยังอยู่เป็นเพื่อนเธอนะ”',
  '“ความรู้สึกของเธอสำคัญเสมอ ขอบคุณที่ยังดูแลหัวใจตัวเองมาถึงตอนนี้”',
  '“ร้องไห้ไม่ได้แปลว่าอ่อนแอ แต่มันแปลว่าเธออดทนมามากพอแล้วต่างหาก”',
  '“ไม่ต้องรีบหายเศร้าในคืนเดียว ค่อยๆ หายใจเข้าลึกๆ ไปพร้อมกันนะ”',
];

// Coordinates in 1280x720 space for each companion cat's feathered breathing layer
const CAT_BREATHE_LAYERS = [
  {
    name: 'ginger',
    left: '18.125%',
    top: '61.111%',
    width: '21.875%',
    height: '25.833%',
    duration: '3.9s',
    delay: '0s',
  },
  {
    name: 'black',
    left: '46.406%',
    top: '55.278%',
    width: '12.656%',
    height: '31.111%',
    duration: '4.5s',
    delay: '0.7s',
  },
  {
    name: 'calico',
    left: '59.375%',
    top: '58.889%',
    width: '19.219%',
    height: '26.667%',
    duration: '3.5s',
    delay: '1.3s',
  },
  {
    name: 'tuxedo',
    left: '81.563%',
    top: '69.167%',
    width: '14.844%',
    height: '15.278%',
    duration: '2.95s',
    delay: '0.4s',
  },
];

const TWINKLE_STARS = [
  { id: 1, cx: 245, cy: 96, r: 2.2, delay: '0s' },
  { id: 2, cx: 312, cy: 156, r: 1.9, delay: '1.1s' },
  { id: 3, cx: 468, cy: 98, r: 2.5, delay: '0.5s' },
  { id: 4, cx: 562, cy: 132, r: 2.0, delay: '1.8s' },
  { id: 5, cx: 658, cy: 108, r: 2.3, delay: '2.4s' },
  { id: 6, cx: 742, cy: 168, r: 1.9, delay: '0.9s' },
  { id: 7, cx: 896, cy: 96, r: 2.1, delay: '1.6s' },
  { id: 8, cx: 1048, cy: 88, r: 2.4, delay: '0.3s' },
  { id: 9, cx: 1126, cy: 146, r: 2.0, delay: '2.1s' },
];

const FAIRY_BULBS = [
  { cx: 162, cy: 78, delay: '0s' },
  { cx: 304, cy: 96, delay: '0.8s' },
  { cx: 468, cy: 58, delay: '1.6s' },
  { cx: 634, cy: 92, delay: '0.4s' },
  { cx: 794, cy: 74, delay: '1.2s' },
  { cx: 1018, cy: 86, delay: '1.9s' },
  { cx: 1168, cy: 104, delay: '0.6s' },
];

const RAIN_STREAKS = [
  { x: 248, y: 70, len: 46, delay: '0s' },
  { x: 318, y: 120, len: 50, delay: '0.45s' },
  { x: 464, y: 80, len: 52, delay: '0.2s' },
  { x: 584, y: 110, len: 48, delay: '0.75s' },
  { x: 718, y: 90, len: 54, delay: '0.35s' },
  { x: 878, y: 130, len: 46, delay: '0.9s' },
  { x: 1048, y: 85, len: 50, delay: '0.15s' },
  { x: 1128, y: 135, len: 46, delay: '0.6s' },
];

export default function LofiWindowScene() {
  const { rainOn } = useApp();
  const [lampOn, setLampOn] = useState(true);
  const [moonGlow, setMoonGlow] = useState(false);
  const [moonQuote, setMoonQuote] = useState(null);

  const handleLampToggle = () => {
    setLampOn((prev) => {
      const next = !prev;
      soundEngine.playLampClick(next);
      return next;
    });
  };

  const handleMoonQuote = () => {
    setMoonGlow(true);
    soundEngine.playCelestialChime();
    setMoonQuote((prev) => {
      const candidates = MOON_QUOTES.filter((q) => q !== prev);
      return candidates[Math.floor(Math.random() * candidates.length)];
    });
    setTimeout(() => setMoonGlow(false), 1850);
  };

  return (
    <div className="glass-card overflow-hidden select-none bg-[#32245E]">
      {/* Pure Ambient Animated Companion Cats Stage (locked 16:9 so breathing layers stay pixel-exact) */}
      <div className="relative aspect-[16/9] w-full max-w-[calc(min(52dvh,430px)*16/9)] overflow-hidden bg-[#32245E] mx-auto">
        {/* Base Layer: Moonlit Night Room (Lights Off) */}
        <img
          src={`${import.meta.env.BASE_URL}lofi-cats-dark.webp`}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />

        {/* Cross-faded Layer: Warm Fairy-Lit Room (Lights On) */}
        <img
          src={`${import.meta.env.BASE_URL}lofi-cats-lit.webp`}
          alt="แก๊งแมว 5 ตัวนั่งและนอนอยู่เป็นเพื่อนริมหน้าต่างยามค่ำคืน"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            lampOn ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Feathered Breathing Layers for the Companion Cats */}
        {CAT_BREATHE_LAYERS.map((cat) => (
          <div
            key={cat.name}
            className="cat-patch-breathe pointer-events-none absolute"
            style={{
              left: cat.left,
              top: cat.top,
              width: cat.width,
              height: cat.height,
              animationDuration: cat.duration,
              animationDelay: cat.delay,
            }}
          >
            <img
              src={`${import.meta.env.BASE_URL}cat-patch-${cat.name}-dark.webp`}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-fill"
            />
            <img
              src={`${import.meta.env.BASE_URL}cat-patch-${cat.name}-lit.webp`}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 h-full w-full object-fill transition-opacity duration-500 ${
                lampOn ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        ))}

        {/* Borderless Easy-to-Read Comfort Quote Floating in the Night Sky */}
        {moonQuote && (
          <div
            role="status"
            aria-live="polite"
            onClick={() => setMoonQuote(null)}
            className="pointer-events-auto absolute inset-x-0 top-0 z-30 cursor-pointer bg-gradient-to-b from-[#120D24]/70 via-[#120D24]/30 to-transparent px-5 pt-5 pb-8 text-center"
          >
            <p
              key={moonQuote}
              className="moon-quote-text mx-auto max-w-md text-sm sm:text-base font-medium leading-relaxed tracking-wide text-[#FFF8E7]"
            >
              {moonQuote}
            </p>
          </div>
        )}

        {/* Ambient Animation Overlay + Crescent Moon Trigger */}
        <svg
          viewBox="0 0 1280 720"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full z-20"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="moonComfortAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF7DC" stopOpacity={moonGlow ? '0.72' : '0.22'} />
              <stop offset="55%" stopColor="#C8B6FF" stopOpacity={moonGlow ? '0.30' : '0.06'} />
              <stop offset="100%" stopColor="#C8B6FF" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="fairyBulbHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE6A3" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#FFE6A3" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="ambientMeteorGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFF9E6" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#D6C2FF" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#C8B6FF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Twinkling Night Stars */}
          <g opacity={lampOn ? 0.48 : 0.96} style={{ transition: 'opacity 0.5s ease' }}>
            {TWINKLE_STARS.map((star) => (
              <circle
                key={star.id}
                cx={star.cx}
                cy={star.cy}
                r={lampOn ? star.r : star.r * 1.3}
                fill="#FFF8E7"
                className="star-twinkle"
                style={{ animationDelay: star.delay }}
              />
            ))}
          </g>

          {/* Automatic Peaceful Shooting Star Across the Bay Window */}
          <g transform="translate(765, 92)">
            <g className="auto-meteor">
              <line
                x1="0"
                y1="0"
                x2="125"
                y2="0"
                stroke="url(#ambientMeteorGrad)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="0" cy="0" r="3.5" fill="#FFF9E6" />
            </g>
          </g>

          {/* Optional Rain Streaks on Bay Window Glass when Rain Sound is ON */}
          {rainOn && (
            <g stroke="#D6C2FF" strokeWidth="1.8" strokeLinecap="round" opacity="0.45">
              {RAIN_STREAKS.map((r, i) => (
                <line
                  key={i}
                  x1={r.x}
                  y1={r.y}
                  x2={r.x - 14}
                  y2={r.y + r.len}
                  className="rain-streak"
                  style={{ animationDelay: r.delay }}
                />
              ))}
            </g>
          )}

          {/* Soft Breathing Glow on Fairy String Lights when Lights are ON */}
          {lampOn && (
            <g>
              {FAIRY_BULBS.map((b, idx) => (
                <circle
                  key={idx}
                  cx={b.cx}
                  cy={b.cy}
                  r="34"
                  fill="url(#fairyBulbHalo)"
                  className="fairy-glow"
                  style={{ animationDelay: b.delay }}
                />
              ))}
            </g>
          )}

          {/* Center Black Cat Affectionate Slow-Blink Eyelids */}
          <g fill={lampOn ? '#232031' : '#141322'} style={{ transition: 'fill 0.5s ease' }}>
            <ellipse cx="634.5" cy="367" rx="17" ry="15" className="cat-eye-lid" />
            <ellipse cx="699" cy="366.7" rx="17" ry="15" className="cat-eye-lid" />
          </g>

          {/* Sleeping Ginger Cat Floating "z Z" */}
          <g fontFamily="Prompt, sans-serif" fontWeight="600" fill="#E0D7FF">
            <text x="305" y="458" fontSize="18" className="sleep-z" style={{ animationDelay: '0s' }}>
              z
            </text>
            <text x="322" y="442" fontSize="22" className="sleep-z" style={{ animationDelay: '1.6s' }}>
              Z
            </text>
          </g>

          {/* Sleeping Tuxedo Kitten Floating "z" */}
          <g fontFamily="Prompt, sans-serif" fontWeight="600" fill="#D6C2FF">
            <text x="1088" y="504" fontSize="16" className="sleep-z" style={{ animationDelay: '0.8s' }}>
              z
            </text>
            <text x="1104" y="490" fontSize="19" className="sleep-z" style={{ animationDelay: '2.4s' }}>
              z
            </text>
          </g>

          {/* Curling Warm Steam Above Left Cocoa Mug */}
          <g fill="none" stroke="#FAF7FF" strokeWidth="2.4" strokeLinecap="round">
            <path
              d="M68 504 Q58 484 72 466 T68 432"
              className="mug-steam"
              style={{ animationDelay: '0s' }}
            />
            <path
              d="M84 508 Q92 488 79 470 T85 438"
              className="mug-steam"
              style={{ animationDelay: '1.5s' }}
            />
          </g>

          {/* Crescent Moon Comfort Trigger (ONLY clickable spot inside the canvas: cx=840, cy=138) */}
          <g
            onClick={handleMoonQuote}
            className="pointer-events-auto cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="คลิกพระจันทร์เพื่อรับข้อความให้กำลังใจ"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleMoonQuote();
            }}
          >
            <circle
              cx="840"
              cy="138"
              r={moonGlow ? 128 : 84}
              fill="url(#moonComfortAura)"
              style={{ transition: 'all 0.45s ease' }}
            />
            <circle cx="840" cy="138" r="64" fill="transparent" />
          </g>
        </svg>
      </div>

      {/* Minimal Bottom Bar — ONLY Room Light Toggle & Comforting Moon Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#C8B6FF]/14 bg-[#191332]/75 px-3.5 sm:px-4 py-2.5 text-xs text-[#DCD2F5]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLampToggle}
            aria-pressed={lampOn}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
              lampOn
                ? 'border-[#FFE8A3]/35 bg-[#FFE8A3]/12 text-[#FAF7FF] hover:bg-[#FFE8A3]/20'
                : 'border-[#D6C2FF]/35 bg-[#D6C2FF]/12 text-[#D6C2FF] hover:bg-[#D6C2FF]/20'
            }`}
          >
            <Icon
              icon="solar:lightbulb-bold-duotone"
              className={`h-4 w-4 shrink-0 ${lampOn ? 'text-[#FFE8A3]' : 'text-[#D6C2FF]'}`}
            />
            <span>{lampOn ? 'เปิดไฟอุ่นๆ' : 'ปิดไฟดูดาว'}</span>
          </button>

          <button
            type="button"
            onClick={handleMoonQuote}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C8B6FF]/30 bg-[#C8B6FF]/12 px-3 py-1 text-xs font-medium text-[#FAF7FF] transition hover:bg-[#C8B6FF]/22 cursor-pointer"
          >
            <Icon icon="solar:moon-stars-bold-duotone" className="h-4 w-4 text-[#FFF3D1] shrink-0" />
            <span>ขอกำลังใจจากพระจันทร์</span>
          </button>
        </div>

        <span className="hidden sm:inline text-[11px] text-[#DCD2F5]/80">
          แก๊งเหมียวอยู่เคียงข้างเป็นเพื่อนคุณตรงนี้เสมอ
        </span>
      </div>
    </div>
  );
}
