import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@iconify/react';

const ADMIN_TOKEN_KEY = 'ploijai_admin_passcode';
const API_BASE = (
  import.meta.env.VITE_API_BASE ||
  (typeof window !== 'undefined' && window.location.pathname.startsWith('/ploijai') ? '/ploijai' : '')
).replace(/\/$/, '');

export default function AdminPage() {
  const [passcode, setPasscode] = useState(() => sessionStorage.getItem(ADMIN_TOKEN_KEY) || '');
  const [inputCode, setInputCode] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  const [manualTargetId, setManualTargetId] = useState('');
  const [manualReason, setManualReason] = useState('ละเมิดข้อตกลงการใช้งาน');

  const fetchOverview = useCallback(async (codeToUse) => {
    const token = codeToUse ?? passcode;
    if (!token) return false;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        setAuthenticated(false);
        setError('รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง');
        return false;
      }
      if (res.status === 429) {
        setError('กรอกรหัสผิดเกินจำนวนที่กำหนด กรุณารอสักครู่แล้วลองใหม่');
        return false;
      }
      if (res.status === 503) {
        setError('ระบบยังไม่ได้ตั้งค่า ADMIN_PASSCODE ใน environment');
        return false;
      }
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'โหลดข้อมูลไม่สำเร็จ');
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
      setPasscode(token);
      setAuthenticated(true);
      setData(json);
      return true;
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์หลังบ้านได้');
      return false;
    } finally {
      setLoading(false);
    }
  }, [passcode]);

  useEffect(() => {
    if (passcode) {
      fetchOverview(passcode);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    await fetchOverview(inputCode.trim());
  };

  const handleLogoutAdmin = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setPasscode('');
    setInputCode('');
    setAuthenticated(false);
    setData(null);
  };

  const adminPost = async (endpoint, payload) => {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${passcode}`,
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await fetchOverview(passcode);
    }
  };

  const handleManualBan = async (e) => {
    e.preventDefault();
    const target = manualTargetId.trim();
    if (!target) return;
    if (!window.confirm(`ยืนยันการแบน "${target}" และตัดออกจากห้องสนทนาทันที?`)) return;
    await adminPost('/api/admin/ban', {
      targetId: target,
      reason: manualReason.trim() || 'ระงับโดยผู้ดูแลระบบ',
    });
    setManualTargetId('');
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {/* Minimal Admin Header */}
      <header className="safe-top border-b border-white/10 bg-[#2E2256]/85 backdrop-blur-xl">
        <div className="safe-x mx-auto flex max-w-6xl items-center justify-between gap-3 py-3">
          <Link to="/" className="inline-flex items-center gap-2.5 text-[#FAF7FF]">
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="PloiJai"
              className="h-8 w-auto shrink-0 object-contain"
            />
            <span className="text-sm sm:text-base font-normal text-[#D6C2FF]">
              Moderation Console
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {authenticated && (
              <>
                <button
                  type="button"
                  onClick={() => fetchOverview(passcode)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-[#FAF7FF] hover:bg-white/12 cursor-pointer"
                >
                  <Icon icon="solar:refresh-bold-duotone" className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#D6C2FF]' : ''}`} />
                  <span>รีเฟรช</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogoutAdmin}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B5D4]/40 bg-[#F2B5D4]/15 px-3.5 py-1.5 text-xs text-[#FAF7FF] hover:bg-[#F2B5D4]/28 cursor-pointer"
                >
                  <Icon icon="solar:logout-2-bold-duotone" className="h-3.5 w-3.5 text-[#F2B5D4]" />
                  <span>ล็อกเอาต์แอดมิน</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="safe-x safe-bottom mx-auto flex w-full max-w-6xl flex-1 flex-col py-6 sm:py-9">
        {!authenticated ? (
          /* Admin Passcode Gate */
          <div className="my-auto mx-auto w-full max-w-md">
            <form onSubmit={handleLogin} className="glass-card p-6 sm:p-8 space-y-5">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D6C2FF]/18 text-[#D6C2FF]">
                  <Icon icon="solar:shield-check-bold-duotone" className="h-7 w-7" />
                </div>
                <h1 className="text-xl font-bold text-[#FAF7FF]">เข้าสู่หน้าผู้ดูแลระบบ</h1>
                <p className="text-xs text-[#DCD2F5]">
                  ตรวจสอบรายงานพฤติกรรมไม่เหมาะสมและจัดการแบนผู้ใช้ (ไม่เก็บเนื้อหาแชทส่วนตัว)
                </p>
              </div>

              {error && (
                <div role="alert" className="rounded-xl border border-[#FF8FA3]/55 bg-[#FF8FA3]/16 px-3.5 py-2.5 text-xs text-[#FAF7FF]">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="admin-passcode" className="text-xs text-[#DCD2F5]">
                  รหัสผู้ดูแลระบบ (ADMIN_PASSCODE)
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  placeholder="กรอกรหัสผู้ดูแล..."
                  className="w-full rounded-xl border border-white/15 bg-[#2E2256]/80 px-4 py-2.5 text-base sm:text-sm text-[#FAF7FF] outline-none focus:border-[#D6C2FF]"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !inputCode.trim()}
                className="btn-mint w-full py-2.5 text-sm disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบผู้ดูแล'}
              </button>
            </form>
          </div>
        ) : (
          /* Authenticated Admin Dashboard */
          <div className="space-y-6">
            {/* 4 KPI Summary Cards */}
            <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
              <div className="glass-card p-4 sm:p-5">
                <div className="text-xs text-[#DCD2F5]">ห้องสนทนาที่คุยอยู่สด</div>
                <div className="mt-1 text-2xl font-bold text-[#D6C2FF] tabular-nums">
                  {data?.live?.activeRooms ?? 0} ห้อง
                </div>
              </div>

              <div className="glass-card p-4 sm:p-5">
                <div className="text-xs text-[#DCD2F5]">คิวรอจับคู่สด (ระบาย / รับฟัง)</div>
                <div className="mt-1 text-2xl font-bold text-[#FAF7FF] tabular-nums">
                  {data?.live?.queues?.venters ?? 0} / {data?.live?.queues?.listeners ?? 0}
                </div>
              </div>

              <div className="glass-card p-4 sm:p-5">
                <div className="text-xs text-[#DCD2F5]">รายงานที่รอตรวจสอบ</div>
                <div className="mt-1 text-2xl font-bold text-[#F2B5D4] tabular-nums">
                  {data?.stats?.activeReports ?? 0} รายการ
                </div>
              </div>

              <div className="glass-card p-4 sm:p-5">
                <div className="text-xs text-[#DCD2F5]">ไอดีที่ถูกแบนถาวร (MySQL)</div>
                <div className="mt-1 text-2xl font-bold text-[#F2B5D4] tabular-nums">
                  {data?.stats?.activeBans ?? 0} บัญชี
                </div>
              </div>
            </section>

            {/* Manual Ban Bar */}
            <section className="glass-card p-5 sm:p-6">
              <h2 className="mb-3 text-sm sm:text-base font-semibold text-[#FAF7FF] flex items-center gap-2">
                <Icon icon="solar:danger-triangle-bold-duotone" className="h-5 w-5 text-[#F2B5D4]" />
                <span>ระงับสิทธิ์ผู้ใช้ด้วยตนเอง (Manual Ban)</span>
              </h2>
              <form onSubmit={handleManualBan} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <input
                  type="text"
                  value={manualTargetId}
                  onChange={(e) => setManualTargetId(e.target.value)}
                  placeholder="ระบุ Target ID (เช่น uid หรือ tab_...)"
                  className="sm:col-span-4 rounded-xl border border-white/15 bg-[#2E2256]/75 px-3.5 py-2.5 text-base sm:text-sm text-[#FAF7FF] outline-none focus:border-[#D6C2FF]"
                />
                <input
                  type="text"
                  value={manualReason}
                  onChange={(e) => setManualReason(e.target.value)}
                  placeholder="ระบุเหตุผลการแบน..."
                  className="sm:col-span-5 rounded-xl border border-white/15 bg-[#2E2256]/75 px-3.5 py-2.5 text-base sm:text-sm text-[#FAF7FF] outline-none focus:border-[#D6C2FF]"
                />
                <button
                  type="submit"
                  disabled={!manualTargetId.trim()}
                  className="sm:col-span-3 rounded-xl bg-[#FF8FA3] px-4 py-2.5 text-sm font-semibold text-[#2E2256] disabled:opacity-45 cursor-pointer"
                >
                  แบนและตัดออกจากห้องทันที
                </button>
              </form>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Active Bans List */}
              <section className="glass-card p-5 sm:p-6 lg:col-span-5 space-y-3.5">
                <h2 className="text-base font-semibold text-[#FAF7FF]">
                  รายการที่ถูกแบนอยู่ ({data?.bans?.length ?? 0})
                </h2>

                {!data?.bans?.length ? (
                  <p className="rounded-xl border border-white/8 bg-[#2E2256]/50 p-4 text-xs text-[#DCD2F5] text-center">
                    ยังไม่มีรายการที่ถูกแบนในขณะนี้
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {data.bans.map((b) => (
                      <div
                        key={b.targetId}
                        className="rounded-xl border border-[#F2B5D4]/30 bg-[#2E2256]/65 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate font-mono text-xs text-[#D6C2FF]">
                              {b.targetId}
                            </div>
                            <div className="mt-0.5 text-xs text-[#FAF7FF]">{b.reason}</div>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#F2B5D4]/20 px-2 py-0.5 text-[10px] text-[#F2B5D4]">
                            {b.bannedBy === 'auto' ? 'แบนอัตโนมัติ' : 'แอดมิน'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1 text-[11px] text-[#DCD2F5]">
                          <span>{new Date(b.createdAt).toLocaleString('th-TH')}</span>
                          <button
                            type="button"
                            onClick={() => adminPost('/api/admin/unban', { targetId: b.targetId })}
                            className="rounded-full border border-[#D6C2FF]/40 bg-[#D6C2FF]/15 px-3 py-1 text-xs text-[#D6C2FF] hover:bg-[#D6C2FF]/28 cursor-pointer"
                          >
                            ปลดแบน
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Recent Reports Feed */}
              <section className="glass-card p-5 sm:p-6 lg:col-span-7 space-y-3.5">
                <h2 className="text-base font-semibold text-[#FAF7FF]">
                  ประวัติการรายงานล่าสุด ({data?.recentReports?.length ?? 0})
                </h2>

                {!data?.recentReports?.length ? (
                  <p className="rounded-xl border border-white/8 bg-[#2E2256]/50 p-6 text-xs text-[#DCD2F5] text-center">
                    ยังไม่มีรายงานพฤติกรรมไม่เหมาะสมเข้ามาในระบบ
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    {data.recentReports.map((rep) => (
                      <div
                        key={rep.id}
                        className={`rounded-xl border p-4 space-y-2 ${
                          rep.dismissed
                            ? 'border-white/8 bg-[#2E2256]/35 opacity-60'
                            : 'border-white/12 bg-[#2E2256]/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full bg-[#F2B5D4]/20 px-2.5 py-0.5 text-xs font-medium text-[#F2B5D4]">
                            {rep.reasonLabel}
                          </span>
                          <span className="text-[11px] text-[#DCD2F5]">
                            ผู้ถูกรายงานสะสม {rep.activeStrikes} ครั้ง ·{' '}
                            {new Date(rep.createdAt).toLocaleString('th-TH')}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-[#DCD2F5]">
                          <div className="truncate">
                            ผู้ถูกรายงาน:{' '}
                            <span className="font-mono text-[#FAF7FF]">{rep.targetId}</span>
                          </div>
                          <div className="truncate">
                            ผู้แจ้ง:{' '}
                            <span className="font-mono text-[#DCD2F5]">{rep.reporterId}</span>
                          </div>
                        </div>

                        {rep.note && (
                          <p className="rounded-lg bg-black/20 px-3 py-2 text-xs text-[#FAF7FF]">
                            หมายเหตุ: “{rep.note}”
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          {!rep.dismissed && (
                            <button
                              type="button"
                              onClick={() =>
                                adminPost('/api/admin/reports/dismiss', { reportId: rep.id })
                              }
                              className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-[#DCD2F5] hover:text-[#FAF7FF] cursor-pointer"
                            >
                              ยกเลิกรายงานนี้
                            </button>
                          )}

                          {rep.isBanned ? (
                            <button
                              type="button"
                              onClick={() =>
                                adminPost('/api/admin/unban', { targetId: rep.targetId })
                              }
                              className="rounded-full border border-[#D6C2FF]/40 bg-[#D6C2FF]/15 px-3.5 py-1 text-xs font-medium text-[#D6C2FF] cursor-pointer"
                            >
                              ปลดแบนผู้ใช้นี้
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `ยืนยันการแบน "${rep.targetId}" จากรายงาน "${rep.reasonLabel}"?`
                                  )
                                ) {
                                  adminPost('/api/admin/ban', {
                                    targetId: rep.targetId,
                                    reason: `แบนจากรายงาน: ${rep.reasonLabel}`,
                                  });
                                }
                              }}
                              className="rounded-full bg-[#FF8FA3] px-3.5 py-1 text-xs font-semibold text-[#2E2256] cursor-pointer"
                            >
                              แบนผู้ใช้นี้ทันที
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
