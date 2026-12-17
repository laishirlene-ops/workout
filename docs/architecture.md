> Note: this describes the payments version (accounts, database, Stripe). It is not part of the free version.

# Architecture: body-controlled mini-games web app (Netlify)

Inputs: replica/recon.md, replica/features.csv. Output of /replica-architect.
Rule: build the features and the flow. Nothing from the original (art, names, copy, code, private endpoints) is used.

## 1. Stack (matched to your React / TypeScript / Tailwind background)
| layer | choice | why |
| --- | --- | --- |
| app | Vite + React + TypeScript | you already know it, static build, deploys to Netlify with zero config |
| styling | Tailwind, tokens from /replica-design | your stack; fast UI work |
| 3D games | Three.js (plain, game loop outside React) | low-poly scenes; React re-renders must not touch the frame loop |
| pose tracking | MediaPipe Tasks Vision, Pose Landmarker (WASM + GPU), client-side | free, runs in browser, no video leaves the device |
| state | Zustand | tiny; one store for settings, session, entitlement |
| local data | localStorage + IndexedDB (idb) | scores and settings work with no account |
| accounts | Supabase Auth (email magic link) | only needed to link a subscription to a person |
| database | Supabase Postgres | RLS = access rules in the database |
| payments | Stripe Checkout (3-day trial) + Customer Portal | web replacement for App Store subscriptions |
| server code | Netlify Functions (TypeScript) | checkout, portal, webhook, entitlement |
| hosting | Netlify (static + functions) | your requirement; HTTPS is automatic, which camera access needs |
| install | PWA (manifest + service worker) | home-screen app, offline shell |

One database. No microservices. v1 can launch with NO login (free demo game, local scores) and add accounts only at the paywall.

## 2. Client architecture
```
src/
  app/            routes + shell (Home, Setup, Play, Result, Paywall, Settings, Legal)
  core/
    camera.ts     getUserMedia, device pick, mirror, permission states
    pose.ts       MediaPipe loader, runs per frame, returns 33 landmarks + confidence
    events.ts     landmarks -> game events: runStep, jump, duck, leanLeft/Right, punchL/R, throw, flap, point
    calibrate.ts  per-user body scale + neutral pose in the Setup screen
    filter.ts     One-Euro / EMA smoothing; debounce; hysteresis on thresholds
  engine/
    loop.ts       fixed-timestep loop, pause, tracking-lost handling
    scene.ts      Three.js renderer, resize, quality scaler (drops resolution if fps < 24)
    audio.ts      WebAudio sfx + music
  games/
    registry.ts   [{id, title, unlock:'free'|'sub', controls[], create(engine, events)}]
    runner/  flap/  boxing/      v1 = these three, ORIGINAL themes and art
  store/          zustand slices: settings, session, entitlement, streak
  lib/            api client, storage, timezone helpers
netlify/functions/  checkout.ts portal.ts stripe-webhook.ts entitlement.ts sessions.ts
```
Key design choices:
- Pose runs in a Web Worker if the GPU delegate allows it, else main thread at about 15 to 30 fps. The game loop runs at 60 fps and reads the LATEST pose, so slow tracking never stalls rendering.
- Games never see landmarks. They only receive the events from events.ts. That is what makes a 4th game cheap.
- Mirror the camera preview (user expects a mirror) but compute events on the unmirrored data, then flip left/right once, in one place.

## 3. Schema
See replica/schema.sql. 5 tables: profiles, subscriptions, game_sessions, daily_streaks, stripe_events. Game definitions are code, not a table.
Access rules: Postgres RLS on every table. Users read their own rows. subscriptions is write-protected from clients, only the webhook (service role) writes it. stripe_events has RLS on with no policies, so only the service role can touch it.
Money: no prices stored in the DB. Prices live in Stripe. Plan names only.
Times: timestamptz in UTC. Streaks use the user's local date (profiles.timezone), because "played today" depends on where they are.

## 4. API (Netlify Functions, under /api/*)
| method path | what it does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| POST /api/checkout | creates a Stripe Checkout session, mode=subscription, trial_period_days=3 | signed-in user | plan: monthly or yearly | url | F05 |
| POST /api/portal | opens the Stripe Customer Portal (cancel, change plan, invoices) | signed-in user | none | url | F05 |
| POST /api/stripe-webhook | verifies signature, dedupes by event id, upserts subscriptions | Stripe only | raw body + signature | 200 | F05 |
| GET /api/entitlement | returns {status, plan, trial_ends_at, period_end} | signed-in user | JWT | json | F01 F02 |
| POST /api/sessions | stores a finished round (idempotent on client_session_id), updates streak | signed-in user | game_id, score, duration_s, client_session_id, tz | ok + streak | F02 |
| GET /api/streak | returns current and best streak | signed-in user | JWT | json | F02 |

Webhooks in: Stripe `checkout.session.completed`, `customer.subscription.created|updated|deleted`, `invoice.payment_failed`.
Background jobs: none in v1. (Optional later: Netlify scheduled function to expire stale trials and send reminder emails.)
Only official public APIs with your own keys (Stripe, Supabase). No private endpoints of any app.

## 5. The parts that bite
- **Soft paywall.** Games run in the browser, so a determined user can bypass a client-side check. Mitigation: serve the premium game bundles from a gated Function that returns a short-lived signed URL only when has_access() is true. Free demo game ships in the public bundle.
- **iOS Safari camera:** needs HTTPS, a user gesture, `playsinline` and `muted` on the video element; permission is re-asked per session on some versions. Test on a real iPhone early.
- **Performance:** mid-range phones overheat. Use the lite pose model, 640x480 input, an adaptive quality scaler, and cap tracking at 30 fps.
- **Tracking noise:** smoothing adds latency, thresholds cause missed jumps. Tune per game, add a "sensitivity" slider.
- **Two people in frame:** track the largest or most central person only; the multiplayer mode is turn-based for this reason.
- **Lighting/framing:** show a live "can I see your whole body?" checklist before every game (this is where the original's reviews show tracking complaints).
- **Webhook idempotency:** Stripe sends events twice and out of order. Dedupe on stripe_events.id and always re-read the subscription from Stripe before writing.
- **Trial abuse:** a card is required for the trial (payment_method_collection = always) to avoid endless free trials with new emails.
- **Time zones:** streak day = local date. Store tz at each upload; guard against clock changes.
- **TV mode:** no AirPlay on the web. Ship a help sheet: mirror your phone or laptop screen to the TV (AirPlay mirroring, Chromecast tab cast), with the game in fullscreen and the camera on the phone.
- **Privacy/GDPR:** video never uploaded; say so on the privacy page; account deletion cascades from profiles. Cookie consent only if you add analytics.
- **Health claims:** keep copy to "fun movement". Add a "clear your space, stop if something hurts" notice on first run.

## 6. Build order
| milestone | goal | screens | tables | routes |
| --- | --- | --- | --- | --- |
| M0 setup | Vite+TS+Tailwind repo, Netlify deploy from Git, HTTPS preview | S01 | none | none |
| M1 vertical slice | camera -> pose -> skeleton overlay -> one runner with jump/duck/lean -> score. Ugly, no login, no paywall | S05 S06 S08 S10 | none (localStorage) | none |
| M2 must-haves | home carousel, onboarding, countdown, replay, tracking-lost pause, settings, legal pages, game 2 (flap) | S02 S04 S09 S12 S13 | none | none |
| M3 retention | streak counter, daily warm-up sequence, pass-the-phone turns, game 3 (boxing) | S11 | local only | none |
| M4 money | Supabase login, Stripe trial + plans, webhook, entitlement, gated bundles, portal | S03 S12 | profiles, subscriptions, stripe_events | checkout, portal, stripe-webhook, entitlement |
| M5 sync + polish | cloud scores/streak, PWA install, sound, perf tuning on real phones | S04 S10 | game_sessions, daily_streaks | sessions, streak |
| M6 fixes | low-light help, sensitivity slider, items from /replica-entrepreneur | various | none | none |

## 7. Netlify setup (for later)
- Build command `npm run build`, publish dir `dist`, functions dir `netlify/functions`.
- Env vars (never in the repo): STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_MONTHLY, STRIPE_PRICE_YEARLY, SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SITE_URL.
- `_redirects`: `/api/*  /.netlify/functions/:splat  200` and `/*  /index.html  200` for the SPA.
- Headers: `Permissions-Policy: camera=(self)`; cache the WASM and model files long-term.
- MediaPipe model + WASM files are self-hosted under /public (fewer third-party requests, works offline).

## 8. Decisions for you (defaults picked, say if you disagree)
1. Launch with a free demo game and no login: yes.
2. Auth: email magic link only.
3. Prices: your own. The original sells $4.99 a month and $19.99 a year, and you should set yours after testing.
4. Three original games first: runner, flap, boxing.
