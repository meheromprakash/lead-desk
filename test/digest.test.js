import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digestWindow } from '../server/lib/digest.js';

process.env.TZ = 'UTC'; // Lambda's clock

test('digest window starts at IST midnight', () => {
  const { start } = digestWindow(new Date('2026-12-24T03:30:00Z'));
  assert.equal(start.toISOString(), '2026-12-22T18:30:00.000Z');
});