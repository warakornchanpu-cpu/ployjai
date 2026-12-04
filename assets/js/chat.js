// PloiJai (ปล่อยใจ) — 1-on-1 Anonymous Chat Room Controller (Text + Quick Empathy + Context Icebreaker + 30s Ephemeral Voice)
(() => {
  const { pageUrl, escapeHtml, sound, soundMixerHtml, bindSoundButtons, openVoidModal } = window.PloiJai;
  const {
    clientId,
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
  let lastMessageCount = 0;
  let lastTypingSentAt = 0;
  let icebreakerIdx = 0;

  // Context-Aware Icebreakers matched to venter's mood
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
  let recAction = 'cancel'; // 'send' | 'cancel'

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
        // Fallback for iOS Safari / strict browsers that reject audioBitsPerSecond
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

      // Call start() WITHOUT timeslice for iOS Safari MP4 compatibility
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

  // Empathy glow overlay
  const triggerEmpathyGlow = () => {
    const glow = document.createElement('div');
    glow.className = 'empathy-glow';
    document.body.appendChild(glow);
    setTimeout(() => glow.remove(), 1100);
  };

  const formatTime = (ts) => {
    try {
      return new Date(ts).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  };

  const renderMessages = (messages = []) => {
    if (!messagesEl) return;
    const nearBottom = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 120;
    const prevCount = lastMessageCount;
    lastMessageCount = messages.length;

    if (messages.length > prevCount && prevCount > 0) {
      const latest = messages[messages.length - 1];
      if (latest.senderId !== clientId && latest.type !== 'system') {
        sound.playNotification(latest.type === 'empathy' ? 'empathy' : 'message');
        if (latest.type === 'empathy') triggerEmpathyGlow();
      }
    }

    messagesEl.innerHTML = messages.map((m) => {
      if (m.type === 'system') {
        return `<div class="msg-row system"><div class="bubble system">${escapeHtml(m.text)}</div></div>`;
      }
      const isMe = m.senderId === clientId;
      const side = isMe ? 'me' : 'partner';
      if (m.type === 'empathy') {
        return `
          <div class="msg-row ${side}">
            <div class="bubble empathy">${escapeHtml(m.text)}</div>
            <div class="msg-time">${formatTime(m.createdAt)}</div>
          </div>
        `;
      }
      if (m.type === 'voice' && m.voiceId) {
        const src = getVoiceUrl(roomId, m.voiceId);
        const dur = Number(m.durationSec || 0);
        return `
          <div class="msg-row ${side}">
            <div class="bubble ${side}">
              <div style="font-size:0.75rem;opacity:0.85;margin-bottom:0.35rem">ข้อความเสียง (${dur} วิ) · ลบทันทีเมื่อปิดห้อง</div>
              <audio class="voice-audio" controls preload="metadata" src="${escapeHtml(src)}"></audio>
            </div>
            <div class="msg-time">${formatTime(m.createdAt)}</div>
          </div>
        `;
      }
      return `
        <div class="msg-row ${side}">
          <div class="bubble ${side}">${escapeHtml(m.text)}</div>
          <div class="msg-time">${formatTime(m.createdAt)}</div>
        </div>
      `;
    }).join('');

    if (nearBottom || prevCount === 0) {
      messagesEl.scrollTop = messagesEl.scrollHeight;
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

  // Quick empathy buttons
  document.querySelectorAll('[data-empathy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (roomClosed || !roomId) return;
      const text = btn.dataset.empathy;
      triggerEmpathyGlow();
      sound.playNotification('empathy');
      await apiFetch('/api/chat/empathy', { method: 'POST', body: { roomId, text } });
      poller.trigger();
    });
  });

  // Send text message
  msgForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (roomClosed || !roomId || !msgInput) return;
    const text = msgInput.value.trim();
    if (!text) return;
    msgInput.value = '';
    sendBtn.disabled = true;
    try {
      await apiFetch('/api/chat/message', { method: 'POST', body: { roomId, text } });
      poller.trigger();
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
      await apiFetch('/api/chat/close', { method: 'POST', body: { roomId } });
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
    const reason = reportForm.querySelector('input[name="reason"]:checked')?.value || 'harassment';
    stopRecording('cancel');
    reportModal?.classList.add('hidden');
    await apiFetch('/api/chat/report', {
      method: 'POST',
      body: { roomId, reason, note: reportNote?.value?.trim() || '' },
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

  // Poller
  const poller = createPoller({
    getUrl: () => (roomId ? `/api/poll?roomId=${encodeURIComponent(roomId)}` : '/api/poll'),
    isFast: () => !roomClosed,
    onData: (data) => {
      if (data.status === 'banned') {
        setSavedRoomId(null);
        setNotice({ message: data.reason || 'บัญชีหรืออุปกรณ์นี้ถูกระงับการใช้งาน' });
        window.location.href = pageUrl('/');
        return;
      }

      if (data.status === 'matched' && data.roomId) {
        roomId = data.roomId;
        setSavedRoomId(roomId);
        myRole = data.role;
        venterMood = data.venterMood || null;
        if (partnerNameEl) {
          partnerNameEl.textContent = myRole === 'venter' ? 'เพื่อนรับฟังนิรนาม' : 'ผู้ระบายนิรนาม';
        }
        if (partnerStatusEl) {
          partnerStatusEl.textContent = venterMood && myRole === 'listener'
            ? `กำลังรู้สึก #${venterMood} · ออนไลน์`
            : 'ออนไลน์ · นิรนาม 100%';
        }
        if (partnerDotEl) partnerDotEl.classList.remove('offline');
        syncIcebreakerLabel();
        renderMessages(data.messages || []);
        if (typingRow) typingRow.classList.toggle('hidden', !data.partnerTyping);
        return;
      }

      if (data.status === 'closed') {
        if (data.messages?.length) renderMessages(data.messages);
        showClosedState(
          data.closedReason || 'คู่สนทนาได้จบการสนทนาแล้ว ข้อความและไฟล์เสียงทั้งหมดถูกลบออกเรียบร้อย'
        );
        return;
      }

      if (data.status === 'idle' || data.status === 'waiting') {
        setSavedRoomId(null);
        window.location.href = pageUrl('/prechat');
      }
    },
    onError: () => {
      if (partnerStatusEl && !roomClosed) partnerStatusEl.textContent = 'กำลังเชื่อมต่อใหม่...';
    },
  });

  window.addEventListener('pagehide', () => stopRecording('cancel'));
})();
