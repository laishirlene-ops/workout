import { describe, expect, it } from "vitest";
import { createDetector, framingIssues, type Landmark } from "./events";

// A standing person facing the camera, centred. Torso length = 0.25.
function pose(o: { dx?: number; dy?: number; lKnee?: number; rKnee?: number; wrists?: number; wristsHidden?: boolean } = {}): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  const dx = o.dx ?? 0, dy = o.dy ?? 0;
  const set = (i: number, x: number, y: number) => (lm[i] = { x: x + dx, y: y + dy, visibility: 1 });
  set(11, 0.55, 0.3); set(12, 0.45, 0.3);
  set(23, 0.53, 0.55); set(24, 0.47, 0.55);
  set(25, 0.53, o.lKnee ?? 0.72); set(26, 0.47, o.rKnee ?? 0.72);
  set(27, 0.53, 0.9); set(28, 0.47, 0.9);
  if (o.wrists !== undefined) {
    const v = o.wristsHidden ? 0.1 : 1;
    lm[15] = { x: 0.62, y: o.wrists, visibility: v }; lm[16] = { x: 0.38, y: o.wrists, visibility: v };
  }
  return lm;
}

describe("framingIssues", () => {
  it("accepts a well framed body", () => expect(framingIssues(pose())).toEqual([]));
  it("no person", () => expect(framingIssues(null)).toEqual(["no-person"]));
  it("feet cut off", () => {
    const p = pose(); p[27] = { x: 0.5, y: 1.0, visibility: 0.2 };
    expect(framingIssues(p)).toEqual(["feet-missing"]);
  });
  it("too far", () => {
    const p = pose(); p[27].y = 0.6; p[28].y = 0.6;
    expect(framingIssues(p)).toEqual(["too-far"]);
  });
});

describe("detector", () => {
  const ready = () => { const d = createDetector(); expect(d.calibrate(pose())).toBe(true); return d; };

  it("refuses to calibrate a bad frame", () => expect(createDetector().calibrate(null)).toBe(false));
  it("stays in the middle lane when centred", () => expect(ready().update(pose(), 0).lane).toBe(0));
  it("user stepping right (raw x decreases) -> lane 1", () => expect(ready().update(pose({ dx: -0.15 }), 0).lane).toBe(1));
  it("user stepping left (raw x increases) -> lane -1", () => expect(ready().update(pose({ dx: 0.15 }), 0).lane).toBe(-1));
  it("lane has hysteresis", () => {
    const d = ready();
    d.update(pose({ dx: 0.15 }), 0);                    // -> -1
    expect(d.update(pose({ dx: 0.08 }), 50).lane).toBe(-1); // still left, not back yet
    expect(d.update(pose({ dx: 0.0 }), 100).lane).toBe(0);
  });
  it("jump fires once, then cools down", () => {
    const d = ready();
    expect(d.update(pose({ dy: -0.06 }), 1000).jump).toBe(true);
    expect(d.update(pose({ dy: -0.06 }), 1100).jump).toBe(false);
    expect(d.update(pose({ dy: -0.06 }), 1800).jump).toBe(true);
  });
  it("duck when hips drop", () => {
    const c = ready().update(pose({ dy: 0.08 }), 0);
    expect(c.duck).toBe(true); expect(c.jump).toBe(false);
  });
  it("counts steps from alternating knees", () => {
    const d = ready();
    let c = d.update(pose(), 0);
    for (let i = 0; i < 6; i++) {
      c = d.update(pose(i % 2 ? { lKnee: 0.62, rKnee: 0.8 } : { lKnee: 0.8, rKnee: 0.62 }), 100 + i * 250);
    }
    expect(c.stepRate).toBeGreaterThan(2);
  });
  it("no steps when standing still", () => {
    const d = ready(); let c = d.update(pose(), 0);
    for (let i = 0; i < 10; i++) c = d.update(pose(), i * 100);
    expect(c.stepRate).toBe(0);
  });
  it("reports not present when the body disappears", () => expect(ready().update(null, 0).present).toBe(false));
});

describe("flap", () => {
  const ready = () => { const d = createDetector(); d.calibrate(pose()); return d; };
  const UP = 0.25, DOWN = 0.5; // wrist height; the shoulders are at 0.3
  it("one up-and-down of the arms is one flap, fired on the way down", () => {
    const d = ready();
    expect(d.update(pose({ wrists: DOWN }), 0).flap).toBe(false);
    expect(d.update(pose({ wrists: UP }), 100).flap).toBe(false);   // going up: nothing yet
    expect(d.update(pose({ wrists: UP }), 200).flap).toBe(false);   // holding up: nothing
    expect(d.update(pose({ wrists: DOWN }), 300).flap).toBe(true);  // coming down: flap
    expect(d.update(pose({ wrists: DOWN }), 400).flap).toBe(false); // staying down: nothing
  });
  it("small arm movements do not count", () => {
    const d = ready();
    for (let i = 0; i < 6; i++) expect(d.update(pose({ wrists: i % 2 ? 0.35 : 0.5 }), i * 150).flap).toBe(false);
  });
  it("three full cycles are three flaps", () => {
    const d = ready(); let flaps = 0;
    for (let i = 0; i < 3; i++) {
      d.update(pose({ wrists: UP }), i * 400);
      if (d.update(pose({ wrists: DOWN }), i * 400 + 200).flap) flaps++;
    }
    expect(flaps).toBe(3);
  });
  it("a flap cannot repeat inside the cooldown", () => {
    const d = ready();
    d.update(pose({ wrists: UP }), 0);
    expect(d.update(pose({ wrists: DOWN }), 100).flap).toBe(true);
    d.update(pose({ wrists: UP }), 110);
    expect(d.update(pose({ wrists: DOWN }), 120).flap).toBe(false);
  });
  it("no flap when the wrists cannot be seen", () => {
    const d = ready();
    d.update(pose({ wrists: UP, wristsHidden: true }), 0);
    expect(d.update(pose({ wrists: DOWN, wristsHidden: true }), 200).flap).toBe(false);
  });
  it("reset forgets a half-finished flap", () => {
    const d = ready(); d.update(pose({ wrists: UP }), 0); d.reset(); d.calibrate(pose());
    expect(d.update(pose({ wrists: DOWN }), 300).flap).toBe(false);
  });
});
