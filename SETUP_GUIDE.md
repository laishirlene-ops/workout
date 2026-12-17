# Setup guide: the free version (GitHub + Netlify only)

This version has **no accounts, no payments, no database and no secret keys**. You only need GitHub and Netlify, both free.
Scores are saved on each player's own phone. Nothing about your players is stored on a server.
Payments can be added later as a separate step (see the end).

**Time:** about 45 minutes. Menu names on these websites change now and then; if a button is named slightly differently, pick the closest match.

## What you need
- A computer with **Node.js 20 or newer** (https://nodejs.org, choose LTS) and **Git** (https://git-scm.com).
- Free accounts on **GitHub** (https://github.com) and **Netlify** (https://app.netlify.com).
- A phone with a front camera. The camera only works on `https://` sites or on `localhost`.

---

## Step 1. Run it on your computer
1. Unzip the folder and open a terminal inside it.
2. Install:
   ```
   npm install
   ```
3. Start it:
   ```
   npm run dev
   ```
   The first time, it downloads the body-tracking model (about 6 MB), so you need internet. Open **http://localhost:5173**.
4. Check it works: you see the home screen with two games. Press **Play**, go through the three intro steps, and allow the camera.
   Stand back until your whole body is in the picture; **Start** turns on after about a second.
   (No camera or want to skip it? Press "Play with the keyboard instead": arrow keys move, Space hops or flaps.)
5. Run the automated checks once:
   ```
   npm test
   ```
   You should see `75 passed`.

## Step 2. Make it yours (10 minutes)
Open **`src/brand.ts`** and change:
- `APP_NAME`: "Body Arcade" is only a placeholder. Pick your own name. Search the web and app stores for it first.
- `COMPANY_NAME`, `CONTACT_EMAIL`, `COUNTRY`, `LEGAL_EFFECTIVE_DATE`: these fill in the Terms and Privacy pages. Until you change them, those pages show square-bracket placeholders.
- Also change the title in `index.html` to the same name.

The Terms and Privacy text is in `src/legal/content.ts`. It is a **starting template, not legal advice**, written for this free version
(no accounts, nothing collected). Have it checked by someone qualified before you share the site widely.

## Step 3. Put it on GitHub
1. On GitHub choose **New repository**. Name it (for example `body-arcade`). Pick **Private** if you do not want the code public.
   Do not tick "Add a README".
2. In your terminal, inside the project folder:
   ```
   git init
   git add .
   git commit -m "First version"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
   git push -u origin main
   ```
   If GitHub asks for a password, use a **personal access token** (GitHub, Settings, Developer settings, Personal access tokens),
   or use **GitHub Desktop** (https://desktop.github.com) to publish the folder instead.
3. Check: your files appear on the repository page. On the **Actions** tab, a check called CI runs the tests and a build. A green tick means all is well.

## Step 4. Put it on Netlify
1. In Netlify choose **Add new project** (older screens say "Add new site"), then **Import an existing project**, choose **GitHub**, allow access, and pick your repository.
2. Netlify reads `netlify.toml` and fills in the settings (build command `npm run build`, publish folder `dist`, Node 20). Leave them.
3. Press **Deploy**. The first build takes a few minutes. It downloads the tracking model during the build.
4. Check: Netlify gives you a link like `https://something-123.netlify.app`. **Open it on your phone.**
   The home screen should load and **Play** should ask for the camera.

Good to know:
- Every `git push` to `main` redeploys automatically. Other branches get their own preview links, which is handy for trying changes on a phone.
- To use your own domain: Netlify, **Domain management**, add the domain and follow the DNS steps. HTTPS is automatic.
- You do not need to set any environment variables in this version.

## Step 5. Test it on a real phone (the most important step)
Everything automatic here was tested with a pretend camera. You are the first person to try it with a real body. Try this for about 10 minutes:

- [ ] Open the Netlify link on your phone over mobile data or Wi-Fi. Does it load quickly? (The first visit downloads about 30 MB of tracking files; later visits use the saved copy.)
- [ ] Press Play. Does the camera permission appear? Allow it.
- [ ] Prop the phone up and step back about 2 metres. Do the on-screen messages ("step back", "come closer") make sense? Does **Start** turn on?
- [ ] **Hill Dash:** run on the spot. Does the runner move when you move and stop when you stop? Step left and right: does it change lane? Hop and duck: do they work?
      Count the accidental jumps while only running on the spot.
- [ ] **Sky Glide:** flap your arms like wings. Does each flap lift the bird? Is it too easy or too hard to get through the gaps?
- [ ] Play 5 minutes. Does the phone get hot? Does it stay smooth?
- [ ] Lock the screen and come back in the middle of a game. Does it recover?
- [ ] Try again with a different phone (iPhone and Android if you can) and with worse light.
- [ ] Open `your-site/privacy` and `your-site/terms`. Do they load?

**Send me what you find** (what phone, what felt wrong, any error you saw) and I will fix and tune it.
If jumps or flaps trigger too easily or not enough, the numbers to change are in `SENS` at the top of `src/core/events.ts`:
- Jump too jumpy: make `jump` more negative (for example `-0.16` to `-0.22`).
- Flaps not registering: make `flapUp` less negative and `flapDown` smaller (for example `-0.05` to `0.0`, and `0.5` to `0.4`).
- Runner stops too easily: lower the step requirement in `src/screens/Play.tsx` (`c.stepRate >= 1` to `>= 0.7`).

## Make changes later
- Edit the code, then run `npm test`, then `git add .`, `git commit -m "what you changed"`, `git push`. Netlify redeploys by itself.
- **Add a game:** write a class that extends `BaseGame` (see `src/games/flap/FlapGame.ts`), then add one entry to `src/games/registry.ts`.
  It appears in the carousel automatically with its own best score.
- To change colours and fonts, see `src/tokens.css`.

## Troubleshooting
| Problem | What to try |
| --- | --- |
| `npm install` fails | Check `node -v` says 20 or higher. Delete the `node_modules` folder and try again. |
| "The body tracker couldn't load" | The model file is missing. Run `npm run fetch-model`. On Netlify, check the build log for the line starting "pose model". |
| Netlify build fails at "pose model" | The download from Google's storage failed. Re-run the deploy. If it keeps failing, download `pose_landmarker_lite.task` from the MediaPipe pose landmarker page, put it in `public/mediapipe/`, remove `public/mediapipe/*.task` from `.gitignore`, and commit it. |
| Camera "blocked" | Tap the lock icon next to the address, allow the camera, reload. On iPhone: Settings, Safari, Camera. It only works on https or localhost. |
| Camera works but nothing moves | Make sure your whole body is in view and the room is lit. For Hill Dash you must run on the spot. Tune `SENS` (see Step 5). |
| White page after deploy | Open the browser console (F12) and read the first red error, or check the Netlify deploy log. |
| Refreshing a page gives "Page not found" | The `[[redirects]]` block in `netlify.toml` must be present. |
| Works on one phone, not another | Tell me the phone model and browser. Some older phones cannot run the tracker smoothly. |

## Before you share it widely
- [ ] Tried on at least one iPhone and one Android phone for five minutes (heat, smoothness, tracking)
- [ ] Name chosen; `src/brand.ts` filled in; Terms and Privacy checked by someone qualified
- [ ] Optional: after a clean test, turn the report-only security policy on by renaming the header `Content-Security-Policy-Report-Only` to `Content-Security-Policy` in `netlify.toml`. It is report-only now, so it blocks nothing.

## What is not in this version
- Accounts, saved scores across devices, daily streaks, payments and Premium (these come in the payments step).
- Pass-the-phone multiplayer, a settings screen, sound effects, a pause when the camera loses you, and a third game.
- Casting to a TV: browsers cannot use AirPlay directly, so players mirror their screen instead.

## When we move to payments (later)
Keep the first zip I gave you (`body-arcade.zip`). It has the complete payments version: accounts, a database, a paywall, Stripe checkout and
the server code. Stripe does not accept businesses registered in Pakistan, so before that step we need to choose how you will be paid:
a company in a country Stripe supports, or a "merchant of record" service (such as Paddle, Lemon Squeezy or Polar) whose payout countries
include yours. Check their current country lists, then tell me which you picked and I will build the payment code for it.
