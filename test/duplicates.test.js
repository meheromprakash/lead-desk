import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('two identical submissions at once create 1 lead and 1 email', async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);
  const body = { name: 'A', email: 'a@x.test', message: 'hi', submission_id: 'sub-1' };
  const [r1, r2] = await Promise.all([
    t.request('/api/leads', { method: 'POST', body }),
    t.request('/api/leads', { method: 'POST', body }),
  ]);
  assert.ok(r1.status === 200 || r1.status === 201);
  assert.ok(r2.status === 200 || r2.status === 201);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM leads').get().n, 1);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM outbox').get().n, 1);
});
