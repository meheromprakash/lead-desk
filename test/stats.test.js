import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('every API copy reports the same count', async (ctx) => {
  const a = await startTestServer();
  const b = await startTestServer({ db: a.db });
  ctx.after(a.close);
  ctx.after(b.close);
  await a.request('/api/leads', { method: 'POST', body: { name: 'A', email: 'a@x.test', message: 'hi' } });
  assert.equal((await b.request('/api/stats')).body.leadsToday, 1);
});