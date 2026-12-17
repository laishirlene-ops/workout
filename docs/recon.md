# Recon map: Immersive Workout (web clone)

Target: Immersive Workout by Vir Reality Labs, Inc (iOS App Store id6755501310)
Goal: a web app, deployable as static site + serverless functions on Netlify
Method: clean-room. Public sources only. Nothing from the original is reused (no assets, copy, code, names).

## 1. Scope (proposed, confirm or change)
- Platform: web (mobile browser + desktop browser), installable as PWA. Static hosting on Netlify.
- Slice: the core loop only: camera -> pose tracking -> body-controlled mini-games -> score -> replay. Plus paywall/trial shell.
- Audience: your own product to rebrand and sell (own name, own games, own art).

## 2. Sources
| source | URL | what it gave |
| --- | --- | --- |
| US App Store listing | https://apps.apple.com/us/app/immersive-workout/id6755501310 | pitch, 3 setup steps, pricing, reviews, version history, privacy label |
| Older US listing snapshot | https://apps.apple.com/us/app/-/id6755501310 | earlier positioning: "5-minute warm-up", AirPlay large-screen |
| Store mirror (AppGoblin) | https://appgoblin.info/apps/6755501310 | launch description, release dates |
| Other-region listings | https://apps.apple.com/tw/app/id6755501310 | longer description: games played with body, pass-the-phone multiplayer, "flapping" |
| Developer site | immersiveworkouts.com (terms, privacy) | linked from listing, NOT fetched. Open it yourself and send notes |
| Screenshots | App Store gallery | NOT available to me. Add real screenshots to replica/screens/ |

Gap warning: I could not see any screenshots or video. Screen list below is inferred from the pitch text, so every screen is marked with a confidence. Send App Store screenshots or a screen recording from your own phone and I will upgrade the map.

## 3. Core loop (their words, paraphrased)
1. Cast the game to a TV, or play on the phone.
2. Prop the phone so the front camera sees your whole body.
3. Run, jump, duck, move arms. Your body is the controller.
4. Short rounds (5-minute warm-up positioning). Pass the phone around and compete.
Happy path: open app -> (trial/paywall) -> pick game -> camera permission -> calibrate/get in frame -> play -> result.


## 3b. Update from screenshots (3 App Store images, now in replica/screens/)
What they confirm:
- **Home screen layout (S04):** top bar has a streak counter (flame + "12"), a device dropdown showing "Phone" (switches output between phone screen and TV cast), and one small icon button top-right (purpose unknown: friends/profile/multiplayer). Below: a big swipeable carousel, one full-bleed 3D game card per game with the title overlaid, 7-ish pagination dots, and a wide green "Play" button with an arrow. Style: rounded cards, bold sans-serif, white UI over colourful 3D art.
- **Setup in the real world (hero shot):** phone leaned on a stand below the TV, player standing on a mat 2 to 3 m back, game on the TV, phone camera facing the player. Moves shown: running in place / high knees. So the control scheme includes run-in-place, jump, duck, lean/step sideways.
- **"Endless games to play" collage shows about 7 game types:**
  | # | game type (my description) | controls implied | notes |
  | --- | --- | --- | --- |
  | G1 | endless runner on train tracks with coins | run in place to move, jump, duck, lean/step to change lane | titled "Subway Run" in the carousel; clone must use an ORIGINAL theme and name (the genre is free to copy, a lookalike theme is not) |
  | G2 | flappy-style pipes game | flap arms to rise | matches the "flapping" line in the store text |
  | G3 | boxing / arena game with gloves | punch left/right | |
  | G4 | target / ball throwing at targets in a park, "+3" popups | throwing motion, aim | |
  | G5 | city street rhythm game with "Perfect!" hit rings | hit moments with hands/feet timed to rings | timing windows, accuracy rating |
  | G6 | beach / tropical game with arrow icons and obstacles | step or lean to dodge, point to select | |
  | G7 | second runner with orange tunnel and coins | same as G1, different theme | shows how one engine can re-skin |
- **Visual style:** low-poly, bright, cartoon 3D scenes. Yellow marketing background. Game art is real 3D (Three.js is the right tool on web).
- **Social proof used in marketing:** "100 million views" badge (viral short-video distribution).
- **Tagline themes:** "No Console Required", "Endless games to play", "The Original Immersive Workout".

Changes this makes to the plan:
- Rendering moves from plain canvas to **Three.js** (3D runner lanes, low-poly scenes). Pose input still MediaPipe.
- One **shared game engine** (3D scene + pose-event bus) with games as configs/plugins is the cheap way to ship 5-7 games.
- The **device dropdown** is a real feature: "Phone" vs "TV". On web this means: normal fullscreen, plus a "Cast / mirror to TV" help sheet.
- **Streak counter** is confirmed, so daily streak moves from could to should.
- Pose events needed: run cadence (alternating knees/arms), jump, duck, lean left/right, punch, throw, flap, point.
- Size goes from M toward **M-L** if you want all 7 games. Ship 3 first.

## 4. Screen inventory
| ID | screen | how you get there | purpose | key components | states | confidence |
| --- | --- | --- | --- | --- | --- | --- |
| S01 | Splash / loading | app open | load assets and model | logo, spinner | loading, crash (reviews report launch crash) | med |
| S02 | Onboarding / how-it-works | first launch | teach 3 steps: cast, prop up, move | 3-step cards, CTA | first run | med |
| S03 | Paywall | after onboarding or on first play | start 3-day trial, then subscribe | plan cards (monthly, yearly), trial badge, restore, terms/privacy links, close | trial available, trial used, purchase error, restoring | high (pricing/trial confirmed) |
| S04 | Home / game carousel | after S03 | swipe through games, pick output device, press Play | full-bleed game cards with title, pagination dots (about 7), green Play button with arrow, streak counter (flame + number), device dropdown ("Phone" vs TV), top-right icon button | loading, locked, streak 0 | high (seen in screenshot) |
| S05 | Camera permission | first play | ask for camera | explainer, allow button | asked, granted, denied, no camera | high (camera required) |
| S06 | Setup / get in frame | before each game | check full body visible, distance guidance | camera preview, skeleton overlay, "step back" hints, ready countdown | no person, partial body, too close, good | med |
| S07 | Cast / TV mode instructions | from home or setup | how to show on a bigger screen | steps, device help | AirPlay available, unavailable | med |
| S08 | Game play (per game) | from S06 | body-controlled mini-game | game canvas, score, timer, lives, pose skeleton toggle, pause | countdown, playing, paused, tracking lost | high (concept), low (exact games) |
| S09 | Pause menu | during S08 | pause, resume, quit, sound | buttons | paused | low |
| S10 | Round result | end of S08 | show score, reward, retry | score, best score, replay, next game, share | new best, normal, fail | med |
| S11 | Multiplayer pass-the-phone | from home | take turns, compare scores | player name chips, turn banner, leaderboard of session | 2..N players | med (from "pass the phone around") |
| S12 | Settings | home icon | sound, camera choice, subscription, restore, legal | toggles, links | subscribed, not subscribed | low |
| S13 | Legal pages | settings / paywall | terms, privacy | text pages | n/a | high (links exist) |

Known games: see section 3b (confirmed from screenshots).

## 5. User flows
```
F01 First-time player
    S01 -> S02 -> S03 (start trial) -> S04 -> S05 (allow camera) -> S06 -> S08 -> S10
    clicks to first play: about 6 (next x2-3, start trial, pick game, allow camera, ready)
    edge: camera denied, no front camera, user leaves paywall, tracking lost mid-game, low-light

F02 Returning subscriber
    S01 -> S04 -> S06 -> S08 -> S10 -> (retry S08 | S04)
    happy path clicks: 3 (pick game, ready, replay). Number to beat.

F03 Pass-the-phone party
    S04 -> S11 (add players) -> S06 -> S08 -> S10 -> next player S06 ...
    edge: player leaves frame, two people in frame (who controls?)

F04 Cast to TV
    S04 or S08 -> S07 -> external display shows game, phone shows camera
    note: native uses AirPlay. Web equivalent below.

F05 Subscribe / restore / manage
    S03 or S12 -> purchase -> confirm; S12 -> restore; S12 -> manage subscription
    edge: trial expiry mid-session, payment failed, web user vs app-store user
```

## 6. Components
| component | variants | states | used on |
| --- | --- | --- | --- |
| Primary button | large CTA, secondary, ghost | default, pressed, disabled, loading | S02 S03 S05 S10 |
| Plan card | monthly, yearly (best value tag), trial badge | selected, unselected | S03 |
| Game card | cover art, title, lock badge | default, locked | S04 |
| Camera preview | mirrored, with skeleton overlay | no person, partial, tracked | S06 S08 |
| Pose skeleton overlay | dots+lines | visible, hidden, low confidence | S06 S08 |
| Countdown | 3-2-1 big number | running | S06 S08 |
| HUD | score, timer, lives, combo | normal, warning | S08 |
| Toast / hint banner | "step back", "show your whole body" | info, error | S06 S08 |
| Modal | pause, confirm, error | open | S08 S09 S03 |
| Player chip | name, colour, score | active, inactive | S11 |
| Settings row | toggle, link | on, off | S12 |

## 7. Inferred data model (guesses marked)
```
Player (local)      id, display_name, color, created_at                 evidence: pass-the-phone pitch; confidence: med
GameSession         id, game_id, player_id, started_at, duration_s,
                    score, best_flag, tracking_quality (0..1)           evidence: result/score implied; confidence: med
Game (static)       id, title, rules_config (json), unlock (free|sub)  evidence: "set of games"; confidence: high
Subscription        user_id, plan (monthly|yearly), status
                    (trial|active|expired|cancelled), trial_ends_at,
                    renews_at, source (appstore|stripe)                 evidence: 3-day trial, $4.99/mo, $19.99/yr; confidence: high
Settings (local)    sound_on, camera_device, mirror, show_skeleton      evidence: guess; confidence: low
DailyStreak         days, last_played_date                              evidence: reviews say "use it everyday"; confidence: low (guess)
```
Privacy label says "Data Not Collected", so the original likely stores scores locally and runs tracking on-device. Your web clone can do the same: no accounts needed for v1.

## 8. Price and trial (from listing)
- 3-day free trial, then subscription required to play.
- Immersive Monthly $4.99, Immersive Yearly $19.99 (an earlier snapshot showed $24.99/yr, so pricing is being tuned).
- Free to download, so the funnel is paywall-first.

## 9. What cannot be cloned (skip)
| item | reason |
| --- | --- |
| Original games, art, music, names | owned by Vir Reality Labs. Build 3 originals |
| App Store subscriptions and StoreKit | native-only. Use Stripe on web |
| AirPlay cast | native iOS API. Web alternatives only (see risks) |
| Their social-media virality | distribution, not code |
| Native on-device Vision/ARKit tracking quality | web tracking is lower fidelity |

## 10. Size and hard parts
Screens: 13 (about 8 real). Flows: 5. Entities: 6, mostly local.
Size: M (a few weeks) for 3 original games + paywall. S (a weekend) for one game, no paywall.

Three hardest parts:
1. **In-browser pose tracking**: MediaPipe Pose/Pose Landmarker or TensorFlow.js MoveNet, WebGL/WASM, must hit 30 fps on mid-range phones. Needs HTTPS (Netlify gives it) and camera permission handling on iOS Safari.
2. **Game feel**: converting noisy skeleton points into reliable jump / duck / run / flap events (smoothing, thresholds, calibration per body size).
3. **Paywall on web**: Stripe Checkout + a Netlify Function to create sessions and verify subscription status (webhook storage needs a small DB, e.g. Supabase or Netlify Blobs).

Risks:
- TV casting: browsers cannot AirPlay arbitrary pages. Options: tell users to use Chromecast tab cast / screen mirroring, or the Presentation API on Chrome. Plan for "mirror your screen" as v1.
- Original app reviews report tracking problems and launch crashes: bad lighting and framing handling is a place to win.
- Safari iOS camera quirks (needs user gesture, playsinline, orientation).
- Health claims: keep copy to "fun movement", no medical claims.

## 11. Suggested Netlify architecture (hand-off to /replica-architect)
- Frontend: React + TypeScript + Vite + Tailwind, static build -> Netlify.
- Tracking: MediaPipe Tasks Vision (client-side, WASM). No video leaves the device.
- Game rendering: HTML canvas (or Phaser).
- Local storage: IndexedDB/localStorage for scores and settings.
- Serverless: Netlify Functions for Stripe Checkout, webhook, entitlement check.
- Optional: Supabase for accounts/subscription state.
- PWA manifest so it installs to the home screen.

## 12. Next step
Send real screenshots or a screen recording into replica/screens/ (from your own phone), then run /replica-architect. If you want only a prototype first: build 1 game (flap-to-fly) + camera tracking, no paywall.
