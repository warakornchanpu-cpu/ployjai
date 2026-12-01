import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPATHY_ACTIONS,
  LOFI_PERSONAS,
  buildMatchSession,
  createInitialQueueCounts,
  getSimulatedPartnerReply,
} from '../src/services/chatEngine.js';

test('createInitialQueueCounts reflects chosen role in FIFO counters', () => {
  const venterCounts = createInitialQueueCounts('venter');
  const listenerCounts = createInitialQueueCounts('listener');
  assert.equal(venterCounts.venters, 4);
  assert.equal(listenerCounts.listeners, 3);
});

test('buildMatchSession pairs venter with listener and assigns Lofi persona', () => {
  const session = buildMatchSession({ role: 'venter', mood: 'เหนื่อย', timeStr: '22:15' });
  assert.equal(session.myRole, 'venter');
  assert.equal(session.partnerRole, 'listener');
  assert.ok(LOFI_PERSONAS.includes(session.partnerPersona));
  assert.equal(session.connectionStatus, 'connected');
  assert.equal(session.closedPermanently, false);
  assert.equal(session.messages.length, 2);
  assert.match(session.messages[0].text, /อารมณ์ของคุณ: เหนื่อย/);
});

test('buildMatchSession pairs listener with venter and flips simulated reply bank', () => {
  const session = buildMatchSession({ role: 'listener', timeStr: '22:20' });
  assert.equal(session.myRole, 'listener');
  assert.equal(session.partnerRole, 'venter');
  const replyForListener = getSimulatedPartnerReply({ myRole: 'listener', replyIndex: 1 });
  const replyForVenter = getSimulatedPartnerReply({ myRole: 'venter', replyIndex: 1 });
  assert.notEqual(replyForListener, replyForVenter);
});

test('EMPATHY_ACTIONS exposes all 3 required Thai quick empathy actions', () => {
  const labels = EMPATHY_ACTIONS.map((a) => a.label);
  assert.deepEqual(labels, ['ส่งกอด', 'ตบบ่าเบาๆ', 'ส่งโกโก้อุ่นๆ']);
});
