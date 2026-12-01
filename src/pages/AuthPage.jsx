import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useApp } from '../context/AppContext';

export default function AuthPage() {
  const { isAuthenticated, authLoading, authError, setAuthError, authenticateWithEmail, chat } =
    useApp();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (!authLoading && isAuthenticated) {
    return <Navigate to="/prechat" replace />;
  }

  const destination = location.state?.from || '/prechat';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      await authenticateWithEmail({ mode, email: email.trim(), password });
      navigate(destination, { replace: true, viewTransition: true });
    } catch {
      // Error message is already in authError
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navbar />

      <main className="safe-x compact-short-vh mx-auto flex w-full max-w-2xl flex-1 items-center py-8 sm:py-10">
        <div className="glass-card w-full p-6 sm:p-9 space-y-6">
          <div className="text-center space-y-2">
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="PloiJai"
              className="mx-auto h-14 sm:h-16 w-auto object-contain drop-shadow-[0_6px_22px_rgba(200,182,255,0.28)]"
            />
            <h1 className="text-xl sm:text-2xl font-bold text-[#FAF7FF]">
              ข้อตกลงความเข้าใจก่อนเข้าสู่ห้องสนทนา
            </h1>
            <p className="text-xs sm:text-sm text-[#DCD2F5]">
              กรุณาอ่านคำชี้แจงด้านล่างก่อนเข้าสู่ระบบเพื่อความปลอดภัยของหัวใจคุณเอง
            </p>
          </div>

          {/* Mental Health Disclaimer Card */}
          <div className="rounded-2xl border border-[#F2B5D4]/35 bg-[#2E2256]/65 p-5 space-y-3.5 text-sm leading-relaxed text-[#FAF7FF]">
            <div className="flex items-center gap-2 font-semibold text-[#F2B5D4]">
              <Icon icon="solar:danger-triangle-bold-duotone" className="h-5 w-5 shrink-0" />
              <span>คำชี้แจงสำคัญด้านสุขภาพจิต (Disclaimer)</span>
            </div>

            <p className="text-xs sm:text-sm text-[#DCD2F5]">
              <strong className="text-[#FAF7FF]">PloiJai (ปล่อยใจ)</strong>{' '}
              เป็นพื้นที่พูดคุยระบายความรู้สึกและรับฟังกันระหว่างผู้ใช้งานทั่วไปโดยอาสาสมัครเท่านั้น{' '}
              <span className="underline decoration-[#F2B5D4]/60">
                ไม่ใช่บริการทางการแพทย์ จิตเวช หรือการบำบัดโดยผู้เชี่ยวชาญ
              </span>
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-[#D6C2FF]/30 bg-[#D6C2FF]/10 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Icon icon="solar:phone-calling-rounded-bold-duotone" className="h-5 w-5 text-[#D6C2FF] shrink-0" />
                <div>
                  <div className="text-xs text-[#DCD2F5]">สายด่วนสุขภาพจิต กรมสุขภาพจิต (24 ชม.)</div>
                  <div className="text-base font-bold tracking-wide text-[#D6C2FF]">โทร 1323</div>
                </div>
              </div>
              <a
                href="tel:1323"
                className="rounded-full bg-[#D6C2FF]/20 px-4 py-1.5 text-xs font-medium text-[#FAF7FF] transition hover:bg-[#D6C2FF]/35"
              >
                โทรออก 1323
              </a>
            </div>
          </div>

          {/* Selected Role / Mood Continuity Pill */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#DCD2F5]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D6C2FF]/35 bg-[#D6C2FF]/12 px-3 py-1 text-[#FAF7FF]">
              <Icon
                icon={chat.selectedRole === 'listener' ? 'solar:headphones-round-sound-bold-duotone' : 'solar:feather-bold-duotone'}
                className="h-3.5 w-3.5 text-[#D6C2FF]"
              />
              <span>บทบาทที่เลือก: {chat.selectedRole === 'listener' ? 'ผู้รับฟัง' : 'ผู้ระบาย'}</span>
            </span>
            {chat.selectedMood && (
              <span className="inline-flex items-center rounded-full border border-[#F2B5D4]/35 bg-[#F2B5D4]/12 px-3 py-1 text-[#FAF7FF]">
                #{chat.selectedMood}
              </span>
            )}
          </div>

          {/* Login / Register Mode Tabs */}
          <div className="mx-auto flex w-full max-w-sm rounded-full border border-[#C8B6FF]/20 bg-[#32245E]/75 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthError(null);
              }}
              className={`flex-1 rounded-full py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#D6C2FF] text-[#291E4E] shadow-[0_4px_14px_rgba(214,194,255,0.35)]'
                  : 'text-[#DCD2F5] hover:text-[#FAF7FF]'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setAuthError(null);
              }}
              className={`flex-1 rounded-full py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#F2B5D4] text-[#291E4E] shadow-[0_4px_14px_rgba(242,181,212,0.35)]'
                  : 'text-[#DCD2F5] hover:text-[#FAF7FF]'
              }`}
            >
              สมัครสมาชิกใหม่
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-2xl border border-[#FF8FA3]/55 bg-[#FF8FA3]/16 px-4 py-3 text-xs sm:text-sm text-[#FAF7FF]"
            >
              {authError}
            </div>
          )}

          {/* PHP + MySQL Email / Password Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="text-xs text-[#DCD2F5]">
                อีเมล (ใช้ยืนยันตัวตนเท่านั้น ไม่แสดงให้คู่สนทนาเห็น)
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-white/15 bg-[#2E2256]/80 px-4 py-3 text-base sm:text-sm text-[#FAF7FF] placeholder-[#DCD2F5]/55 outline-none focus:border-[#D6C2FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="text-xs text-[#DCD2F5]">
                รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-white/15 bg-[#2E2256]/80 px-4 py-3 text-base sm:text-sm text-[#FAF7FF] placeholder-[#DCD2F5]/55 outline-none focus:border-[#D6C2FF]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || authLoading || !email.trim() || password.length < 6}
              className="btn-mint w-full flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm sm:text-base disabled:opacity-55 cursor-pointer"
            >
              <Icon
                icon={mode === 'register' ? 'solar:stars-minimalistic-bold-duotone' : 'solar:login-2-bold-duotone'}
                className="h-5 w-5 shrink-0"
              />
              <span>
                {submitting
                  ? 'กำลังดำเนินการ...'
                  : mode === 'register'
                    ? 'สมัครสมาชิกและเข้าสู่พื้นที่ปลอดภัย'
                    : 'เข้าสู่ระบบ'}
              </span>
            </button>

            <p className="text-center text-xs text-[#DCD2F5]">
              รหัสผ่านถูกเข้ารหัสอย่างปลอดภัยในฐานข้อมูล MySQL · อีเมลของคุณจะไม่ถูกเปิดเผยในห้องสนทนาเด็ดขาด
            </p>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
