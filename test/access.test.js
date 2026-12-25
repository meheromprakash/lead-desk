import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('a sales manager cannot list, open or annotate an accounts lead', async (ctx) => {
    const t = await startTestServer();
    ctx.after(t.close);
    addUser(t.db, { id: 1, role: 'manager', team: 'sales' });
    t.db.exec("INSERT INTO leads (id, name, email, message, team) VALUES (1, 'L', 'l@x.test', 'hi', 'accounts')");

    assert.deepEqual((await t.request('/api/leads', { userId: 1 })).body, []);
    assert.equal((await t.request('/api/leads/1', { userId: 1 })).status, 404);
    const note = await t.request('/api/leads/1/notes', { method: 'POST', userId: 1, body: { text: 'x' } });
    assert.equal(note.status, 404);
});