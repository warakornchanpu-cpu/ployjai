import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const API = process.env.PHP_API_URL || 'http://127.0.0.1:8000';

function readLocalAdminPasscode() {
  if (process.env.ADMIN_PASSCODE) return process.env.ADMIN_PASSCODE;
  try {
    const raw = fs.readFileSync(path.resolve('php-api/config.local.php'), 'utf8');
    const match = raw.match(/'admin_passcode'\s*=>\s*'([^']+)'/);
    return match ? match[1] : '';
  } catch {
    return '';
  }
}

async function api(path, { method = 'GET', token, clientId, deviceId, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (clientId) headers['X-Client-Id'] = clientId;
  if (deviceId) headers['X-Device-Id'] = deviceId;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test('PHP + MySQL API zero-login anonymous E2E: FIFO match, anti-self-match, chat, empathy, close & admin', async (t) => {
  try {
    const health = await api('/api/health');
    if (health.status !== 200 || health.data.service !== 'ploijai-php-mysql') {
      t.skip('PHP + MySQL server is not running on 127.0.0.1:8000');
      return;
    }
    assert.equal(health.data.authMode, 'anonymous');
  } catch {
    t.skip('PHP + MySQL server is not reachable');
    return;
  }

  const stamp = Date.now();
  const devA = `anon_a_${stamp}`;
  const devB = `anon_b_${stamp}`;
  const clientA = `tab_a_${stamp}`;
  const clientB = `tab_b_${stamp}`;

  // 1. Anti-self-match: same device on 2 tabs cannot match with itself
  const self1 = await api('/api/queue/join', {
    method: 'POST',
    deviceId: devA,
    clientId: clientA,
    body: { role: 'venter', mood: 'เหนื่อย' },
  });
  assert.equal(self1.data.matched, false);

  const self2 = await api('/api/queue/join', {
    method: 'POST',
    deviceId: devA,
    clientId: `${clientA}_tab2`,
    body: { role: 'listener' },
  });
  assert.equal(self2.data.matched, false);
  await api('/api/queue/cancel', { method: 'POST', deviceId: devA, clientId: `${clientA}_tab2` });

  // 2. Real FIFO Match between Device A (venter) and Device B (listener)
  const joinB = await api('/api/queue/join', {
    method: 'POST',
    deviceId: devB,
    clientId: clientB,
    body: { role: 'listener' },
  });
  assert.equal(joinB.status, 200);
  assert.equal(joinB.data.matched, true);
  const roomId = joinB.data.roomId;
  assert.match(roomId, /^rm_[0-9a-f]{32}$/);

  // 3. Send message from A & empathy from B
  const sendRes = await api('/api/chat/message', {
    method: 'POST',
    deviceId: devA,
    clientId: clientA,
    body: { roomId, text: 'สวัสดีแบบนิรนาม 100% ครับ' },
  });
  assert.equal(sendRes.status, 200);

  const empRes = await api('/api/chat/empathy', {
    method: 'POST',
    deviceId: devB,
    clientId: clientB,
    body: { roomId, actionId: 'hug' },
  });
  assert.equal(empRes.status, 200);

  const pollA = await api(`/api/poll?roomId=${encodeURIComponent(roomId)}&afterId=0`, {
    deviceId: devA,
    clientId: clientA,
  });
  assert.equal(pollA.status, 200);
  assert.ok(pollA.data.messages.some((m) => m.text === 'สวัสดีแบบนิรนาม 100% ครับ'));
  assert.ok(pollA.data.messages.some((m) => m.sender === 'empathy'));

  // 4. Close room -> verify ephemeral purge
  const closeRes = await api('/api/room/close', {
    method: 'POST',
    deviceId: devA,
    clientId: clientA,
    body: { roomId },
  });
  assert.equal(closeRes.status, 200);

  const pollBAfterClose = await api(`/api/poll?roomId=${encodeURIComponent(roomId)}&afterId=0`, {
    deviceId: devB,
    clientId: clientB,
  });
  assert.equal(pollBAfterClose.data.session.status, 'closed');
  assert.equal(pollBAfterClose.data.messages.length, 0);

  // 5. Admin API auth check
  const adminUnauth = await api('/api/admin/overview');
  assert.equal(adminUnauth.status, 401);

  const passcode = readLocalAdminPasscode();
  if (passcode) {
    const adminOk = await api('/api/admin/overview', { token: passcode });
    assert.equal(adminOk.status, 200);
    assert.equal(adminOk.data.ok, true);
  }
});
