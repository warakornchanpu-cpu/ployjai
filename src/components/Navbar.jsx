import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { useApp } from '../context/AppContext';
import { preloadRoute } from '../App';
import AmbientSoundControls from './AmbientSoundControls';

const NAV_ITEMS = [
  { to: '/', label: 'หน้าแรก', end: true },
  { to: '/faq', label: 'FAQ' },
  { to: '/supportus', label: 'สนับสนุนเรา' },
  { to: '/aboutus', label: 'เกี่ยวกับ' },
];

export default function Navbar() {
  const { isAuthenticated, logout } = useApp();
  const navigate = useNavigate();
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

        {/* Right Controls: Ambient Sound Mixer + Auth Button */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <AmbientSoundControls />

          {/* Auth Action */}
          {isAuthenticated ? (
            <button
              type="button"
              onClick={logout}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#F2B5D4]/40 bg-[#F2B5D4]/15 px-3 lg:px-4 py-1.5 text-xs lg:text-sm font-medium text-[#FAF7FF] whitespace-nowrap transition hover:bg-[#F2B5D4]/28 cursor-pointer"
            >
              <Icon icon="solar:logout-2-bold-duotone" className="h-4 w-4 text-[#F2B5D4] shrink-0" />
              <span>ออกจากระบบ</span>
            </button>
          ) : (
            <button
              type="button"
              onMouseEnter={() => preloadRoute('/auth')}
              onFocus={() => preloadRoute('/auth')}
              onClick={() => navigate('/auth', { viewTransition: true })}
              className="hidden sm:inline-flex items-center gap-1.5 btn-mint px-3.5 lg:px-4 py-1.5 text-xs lg:text-sm whitespace-nowrap cursor-pointer"
            >
              <Icon icon="solar:login-2-bold-duotone" className="h-4 w-4 shrink-0" />
              <span>เข้าสู่ระบบ</span>
            </button>
          )}

          {/* Mobile Hamburger (< 768px) */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="เปิดเมนูนำทาง"
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2 text-[#FAF7FF] cursor-pointer"
          >
            <Icon icon={mobileOpen ? 'solar:close-circle-bold-duotone' : 'solar:hamburger-menu-bold-duotone'} className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className="safe-x border-t border-white/10 bg-[#2E2256]/96 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm transition ${
                    isActive
                      ? 'bg-white/12 font-medium text-[#D6C2FF]'
                      : 'text-[#DCD2F5] hover:bg-white/5 hover:text-[#FAF7FF]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="mt-2 pt-2 border-t border-white/10 sm:hidden">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#F2B5D4]/40 bg-[#F2B5D4]/15 px-4 py-2.5 text-sm font-medium text-[#FAF7FF]"
                >
                  <Icon icon="solar:logout-2-bold-duotone" className="h-4 w-4 text-[#F2B5D4]" />
                  <span>ออกจากระบบ</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/auth');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 btn-mint px-4 py-2.5 text-sm"
                >
                  <Icon icon="solar:login-2-bold-duotone" className="h-4 w-4" />
                  <span>เข้าสู่ระบบ</span>
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
