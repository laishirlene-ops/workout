# Component specs (original design, from recon components list)

Rules: real HTML elements, visible focus on every interactive part, touch targets 48px minimum (people play standing back from the phone), nothing relies on colour alone, motion respects prefers-reduced-motion. Icons: Lucide (MIT). Font: Nunito (SIL OFL), self-hosted. All art and sounds are original.

Two surfaces:
- **Menu surface** (light): bg / surface / text tokens. Used on S02 to S04, S07, S10 to S13.
- **Play surface** (dark HUD over the 3D scene): hud-bg / hud-text tokens. Used on S06, S08, S09. Menus never draw directly on the scene without a hud-bg scrim.

## Button
  variants  primary (accent), secondary (surface + border), ghost, danger, reward (gold, for "Play again")
  sizes     md 48px, lg 56px (the main Play / Start Trial buttons; full width, radius pill)
  states    default, hover (accent-hover), active (scale .98), focus-visible (3px ring, focus-ring; focus-ring-hud on dark), disabled (50% opacity, not-allowed), loading (spinner, label kept for screen readers, aria-busy)
  tokens    bg accent, text on-accent, radius pill, text base/800
  a11y      real <button>; icon-only buttons need aria-label
  used on   S02 S03 S04 S05 S10

## Plan card (paywall)
  variants  monthly, yearly (with "Best value" tag), selected / unselected
  states    default, selected (2px accent border + check icon), disabled while purchasing, error
  tokens    surface-raised, border, radius lg, shadow card
  a11y      radio group: role=radiogroup, each card role=radio with aria-checked; price read as text, not image
  used on   S03
  content   trial line states the real terms: "3 days free, then {price}/{period}. Cancel anytime in the customer portal."

## Game card (carousel item)
  variants  free, locked (lock icon + "Premium")
  states    default, focused/centered, pressed, loading art (skeleton), locked
  tokens    radius xl, shadow card, title text lg/800 over a bottom hud-bg gradient for legibility
  a11y      carousel: role=region aria-roledescription="carousel"; cards are buttons; arrow keys move; dots are not the only control (also Prev/Next buttons on desktop)
  used on   S04

## Carousel dots
  states    active (accent, wider pill), inactive (border)
  a11y      aria-hidden; the carousel announces "Game 2 of 7"

## Streak chip
  variants  active day, streak at risk (not played today yet), zero
  tokens    surface, radius pill, text sm/800, flame icon (Lucide), reward color for the icon
  a11y      aria-label "Daily streak, 12 days"
  used on   S04 S10

## Device dropdown (Phone / TV)
  options   "Phone" (default), "TV / big screen"
  behaviour "TV / big screen" opens the mirror-to-TV help sheet (S07), then returns to fullscreen play
  a11y      native <select> styled, or Radix Select; keyboard operable
  used on   S04

## Camera preview
  variants  mirrored, small corner picture-in-picture (during play), full (setup)
  states    permission needed, requesting, live, denied (explains how to re-enable), no camera, error
  tokens    radius lg, hud-bg behind video
  a11y      video is decorative (aria-hidden); status text is a live region ("Camera on")
  used on   S05 S06 S08

## Pose overlay (skeleton)
  states    hidden, visible, low confidence (dashed, muted), tracking lost (hidden + hint)
  tokens    lines accent-on-dark (use reward for joints), 3px stroke, no fills
  setting   toggle in S12; default ON in setup, OFF during play on small screens
  used on   S06 S08

## Framing checklist (setup)
  items     "Whole body visible", "Enough light", "Only one person", "2 m back"
  states    each item pending / ok (check icon) / problem (message)
  a11y      aria-live=polite announces the first problem only
  used on   S06
  note      this is where the original's tracking complaints can be beaten

## Countdown
  states    3, 2, 1, Go!
  tokens    text hud-score size, hud-text, shadow hud
  a11y      aria-live=assertive; spoken short; skip when reduced motion shows a static "Go!"
  used on   S06 S08

## HUD
  parts     score (hud-score), timer, lives/combo, pause button (48px, top corner)
  states    normal, warning (timer under 10s: reward color + pulse unless reduced motion), combo up
  tokens    hud-text, shadow hud, safe-area padding for notches
  a11y      score changes are NOT announced every frame; announce milestones only
  used on   S08

## Toast / hint banner
  variants  info (hud), warning (warning-bg / warning-text), error (danger)
  examples  "Step back so we can see your feet", "We lost you, step into view"
  a11y      role=status; dismiss on next tracking success or after 4s
  used on   S06 S08 S03

## Modal / dialog
  variants  pause, quit confirm, error, TV mirror help
  states    open, closing; focus trapped, Esc closes except pause (Esc resumes)
  tokens    surface-raised, radius xl, shadow pop, scrim hud-bg at 70%
  a11y      Radix Dialog (focus trap, aria-modal, labelled)
  used on   S09 S07 S03

## Player chip (multiplayer)
  states    active turn (accent ring + "Your turn"), waiting, finished (score)
  tokens    radius pill, one colour per player from a fixed 6-colour set, always paired with the player's name
  a11y      colour is never the only identifier
  used on   S11

## Settings row
  variants  toggle, link, select
  states    on, off, disabled, focus-visible
  a11y      <label> wraps text; switch role for toggles
  used on   S12

## Result card
  parts     score, best badge, streak update, buttons (Play again = reward, Home = secondary)
  states    new best (celebration, none if reduced motion), normal, tracking-quality note
  used on   S10

## Empty / error states to write fresh
  - Camera denied: how to allow it in Safari / Chrome settings
  - No front camera found
  - Offline: play cached games, paywall disabled message
  - Payment failed: retry, open portal
  - Subscription ended: games locked, free demo still playable
