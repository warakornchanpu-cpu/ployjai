import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPATHY_ACTIONS,
  LOFI_PERSONAS,
  formatThaiTime,
} from '../src/services/chatEngine.js';

test('EMPATHY_ACTIONS exposes all 3 required Thai quick empathy actions', () => {
  const labels = EMPATHY_ACTIONS.map((a) => a.label);
  assert.deepEqual(labels, ['ส่งกอด', 'ตบบ่าเบาๆ', 'ส่งโกโก้อุ่นๆ']);
});

test('LOFI_PERSONAS has distinct personas and formatThaiTime returns HH:MM', () => {
  assert.ok(LOFI_PERSONAS.length >= 6);
  assert.equal(new Set(LOFI_PERSONAS).size, LOFI_PERSONAS.length);
  assert.equal(formatThaiTime(new Date(2026, 0, 1, 9, 5)), '09:05');
});
