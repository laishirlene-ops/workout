// Turns raw pose landmarks into game controls. Pure functions, no DOM, easy to test.
// Mirroring happens in ONE place (body()): x is flipped so "step right" means right.

export type Landmark = { x: number; y: number; z?: number; visibility?: number };
export type Lane = -1 | 0 | 1;
export type Controls = { lane: Lane; jump: boolean; duck: boolean; flap: boolean; stepRate: number; present: boolean };
export type FramingIssue = "no-person" | "feet-missing" | "too-close" | "too-far";

// Tuning knobs. Measured in torso lengths so they work for any body size and distance.
export const SENS = {
  laneEnter: 0.45, laneExit: 0.25,
  jump: -0.16, duck: 0.2, jumpCooldownMs: 700,
  stepDiff: 0.25, stepWindowMs: 1500,
  flapUp: -0.05, flapDown: 0.5, flapCooldownMs: 120, // wrist height vs shoulders, in torso lengths
};

const I = { lSh: 11, rSh: 12, lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28, lWrist: 15, rWrist: 16 };
const seen = (p?: Landmark, min = 0.5) => !!p && (p.visibility ?? 1) >= min;
const mid = (a: Landmark, b: Landmark) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

function coreVisible(lm: Landmark[] | null): lm is Landmark[] {
  return !!lm && lm.length >= 29 && [I.lSh, I.rSh, I.lHip, I.rHip].every((i) => seen(lm[i]));
}

export function framingIssues(lm: Landmark[] | null): FramingIssue[] {
  if (!coreVisible(lm)) return ["no-person"];
  const feetOk = [I.lAnkle, I.rAnkle].every((i) => seen(lm[i]) && lm[i].y < 0.99);
  if (!feetOk) return ["feet-missing"];
  const top = Math.min(lm[I.lSh].y, lm[I.rSh].y);
  const span = Math.max(lm[I.lAnkle].y, lm[I.rAnkle].y) - top;
  if (span > 0.92) return ["too-close"];
  if (span < 0.4) return ["too-far"];
  return [];
}

function body(lm: Landmark[]) {
  const sh = mid(lm[I.lSh], lm[I.rSh]);
  const hip = mid(lm[I.lHip], lm[I.rHip]);
  return { x: 1 - hip.x, y: hip.y, torso: Math.hypot(sh.x - hip.x, sh.y - hip.y) };
}

export function createDetector() {
  let base: { x: number; y: number; torso: number } | null = null;
  let lane: Lane = 0;
  let lastJump = -1e9;
  let side = 0;
  let steps: number[] = [];
  let armsUp = false;
  let lastFlap = -1e9;

  return {
    get calibrated() { return base !== null; },
    reset() { base = null; lane = 0; side = 0; steps = []; armsUp = false; },
    calibrate(lm: Landmark[] | null): boolean {
      if (framingIssues(lm).length) return false;
      const b = body(lm as Landmark[]);
      if (b.torso < 0.05) return false;
      base = b; lane = 0; steps = []; side = 0;
      return true;
    },
    update(lm: Landmark[] | null, now: number): Controls {
      if (!base || !coreVisible(lm)) return { lane, jump: false, duck: false, flap: false, stepRate: 0, present: false };
      const b = body(lm);
      const dx = (b.x - base.x) / base.torso;
      const dy = (b.y - base.y) / base.torso; // positive = lower

      if (dx < -SENS.laneEnter) lane = -1;
      else if (dx > SENS.laneEnter) lane = 1;
      else if (Math.abs(dx) < SENS.laneExit) lane = 0;

      let jump = false;
      if (dy < SENS.jump && now - lastJump > SENS.jumpCooldownMs) { jump = true; lastJump = now; }
      const duck = !jump && dy > SENS.duck;

      if (seen(lm[I.lKnee]) && seen(lm[I.rKnee])) {
        const diff = (lm[I.lKnee].y - lm[I.rKnee].y) / base.torso;
        const s = diff > SENS.stepDiff ? 1 : diff < -SENS.stepDiff ? -1 : 0;
        if (s !== 0 && s !== side) {
          if (side !== 0) steps.push(now);
          side = s;
        }
      }
      steps = steps.filter((t) => now - t <= SENS.stepWindowMs);

      // One flap = wrists go up above the shoulders, then come back down. Fires on the way down.
      let flap = false;
      if (seen(lm[I.lWrist]) && seen(lm[I.rWrist])) {
        const w = ((lm[I.lWrist].y + lm[I.rWrist].y) / 2 - (lm[I.lSh].y + lm[I.rSh].y) / 2) / base.torso; // negative = above shoulders
        if (w < SENS.flapUp) armsUp = true;
        else if (w > SENS.flapDown && armsUp) {
          armsUp = false;
          if (now - lastFlap > SENS.flapCooldownMs) { flap = true; lastFlap = now; }
        }
      }
      return { lane, jump, duck, flap, stepRate: steps.length / (SENS.stepWindowMs / 1000), present: true };
    },
  };
}
