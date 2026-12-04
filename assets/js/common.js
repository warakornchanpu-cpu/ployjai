// PloiJai (ปล่อยใจ) — Shared UI (Navbar, Footer, Vent-to-Void Modal, Web Audio Synthesizer)
(() => {
  const BASE = window.location.pathname.startsWith('/ploijai') ? '/ploijai' : '';

  const pageUrl = (cleanPath) => {
    if (!cleanPath || cleanPath === '/') return BASE ? `${BASE}/` : '/';
    return `${BASE}${cleanPath}`;
  };

  const imgUrl = (name) => `${BASE}/assets/images/${name}`;

  const escapeHtml = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  // Procedural Web Audio API sound engine (zero external audio files)
  class PloiJaiSoundEngine {
    constructor() {
      this.ctx = null;
      this.rainNodes = null;
      this.padNodes = null;
      this.padTimer = null;
      this.rainEnabled = false;
      this.lofiEnabled = false;
    }

    ensureContext() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    setRain(enabled) {
      this.rainEnabled = Boolean(enabled);
      if (this.rainEnabled) this.startRain();
      else this.stopRain();
      return this.rainEnabled;
    }

    setLofiPad(enabled) {
      this.lofiEnabled = Boolean(enabled);
      if (this.lofiEnabled) this.startLofiPad();
      else this.stopLofiPad();
      return this.lofiEnabled;
    }

    startRain() {
      if (this.rainNodes) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const len = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.035;
        b6 = w * 0.115926;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1250;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 180;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 1.1);
      src.connect(hp);
      hp.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      this.rainNodes = { src, gain };
    }

    stopRain() {
      if (!this.rainNodes || !this.ctx) return;
      const { src, gain } = this.rainNodes;
      const now = this.ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.4);
        setTimeout(() => { try { src.stop(); src.disconnect(); } catch {} }, 450);
      } catch {}
      this.rainNodes = null;
    }

    startLofiPad() {
      if (this.padNodes) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const chords = [
        [174.61, 220.0, 261.63, 329.63],
        [164.81, 196.0, 246.94, 293.66],
        [146.83, 174.61, 220.0, 261.63],
        [130.81, 164.81, 196.0, 246.94],
      ];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 540;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 1.2);
      filter.connect(gain);
      gain.connect(ctx.destination);
      let idx = 0;
      const playChord = () => {
        if (!this.lofiEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        chords[idx++ % chords.length].forEach((freq, i) => {
          const osc = this.ctx.createOscillator();
          const vg = this.ctx.createGain();
          osc.type = i % 2 === 0 ? 'triangle' : 'sine';
          osc.detune.value = (i - 1.5) * 4.5;
          osc.frequency.setValueAtTime(freq, now);
          vg.gain.setValueAtTime(0.0001, now);
          vg.gain.linearRampToValueAtTime(0.22, now + 1.1);
          vg.gain.setValueAtTime(0.2, now + 3.2);
          vg.gain.exponentialRampToValueAtTime(0.0008, now + 4.9);
          osc.connect(vg);
          vg.connect(filter);
          osc.start(now);
          osc.stop(now + 5.0);
        });
      };
      playChord();
      this.padTimer = setInterval(playChord, 4400);
      this.padNodes = { gain };
    }

    stopLofiPad() {
      if (this.padTimer) { clearInterval(this.padTimer); this.padTimer = null; }
      if (!this.padNodes || !this.ctx) return;
      const { gain } = this.padNodes;
      const now = this.ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
      } catch {}
      this.padNodes = null;
    }

    playTone(freqs, dur = 0.4, type = 'triangle', vol = 0.06) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.value = f;
        const t = now + i * 0.07;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      });
    }

    playLampClick(on) { this.playTone([on ? 520 : 280], 0.08, 'sine', 0.06); }
    playCelestialChime() { this.playTone([523.25, 659.25, 783.99, 1046.5], 0.7, 'sine', 0.05); }
    playNotification(kind = 'message') {
      const notes = kind === 'match' ? [440, 554.37, 659.25] : kind === 'empathy' ? [392, 493.88, 587.33] : [587.33, 739.99];
      this.playTone(notes, 0.4, 'triangle', 0.06);
    }
  }

  const sound = new PloiJaiSoundEngine();

  const soundMixerHtml = (compact = false) => `
    <div class="sound-mixer" role="group" aria-label="เครื่องผสมเสียงบรรยากาศ">
      <button type="button" class="sound-btn" data-sound="rain" aria-pressed="false" title="เปิด/ปิดเสียงฝน">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M16.5 18a4.5 4.5 0 0 0 .8-8.93A6 6 0 0 0 6 10.5c0 .23.02.45.05.67A4 4 0 0 0 6.5 19h10Z" opacity=".55"/><path d="M9 21a1 1 0 0 1-.89-1.45l1-2a1 1 0 1 1 1.78.9l-1 2A1 1 0 0 1 9 21Zm5 0a1 1 0 0 1-.89-1.45l1-2a1 1 0 1 1 1.78.9l-1 2A1 1 0 0 1 14 21Z"/></svg>
        ${compact ? '' : '<span class="sound-label">เสียงฝน</span>'}
      </button>
      <button type="button" class="sound-btn" data-sound="lofi" aria-pressed="false" title="เปิด/ปิดเพลง Lofi">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 3a9 9 0 0 0-9 9v6a3 3 0 0 0 3 3h1a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2H5.07A7 7 0 0 1 18.93 13H17a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h1a3 3 0 0 0 3-3v-6a9 9 0 0 0-9-9Z"/></svg>
        ${compact ? '' : '<span class="sound-label">Lofi</span>'}
      </button>
    </div>
  `;

  const bindSoundButtons = (root = document) => {
    const sync = () => {
      document.querySelectorAll('[data-sound="rain"]').forEach((b) => {
        b.classList.toggle('active-rain', sound.rainEnabled);
        b.setAttribute('aria-pressed', String(sound.rainEnabled));
      });
      document.querySelectorAll('[data-sound="lofi"]').forEach((b) => {
        b.classList.toggle('active-lofi', sound.lofiEnabled);
        b.setAttribute('aria-pressed', String(sound.lofiEnabled));
      });
      window.dispatchEvent(new CustomEvent('ploijai:sound', { detail: { rain: sound.rainEnabled, lofi: sound.lofiEnabled } }));
    };

    root.querySelectorAll('[data-sound="rain"]').forEach((btn) => {
      btn.addEventListener('click', () => { sound.setRain(!sound.rainEnabled); sync(); });
    });
    root.querySelectorAll('[data-sound="lofi"]').forEach((btn) => {
      btn.addEventListener('click', () => { sound.setLofiPad(!sound.lofiEnabled); sync(); });
    });
  };

  const renderNavbar = (activeKey = 'home') => {
    const mount = document.getElementById('site-navbar');
    if (!mount) return;
    const links = [
      { key: 'home', href: pageUrl('/'), label: 'หน้าแรก' },
      { key: 'faq', href: pageUrl('/faq'), label: 'FAQ' },
      { key: 'support', href: pageUrl('/supportus'), label: 'สนับสนุนเรา' },
      { key: 'about', href: pageUrl('/aboutus'), label: 'เกี่ยวกับ' },
    ];
    mount.innerHTML = `
      <header class="site-header">
        <div class="container header-inner">
          <a href="${pageUrl('/')}" class="brand-link" aria-label="PloiJai หน้าแรก">
            <img src="${imgUrl('logo.png')}" alt="PloiJai">
          </a>
          <nav class="nav-links" aria-label="เมนูหลัก">
            ${links.map((l) => `<a href="${l.href}" class="nav-link ${l.key === activeKey ? 'active' : ''}">${l.label}</a>`).join('')}
          </nav>
          <div class="header-actions">
            ${soundMixerHtml(false)}
            <button type="button" class="menu-toggle" id="nav-menu-btn" aria-label="เปิดเมนู" aria-expanded="false">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            </button>
          </div>
        </div>
        <nav class="mobile-menu hidden" id="nav-mobile-menu" aria-label="เมนูมือถือ">
          ${links.map((l) => `<a href="${l.href}" class="nav-link ${l.key === activeKey ? 'active' : ''}">${l.label}</a>`).join('')}
        </nav>
      </header>
    `;
    bindSoundButtons(mount);
    const btn = mount.querySelector('#nav-menu-btn');
    const menu = mount.querySelector('#nav-mobile-menu');
    btn?.addEventListener('click', () => {
      const open = menu.classList.toggle('hidden') === false;
      btn.setAttribute('aria-expanded', String(open));
    });
  };

  const renderFooter = () => {
    const mount = document.getElementById('site-footer');
    if (!mount) return;
    const origin = window.location.origin + BASE;
    const shareUrl = encodeURIComponent(origin);
    const shareText = encodeURIComponent('PloiJai (ปล่อยใจ) — พื้นที่ปลอดภัยสำหรับระบายความในใจและรับฟังแบบนิรนาม 1 ต่อ 1');
    mount.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-top">
            <div class="footer-row">
              <a href="https://www.facebook.com/share/1A1EajdSsz/" target="_blank" rel="noopener noreferrer" class="btn-ghost">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" style="color:var(--accent-lilac)" aria-hidden="true"><path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02Z"/></svg>
                <span>Facebook Page</span>
              </a>
              <button type="button" class="btn-secondary" id="footer-share-btn" style="min-height:36px;padding:0.35rem 0.9rem;font-size:0.8rem">แชร์พื้นที่ดีๆ</button>
              <div class="share-drawer hidden" id="footer-share-drawer">
                <button type="button" id="footer-copy-link">คัดลอกลิงก์</button>
                <span style="opacity:.25">|</span>
                <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener noreferrer">Facebook</a>
                <span style="opacity:.25">|</span>
                <a href="https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}" target="_blank" rel="noopener noreferrer">X</a>
                <span style="opacity:.25">|</span>
                <a href="https://social-plugins.line.me/lineit/share?url=${shareUrl}" target="_blank" rel="noopener noreferrer">LINE</a>
              </div>
            </div>
            <div class="footer-legal">
              <a href="${pageUrl('/contactus')}">ติดต่อเรา</a>
              <span>·</span>
              <a href="${pageUrl('/tos')}">เงื่อนไขการใช้งาน</a>
              <span>·</span>
              <a href="${pageUrl('/privacy')}">นโยบายความเป็นส่วนตัว</a>
            </div>
          </div>
          <div class="footer-bottom">
            © 2026 PloiJai (ปล่อยใจ) — พื้นที่รับฟังและแบ่งปันความสบายใจยามค่ำคืน · สายด่วนสุขภาพจิตโทร 1323
          </div>
        </div>
      </footer>
    `;
    const shareBtn = mount.querySelector('#footer-share-btn');
    const drawer = mount.querySelector('#footer-share-drawer');
    const copyBtn = mount.querySelector('#footer-copy-link');
    shareBtn?.addEventListener('click', () => drawer.classList.toggle('hidden'));
    copyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(origin);
        copyBtn.textContent = 'คัดลอกแล้ว!';
        setTimeout(() => { copyBtn.textContent = 'คัดลอกลิงก์'; }, 2000);
      } catch {}
    });
  };

  // Vent-to-the-Void Modal (pure client-side, zero server storage)
  const openVoidModal = () => {
    const existing = document.getElementById('void-modal-root');
    if (existing) existing.remove();
    const wrap = document.createElement('div');
    wrap.id = 'void-modal-root';
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `
      <div class="glass-card modal-card" role="dialog" aria-modal="true" aria-labelledby="void-title">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:0.75rem">
          <h2 id="void-title" style="margin:0;font-size:1.15rem">ปล่อยลอยฟ้า (ไม่บันทึกข้อมูล)</h2>
          <button type="button" class="btn-ghost" id="void-close" aria-label="ปิดหน้าต่าง" style="min-height:32px;padding:0.25rem 0.6rem">✕</button>
        </div>
        <p class="text-mist" style="margin:0 0 0.85rem;font-size:0.82rem;line-height:1.6">
          พิมพ์ทุกความรู้สึกที่อัดอั้นลงไป แล้วกดปล่อยให้ลอยหายไปบนท้องฟ้ายามค่ำคืน (ข้อความจะไม่ถูกส่งขึ้นเซิร์ฟเวอร์)
        </p>
        <textarea id="void-input" rows="4" maxlength="400" class="input-field" placeholder="อยากปล่อยเรื่องอะไรออกไปคืนนี้..."></textarea>
        <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:0.9rem">
          <button type="button" class="btn-ghost" id="void-cancel">ปิด</button>
          <button type="button" class="btn-primary" id="void-release" style="min-height:40px;padding:0.5rem 1.2rem;font-size:0.86rem">ปล่อยลอยฟ้า</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    const input = wrap.querySelector('#void-input');
    const close = () => { wrap.remove(); window.removeEventListener('keydown', onEsc); };
    const onEsc = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onEsc);
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    wrap.querySelector('#void-close').addEventListener('click', close);
    wrap.querySelector('#void-cancel').addEventListener('click', close);
    wrap.querySelector('#void-release').addEventListener('click', () => {
      const txt = input.value.trim();
      if (!txt) return;
      sound.playCelestialChime();
      close();
      const lantern = document.createElement('div');
      lantern.className = 'lantern-float';
      lantern.textContent = txt.length > 60 ? txt.slice(0, 60) + '…' : txt;
      document.body.appendChild(lantern);
      setTimeout(() => lantern.remove(), 3500);
    });
    input.focus();
  };

  window.PloiJai = {
    BASE,
    pageUrl,
    imgUrl,
    escapeHtml,
    sound,
    soundMixerHtml,
    bindSoundButtons,
    renderNavbar,
    renderFooter,
    openVoidModal,
  };
})();
