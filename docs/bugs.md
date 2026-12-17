# Bugs

Found by the automated suite, each one reproduced as a FAILING test first, then fixed, and the test kept as a regression test. Nothing here was found in a real browser or on a real phone (none available in the sandbox), so real-device bugs are still unknown.

Severity: S1 data loss, security hole, payments wrong, core flow blocked. S2 feature broken, no workaround. S3 broken with a workaround, or visibly wrong. S4 cosmetic.
"Commit" is a regression test id, because this project is not under git in the sandbox. Add the fixes to your repo and commit them there.

| ID | sev | title | status |
| --- | --- | --- | --- |
| B-001 | S2 | Camera stays on after leaving the setup screen quickly | fixed, test T-E2 |
| B-002 | S3 | Starting the camera twice at once opens two streams | fixed, test T-E1 |
| B-003 | S3 | Result screen breaks on browsers without crypto.randomUUID | fixed, tests F05-E2, id.test.ts |
| B-004 | S3 | Paywall offers a purchase when the plan check failed | fixed, tests F05-E3, plan-check-failed |
| B-005 | S3 | Server misconfiguration returns 400 and names the missing variables | fixed, test X-E1 |
| B-006 | S4 | A request body that is not JSON gives 500 instead of 400 | fixed, test S-N3 |
| B-007 | S4 | Releasing one lane key while holding the other resets the lane | fixed, test F02-E5 |

## B-001 (S2) Camera stays on after leaving setup quickly
Steps: open the game, tap Play (camera permission prompt or startup in progress), tap Back before the camera finishes starting.
Expected: the camera is released, the camera light goes off.
Actual: stop() ran before the stream existed, so it did nothing. The start then finished, kept the stream and began tracking on the home screen. The player's camera stayed on with no screen showing why.
Evidence: tracker.test.ts T-E2 failed with "expected spy to be called at least once" (track.stop never called).
Fix: tracker.ts now tags each start with a generation number. stop() bumps it, and a start that finds it changed releases its own stream and quits. Quick Back then Play still ends with one live camera (T-E3).

## B-002 (S3) Two streams at once
Steps: React development mode mounts the setup screen twice, so start() is called twice before the first finishes. A quick double navigation in production can do the same.
Expected: one camera stream.
Actual: two getUserMedia calls; the first stream was never stopped.
Evidence: T-E1 failed: "expected spy to be called 1 times, but got 2 times".
Fix: concurrent start() calls share one promise.

## B-003 (S3) Result screen breaks without crypto.randomUUID
Steps: finish a round while signed in on a browser where crypto.randomUUID is missing (Safari before 15.4, or a page that is not on https).
Expected: the result screen shows; the score upload is best effort.
Actual: "crypto.randomUUID is not a function" was thrown from the end-of-round handler (console error, upload skipped).
Evidence: F05-E2 failed with that TypeError.
Fix: lib/id.ts newId() with fallbacks, and the whole upload is wrapped so it can never break the result screen.

## B-004 (S3) Paywall hides a failed plan check
Steps: sign in, have /api/entitlement fail (offline, 500), open Premium.
Expected: a message and a way to retry.
Actual: the plan cards and "Start free trial" showed, even to someone who might already be subscribed. The server would refuse a second plan (409), so nobody is double charged, but the screen was misleading.
Evidence: F05-E3 failed: "Unable to find role=alert".
Fix: useEntitlement's failed state now reaches the Paywall: alert plus "Try again", and no purchase button until the plan is known.

## B-005 (S3) Misconfiguration looks like a caller error and leaks variable names
Steps: call any function with a missing server variable (for example STRIPE_PRICE_MONTHLY).
Expected: a generic 500, with the detail only in the server log.
Actual: a 400 "Invalid input" whose body listed the missing variable names.
Evidence: X-E1 failed: "expected 400 to be 500".
Fix: env() now throws a plain error (names only in the server log); handle() returns the generic 500.

## B-006 (S4) Non-JSON body gives 500
Steps: POST "not json" to /api/sessions or /api/checkout.
Expected: 400. Actual: 500 "Something went wrong".
Evidence: S-N3 failed: "expected 500 to be 400". Fix: readJson() helper.

## B-007 (S4) Keyboard lane release
Steps: hold Right, then hold Left, release Left.
Expected: lane stays Right (Right is still held). Actual: lane reset to the middle.
Evidence: F02-E5 failed: "expected last spy call to have been called with { lane: 1 }". Fix: track the set of held lane keys.

## Problems in my own tests (not app bugs)
- A storage mock leaked between tests and hid a duplicate-text clash; fixed, and the suite now passes in random order (3 runs).

## To check (NOT reproduced, so not counted as bugs)
1. Real-device tracking: the jump, duck, lane and step thresholds (SENS in events.ts) are unvalidated on real bodies. Expect to retune. Running on the spot may bob the hips enough to trigger accidental jumps.
2. iPhone Safari: camera + WebGL + WASM together, the first-load model download (about 6 MB) on mobile data, and the camera permission re-prompt.
3. WebGL context loss when the page is backgrounded (common on iOS): not handled, the game may freeze or go blank on return.
4. Paywall plan cards use role="radio" but have no arrow-key movement between them (the standard radio pattern).
5. Colour contrast: the jsdom scan cannot measure it. The Playwright axe scans include it, so run those.
6. Netlify rate limits: set in each function's config but not confirmed to be honoured.
7. Overheating and frame rate on a mid-range phone after a few minutes of play.
