# Parity report: Hill Dash (clone) vs Immersive Workout (original)

**Verdict: NOT SHIPPABLE.** All 18 must-haves count as not done under the strict rule, and no open S1 or S2 bugs exist. Honest score: **31.1 / 100**.

Why the score is so low: a row only counts as `yes` once it has been seen working on a real device. Everything built so far passes its automated tests, but none of it has run on a phone, so 31 rows are `partial` and count as half. If the 14 rows that are fully built in code pass a real-phone and Stripe test-mode check, the score becomes **52.2 / 100** with 10 of 18 must-haves done (projection, not a measurement). The remaining 8 must-haves are real gaps in the build.

## Layout score per screen
Not run. The layout tool needs two screenshots of the same screen at the same size, and there is no browser in the sandbox to screenshot the clone. The 3 original images you gave me are App Store marketing images (phone mockups with headlines), not true screen captures, so they are poor inputs for a structural diff. To run it: take 390x844 PNGs of the deployed clone's Home, Setup, Play and Result, and matching PNGs from your own copy of the original, then:
`python3 imgdiff.py replica/screens/S04.png replica/clone-screens/S04.png --out replica/diffs/S04.png`
(the tool reads PNG only, so convert the .webp files first). By eye, the one comparable screen is Home (S04): the original has a streak chip, a Phone/TV dropdown and a swipeable game carousel with dots above a green Play button. The clone has a best-score chip, a Premium button, one static game card and a Play button, so the structure is similar but the carousel, streak chip and device dropdown are missing.

## Behaviour differences
The original's behaviour is inferred from its store listing, reviews and 3 marketing images. I never watched it run, so treat the "original does" column as likely, not observed.

| flow | original does | clone does | fix or keep |
| --- | --- | --- | --- |
| F01 first play, clicks to start | onboarding, trial paywall, pick game, allow camera, ready: about 6 clicks | Play, allow camera, hold still 1 second, Start: 3 clicks | keep (fewer clicks is a win), but add the 3-step onboarding the original has |
| F01 paywall | trial paywall comes first, nothing is playable without it | game is free, Premium is optional | keep for v1 (free demo converts better for a new, unknown app), revisit once there are 3+ games to gate |
| F01 camera trouble | reviews report poor tracking and a crash on launch | framing checklist with 4 plain messages, clear blocked/no-camera/model errors, Start stays disabled until framing is good | keep: this is better than the original |
| F02 returning | home with streak counter, pick a game, play | best score kept locally, streak stored on the server but not shown | build the streak chip |
| F03 pass the phone | turn-based multiplayer | not built | build later (should) |
| F04 cast to TV | AirPlay from the app | not possible on the web | keep as a help sheet: "mirror your screen to the TV" |
| Account | no account (privacy label says no data collected) | email account only for Premium; signed-in players' scores and streaks are stored | keep, but the privacy page must say exactly what is stored (it must not claim "no data") |
| Cancel | App Store subscription management | Stripe customer portal, plus real account deletion | keep |
| Tracking-lost mid-game | unknown | shows "Run on the spot to move!" but does not pause | fix: pause and recover |

## Where the clone is already ahead of the original
- A live "can I see your whole body?" checklist before every game (the original's reviews complain about tracking).
- Explicit camera error states, and a keyboard fallback so the game works without a camera.
- Accessibility scans on every screen, and the whole game works with a keyboard.
- No video leaves the device, one free trial per account, and real account deletion.
That is a start on "better than the original", but a clone this incomplete does not qualify yet.

## Top five to build next
1. **Real-phone verification** of what exists (also Stripe test mode and the RLS script). This alone moves the score from 31 to about 52. Unknown bugs live here, and everything else builds on it.
2. **Legal pages** (terms and privacy): a must-have, and Stripe needs them before live mode.
3. **Onboarding (3 steps: prop up, step back, move)**: a must-have and small.
4. **Second game (flap) and the game carousel**: two must-haves in one piece of work. It needs the new "flap" pose event, and extracting the shared engine so a game is a plugin.
5. **Tracking-lost pause and settings (sound, camera, mirror, skeleton)**: finishes the core flow's rough edges.
After these: pass-the-phone, the streak chip, sound, the boxing game, then the TV help sheet.

## Feature parity detail
### Score: 31.1 / 100

features 31.1  (40 counted, must-haves 0 of 18 done)

Not shippable yet: 18 must-have features are not done.

## By area, weakest first
- social                         0.0  (2 features)
- content                        0.0  (1 features)
- onboarding                     0.0  (1 features)
- settings                       0.0  (1 features)
- legal                          0.0  (1 features)
- display                        0.0  (2 features)
- polish                         0.0  (1 features)
- navigation                    30.0  (4 features)
- games                         31.2  (11 features)
- retention                     33.3  (2 features)
- core                          46.0  (9 features)
- monetization                  50.0  (5 features)

## Missing, in build order
- [must] games: Mini-game 1 flap arms to fly, no  (not started)
- [must] legal: Legal pages (terms / privacy), no  (not started)
- [must] navigation: Swipeable full-bleed game carousel with dots, no  (one static card for now)
- [must] onboarding: Onboarding (3 steps: cast / prop up / move), no
- [must] core: Body-as-controller input (jump/duck/run/flap), partial  (run, jump, duck, lean done and unit-tested (14 tests); flap not built)
- [must] core: Camera permission flow and denied state, partial  (denied, no-camera, model-error messages built)
- [must] core: Front-camera capture in browser, partial  (built (tracker.ts); compiles; not yet run on a real device)
- [must] core: Get-in-frame setup screen with skeleton overlay, partial  (S06 built with 4 framing messages and 1s hold-to-calibrate; needs device test)
- [must] core: On-device pose tracking (full body), partial  (MediaPipe lite model wired, GPU then CPU fallback; model file must be fetched with npm run fetch-model; not yet run in a browser)
- [must] core: Pose events: run cadence / jump / duck / lean, partial  (done and unit-tested)
- [must] core: Shared game engine + pose-event bus, partial  (events.ts is the bus; engine/ not extracted yet (runner is self-contained))
- [must] games: 3D low-poly game scenes (Three.js), partial  (runner scene only)
- [must] games: Countdown and round timer, partial  (3-2-1 and 60s timer built)
- [must] games: Mini-game 2 run/jump/duck runner, partial  (Hill Dash: original theme, 3 lanes, gems, fences, gates, 3 lives, 60s; not yet playtested in a browser)
- [must] games: Round result screen with replay, partial  (S10 built: score, gems, distance, best, new-best)
- [must] games: Score and best score (local), partial  (localStorage best score, guarded with try/catch)
- [must] navigation: Game picker home, partial  (S04 stub with one game; carousel not built)
- [must] navigation: Green Play button, partial  (large Play button on Home)
- [should] content: Daily 5-minute warm-up mode, no  (sequence of short rounds)
- [should] core: Pose events: punch / throw / flap / point, no  (needed for G2 G3 G4 G6)
- [should] display: Device selector Phone / TV, no  (web: fullscreen vs cast/mirror help sheet)
- [should] games: Mini-game 3 additional game, no  (original idea)
- [should] polish: Sound effects and music, no  (use royalty-free/original)
- [should] settings: Settings (sound / camera / mirror / skeleton), no  (not started)
- [should] social: Pass-the-phone multiplayer (turns), no  (session leaderboard)
- [should] core: Tracking-lost pause and recovery, partial  (shows a hint; does not pause yet)
- [should] monetization: Entitlement check (Netlify Function), partial  (/api/entitlement + stripe-webhook (signature, idempotent, 22 unit tests); premium bundle gating not built)
- [should] monetization: Monthly plan, partial  (price id via STRIPE_PRICE_MONTHLY; display text in Paywall.tsx)
- [should] monetization: Paywall with 3-day trial, partial  (S03 + /api/checkout (trial_period_days=3, card required, one trial per account); test mode only; not run against real Stripe)
- [should] monetization: Restore / manage subscription, partial  (/api/portal opens Stripe Customer Portal; needs portal enabled in Stripe dashboard)
- [should] monetization: Yearly plan, partial  (price id via STRIPE_PRICE_YEARLY; display text in Paywall.tsx)
- [should] retention: Streak counter on home, partial  (server streak logic + /api/sessions done and tested; Home chip not built)
- [could] display: Cast to TV, no  (web: screen mirroring / Chromecast tab cast; no AirPlay)
- [could] games: Beach dodge game, no  (original design)
- [could] games: Boxing game, no  (original design)
- [could] games: Rhythm hit-ring game with Perfect rating, no  (original design)
- [could] games: Target throwing game, no  (original design)
- [could] navigation: Top-right icon button, no  (purpose unknown; confirm in your own app)
- [could] retention: Streaks / daily reminder, no  (guess from reviews)
- [could] social: Share score card, no

## Left out on purpose (not scored)
- Native AirPlay: native iOS API; not possible in web
- App Store in-app purchases: native only; replaced by Stripe
- Original games and art and brand: owned by the developer
- User base and social virality: not clonable

## Yours, not in the original (not scored)
- Low-light / bad-framing guidance
- Fullscreen + wake lock
- PWA install (manifest + service worker)
