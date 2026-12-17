import type { Landmark } from "../core/events";

/** A standing person facing the camera, centred. Torso length = 0.25. */
export function pose(o: { dx?: number; dy?: number; wrists?: number } = {}): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  const dx = o.dx ?? 0, dy = o.dy ?? 0;
  const set = (i: number, x: number, y: number) => (lm[i] = { x: x + dx, y: y + dy, visibility: 1 });
  set(11, 0.55, 0.3); set(12, 0.45, 0.3); set(23, 0.53, 0.55); set(24, 0.47, 0.55);
  set(15, 0.62, o.wrists ?? 0.5); set(16, 0.38, o.wrists ?? 0.5); // wrists: 0.5 = arms down, 0.25 = above the shoulders
  set(25, 0.53, 0.72); set(26, 0.47, 0.72); set(27, 0.53, 0.9); set(28, 0.47, 0.9);
  return lm;
}
