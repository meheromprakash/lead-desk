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


2)

