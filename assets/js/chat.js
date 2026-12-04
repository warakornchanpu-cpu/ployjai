// PloiJai (ปล่อยใจ) — 1-on-1 Anonymous Chat Room Controller (Text + Quick Empathy + Context Icebreaker + 30s Ephemeral Voice)
(() => {
  const { pageUrl, escapeHtml, sound, soundMixerHtml, bindSoundButtons, openVoidModal } = window.PloiJai;
  const {
    apiFetch,
    getSavedRoomId,
    setSavedRoomId,
    setNotice,
    getVoiceUrl,
    sendVoiceNote,
    createPoller,
  } = window.PloiJaiClient;

  // Mount compact sound mixer in chat header
  const mixerMount = document.getElementById('chat-sound-mixer');
  if (mixerMount) {
    mixerMount.innerHTML = soundMixerHtml(true);
    bindSoundButtons(mixerMount);
  }

  let roomId = getSavedRoomId();
  let myRole = null;
  let venterMood = null;
  let roomClosed = false;
  let lastMessageId = 0;
  const renderedIds = new Set();
  let lastTypingSentAt = 0;
  let icebreakerIdx = 0;

  const ICEBREAKERS = {
    เหนื่อย: [
      'วันนี้เจอกับอะไรมาบ้างเหรอ เล่าให้ฟังได้นะ ไม่ต้องเกรงใจเลย',
      'พักหายใจก่อนก็ได้นะ พร้อมเมื่อไหร่ค่อยเล่าเรื่องที่ทำให้เหนื่อยให้ฟัง',
      'เหนื่อยมากไหมวันนี้ อยากระบายเรื่องไหนก่อนดี',
    ],
    เหงา: [
      'คืนนี้เงียบเหงาจังเลยเนอะ มีเรื่องอะไรอยากคุยเล่นหรืออยากเล่าไหม',
      'ดีใจที่ได้มาคุยกันคืนนี้นะ ช่วงนี้เป็นยังไงบ้าง',
      'อยู่เป็นเพื่อนคุยกันได้นะ คืนนี้อยากคุยเรื่องอะไรดี',
    ],
    เครียด: [
      'เรื่องที่ทำให้เครียดตอนนี้ หนักมากไหม ลองค่อยๆ เล่าออกมาทีละนิดก็ได้นะ',
      'ไม่ต้องเรียบเรียงคำพูดให้สวยก็ได้นะ พิมพ์ออกมาตามที่รู้สึกได้เลย',
      'อะไรที่กวนใจคุณอยู่ตอนนี้ เล่าให้เราฟังได้เต็มที่เลยนะ',
    ],
    default: [
      'สวัสดีนะ คืนนี้เป็นยังไงบ้าง มีอะไรอยากเล่าให้ฟังไหม',
      'ยินดีที่ได้คุยกันนะ อยากเริ่มจากเรื่องไหนก่อนได้เลย',
      'พื้นที่ตรงนี้เป็นของคุณนะ ค่อยๆ พิมพ์ได้เลย เราพร้อมฟัง',
    ],
  };

  const partnerNameEl = document.getElementById('partner-name');
  const partnerStatusEl = document.getElementById('partner-status');
  const partnerDotEl = document.getElementById('partner-dot');
  const messagesEl = document.getElementById('chat-messages');
  const typingRow = document.getElementById('typing-row');
  const composerArea = document.getElementById('composer-area');
  const closedCard = document.getElementById('closed-card');
  const closedReasonEl = document.getElementById('closed-reason');
  const msgForm = document.getElementById('msg-form');
  const msgInput = document.getElementById('msg-input');
  const sendBtn = document.getElementById('send-btn');
  const icebreakerBtn = document.getElementById('icebreaker-btn');
  const icebreakerLabel = document.getElementById('icebreaker-label');
  const voiceErrorEl = document.getElementById('voice-error');

  // Voice recording state
  const micBtn = document.getElementById('mic-btn');
  const recBar = document.getElementById('voice-rec-bar');
  const recTimerEl = document.getElementById('rec-timer');
  const recCancelBtn = document.getElementById('rec-cancel');
  const recSendBtn = document.getElementById('rec-send');

  let mediaRecorder = null;
  let mediaStream = null;
  let audioChunks = [];
  let recSeconds = 0;
  let recInterval = null;
  let recAction = 'cancel';

  const showVoiceError = (msg) => {
    if (!voiceErrorEl) return;
    if (!msg) { voiceErrorEl.classList.add('hidden'); voiceErrorEl.textContent = ''; return; }
    voiceErrorEl.textContent = msg;
    voiceErrorEl.classList.remove('hidden');
  };

  const stopRecording = (action = 'cancel') => {
    recAction = action;
    if (recInterval) { clearInterval(recInterval); recInterval = null; }
    if (recBar) recBar.classList.add('hidden');
    if (msgForm) msgForm.classList.remove('hidden');
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try { mediaRecorder.stop(); } catch {}
    } else if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
  };

  const startRecording = async () => {
    if (roomClosed || !roomId) return;
    showVoiceError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      showVoiceError('เบราว์เซอร์นี้ยังไม่รองรับการอัดข้อความเสียง');
      return;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
      try {
        mediaRecorder = new MediaRecorder(
          mediaStream,
          mimeType ? { mimeType, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 }
        );
      } catch {
        mediaRecorder = mimeType ? new MediaRecorder(mediaStream, { mimeType }) : new MediaRecorder(mediaStream);
      }

      audioChunks = [];
      recSeconds = 0;
      recAction = 'cancel';

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        if (mediaStream) {
          mediaStream.getTracks().forEach((t) => t.stop());
          mediaStream = null;
        }
        const action = recAction;
        const dur = Math.max(1, recSeconds);
        const type = mediaRecorder?.mimeType || 'audio/webm';
        mediaRecorder = null;
        if (action !== 'send' || roomClosed || !roomId) return;

        const blob = new Blob(audioChunks, { type });
        if (blob.size < 200) {
          showVoiceError('ไม่พบเสียงที่บันทึก ลองพูดใกล้ไมโครโฟนอีกครั้งนะ');
          return;
        }
        const res = await sendVoiceNote(roomId, blob, dur);
        if (!res.ok) {
          showVoiceError(
            res.data?.error === 'AUDIO_TOO_LARGE'
              ? 'ไฟล์เสียงใหญ่เกินไป (จำกัด 30 วินาที)'
              : 'ส่งข้อความเสียงไม่สำเร็จ กรุณาลองใหม่'
          );
        } else {
          poller.trigger();
        }
      };

      // Start WITHOUT timeslice for iOS Safari MP4 compatibility
      mediaRecorder.start();
      if (msgForm) msgForm.classList.add('hidden');
      if (recBar) recBar.classList.remove('hidden');
      if (recTimerEl) recTimerEl.textContent = '0:00 / 0:30';

      recInterval = setInterval(() => {
        recSeconds += 1;
        if (recTimerEl) recTimerEl.textContent = `0:${String(recSeconds).padStart(2, '0')} / 0:30`;
        if (recSeconds >= 30) stopRecording('send');
      }, 1000);
    } catch {
      showVoiceError('ไม่สามารถเข้าถึงไมโครโฟนได้ กรุณาอนุญาตสิทธิ์ไมโครโฟนในเบราว์เซอร์');
    }
  };

  micBtn?.addEventListener('click', startRecording);
  recCancelBtn?.addEventListener('click', () => stopRecording('cancel'));
  recSendBtn?.addEventListener('click', () => stopRecording('send'));

  const triggerEmpathyGlow = (color = 'rgba(242, 181, 212, 0.25)') => {
    const glow = document.createElement('div');
    glow.className = 'empathy-glow';
    glow.style.background = `radial-gradient(circle at center, ${color}, transparent 70%)`;
    document.body.appendChild(glow);
    setTimeout(() => glow.remove(), 1400);
  };

  const appendMessages = (messages = []) => {
    if (!messagesEl || !messages.length) return;
    const nearBottom = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 120;
    const isInitial = renderedIds.size === 0;
    const htmlParts = [];

    for (const m of messages) {
      const idKey = String(m.id ?? m.numericId ?? '');
      if (!idKey || renderedIds.has(idKey)) continue;
      renderedIds.add(idKey);
      const numId = Number(m.numericId || m.id || 0);
      if (numId > lastMessageId) lastMessageId = numId;

      if (!isInitial) {
        if (m.sender === 'partner') {
          sound.playNotification('message');
        } else if (m.sender === 'empathy') {
          sound.playNotification('empathy');
          triggerEmpathyGlow(m.glow?.color);
        }
      }

      if (m.sender === 'system') {
        htmlParts.push(`<div class="msg-row system"><div class="bubble system">${escapeHtml(m.text)}</div></div>`);
      } else if (m.sender === 'empathy') {
        htmlParts.push(`
          <div class="msg-row system">
            <div class="bubble empathy">${escapeHtml(m.text)}</div>
            <div class="msg-time">${escapeHtml(m.timestamp || '')}</div>
          </div>
        `);
      } else {
        const side = m.sender === 'me' ? 'me' : 'partner';
        if (m.isVoice && m.voiceId) {
          const src = getVoiceUrl(roomId, m.voiceId);
          const dur = Number(m.durationSec || 0);
          htmlParts.push(`
            <div class="msg-row ${side}">
              <div class="bubble ${side}">
                <div style="font-size:0.75rem;opacity:0.85;margin-bottom:0.35rem">ข้อความเสียง (${dur} วิ) · ลบทันทีเมื่อปิดห้อง</div>
                <audio class="voice-audio" controls preload="metadata" src="${escapeHtml(src)}"></audio>
              </div>
              <div class="msg-time">${escapeHtml(m.timestamp || '')}</div>
            </div>
          `);
        } else {
          htmlParts.push(`
            <div class="msg-row ${side}">
              <div class="bubble ${side}">${escapeHtml(m.text)}</div>
              <div class="msg-time">${escapeHtml(m.timestamp || '')}</div>
            </div>
          `);
        }
      }
    }

    if (htmlParts.length) {
      messagesEl.insertAdjacentHTML('beforeend', htmlParts.join(''));
      if (nearBottom || isInitial) {
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
    }
  };

  const showClosedState = (reason) => {
    roomClosed = true;
    stopRecording('cancel');
    setSavedRoomId(null);
    if (partnerDotEl) partnerDotEl.classList.add('offline');
    if (partnerStatusEl) partnerStatusEl.textContent = 'จบการสนทนาแล้ว';
    if (typingRow) typingRow.classList.add('hidden');
    if (composerArea) composerArea.classList.add('hidden');
    if (closedCard) closedCard.classList.remove('hidden');
    if (closedReasonEl && reason) closedReasonEl.textContent = reason;
    poller.stop();
  };

  const syncIcebreakerLabel = () => {
    if (!icebreakerLabel) return;
    icebreakerLabel.textContent = venterMood ? `สุ่มคำทักทาย (#${venterMood})` : 'สุ่มคำทักทาย';
  };

  icebreakerBtn?.addEventListener('click', () => {
    const pool = ICEBREAKERS[venterMood] || ICEBREAKERS.default;
    const text = pool[icebreakerIdx++ % pool.length];
    if (msgInput) {
      msgInput.value = text;
      msgInput.focus();
    }
  });

  // Quick empathy buttons (actionId: 'hug' | 'pat' | 'cocoa')
  document.querySelectorAll('[data-empathy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (roomClosed || !roomId) return;
      showVoiceError(null);
      const actionId = btn.dataset.empathy;
      try {
        const res = await apiFetch('/api/chat/empathy', { method: 'POST', body: { roomId, actionId } });
        if (!res.ok) {
          if (res.status === 429) showVoiceError('ส่งกำลังใจได้ทุก 3 วินาทีนะ รอสักครู่แล้วกดใหม่ได้เลย');
          return;
        }
        triggerEmpathyGlow(res.data?.glow?.color);
        sound.playNotification('empathy');
        poller.trigger();
      } catch {
        showVoiceError('ไม่สามารถส่งกำลังใจได้ชั่วคราว กรุณาลองใหม่');
      }
    });
  });

  // Send text message (preserves draft if network fails or rate-limited)
  msgForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (roomClosed || !roomId || !msgInput) return;
    const text = msgInput.value.trim();
    if (!text) return;
    showVoiceError(null);
    msgInput.value = '';
    sendBtn.disabled = true;
    try {
      const res = await apiFetch('/api/chat/message', { method: 'POST', body: { roomId, text } });
      if (!res.ok) {
        msgInput.value = text;
        showVoiceError(
          res.status === 429
            ? 'ส่งข้อความเร็วเกินไป กรุณารอสักครู่แล้วส่งใหม่อีกครั้ง'
            : 'ส่งข้อความไม่สำเร็จ กรุณาลองส่งใหม่อีกครั้ง'
        );
      } else {
        poller.trigger();
      }
    } catch {
      msgInput.value = text;
      showVoiceError('การเชื่อมต่อขัดข้องชั่วคราว ข้อความของคุณยังอยู่ในช่องพิมพ์');
    } finally {
      sendBtn.disabled = false;
      msgInput.focus();
    }
  });

  // Throttled typing indicator
  msgInput?.addEventListener('input', () => {
    if (roomClosed || !roomId) return;
    const now = Date.now();
    if (now - lastTypingSentAt > 1800) {
      lastTypingSentAt = now;
      apiFetch('/api/chat/typing', { method: 'POST', body: { roomId, isTyping: true } }).catch(() => {});
    }
  });

  // Exit confirm modal
  const exitModal = document.getElementById('exit-modal');
  document.getElementById('leave-btn')?.addEventListener('click', () => {
    if (roomClosed) { window.location.href = pageUrl('/'); return; }
    exitModal?.classList.remove('hidden');
  });
  document.getElementById('exit-cancel')?.addEventListener('click', () => exitModal?.classList.add('hidden'));
  document.getElementById('exit-confirm')?.addEventListener('click', async () => {
    exitModal?.classList.add('hidden');
    stopRecording('cancel');
    if (roomId && !roomClosed) {
      await apiFetch('/api/room/close', { method: 'POST', body: { roomId } });
    }
    showClosedState('คุณได้จบการสนทนาแล้ว ข้อความและไฟล์เสียงทั้งหมดถูกลบออกจากระบบเรียบร้อย');
  });

  // Report modal
  const reportModal = document.getElementById('report-modal');
  const reportForm = document.getElementById('report-form');
  const reportNote = document.getElementById('report-note');
  document.getElementById('report-btn')?.addEventListener('click', () => {
    if (roomClosed) return;
    reportModal?.classList.remove('hidden');
  });
  document.getElementById('report-cancel')?.addEventListener('click', () => reportModal?.classList.add('hidden'));
  reportForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!roomId || roomClosed) return;
    const reasonId = reportForm.querySelector('input[name="reason"]:checked')?.value || 'harassment';
    stopRecording('cancel');
    reportModal?.classList.add('hidden');
    await apiFetch('/api/room/report', {
      method: 'POST',
      body: { roomId, reasonId, note: reportNote?.value?.trim() || '' },
    });
    showClosedState('ส่งรายงานเรียบร้อยแล้ว ระบบได้ปิดห้องสนทนาและบล็อกการจับคู่กับผู้ใช้นี้เพื่อความปลอดภัยของคุณ');
  });

  // Post-chat actions
  document.getElementById('postchat-rematch')?.addEventListener('click', () => {
    window.location.href = pageUrl('/prechat');
  });
  document.getElementById('postchat-void')?.addEventListener('click', () => openVoidModal());
  document.getElementById('postchat-home')?.addEventListener('click', () => {
    window.location.href = pageUrl('/');
  });

  // Poller (incremental afterId so >100 messages work and <audio> elements never reset)
  const poller = createPoller({
    getUrl: () => {
      const qs = new URLSearchParams();
      if (roomId) qs.set('roomId', roomId);
      if (lastMessageId > 0) qs.set('afterId', String(lastMessageId));
      const str = qs.toString();
      return str ? `/api/poll?${str}` : '/api/poll';
    },
    isFast: () => !roomClosed,
    onData: (data) => {
      if (data.banned) {
        setSavedRoomId(null);
        setNotice({ message: 'บัญชีหรืออุปกรณ์นี้ถูกระงับการใช้งาน' });
        window.location.href = pageUrl('/');
        return;
      }

      const session = data.session;
      if (session && session.status === 'active' && session.roomId) {
        roomId = session.roomId;
        setSavedRoomId(roomId);
        myRole = session.myRole;
        venterMood = session.venterMood || null;
        if (partnerNameEl) {
          partnerNameEl.textContent = session.partnerPersona || (myRole === 'venter' ? 'เพื่อนรับฟังนิรนาม' : 'ผู้ระบายนิรนาม');
        }
        if (partnerStatusEl) {
          partnerStatusEl.textContent = venterMood && myRole === 'listener'
            ? `กำลังรู้สึก #${venterMood} · ออนไลน์`
            : (session.partnerConnected ? 'ออนไลน์ · นิรนาม 100%' : 'คู่สนทนากำลังเชื่อมต่อ...');
        }
        if (partnerDotEl) partnerDotEl.classList.toggle('offline', !session.partnerConnected);
        syncIcebreakerLabel();
        appendMessages(data.messages || []);
        if (typingRow) typingRow.classList.toggle('hidden', !session.partnerTyping);
        return;
      }

      if (session && session.status === 'closed') {
        showClosedState(
          session.closedReason === 'timeout'
            ? 'คู่สนทนาขาดการเชื่อมต่อเกินเวลา ระบบจึงปิดห้องและลบข้อความทั้งหมดแล้ว'
            : 'คู่สนทนาได้จบการสนทนาแล้ว ข้อความและไฟล์เสียงทั้งหมดถูกลบออกเรียบร้อย'
        );
        return;
      }

      setSavedRoomId(null);
      window.location.href = pageUrl('/prechat');
    },
    onError: () => {
      if (partnerStatusEl && !roomClosed) partnerStatusEl.textContent = 'กำลังเชื่อมต่อใหม่...';
    },
  });

  window.addEventListener('pagehide', () => stopRecording('cancel'));
})();
