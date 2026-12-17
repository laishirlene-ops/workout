# Test plan

Tests run against YOUR clone only. Nothing is sent to the original app.

How each case is covered:
- **auto** = runs in the sandbox suite (`npm test`, 100 tests, passing, stable in random order). Screens run in a simulated browser (jsdom) with the camera, the 3D game and the network faked. Server functions run against in-memory fakes of Supabase and Stripe.
- **e2e** = Playwright spec written (18 tests across 2 browsers profiles) and parses, but NOT run here: the sandbox cannot download a browser. Run `npm i`, `npm run fetch-model`, `npx playwright install chromium`, `npx playwright test`.
- **manual** = needs a real phone, real services or a human eye. Checklist at the bottom.

## F01 first-time player (S01 > S02 > S03 > S04 > S05 > S06 > S08 > S10)
| id | case | how |
| --- | --- | --- |
| F01-H1 | home > setup > play > result, new best saved, accessibility scan on every screen | auto + e2e |
| F01-H2 | camera starts; nobody in view shows "step into view" | auto + e2e |
| F01-H3 | keyboard game: countdown, keys, pause, resume, quit | auto + e2e |
| F01-N1 | camera blocked: clear message, Start disabled | auto + e2e |
| F01-N2 | no front camera message | auto |
| F01-N3 | model fails to load message | auto |
| F01-E1 | Back from setup stops the camera | auto |
| F01-E2 | framing messages: feet missing, too far | auto |
| F01-E3 | stepping out of frame disables Start again | auto |
| F01-E4 | keyboard fallback switches the camera off | auto |
| F01-E5 | no sideways scroll at 360px width | e2e |
| F01-E6 | keyboard only reaches Play | e2e |
| T-N1..N3 | permission denied, no camera, model failure at tracker level | auto |
| T-E1..E3 | double start, leaving mid-start, quick Back then Play | auto |
| F01-M1 | real person: Start enables after about a second in frame, skeleton lines up | manual |
| F01-M2 | phone sideways / rotated mid-setup | manual |
| F01-M3 | two people in frame | manual |
| F01-M4 | low light, backlight, cluttered room | manual |

## F02 returning player (S01 > S04 > S06 > S08 > S10 > replay)
| id | case | how |
| --- | --- | --- |
| F02-H1 | play again starts a fresh game; lower score is not a best; best survives reload | auto |
| F02-E1 | blocked storage (private mode) never crashes | auto |
| F02-E2 | HUD updates, hit announced, keyboard controls reach the game | auto |
| F02-E3 | pause dialog, quit goes home | auto |
| F02-E4 | raising the hips jumps; standing still shows the run hint | auto |
| F02-E5 | releasing one lane key while holding the other | auto |
| F02-E6 | free game works offline | e2e |
| events.test | lane, hysteresis, jump cooldown, duck, step counting, framing | auto (14) |
| F02-M1 | run on the spot for 60s: does speed follow the legs, any accidental jumps | manual |
| F02-M2 | 5 minutes of play on a mid-range phone: frame rate, heat | manual |
| F02-M3 | tab hidden and back (WebGL), screen lock mid-game | manual |

## F03 pass-the-phone and F04 cast to TV: NOT BUILT YET (no cases to run)

## F05 subscribe, restore, manage, delete (S03, S12)
| id | case | how |
| --- | --- | --- |
| P-states | not configured, signed out, link sent, link failed, plans, subscribed, loading | auto |
| P-checkout | chosen plan is sent; refusal shown; button re-enabled | auto |
| P-delete | needs 2 clicks; failure removes nothing and keeps you signed in; success signs out | auto |
| F05-H1 | a finished round uploads with an id and the time zone | auto |
| F05-E1 | failed upload never blocks the result | auto |
| F05-E2 | old browser without randomUUID | auto |
| F05-E3 | plan check fails: message + retry, no purchase offered | auto |
| F05-E4 | return from Stripe success lands on Premium | auto |
| C-N1..N4, C-H1, C-E1..E3 | checkout: method, no/forged token, bad plan, trial, returning customer, already subscribed, reuse customer | auto |
| P/E-* | portal and entitlement | auto |
| S-N1..N3, S-H1, S-E1 | sessions: auth, validation, bad JSON, streak start, retry does not move streak | auto |
| W-N1..N3, W-H1 | webhook: method, missing and forged signature, valid event | auto |
| shared (22) | streak and DST, subscription mapping, webhook idempotency, schemas | auto |
| D-N1, D-H1, D-H2, D-E1 | delete: auth, cancels plans then deletes, no billing account, Stripe failure keeps the user | auto |
| X-E1, X-E2 | errors reveal nothing | auto |
| F05-M1 | real checkout with test card 4242 4242 4242 4242, trial shows, webhook updates access within seconds | manual |
| F05-M2 | declined card 4000 0000 0000 0002 shows a clear error and no access | manual |
| F05-M3 | cancel in the portal: access continues to period end, then stops | manual |
| F05-M4 | second trial attempt after cancel gets no free trial | manual |
| F05-M5 | magic link email arrives, opens the app signed in, works on a second device | manual |
| F05-M6 | two tabs: sign out in one, the other cannot call the API | manual |
| F05-M7 | RLS: run supabase/tests/rls_check.sql, expect PASS | manual |
| F05-M8 | webhook retry: resend the same event from the Stripe dashboard, access unchanged | manual |
| F05-M9 | delete account removes data in Supabase and the customer in Stripe | manual |

## Always-on checks
- Accessibility scan on every screen: jsdom (auto, no colour contrast) and Playwright axe (e2e, with contrast).
- Console errors and 5xx fail every e2e spec.
- Mobile width 360px and keyboard-only: e2e.
- Screen reader labels: roles and names are used as selectors in every test, so a missing label fails the test.

## Manual checklist for a real phone (do these before showing anyone)
[ ] Deploy a Netlify preview and open it over https on an iPhone and an Android phone
[ ] Camera permission prompt, allow, deny, then re-allow from settings
[ ] Whole-body framing messages make sense at 1.5 m, 2 m, 3 m
[ ] Run on the spot for a minute: the runner moves with you and stops when you stop
[ ] Step left and right changes lane without lag; hops jump; ducks duck
[ ] Lock the screen and come back mid-game
[ ] Play 5 minutes: phone temperature and frame rate
[ ] Premium flow with Stripe test cards (all F05-M cases)
