import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, migrate } from '../server/db.js';

test('notes written before the migration keep their text', () => {
  const old = mkdtempSync(join(tmpdir(), 'migrations-'));
  for (const f of ['001_init.sql', '002_notes.sql']) cpSync(join('server/migrations', f), join(old, f));
  const db = openDb();
  migrate(db, old);
  db.exec(`INSERT INTO users VALUES (1, 'A', 'a@x.test', 'admin', 'sales');
    INSERT INTO leads (id, name, email, message) VALUES (1, 'L', 'l@x.test', 'hi');
    INSERT INTO notes (lead_id, author_id, body) VALUES (1, 1, 'called them');`);
  migrate(db);
  assert.equal(db.prepare('SELECT content FROM notes').get().content, 'called them');
});