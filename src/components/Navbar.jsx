import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Icon } from '@iconify/react';
import AmbientSoundControls from './AmbientSoundControls';

const NAV_ITEMS = [
  { to: '/', label: 'หน้าแรก', end: true },
  { to: '/faq', label: 'FAQ' },
  { to: '/supportus', label: 'สนับสนุนเรา' },
  { to: '/aboutus', label: 'เกี่ยวกับ' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="vt-navbar safe-top sticky top-0 z-40 border-b border-white/10 bg-[#2E2256]/80 backdrop-blur-xl">
      <div className="safe-x mx-auto flex max-w-7xl items-center justify-between gap-2 py-2.5 sm:py-3">
        {/* Brand Logo */}
        <Link
          to="/"
          viewTransition
          aria-label="PloiJai หน้าแรก"
          className="group inline-flex min-w-0 shrink items-center text-[#FAF7FF] focus:outline-none"
        >
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="PloiJai"
            className="h-8 sm:h-10 w-auto shrink-0 object-contain drop-shadow-[0_0_12px_rgba(244,235,255,0.55)] transition duration-200 group-hover:scale-105"
          />
        </Link>

        {/* Tablet, Split-Pane & Desktop Nav Links (visible from 768px up) */}
        <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 shrink-0" aria-label="เมนูหลัก">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              viewTransition
              className={({ isActive }) =>
                `relative rounded-full px-3 lg:px-4 py-1.5 text-xs lg:text-sm whitespace-nowrap transition-colors duration-200 ${
                  isActive
                    ? 'font-medium text-[#FAF7FF]'
                    : 'text-[#DCD2F5] hover:bg-white/6 hover:text-[#FAF7FF]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="vt-nav-pill pointer-events-none absolute inset-0 rounded-full bg-white/16 shadow-[0_0_16px_rgba(214,194,255,0.3)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls: Ambient Sound Mixer + Mobile Hamburger */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <AmbientSoundControls />

          {/* Mobile Hamburger (< 768px) — sleek animated 3-bar morphing into crisp X */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'ปิดเมนูนำทาง' : 'เปิดเมนูนำทาง'}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-full border border-white/18 bg-white/8 text-[#FAF7FF] transition hover:bg-white/16 cursor-pointer"
          >
            <span className="relative flex h-4 w-4.5 flex-col items-center justify-center">
              <span
                className={`absolute h-[2px] w-4.5 rounded-full bg-current transition-all duration-250 ease-out ${
                  mobileOpen ? 'rotate-45' : '-translate-y-1.5'
                }`}
              />
              <span
                className={`h-[2px] w-3.5 rounded-full bg-current transition-all duration-200 ease-out ${
                  mobileOpen ? 'scale-x-0 opacity-0' : 'opacity-90'
                }`}
              />
              <span
                className={`absolute h-[2px] w-4.5 rounded-full bg-current transition-all duration-250 ease-out ${
                  mobileOpen ? '-rotate-45' : 'translate-y-1.5'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className="modal-backdrop-enter safe-x border-t border-white/10 bg-[#2E2256]/96 py-3 md:hidden">
          <nav className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                viewTransition
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `min-h-[44px] flex items-center rounded-xl px-4 py-2.5 text-sm transition ${
                    isActive
                      ? 'bg-white/15 font-medium text-[#FAF7FF]'
                      : 'text-[#DCD2F5] hover:bg-white/6 hover:text-[#FAF7FF]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
