import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Server } from 'socket.io';
import { MatchmakerHub, REPORT_REASONS } from './matchmaker.js';
import { ModerationStore } from './moderationStore.js';
import { resolveVerifiedIdentity } from './authVerifier.js';
import { formatThaiTime } from '../src/services/chatEngine.js';

const PORT = Number(process.env.PORT || 3001);
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || '';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const DEFAULT_ADMIN_PASSCODE =
  process.env.ADMIN_PASSCODE || (IS_PRODUCTION ? '' : 'ploijai-admin-2026');
const ALLOWED_ORIGINS = String(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const ADMIN_RATE_WINDOW_MS = 15 * 60_000;
const ADMIN_RATE_MAX_FAILURES = 10;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const DEFAULT_SQLITE_PATH = path.resolve(__dirname, 'data/moderation.sqlite');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 32_768) {
        req.destroy();
        reject(new Error('PAYLOAD_TOO_LARGE'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function isAuthorizedAdmin(req, expectedPasscode) {
  if (!expectedPasscode) return false;
  const header = String(req.headers.authorization || '');
  if (!header.startsWith('Bearer ')) return false;
  const token = header.slice(7);
  const a = Buffer.from(token, 'utf8');
  const b = Buffer.from(String(expectedPasscode), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getClientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket?.remoteAddress || 'unknown';
}

let cachedIndexHtml = null;
let cachedIndexMtimeMs = 0;

function getIndexHtml(indexHtmlPath) {
  const mtimeMs = fs.statSync(indexHtmlPath).mtimeMs;
  if (cachedIndexHtml === null || mtimeMs !== cachedIndexMtimeMs) {
    cachedIndexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
    cachedIndexMtimeMs = mtimeMs;
  }
  return cachedIndexHtml;
}

function serveStaticOrSpa(req, res) {
  const indexHtmlPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('PloiJai Real-Time Matchmaking Server');
    return;
  }

  let parsedUrl;
  let safeRelPath;
  try {
    parsedUrl = new URL(req.url || '/', 'http://localhost');
    safeRelPath = decodeURIComponent(parsedUrl.pathname).replace(/^\/+/, '');
  } catch {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const candidate = path.resolve(DIST_DIR, safeRelPath);

  if (candidate !== DIST_DIR && !candidate.startsWith(DIST_DIR + path.sep)) {
    res.writeHead(403, SECURITY_HEADERS);
    res.end('Forbidden');
    return;
  }

  if (safeRelPath && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    const ext = path.extname(candidate).toLowerCase();
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    });
    fs.createReadStream(candidate).pipe(res);
    return;
  }

  res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
  const rawProto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim().toLowerCase();
  const safeProto = rawProto === 'https' ? 'https' : 'http';
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`)
    .split(',')[0]
    .trim();
  const safeHost = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost) ? rawHost : `localhost:${PORT}`;
  const safePath = parsedUrl.pathname.replace(/[&<>"']/g, '');
  const origin = `${safeProto}://${safeHost}`;
  const rawHtml = getIndexHtml(indexHtmlPath);
  const resolvedHtml = rawHtml
    .replace('content="/og-banner.webp"', `content="${origin}/og-banner.webp"`)
    .replace('</head>', `  <meta property="og:url" content="${origin}${safePath}" />\n  </head>`);
  res.end(resolvedHtml);
}

export function createPloiJaiServer({
  graceMs,
  banThreshold,
  projectId = FIREBASE_PROJECT_ID,
  dbPath = DEFAULT_SQLITE_PATH,
  adminPasscode = DEFAULT_ADMIN_PASSCODE,
  adminMaxFailures = ADMIN_RATE_MAX_FAILURES,
  corsOrigin = ALLOWED_ORIGINS.length
    ? ALLOWED_ORIGINS
    : IS_PRODUCTION
      ? false
      : ['http://localhost:5173', 'http://127.0.0.1:5173'],
} = {}) {
  let ioRef = null;
  const store = new ModerationStore({ dbPath });
  const adminFailures = new Map();

  const hub = new MatchmakerHub({
    graceMs,
    banThreshold,
    store,
    onGraceExpired: ({ roomId, partner }) => {
      if (partner && ioRef) {
        ioRef.to(partner.socketId).emit('room:closed', {
          roomId,
          reason: 'timeout',
          message: {
            id: `sys-timeout-${Date.now()}`,
            sender: 'system',
            text: 'คู่สนทนาขาดการเชื่อมต่อเกินเวลาที่กำหนด ห้องสนทนานี้ถูกปิดถาวรแล้ว',
            timestamp: formatThaiTime(),
          },
        });
      }
    },
  });

  const broadcastCounts = () => {
    ioRef?.emit('queue:counts', hub.getQueueCounts());
  };

  const httpServer = http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (urlPath === '/api/health') {
      sendJson(res, 200, {
        status: 'ok',
        service: 'ploijai-socket-server',
        authMode: projectId ? 'firebase-jwt' : 'dev-session',
        persistence: dbPath === ':memory:' ? 'memory' : 'sqlite',
        activeRooms: hub.rooms.size,
        queues: hub.getQueueCounts(),
        reportReasons: REPORT_REASONS.length,
      });
      return;
    }

    if (urlPath.startsWith('/api/admin/')) {
      // Prevent browsers and proxies from caching sensitive admin moderation responses
      res.setHeader('Cache-Control', 'no-store');
      if (!adminPasscode) {
        sendJson(res, 503, { ok: false, error: 'ADMIN_NOT_CONFIGURED' });
        return;
      }

      const ip = getClientIp(req);
      const now = Date.now();
      if (adminFailures.size > 500) {
        for (const [k, times] of adminFailures.entries()) {
          if (times.every((t) => now - t >= ADMIN_RATE_WINDOW_MS)) adminFailures.delete(k);
        }
      }
      const recentFails = (adminFailures.get(ip) || []).filter(
        (t) => now - t < ADMIN_RATE_WINDOW_MS
      );
      if (recentFails.length >= adminMaxFailures) {
        adminFailures.set(ip, recentFails);
        sendJson(res, 429, { ok: false, error: 'TOO_MANY_ATTEMPTS' });
        return;
      }

      if (!isAuthorizedAdmin(req, adminPasscode)) {
        recentFails.push(now);
        adminFailures.set(ip, recentFails);
        sendJson(res, 401, { ok: false, error: 'UNAUTHORIZED' });
        return;
      }
      adminFailures.delete(ip);

      try {
        if (req.method === 'GET' && urlPath === '/api/admin/overview') {
          const summary = store.getDashboardSummary();
          sendJson(res, 200, {
            ok: true,
            live: {
              activeRooms: hub.rooms.size,
              queues: hub.getQueueCounts(),
            },
            ...summary,
          });
          return;
        }

        if (req.method === 'POST' && urlPath === '/api/admin/ban') {
          const body = await readJsonBody(req);
          const banned = store.banUser({
            targetId: body.targetId,
            reason: body.reason || 'ระงับการใช้งานโดยผู้ดูแลระบบ',
            bannedBy: 'admin',
          });
          if (!banned.ok) {
            sendJson(res, 400, banned);
            return;
          }

          const kicked = hub.kickModerationTarget(banned.targetId);
          broadcastCounts();

          for (const sid of kicked.affectedSocketIds) {
            ioRef?.to(sid).emit('moderation:banned', {
              message: 'บัญชีหรือเซสชันของคุณถูกระงับการใช้งานโดยผู้ดูแลระบบ',
            });
          }
          for (const { roomId, partner } of kicked.closedPartners) {
            if (partner?.socketId) {
              ioRef?.to(partner.socketId).emit('room:closed', {
                roomId,
                reason: 'partner_left',
                message: {
                  id: `sys-admin-${Date.now()}`,
                  sender: 'system',
                  text: 'ห้องสนทนาถูกยุติเนื่องจากคู่สนทนาถูกระงับสิทธิ์การใช้งาน',
                  timestamp: formatThaiTime(),
                },
              });
            }
          }

          sendJson(res, 200, { ok: true, targetId: banned.targetId });
          return;
        }

        if (req.method === 'POST' && urlPath === '/api/admin/unban') {
          const body = await readJsonBody(req);
          const unbanned = store.unbanUser(body.targetId);
          sendJson(res, unbanned.ok ? 200 : 400, unbanned);
          return;
        }

        if (req.method === 'POST' && urlPath === '/api/admin/reports/dismiss') {
          const body = await readJsonBody(req);
          const dismissed = store.dismissReport(body.reportId);
          sendJson(res, dismissed.ok ? 200 : 400, dismissed);
          return;
        }

        sendJson(res, 404, { ok: false, error: 'NOT_FOUND' });
        return;
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message || 'BAD_REQUEST' });
        return;
      }
    }

    serveStaticOrSpa(req, res);
  });

  const io = new Server(httpServer, {
    // Cap Socket.io payload size to 16 KB to prevent memory-exhaustion frames
    maxHttpBufferSize: 16 * 1024,
    cors: {
      origin: corsOrigin,
      credentials: true,
    },
  });
  ioRef = io;

  io.use(async (socket, next) => {
    const rawClientId = String(socket.handshake.auth?.clientId || socket.id).slice(0, 64);
    const idToken = socket.handshake.auth?.idToken || null;
    const verified = await resolveVerifiedIdentity({
      idToken,
      fallbackClientId: rawClientId,
      projectId,
    });
    if (!verified.ok) {
      return next(new Error(verified.error));
    }
    // Bind socket identity to verified Firebase UID when JWT verification is active to prevent room spoofing.
    const boundId = verified.verified ? verified.uid : rawClientId;
    socket.data.clientId = boundId;
    socket.data.moderationId = boundId;
    return next();
  });

  io.on('connection', (socket) => {
    const { clientId, moderationId } = socket.data;

    socket.emit('queue:counts', hub.getQueueCounts());

    socket.on('queue:join', ({ role, mood } = {}, ack) => {
      try {
        const result = hub.enqueue({
          clientId,
          moderationId,
          socketId: socket.id,
          role,
          mood,
        });

        if (!result.ok) {
          if (result.error === 'BANNED') {
            socket.emit('moderation:banned', {
              message: 'บัญชีหรือเซสชันของคุณถูกระงับการใช้งานชั่วคราวเนื่องจากถูกรายงานพฤติกรรมไม่เหมาะสมซ้ำ',
            });
          }
          if (typeof ack === 'function') ack({ ok: false, error: result.error });
          return;
        }

        broadcastCounts();

        if (result.matched) {
          const { room } = result;
          for (const participant of Object.values(room.participants)) {
            const view = hub.buildSessionView(room, participant.clientId);
            io.to(participant.socketId).emit('match:found', view);
          }
        }

        if (typeof ack === 'function') ack({ ok: true, matched: result.matched });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('queue:cancel', (ack) => {
      const changed = hub.removeFromQueues(clientId);
      if (changed) broadcastCounts();
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('room:rejoin', ({ roomId } = {}, ack) => {
      if (!roomId) {
        if (typeof ack === 'function') ack({ ok: false });
        return;
      }
      const res = hub.rejoinRoom({ roomId, clientId, newSocketId: socket.id });
      if (!res.ok) {
        if (typeof ack === 'function') ack({ ok: false });
        return;
      }
      if (res.partner?.socketId) {
        io.to(res.partner.socketId).emit('partner:connection', {
          connected: true,
          message: {
            id: `sys-recon-${Date.now()}`,
            sender: 'system',
            text: 'คู่สนทนาเชื่อมต่อสัญญาณกลับมาสำเร็จแล้ว',
            timestamp: formatThaiTime(),
          },
        });
      }
      if (typeof ack === 'function') ack({ ok: true, session: res.sessionView });
    });

    socket.on('chat:typing', ({ roomId, isTyping } = {}) => {
      const partner = hub.getPartner(roomId, clientId);
      if (partner?.socketId) {
        io.to(partner.socketId).emit('partner:typing', { isTyping: Boolean(isTyping) });
      }
    });

    socket.on('chat:message', ({ roomId, text } = {}, ack) => {
      const res = hub.validateAndBuildMessage({ roomId, clientId, rawText: text });
      if (!res.ok) {
        if (typeof ack === 'function') ack({ ok: false, error: res.error });
        return;
      }
      if (res.partner?.socketId) {
        io.to(res.partner.socketId).emit('partner:typing', { isTyping: false });
        io.to(res.partner.socketId).emit('chat:message', res.forPartner);
      }
      if (typeof ack === 'function') ack({ ok: true, message: res.forSender });
    });

    socket.on('chat:empathy', ({ roomId, actionId } = {}, ack) => {
      const res = hub.buildEmpathyEvents({ roomId, clientId, actionId });
      if (!res.ok) {
        if (typeof ack === 'function') ack({ ok: false, error: res.error });
        return;
      }
      if (res.partner?.socketId) {
        io.to(res.partner.socketId).emit('chat:empathy', {
          event: res.forPartner,
          glow: {
            id: `${res.action.id}-${Date.now()}`,
            color: res.action.glowColor,
            label: res.action.label,
          },
        });
      }
      if (typeof ack === 'function') {
        ack({
          ok: true,
          event: res.forSender,
          glow: {
            id: `${res.action.id}-${Date.now()}`,
            color: res.action.glowColor,
            label: res.action.label,
          },
        });
      }
    });

    socket.on('room:report', ({ roomId, reasonId, note } = {}, ack) => {
      const targetRoomId = roomId || hub.clientToRoom.get(clientId);
      const res = hub.reportPartner({
        roomId: targetRoomId,
        reporterClientId: clientId,
        reasonId,
        note,
      });
      if (!res.ok) {
        if (typeof ack === 'function') ack({ ok: false, error: res.error });
        return;
      }
      broadcastCounts();

      if (res.partner?.socketId) {
        io.to(res.partner.socketId).emit('room:closed', {
          roomId: targetRoomId,
          reason: 'partner_left',
          message: {
            id: `sys-left-${Date.now()}`,
            sender: 'system',
            text: 'คู่สนทนาได้ปิดห้องสนทนาแล้ว ข้อความในห้องนี้ไม่ถูกบันทึกและไม่สามารถส่งต่อได้อีก',
            timestamp: formatThaiTime(),
          },
        });
        if (res.targetBanned) {
          io.to(res.partner.socketId).emit('moderation:banned', {
            message: 'บัญชีของคุณถูกระงับการใช้งานชั่วคราวเนื่องจากถูกรายงานการละเมิดกติกาซ้ำ',
          });
        }
      }

      if (typeof ack === 'function') {
        ack({ ok: true, targetBanned: res.targetBanned });
      }
    });

    socket.on('room:close', ({ roomId } = {}, ack) => {
      const targetRoomId = roomId || hub.clientToRoom.get(clientId);
      if (targetRoomId) {
        const closed = hub.closeRoom(targetRoomId, clientId);
        if (closed?.partner?.socketId) {
          io.to(closed.partner.socketId).emit('room:closed', {
            roomId: targetRoomId,
            reason: 'partner_left',
            message: {
              id: `sys-left-${Date.now()}`,
              sender: 'system',
              text: 'คู่สนทนาได้ปิดห้องสนทนาแล้ว ข้อความในห้องนี้ไม่ถูกบันทึกและไม่สามารถส่งต่อได้อีก',
              timestamp: formatThaiTime(),
            },
          });
        }
      }
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('disconnect', () => {
      const { queueChanged, partner } = hub.handleTemporaryDisconnect(clientId, socket.id);
      if (queueChanged) broadcastCounts();
      if (partner?.socketId) {
        io.to(partner.socketId).emit('partner:connection', {
          connected: false,
        });
      }
    });
  });

  return { httpServer, io, hub, store };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { httpServer } = createPloiJaiServer();
  httpServer.listen(PORT, () => {
    console.log(`PloiJai server listening on http://localhost:${PORT}`);
  });
}
