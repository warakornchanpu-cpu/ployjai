import crypto from 'node:crypto';
import { EMPATHY_ACTIONS, LOFI_PERSONAS, formatThaiTime } from '../src/services/chatEngine.js';
import { ModerationStore } from './moderationStore.js';

export const MAX_MESSAGE_LENGTH = 1000;
export const RECONNECT_GRACE_MS = 60_000;
export const BAN_STRIKE_THRESHOLD = 2;
const RATE_WINDOW_MS = 3_000;
const RATE_MAX_MESSAGES = 8;

export const REPORT_REASONS = [
  { id: 'harassment', label: 'คุกคามทางเพศ / ล่วงละเมิด' },
  { id: 'verbal_abuse', label: 'ใช้ถ้อยคำรุนแรง / ซ้ำเติม' },
  { id: 'privacy_violation', label: 'ขอข้อมูลส่วนตัว / นัดพบภายนอก' },
  { id: 'spam', label: 'โฆษณา / สแปมก่อกวน' },
];

export class MatchmakerHub {
  constructor({
    graceMs = RECONNECT_GRACE_MS,
    banThreshold = BAN_STRIKE_THRESHOLD,
    store = null,
    dbPath = ':memory:',
    onGraceExpired,
  } = {}) {
    this.graceMs = graceMs;
    this.banThreshold = banThreshold;
    this.store = store || new ModerationStore({ dbPath });
    this.onGraceExpired = onGraceExpired;
    this.venterQueue = [];
    this.listenerQueue = [];
    this.rooms = new Map();
    this.clientToRoom = new Map();
    this.graceTimers = new Map();
    this.rateBuckets = new Map();
  }

  getQueueCounts() {
    return {
      venters: this.venterQueue.length,
      listeners: this.listenerQueue.length,
    };
  }

  isBanned(id) {
    return this.store.isBanned(id);
  }

  isPairBlocked(modA, modB) {
    return this.store.isPairBlocked(modA, modB);
  }

  removeFromQueues(clientId) {
    const beforeV = this.venterQueue.length;
    const beforeL = this.listenerQueue.length;
    this.venterQueue = this.venterQueue.filter((entry) => entry.clientId !== clientId);
    this.listenerQueue = this.listenerQueue.filter((entry) => entry.clientId !== clientId);
    return beforeV !== this.venterQueue.length || beforeL !== this.listenerQueue.length;
  }

  kickModerationTarget(targetId) {
    const clean = String(targetId || '');
    if (!clean) return { affectedSocketIds: [], closedPartners: [] };

    const affectedSocketIds = [];
    const closedPartners = [];

    for (const q of [this.venterQueue, this.listenerQueue]) {
      for (const item of q) {
        if (item.clientId === clean || item.moderationId === clean) {
          affectedSocketIds.push(item.socketId);
        }
      }
    }
    this.venterQueue = this.venterQueue.filter(
      (item) => item.clientId !== clean && item.moderationId !== clean
    );
    this.listenerQueue = this.listenerQueue.filter(
      (item) => item.clientId !== clean && item.moderationId !== clean
    );

    for (const [roomId, room] of [...this.rooms.entries()]) {
      const offender = Object.values(room.participants).find(
        (p) => p.clientId === clean || p.moderationId === clean
      );
      if (offender) {
        if (offender.socketId) affectedSocketIds.push(offender.socketId);
        const closed = this.closeRoom(roomId, offender.clientId);
        if (closed?.partner) closedPartners.push({ roomId, partner: closed.partner });
      }
    }

    return { affectedSocketIds, closedPartners };
  }

  enqueue({ clientId, moderationId, socketId, role, mood = null }) {
    if (!clientId || !socketId) throw new Error('clientId and socketId required');
    const modId = moderationId || clientId;

    if (this.isBanned(modId) || this.isBanned(clientId)) {
      return { ok: false, error: 'BANNED', counts: this.getQueueCounts() };
    }

    const cleanRole = role === 'listener' ? 'listener' : 'venter';
    const cleanMood = typeof mood === 'string' && mood.trim() ? mood.trim().slice(0, 24) : null;

    this.removeFromQueues(clientId);

    const existingRoomId = this.clientToRoom.get(clientId);
    if (existingRoomId) {
      this.closeRoom(existingRoomId, clientId);
    }

    const oppositeQueue = cleanRole === 'venter' ? this.listenerQueue : this.venterQueue;
    const partnerIdx = oppositeQueue.findIndex(
      (item) =>
        item.clientId !== clientId &&
        item.moderationId !== modId &&
        !this.isPairBlocked(modId, item.moderationId)
    );

    if (partnerIdx !== -1) {
      const [partner] = oppositeQueue.splice(partnerIdx, 1);
      const meEntry = { clientId, moderationId: modId, socketId, role: cleanRole, mood: cleanMood };
      const room = this.createRoom(
        cleanRole === 'venter' ? meEntry : { ...partner, role: 'venter' },
        cleanRole === 'listener' ? meEntry : { ...partner, role: 'listener' }
      );
      return { ok: true, matched: true, room, counts: this.getQueueCounts() };
    }

    const targetQueue = cleanRole === 'venter' ? this.venterQueue : this.listenerQueue;
    targetQueue.push({ clientId, moderationId: modId, socketId, role: cleanRole, mood: cleanMood });
    return { ok: true, matched: false, counts: this.getQueueCounts() };
  }

  createRoom(venter, listener) {
    // 128-bit random room ID prevents room enumeration or guessing
    const roomId = `rm_${crypto.randomBytes(16).toString('hex')}`;
    const venterPersona = LOFI_PERSONAS[Math.floor(Math.random() * LOFI_PERSONAS.length)];
    const listenerPool = LOFI_PERSONAS.filter((p) => p !== venterPersona);
    const listenerPersona = listenerPool[Math.floor(Math.random() * listenerPool.length)];
    const timeStr = formatThaiTime();

    const room = {
      roomId,
      createdAt: Date.now(),
      openedAtTimeStr: timeStr,
      participants: {
        [venter.clientId]: {
          clientId: venter.clientId,
          moderationId: venter.moderationId || venter.clientId,
          socketId: venter.socketId,
          role: 'venter',
          persona: venterPersona,
          mood: venter.mood || null,
          connected: true,
        },
        [listener.clientId]: {
          clientId: listener.clientId,
          moderationId: listener.moderationId || listener.clientId,
          socketId: listener.socketId,
          role: 'listener',
          persona: listenerPersona,
          mood: listener.mood || null,
          connected: true,
        },
      },
    };

    this.rooms.set(roomId, room);
    this.clientToRoom.set(venter.clientId, roomId);
    this.clientToRoom.set(listener.clientId, roomId);

    return room;
  }

  buildSessionView(room, viewerClientId) {
    const me = room.participants[viewerClientId];
    const partner = Object.values(room.participants).find((p) => p.clientId !== viewerClientId);
    if (!me || !partner) return null;

    const moodInfo =
      me.role === 'listener' && partner.mood
        ? ` · ความรู้สึกของผู้ระบาย: #${partner.mood}`
        : me.mood
          ? ` · อารมณ์ของคุณ: #${me.mood}`
          : '';

    return {
      roomId: room.roomId,
      myRole: me.role,
      myPersona: me.persona,
      partnerRole: partner.role,
      partnerPersona: partner.persona,
      partnerConnected: partner.connected,
      systemGreeting: {
        id: `sys-match-${room.roomId}`,
        sender: 'system',
        text: `จับคู่สำเร็จแล้ว · คุณกำลังคุยกับ "${partner.persona}" (${partner.role === 'listener' ? 'ผู้รับฟัง' : 'ผู้ระบาย'})${moodInfo}`,
        timestamp: room.openedAtTimeStr || formatThaiTime(),
      },
    };
  }

  getPartner(roomId, clientId) {
    const room = this.rooms.get(roomId);
    if (!room || !room.participants[clientId]) return null;
    return Object.values(room.participants).find((p) => p.clientId !== clientId) || null;
  }

  checkRateLimit(clientId) {
    const now = Date.now();
    const recent = (this.rateBuckets.get(clientId) || []).filter((t) => now - t < RATE_WINDOW_MS);
    if (recent.length >= RATE_MAX_MESSAGES) {
      this.rateBuckets.set(clientId, recent);
      return false;
    }
    recent.push(now);
    this.rateBuckets.set(clientId, recent);
    return true;
  }

  validateAndBuildMessage({ roomId, clientId, rawText }) {
    const room = this.rooms.get(roomId);
    if (!room || !room.participants[clientId]) {
      return { ok: false, error: 'ROOM_NOT_FOUND' };
    }
    if (!this.checkRateLimit(clientId)) {
      return { ok: false, error: 'RATE_LIMITED' };
    }
    const text = String(rawText ?? '').trim();
    if (!text) {
      return { ok: false, error: 'EMPTY_MESSAGE' };
    }
    const clipped = text.slice(0, MAX_MESSAGE_LENGTH);
    const id = `msg_${crypto.randomBytes(5).toString('hex')}`;
    const timestamp = formatThaiTime();
    const partner = this.getPartner(roomId, clientId);

    return {
      ok: true,
      partner,
      forSender: { id, sender: 'me', text: clipped, timestamp },
      forPartner: { id, sender: 'partner', text: clipped, timestamp },
    };
  }

  buildEmpathyEvents({ roomId, clientId, actionId }) {
    const room = this.rooms.get(roomId);
    if (!room || !room.participants[clientId]) return { ok: false, error: 'ROOM_NOT_FOUND' };
    if (!this.checkRateLimit(clientId)) return { ok: false, error: 'RATE_LIMITED' };

    const action = EMPATHY_ACTIONS.find((a) => a.id === actionId);
    if (!action) return { ok: false, error: 'INVALID_EMPATHY' };

    const me = room.participants[clientId];
    const partner = this.getPartner(roomId, clientId);
    const timestamp = formatThaiTime();
    const id = `emp_${crypto.randomBytes(5).toString('hex')}`;

    return {
      ok: true,
      action,
      partner,
      forSender: {
        id,
        sender: 'empathy',
        text: `คุณ${action.systemText}`,
        timestamp,
      },
      forPartner: {
        id,
        sender: 'empathy',
        text: `${me.persona} ${action.systemText}`,
        timestamp,
      },
    };
  }

  reportPartner({ roomId, reporterClientId, reasonId, note = '' }) {
    const room = this.rooms.get(roomId);
    const reporter = room?.participants?.[reporterClientId];
    if (!room || !reporter) {
      return { ok: false, error: 'ROOM_NOT_FOUND' };
    }
    const validReason = REPORT_REASONS.find((r) => r.id === reasonId);
    if (!validReason) {
      return { ok: false, error: 'INVALID_REASON' };
    }

    const partner = this.getPartner(roomId, reporterClientId);
    if (!partner) {
      return { ok: false, error: 'PARTNER_NOT_FOUND' };
    }

    const reporterModId = reporter.moderationId || reporter.clientId;
    const targetModId = partner.moderationId || partner.clientId;

    const { strikeCount, targetBanned } = this.store.recordReport({
      id: `rep_${crypto.randomBytes(5).toString('hex')}`,
      targetId: targetModId,
      reporterId: reporterModId,
      reasonId: validReason.id,
      reasonLabel: validReason.label,
      note,
      banThreshold: this.banThreshold,
    });

    if (targetBanned) {
      if (partner.clientId !== targetModId) {
        this.store.banUser({
          targetId: partner.clientId,
          reason: `ถูกรายงานสะสมครบ ${strikeCount} ครั้ง (${validReason.label})`,
          bannedBy: 'auto',
        });
      }
      this.removeFromQueues(partner.clientId);
    }

    this.closeRoom(roomId, reporterClientId);

    return {
      ok: true,
      partner,
      strikeCount,
      targetBanned,
    };
  }

  handleTemporaryDisconnect(clientId, socketId) {
    const queueChanged = this.removeFromQueues(clientId);
    const roomId = this.clientToRoom.get(clientId);
    if (!roomId) return { queueChanged, partner: null };

    const room = this.rooms.get(roomId);
    const participant = room?.participants?.[clientId];
    if (!room || !participant || participant.socketId !== socketId) {
      return { queueChanged, partner: null };
    }

    participant.connected = false;
    const partner = this.getPartner(roomId, clientId);
    const timerKey = `${roomId}:${clientId}`;

    if (this.graceTimers.has(timerKey)) {
      clearTimeout(this.graceTimers.get(timerKey));
    }

    const timer = setTimeout(() => {
      this.graceTimers.delete(timerKey);
      const closed = this.closeRoom(roomId, clientId);
      if (closed && this.onGraceExpired) {
        this.onGraceExpired({ roomId, expiredClientId: clientId, partner: closed.partner });
      }
    }, this.graceMs);

    if (timer.unref) timer.unref();
    this.graceTimers.set(timerKey, timer);

    return { queueChanged, roomId, partner };
  }

  rejoinRoom({ roomId, clientId, newSocketId }) {
    const room = this.rooms.get(roomId);
    const participant = room?.participants?.[clientId];
    if (!room || !participant) return { ok: false };

    const timerKey = `${roomId}:${clientId}`;
    if (this.graceTimers.has(timerKey)) {
      clearTimeout(this.graceTimers.get(timerKey));
      this.graceTimers.delete(timerKey);
    }

    participant.socketId = newSocketId;
    participant.connected = true;
    const partner = this.getPartner(roomId, clientId);

    return {
      ok: true,
      sessionView: this.buildSessionView(room, clientId),
      partner,
    };
  }

  closeRoom(roomId, closedByClientId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const partner = Object.values(room.participants).find((p) => p.clientId !== closedByClientId) || null;

    for (const p of Object.values(room.participants)) {
      this.clientToRoom.delete(p.clientId);
      this.rateBuckets.delete(p.clientId);
      const key = `${roomId}:${p.clientId}`;
      if (this.graceTimers.has(key)) {
        clearTimeout(this.graceTimers.get(key));
        this.graceTimers.delete(key);
      }
    }

    this.rooms.delete(roomId);
    return { roomId, partner };
  }

  close() {
    this.store.close();
  }
}
