**Reported Error's Solution Explained**

1)For the first one since the leads from midnight were missing that came late in night in morning's summary.
The issue was due to code in digest.js

  const start = new Date(`${ymd}T00:00:00`);

In this code the time zone is not specified,so automatically the server takes it as UTC time zone and since its start time and end time is set as

  const end = new Date(`${ymd}T23:59:59.999+05:30`);
 Due to not specifying time zone 00:00 in UTC is 5:30 in IST so leads received during 12:00 to 5:30 are not recorded.

 **Fix**

 Add "+05:30" at the end of time to specify IST time zone.

   const start = new Date(`${ymd}T00:00:00+05:30`);

**Test**

test/digest.test.js runs the UTC time zone and checks the window starts at midnight.It failed before the fix and passes after the fix.

Found with AI help by inspecting `server/lib/digest.js` and comparing the `start` and `end` date strings.

"Before Fix"

D:\Marketing Mojito Assessment\lead-desk>node --test test/digest.test.js
✖ digest window starts at IST midnight (11.4762ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected
  
  + '2026-12-23T00:00:00.000Z'
  - '2026-12-22T18:30:00.000Z'
              ^
      at TestContext.<anonymous> (file:///D:/Marketing%20Mojito%20Assessment/lead-desk/test/digest.test.js:9:10)
      at Test.runInAsyncScope (node:async_hooks:211:14)
      at Test.run (node:internal/test_runner/test:930:25)
      at Test.start (node:internal/test_runner/test:829:17)
      at startSubtestAfterBootstrap (node:internal/test_runner/harness:289:17) {
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: '2026-12-23T00:00:00.000Z',
    expected: '2026-12-22T18:30:00.000Z',
    operator: 'strictEqual'
  }

ℹ tests 1
ℹ suites 0
ℹ pass 0
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 200.9112

✖ failing tests:

test at test\digest.test.js:7:1
✖ digest window starts at IST midnight (11.4762ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected
  
  + '2026-12-23T00:00:00.000Z'
  - '2026-12-22T18:30:00.000Z'
              ^
      at TestContext.<anonymous> (file:///D:/Marketing%20Mojito%20Assessment/lead-desk/test/digest.test.js:9:10)
      at Test.runInAsyncScope (node:async_hooks:211:14)
      at Test.run (node:internal/test_runner/test:930:25)
      at Test.start (node:internal/test_runner/test:829:17)
      at startSubtestAfterBootstrap (node:internal/test_runner/harness:289:17) {
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: '2026-12-23T00:00:00.000Z',
    expected: '2026-12-22T18:30:00.000Z',
    operator: 'strictEqual'
  }

"After Fix"
D:\Marketing Mojito Assessment\lead-desk>node --test test/digest.test.js
✔ digest window starts at IST midnight (7.0174ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 215.9267


2)For the second one the Leads today counter sometimes drops back to zero on the live site but works fine on the developer's laptop.
The issue was due to code in app.js

  let leadsToday = 0;

In this code the count is stored in the memory of the app. The live site runs on AWS Lambda which can run many copies of the app and shut them down when they are idle. So each copy has its own count and a new copy starts from 0. On the laptop only one copy keeps running so it works fine.

 **Fix**

 Removed the leadsToday variable and counted the leads from the database since midnight IST.

   const since = startOfISTDay(clock()).toISOString();
   const { count } = db.prepare('SELECT COUNT(*) AS count FROM leads WHERE created_at >= ?').get(since);

**Test**

test/stats.test.js runs two copies of the app with one database, adds a lead in the first copy and checks the count in the second copy. It failed before the fix and passes after the fix.

Found with AI help by checking `server/app.js` and `README.md` (which notes multiple AWS Lambda instances).

"Before Fix"

```
✖ every API copy reports the same count (415.5627ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  0 !== 1
      at TestContext.<anonymous> (test/stats.test.js:11:10)
ℹ tests 1 | pass 0 | fail 1
```

"After Fix"

```
✔ every API copy reports the same count (200.9639ms)
ℹ tests 1 | pass 1 | fail 0
```


3)For the third one the leads list takes several seconds to load now that there are a few hundred leads.
The issue was due to code in app.js

  const owner = lead.owner_id ? db.prepare('SELECT name FROM users WHERE id = ?').get(lead.owner_id) : null;
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM notes WHERE lead_id = ?').get(lead.id);

In this code two extra queries run for every single lead. So for 400 leads around 800 extra queries run. Each query takes some time on the live database, so the list takes several seconds to load.

 **Fix**

 Get the owner name and notes count in one query and add an index on notes(lead_id).

   SELECT leads.*, users.name AS owner_name,
     (SELECT COUNT(*) FROM notes WHERE notes.lead_id = leads.id) AS notes_count
   FROM leads LEFT JOIN users ON users.id = leads.owner_id

**Test**

test/list-queries.test.js adds 20 leads and counts how many queries run when the list is loaded. It failed before the fix and passes after the fix.

Found with AI help by reviewing `GET /api/leads` in `server/app.js` and spotting the N+1 queries inside `leads.map(...)`.

"Before Fix"

```
✖ lead list query count does not grow with the number of leads (221.5132ms)
  AssertionError [ERR_ASSERTION]: ran 42 queries
      at TestContext.<anonymous> (test/list-queries.test.js:20:12)
ℹ tests 1 | pass 0 | fail 1
```

"After Fix"

```
✔ lead list query count does not grow with the number of leads (178.7448ms)
ℹ tests 1 | pass 1 | fail 0
```

4)For the fourth one a sales manager could see the leads that belong to the Accounts team.
The issue was due to code in access.js

  if (user.role === 'admin' || user.role === 'manager') return { where: '1 = 1', params: [] };

In this code the manager is treated the same as admin. 1 = 1 is always true, so the manager gets the leads of every team. Also in app.js, opening a lead by id and adding a note did not check the team at all.

 **Fix**

 Only the admin sees all leads and the manager sees only the leads of their own team.

   if (user.role === 'admin') return { where: '1 = 1', params: [] };
   if (user.role === 'manager') return { where: 'leads.team = ?', params: [user.team] };

 The same check is also added for opening a lead and adding a note.

**Test**

test/access.test.js creates a sales manager and an accounts lead, and checks that the manager cannot list it, open it or add a note to it. It failed before the fix and passes after the fix.

Found with AI help by reading `server/lib/access.js` and `server/app.js` (`GET /api/leads/:id` and `POST /api/leads/:id/notes`).

"Before Fix"

```
✖ a sales manager cannot list, open or annotate an accounts lead (605.4045ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
  + [ { id: 1, name: 'L', team: 'accounts', ... } ]
  - []
      at TestContext.<anonymous> (test/access.test.js:11:12)
ℹ tests 1 | pass 0 | fail 1
```

"After Fix"

```
✔ a sales manager cannot list, open or annotate an accounts lead (146.3208ms)
ℹ tests 1 | pass 1 | fail 0
```

5)For the fifth one the notes on every lead show up empty after the latest database migration.
The issue was due to code in 003_notes_content.sql

  UPDATE notes SET content = body WHERE content IS NOT NULL;

In this code the content column is newly added so it is empty for every old note. The condition only updates rows where content is not empty, so nothing gets copied. The app reads the content column, so the notes show up empty.

 **Fix**

 Added a new migration 004_backfill_notes_content.sql instead of editing 003, because 003 has already run on the live database.

   UPDATE notes SET content = body WHERE content IS NULL;

**Test**

test/notes-migration.test.js creates the old database, adds a note, runs the migrations and checks that the note text is still there. It failed before the fix and passes after the fix.

Found with AI help by reading `server/migrations/003_notes_content.sql` and checking why `notes.content` remained `NULL`.

before fix
D:\Marketing Mojito Assessment\lead-desk>node --test test/notes-migration.test.js
✖ notes written before the migration keep their text (56.8571ms)
ℹ tests 1
ℹ suites 0
ℹ pass 0
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 271.6516

✖ failing tests:

test at test\notes-migration.test.js:8:1
✖ notes written before the migration keep their text (56.8571ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected
  
  + null
  - 'called them'
  
      at TestContext.<anonymous> (file:///D:/Marketing%20Mojito%20Assessment/lead-desk/test/notes-migration.test.js:17:10)
      at Test.runInAsyncScope (node:internal/test_runner/test:896:14)
      at Test.run (node:internal/test_runner/test:1446:25)
      at Test.start (node:internal/test_runner/test:1306:17)
      at startSubtestAfterBootstrap (node:internal/test_runner/harness:363:17) {
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: null,
    expected: 'called them',
    operator: 'strictEqual',
    diff: 'simple'
  }


after fix
D:\Marketing Mojito Assessment\lead-desk>node --test test/notes-migration.test.js
✔ notes written before the migration keep their text (45.6251ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 223.4945


6)For the sixth one some people get our thank-you message twice, and their lead shows up twice in the list.
The issue was due to `server/migrations/001_init.sql`, `server/app.js`, and `web/src/EnquiryForm.jsx`.

`submission_id` had no unique index, `POST /api/leads` sent the email before inserting the lead without checking for duplicates, and the Send button in `EnquiryForm.jsx` stayed enabled while sending.

 **Fix**

 Added migration `006_unique_submission_id.sql` to clear repeated `submission_id` values on old rows (keeping all rows) and add a unique index on `submission_id`. Updated `POST /api/leads` to insert the lead first (`ON CONFLICT(submission_id) WHERE submission_id IS NOT NULL DO NOTHING`), send the email only when a row was inserted (catching mail errors so they don't fail the request), and disabled the Send button while submitting in `EnquiryForm.jsx`.

**Test**

test/duplicates.test.js sends two identical submissions at the same time and checks that only 1 lead and 1 email are created. It failed before the fix and passes after the fix.

Found with AI help by tracing `POST /api/leads` in `server/app.js`, `001_init.sql`, and `EnquiryForm.jsx`.

"Before Fix"

```
✖ two identical submissions at once create 1 lead and 1 email (192.8031ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  2 !== 1
      at TestContext.<anonymous> (test/duplicates.test.js:15:10)
ℹ tests 1 | pass 0 | fail 1
```

"After Fix"

```
✔ two identical submissions at once create 1 lead and 1 email (163.9347ms)
ℹ tests 1 | pass 1 | fail 0
```

**Also noticed**

- `POST /api/internal/digest` has no auth, so anyone can trigger the daily summary email.
- `x-user-id` can be faked because there is no real login or session verification.
- The app needs Node 22.13+ because it uses the built-in `node:sqlite` module.