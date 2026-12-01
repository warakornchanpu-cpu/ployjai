import test from 'node:test';
import assert from 'node:assert/strict';

const API = process.env.PHP_API_URL || 'http://127.0.0.1:8000';

async function api(path, { method = 'GET', token, clientId, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (clientId) headers['X-Client-Id'] = clientId;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test('PHP + MySQL API end-to-end: auth, FIFO matchmaking, messaging, empathy, report & admin', async (t) => {
  try {
    const health = await api('/api/health');
    if (health.status !== 200 || health.data.service !== 'ploijai-php-mysql') {
      t.skip('PHP + MySQL server is not running on 127.0.0.1:8000');
      return;
    }
  } catch {
    t.skip('PHP + MySQL server is not reachable');
    return;
  }

  const stamp = Date.now();
  const emailA = `venter_${stamp}@ploijai.test`;
  const emailB = `listener_${stamp}@ploijai.test`;
  const clientA = `tab_a_${stamp}`;
  const clientB = `tab_b_${stamp}`;

  // 1. Register & Login two distinct users in MySQL
  const regA = await api('/api/auth/register', {
    method: 'POST',
    body: { email: emailA, password: 'password123' },
  });
  assert.equal(regA.status, 201);
  assert.equal(regA.data.ok, true);
  const tokenA = regA.data.user.token;

  const regB = await api('/api/auth/register', {
    method: 'POST',
    body: { email: emailB, password: 'password123' },
  });
  assert.equal(regB.status, 201);
  const tokenB = regB.data.user.token;

  const badLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: emailA, password: 'wrongpassword' },
  });
  assert.equal(badLogin.status, 401);

  // 2. Anti-self-match check: same user on 2 tabs cannot match with themselves
  const self1 = await api('/api/queue/join', {
    method: 'POST',
    token: tokenA,
    clientId: clientA,
    body: { role: 'venter', mood: 'เหนื่อย' },
  });
  assert.equal(self1.data.matched, false);

  const self2 = await api('/api/queue/join', {
    method: 'POST',
    token: tokenA,
    clientId: `${clientA}_tab2`,
    body: { role: 'listener' },
  });
  assert.equal(self2.data.matched, false);
  await api('/api/queue/cancel', { method: 'POST', token: tokenA, clientId: `${clientA}_tab2` });

  // 3. Real FIFO Match between User A (venter) and User B (listener)
  const joinB = await api('/api/queue/join', {
    method: 'POST',
    token: tokenB,
    clientId: clientB,
    body: { role: 'listener' },
  });
  assert.equal(joinB.status, 200);
  assert.equal(joinB.data.matched, true);
  const roomId = joinB.data.roomId;
  assert.match(roomId, /^rm_[0-9a-f]{32}$/);

  // 4. Send message from A & poll on B
  const sendRes = await api('/api/chat/message', {
    method: 'POST',
    token: tokenA,
    clientId: clientA,
    body: { roomId, text: 'สวัสดีจาก PHP + MySQL ครับ' },
  });
  assert.equal(sendRes.status, 200);
  assert.equal(sendRes.data.message.text, 'สวัสดีจาก PHP + MySQL ครับ');

  // 5. Send empathy from B
  const empRes = await api('/api/chat/empathy', {
    method: 'POST',
    token: tokenB,
    clientId: clientB,
    body: { roomId, actionId: 'hug' },
  });
  assert.equal(empRes.status, 200);
  assert.equal(empRes.data.glow.label, 'ส่งกอด');

  const pollA = await api(`/api/poll?roomId=${encodeURIComponent(roomId)}&afterId=0`, {
    token: tokenA,
    clientId: clientA,
  });
  assert.equal(pollA.status, 200);
  assert.equal(pollA.data.session.roomId, roomId);
  assert.ok(pollA.data.messages.some((m) => m.text === 'สวัสดีจาก PHP + MySQL ครับ'));
  assert.ok(pollA.data.messages.some((m) => m.sender === 'empathy'));

  // 6. Close room -> verify room status becomes closed (ephemeral messages purged)
  const closeRes = await api('/api/room/close', {
    method: 'POST',
    token: tokenA,
    clientId: clientA,
    body: { roomId },
  });
  assert.equal(closeRes.status, 200);

  const pollBAfterClose = await api(`/api/poll?roomId=${encodeURIComponent(roomId)}&afterId=0`, {
    token: tokenB,
    clientId: clientB,
  });
  assert.equal(pollBAfterClose.data.session.status, 'closed');
  assert.equal(pollBAfterClose.data.messages.length, 0);

  // 7. Admin API auth check
  const adminUnauth = await api('/api/admin/overview');
  assert.equal(adminUnauth.status, 401);

  const adminOk = await api('/api/admin/overview', { token: 'ploijai-admin-2026' });
  assert.equal(adminOk.status, 200);
  assert.equal(adminOk.data.ok, true);

  // 8. Logout both test sessions
  await api('/api/auth/logout', { method: 'POST', token: tokenA });
  await api('/api/auth/logout', { method: 'POST', token: tokenB });
});
