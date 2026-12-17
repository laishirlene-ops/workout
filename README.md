# Body Arcade (placeholder name), free version

Games you play with your whole body, in the browser. The phone or laptop camera sees you; you run on the spot, hop, duck, step sideways
and flap your arms. Your camera video is processed on your device and never uploaded.

- **Hill Dash**: a lane runner (run on the spot, hop fences, duck gates, grab gems)
- **Sky Glide**: flap your arms to climb through gaps between floating spires
- No accounts, no payments, no database. Scores are saved on the player's device.
- Built with React, TypeScript, Tailwind, Three.js and MediaPipe (pose tracking). Hosted on Netlify.

**To set it up and put it online, follow `SETUP_GUIDE.md`.**

| command | what it does |
| --- | --- |
| `npm install` | install everything (also copies the MediaPipe runtime into `public/`) |
| `npm run dev` | run on your computer at http://localhost:5173 (downloads the pose model the first time) |
| `npm test` | 75 automated tests |
| `npm run build` | type-check and build for production into `dist/` |
| `npm run test:e2e` | real-browser tests (needs `npx playwright install chromium` once) |

```
src/brand.ts            the product name and your legal details: edit this first
src/games/              one folder per game, plus registry.ts (add a game = one new entry)
src/engine/BaseGame.ts  what every game shares (loop, lives, timer, pause)
src/core/               camera, pose tracking, and the body-movement detector (tune SENS in events.ts)
src/screens/            Home (carousel), Onboarding, Setup, Play, Result, Legal
src/legal/content.ts    Terms and Privacy text (templates: have them checked)
e2e/                    real-browser tests
docs/                   notes from planning and testing
```
