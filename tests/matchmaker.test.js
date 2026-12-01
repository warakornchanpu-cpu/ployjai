import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { io as createClient } from 'socket.io-client';
import { MatchmakerHub } from '../server/matchmaker.js';
import { createPloiJaiServer } from '../server/index.js';

test('MatchmakerHub enforces FIFO ordering, persona assignment, message relay, and 60s rejoin', () => {
  const hub = new MatchmakerHub({ graceMs: 5000, dbPath: ':memory:' });

  const v1 = hub.enqueue({ clientId: 'tab_v1', socketId: 's_v1', role: 'venter', mood: 'เหนื่อย' });
  const v2 = hub.enqueue({ clientId: 'tab_v2', socketId: 's_v2', role: 'venter', mood: 'เหงา' });
  assert.equal(v1.matched, false);
  assert.equal(v2.matched, false);
  assert.deepEqual(hub.getQueueCounts(), { venters: 2, listeners: 0 });

  const l1 = hub.enqueue({ clientId: 'tab_l1', socketId: 's_l1', role: 'listener' });
  assert.equal(l1.matched, true);
  assert.ok(l1.room.participants.tab_v1);
  assert.ok(l1.room.participants.tab_l1);
  assert.deepEqual(hub.getQueueCounts(), { venters: 1, listeners: 0 });

  const roomId = l1.room.roomId;
  const msg = hub.validateAndBuildMessage({
    roomId,
    clientId: 'tab_v1',
    rawText: '  สวัสดีครับ วันนี้เหนื่อยมากเลย  ',
  });
  assert.equal(msg.ok, true);
  assert.equal(msg.forSender.text, 'สวัสดีครับ วันนี้เหนื่อยมากเลย');
  assert.equal(msg.forPartner.sender, 'partner');

  const disc = hub.handleTemporaryDisconnect('tab_v1', 's_v1');
  assert.equal(disc.partner.clientId, 'tab_l1');

  const rejoined = hub.rejoinRoom({ roomId, clientId: 'tab_v1', newSocketId: 's_v1_new' });
  assert.equal(rejoined.ok, true);
  assert.equal(rejoined.sessionView.roomId, roomId);

  hub.closeRoom(roomId, 'tab_v1');
  assert.equal(hub.rooms.has(roomId), false);
  hub.close();
});

test('MatchmakerHub blocks reported pairs from re-matching and auto-bans repeat offenders', () => {
  const hub = new MatchmakerHub({ banThreshold: 2, dbPath: ':memory:' });

  hub.enqueue({ clientId: 'user_a', socketId: 'sa', role: 'venter' });
  const m1 = hub.enqueue({ clientId: 'bad_x', socketId: 'sx1', role: 'listener' });
  assert.equal(m1.matched, true);

  const rep1 = hub.reportPartner({
    roomId: m1.room.roomId,
    reporterClientId: 'user_a',
    reasonId: 'harassment',
    note: 'พูดจาไม่เหมาะสม',
  });
  assert.equal(rep1.ok, true);
  assert.equal(rep1.targetBanned, false);

  hub.enqueue({ clientId: 'user_a', socketId: 'sa2', role: 'venter' });
  const blockedAttempt = hub.enqueue({ clientId: 'bad_x', socketId: 'sx2', role: 'listener' });
  assert.equal(blockedAttempt.matched, false);

  const m2 = hub.enqueue({ clientId: 'user_b', socketId: 'sb', role: 'venter' });
  assert.equal(m2.matched, true);
  assert.ok(m2.room.participants.bad_x);

  const rep2 = hub.reportPartner({
    roomId: m2.room.roomId,
    reporterClientId: 'user_b',
    reasonId: 'verbal_abuse',
  });
  assert.equal(rep2.ok, true);
  assert.equal(rep2.targetBanned, true);

  const bannedAttempt = hub.enqueue({ clientId: 'bad_x', socketId: 'sx3', role: 'listener' });
  assert.equal(bannedAttempt.ok, false);
  assert.equal(bannedAttempt.error, 'BANNED');
  hub.close();
});

test('SQLite moderation store persists bans & blocks across server restart and enforces Admin API auth', async () => {
  const tempDb = path.join(os.tmpdir(), `ploijai_mod_${Date.now()}.sqlite`);

  // Instance 1: ban an offender via Admin REST API, then shut down server
  const srv1 = createPloiJaiServer({
    dbPath: tempDb,
    adminPasscode: 'secret-pass-123',
    projectId: '',
  });
  await new Promise((resolve) => srv1.httpServer.listen(0, '127.0.0.1', resolve));
  const port1 = srv1.httpServer.address().port;

  // Unauthorized request must return 401
  const unauthRes = await fetch(`http://127.0.0.1:${port1}/api/admin/overview`);
  assert.equal(unauthRes.status, 401);

  // Authorized manual ban
  const banRes = await fetch(`http://127.0.0.1:${port1}/api/admin/ban`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer secret-pass-123',
    },
    body: JSON.stringify({ targetId: 'persistent_troll_99', reason: 'ก่อกวนซ้ำซาก' }),
  });
  assert.equal(banRes.status, 200);

  srv1.io.close();
  await new Promise((resolve) => srv1.httpServer.close(resolve));
  srv1.hub.close();

  // Instance 2: restart server pointing at the SAME SQLite file -> offender is STILL banned!
  const srv2 = createPloiJaiServer({
    dbPath: tempDb,
    adminPasscode: 'secret-pass-123',
    projectId: '',
  });
  assert.equal(srv2.hub.isBanned('persistent_troll_99'), true);
  const overview = srv2.store.getDashboardSummary();
  assert.equal(overview.stats.activeBans, 1);
  assert.equal(overview.bans[0].targetId, 'persistent_troll_99');

  // Unban resets ban state
  srv2.store.unbanUser('persistent_troll_99');
  assert.equal(srv2.hub.isBanned('persistent_troll_99'), false);

  srv2.io.close();
  srv2.hub.close();
  try {
    fs.rmSync(tempDb, { force: true });
    fs.rmSync(`${tempDb}-wal`, { force: true });
    fs.rmSync(`${tempDb}-shm`, { force: true });
  } catch {}
});

test('Live Socket.io server matches 2 distinct clients and exchanges messages, empathy, & reports', async () => {
  const { httpServer, io, hub } = createPloiJaiServer({
    graceMs: 2000,
    dbPath: ':memory:',
    projectId: '',
  });

  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = httpServer.address();
  const url = `http://127.0.0.1:${port}`;

  const clientA = createClient(url, { auth: { clientId: 'client_a' }, transports: ['websocket'] });
  const clientB = createClient(url, { auth: { clientId: 'client_b' }, transports: ['websocket'] });

  try {
    const matchedA = new Promise((resolve) => clientA.once('match:found', resolve));
    const matchedB = new Promise((resolve) => clientB.once('match:found', resolve));

    clientA.emit('queue:join', { role: 'venter', mood: 'เครียด' });
    clientB.emit('queue:join', { role: 'listener' });

    const [viewA, viewB] = await Promise.all([matchedA, matchedB]);
    assert.equal(viewA.roomId, viewB.roomId);

    const incomingOnB = new Promise((resolve) => clientB.once('chat:message', resolve));
    const ackOnA = await new Promise((resolve) =>
      clientA.emit('chat:message', { roomId: viewA.roomId, text: 'ได้ยินเราไหมครับ' }, resolve)
    );
    assert.equal(ackOnA.ok, true);
    const msgOnB = await incomingOnB;
    assert.equal(msgOnB.text, 'ได้ยินเราไหมครับ');

    const closedOnB = new Promise((resolve) => clientB.once('room:closed', resolve));
    const repAck = await new Promise((resolve) =>
      clientA.emit('room:report', { roomId: viewA.roomId, reasonId: 'spam' }, resolve)
    );
    assert.equal(repAck.ok, true);
    const closedPayload = await closedOnB;
    assert.equal(closedPayload.reason, 'partner_left');
  } finally {
    clientA.disconnect();
    clientB.disconnect();
    io.close();
    await new Promise((resolve) => httpServer.close(resolve));
    hub.close();
  }
});

test('Production HTML server injects dynamic absolute og:image URL and blocks Host header injection', async () => {
  const { httpServer, io, hub } = createPloiJaiServer({ dbPath: ':memory:', projectId: '' });
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = httpServer.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/aboutus`, {
      headers: {
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'ploijai.space',
      },
    });
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /content="https:\/\/ploijai\.space\/og-banner\.webp"/);
    assert.match(html, /property="og:url" content="https:\/\/ploijai\.space\/aboutus"/);

    // Malicious x-forwarded-host must be rejected back to safe fallback
    const badRes = await fetch(`http://127.0.0.1:${port}/`, {
      headers: {
        'x-forwarded-host': 'evil.example"><script>alert(1)</script>',
      },
    });
    const badHtml = await badRes.text();
    assert.doesNotMatch(badHtml, /<script>alert\(1\)<\/script>/);
    assert.equal(badRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(badRes.headers.get('x-frame-options'), 'DENY');

    // Malformed percent-encoding must return 400 cleanly without crashing
    const malformedRes = await fetch(`http://127.0.0.1:${port}/%E0%A4%A`);
    assert.equal(malformedRes.status, 400);
  } finally {
    io.close();
    await new Promise((resolve) => httpServer.close(resolve));
    hub.close();
  }
});

test('MatchmakerHub prevents self-matching across two tabs sharing moderationId', () => {
  const hub = new MatchmakerHub({ dbPath: ':memory:' });
  const tab1 = hub.enqueue({
    clientId: 'tab_1',
    moderationId: 'uid_same_user',
    socketId: 's1',
    role: 'venter',
  });
  const tab2 = hub.enqueue({
    clientId: 'tab_2',
    moderationId: 'uid_same_user',
    socketId: 's2',
    role: 'listener',
  });
  assert.equal(tab1.matched, false);
  assert.equal(tab2.matched, false);
  assert.deepEqual(hub.getQueueCounts(), { venters: 1, listeners: 1 });
  hub.close();
});

test('Admin API returns 503 when passcode is unset and 429 after repeated auth failures', async () => {
  // 1) Unconfigured adminPasscode -> 503
  const disabledSrv = createPloiJaiServer({ dbPath: ':memory:', adminPasscode: '', projectId: '' });
  await new Promise((resolve) => disabledSrv.httpServer.listen(0, '127.0.0.1', resolve));
  const disabledPort = disabledSrv.httpServer.address().port;
  try {
    const res = await fetch(`http://127.0.0.1:${disabledPort}/api/admin/overview`, {
      headers: { Authorization: 'Bearer ploijai-admin-2026' },
    });
    assert.equal(res.status, 503);
  } finally {
    disabledSrv.io.close();
    await new Promise((resolve) => disabledSrv.httpServer.close(resolve));
    disabledSrv.hub.close();
  }

  // 2) Brute-force failures -> 429
  const limitedSrv = createPloiJaiServer({
    dbPath: ':memory:',
    adminPasscode: 'real-secret',
    adminMaxFailures: 2,
    projectId: '',
  });
  await new Promise((resolve) => limitedSrv.httpServer.listen(0, '127.0.0.1', resolve));
  const limitedPort = limitedSrv.httpServer.address().port;
  try {
    const r1 = await fetch(`http://127.0.0.1:${limitedPort}/api/admin/overview`, {
      headers: { Authorization: 'Bearer wrong1' },
    });
    const r2 = await fetch(`http://127.0.0.1:${limitedPort}/api/admin/overview`, {
      headers: { Authorization: 'Bearer wrong2' },
    });
    const r3 = await fetch(`http://127.0.0.1:${limitedPort}/api/admin/overview`, {
      headers: { Authorization: 'Bearer real-secret' },
    });
    assert.equal(r1.status, 401);
    assert.equal(r2.status, 401);
    assert.equal(r3.status, 429);
  } finally {
    limitedSrv.io.close();
    await new Promise((resolve) => limitedSrv.httpServer.close(resolve));
    limitedSrv.hub.close();
  }
});
