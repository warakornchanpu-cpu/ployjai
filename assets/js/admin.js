// PloiJai (ปล่อยใจ) — Admin Moderation Console Controller
(() => {
  const { BASE, escapeHtml } = window.PloiJai;
  const TOKEN_KEY = 'ploijai_admin_passcode';

  let passcode = sessionStorage.getItem(TOKEN_KEY) || '';

  const loginSection = document.getElementById('admin-login-section');
  const dashSection = document.getElementById('admin-dashboard');
  const headerActions = document.getElementById('admin-header-actions');
  const loginForm = document.getElementById('admin-login-form');
  const passInput = document.getElementById('admin-passcode');
  const loginError = document.getElementById('admin-login-error');
  const loginBtn = document.getElementById('admin-login-btn');

  const kpiRooms = document.getElementById('kpi-rooms');
  const kpiQueues = document.getElementById('kpi-queues');
  const kpiReports = document.getElementById('kpi-reports');
  const kpiBans = document.getElementById('kpi-bans');
  const bansCount = document.getElementById('bans-count');
  const bansList = document.getElementById('bans-list');
  const reportsCount = document.getElementById('reports-count');
  const reportsList = document.getElementById('reports-list');

  const showError = (msg) => {
    if (!loginError) return;
    if (!msg) { loginError.classList.add('hidden'); loginError.textContent = ''; return; }
    loginError.textContent = msg;
    loginError.classList.remove('hidden');
  };

  const setAuthed = (ok) => {
    loginSection?.classList.toggle('hidden', ok);
    dashSection?.classList.toggle('hidden', !ok);
    headerActions?.classList.toggle('hidden', !ok);
  };

  const adminPost = async (endpoint, payload) => {
    const res = await fetch(`${BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${passcode}` },
      body: JSON.stringify(payload),
    });
    if (res.ok) await fetchOverview(passcode);
  };

  const renderOverview = (data) => {
    if (kpiRooms) kpiRooms.textContent = `${data?.live?.activeRooms ?? 0} ห้อง`;
    if (kpiQueues) kpiQueues.textContent = `${data?.live?.queues?.venters ?? 0} / ${data?.live?.queues?.listeners ?? 0}`;
    if (kpiReports) kpiReports.textContent = `${data?.stats?.activeReports ?? 0} รายการ`;
    if (kpiBans) kpiBans.textContent = `${data?.stats?.activeBans ?? 0} บัญชี`;

    const bans = data?.bans || [];
    if (bansCount) bansCount.textContent = String(bans.length);
    if (bansList) {
      if (!bans.length) {
        bansList.innerHTML = `<p class="text-mist" style="text-align:center;font-size:0.82rem;padding:1rem;background:rgba(46,34,86,0.45);border-radius:12px">ยังไม่มีรายการที่ถูกแบนในขณะนี้</p>`;
      } else {
        bansList.innerHTML = bans.map((b) => `
          <div style="border-radius:12px;border:1px solid rgba(242,181,212,0.3);background:rgba(46,34,86,0.65);padding:0.85rem;margin-bottom:0.6rem">
            <div style="display:flex;justify-content:space-between;gap:0.5rem;align-items:flex-start">
              <div style="min-width:0">
                <div style="font-family:monospace;font-size:0.78rem;color:var(--accent-lilac);word-break:break-all">${escapeHtml(b.targetId)}</div>
                <div style="font-size:0.82rem;margin-top:0.2rem">${escapeHtml(b.reason)}</div>
              </div>
              <span class="badge-rose">${b.bannedBy === 'auto' ? 'แบนอัตโนมัติ' : 'แอดมิน'}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:0.6rem;font-size:0.74rem;color:var(--text-mist)">
              <span>${escapeHtml(new Date(b.createdAt).toLocaleString('th-TH'))}</span>
              <button type="button" class="btn-secondary" data-unban="${escapeHtml(b.targetId)}" style="min-height:30px;padding:0.2rem 0.75rem;font-size:0.76rem">ปลดแบน</button>
            </div>
          </div>
        `).join('');
        bansList.querySelectorAll('[data-unban]').forEach((btn) => {
          btn.addEventListener('click', () => adminPost('/api/admin/unban', { targetId: btn.dataset.unban }));
        });
      }
    }

    const reports = data?.recentReports || [];
    if (reportsCount) reportsCount.textContent = String(reports.length);
    if (reportsList) {
      if (!reports.length) {
        reportsList.innerHTML = `<p class="text-mist" style="text-align:center;font-size:0.82rem;padding:1.25rem;background:rgba(46,34,86,0.45);border-radius:12px">ยังไม่มีรายงานพฤติกรรมไม่เหมาะสมเข้ามาในระบบ</p>`;
      } else {
        reportsList.innerHTML = reports.map((rep) => `
          <div style="border-radius:12px;border:1px solid rgba(255,255,255,${rep.dismissed ? '0.07' : '0.14'});background:rgba(46,34,86,${rep.dismissed ? '0.35' : '0.7'});padding:0.9rem;margin-bottom:0.65rem;opacity:${rep.dismissed ? '0.6' : '1'}">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:0.4rem;align-items:center">
              <span class="badge-rose">${escapeHtml(rep.reasonLabel)}</span>
              <span style="font-size:0.74rem;color:var(--text-mist)">สะสม ${Number(rep.activeStrikes || 0)} ครั้ง · ${escapeHtml(new Date(rep.createdAt).toLocaleString('th-TH'))}</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:0.3rem;margin-top:0.5rem;font-size:0.78rem;color:var(--text-mist)">
              <div style="word-break:break-all">ผู้ถูกรายงาน: <span style="font-family:monospace;color:var(--text-cream)">${escapeHtml(rep.targetId)}</span></div>
              <div style="word-break:break-all">ผู้แจ้ง: <span style="font-family:monospace">${escapeHtml(rep.reporterId)}</span></div>
            </div>
            ${rep.note ? `<div style="margin-top:0.45rem;padding:0.45rem 0.65rem;border-radius:8px;background:rgba(0,0,0,0.22);font-size:0.8rem">หมายเหตุ: “${escapeHtml(rep.note)}”</div>` : ''}
            <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;gap:0.45rem;margin-top:0.65rem">
              ${!rep.dismissed ? `<button type="button" class="btn-ghost" data-dismiss="${escapeHtml(rep.id)}" style="min-height:30px;padding:0.2rem 0.7rem;font-size:0.76rem">ยกเลิกรายงานนี้</button>` : ''}
              ${rep.isBanned
                ? `<button type="button" class="btn-secondary" data-unban="${escapeHtml(rep.targetId)}" style="min-height:30px;padding:0.2rem 0.75rem;font-size:0.76rem">ปลดแบนผู้ใช้นี้</button>`
                : `<button type="button" class="btn-danger" data-ban="${escapeHtml(rep.targetId)}" data-reason="${escapeHtml(rep.reasonLabel)}" style="min-height:30px;padding:0.2rem 0.75rem;font-size:0.76rem">แบนผู้ใช้นี้ทันที</button>`}
            </div>
          </div>
        `).join('');

        reportsList.querySelectorAll('[data-dismiss]').forEach((btn) => {
          btn.addEventListener('click', () => adminPost('/api/admin/reports/dismiss', { reportId: btn.dataset.dismiss }));
        });
        reportsList.querySelectorAll('[data-unban]').forEach((btn) => {
          btn.addEventListener('click', () => adminPost('/api/admin/unban', { targetId: btn.dataset.unban }));
        });
        reportsList.querySelectorAll('[data-ban]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const targetId = btn.dataset.ban;
            const reason = btn.dataset.reason || 'ละเมิดข้อตกลง';
            if (window.confirm(`ยืนยันการแบน "${targetId}" จากรายงาน "${reason}"?`)) {
              adminPost('/api/admin/ban', { targetId, reason: `แบนจากรายงาน: ${reason}` });
            }
          });
        });
      }
    }
  };

  const fetchOverview = async (token) => {
    if (!token) return false;
    showError(null);
    if (loginBtn) loginBtn.disabled = true;
    try {
      const res = await fetch(`${BASE}/api/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        setAuthed(false);
        showError('รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง');
        return false;
      }
      if (res.status === 429) {
        showError('กรอกรหัสผิดเกินจำนวนที่กำหนด กรุณารอสักครู่แล้วลองใหม่');
        return false;
      }
      if (res.status === 503) {
        showError('ระบบยังไม่ได้ตั้งค่า ADMIN_PASSCODE ใน php-api/config.local.php');
        return false;
      }
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'ERROR');
      passcode = token;
      sessionStorage.setItem(TOKEN_KEY, token);
      setAuthed(true);
      renderOverview(json);
      return true;
    } catch {
      showError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ PHP/MySQL ได้');
      return false;
    } finally {
      if (loginBtn) loginBtn.disabled = false;
    }
  };

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = passInput?.value?.trim();
    if (!code) return;
    await fetchOverview(code);
  });

  document.getElementById('admin-refresh-btn')?.addEventListener('click', () => fetchOverview(passcode));
  document.getElementById('admin-logout-btn')?.addEventListener('click', () => {
    sessionStorage.removeItem(TOKEN_KEY);
    passcode = '';
    if (passInput) passInput.value = '';
    setAuthed(false);
  });

  document.getElementById('manual-ban-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const targetInput = document.getElementById('manual-target-id');
    const reasonInput = document.getElementById('manual-reason');
    const target = targetInput?.value?.trim();
    if (!target) return;
    if (!window.confirm(`ยืนยันการแบน "${target}" และตัดออกจากห้องสนทนาทันที?`)) return;
    await adminPost('/api/admin/ban', {
      targetId: target,
      reason: reasonInput?.value?.trim() || 'ระงับโดยผู้ดูแลระบบ',
    });
    targetInput.value = '';
  });

  if (passcode) fetchOverview(passcode);
})();
