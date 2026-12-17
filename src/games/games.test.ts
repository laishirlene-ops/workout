// Game rules, run headless: the real game code and real three.js scene objects, with a fake renderer
// (the sandbox has no GPU) and a controllable random number, so every case is repeatable.
import { describe, expect, it, vi } from "vitest";
import { RunnerGame } from "./runner/RunnerGame";
import { FlapGame } from "./flap/FlapGame";
import type { GameHooks, RendererLike } from "../engine/BaseGame";

const renderer: RendererLike = { setPixelRatio() {}, setSize() {}, render() {}, dispose() {} };
function make<T>(Ctor: new (c: null, h: GameHooks, o: any) => T) {
  const hooks = { onHud: vi.fn(), onHit: vi.fn(), onEnd: vi.fn() };
  const ctl = { v: 0.5 }; // what the game's random number returns; tests change it to choose what spawns
  const g = new Ctor(null, hooks, { renderer, rng: () => ctl.v }) as any;
  return { g, hooks, ctl };
}
const DT = 1 / 60;
const run = (g: any, seconds: number, each?: () => void) => { for (let t = 0; t < seconds; t += DT) { each?.(); g.tick(DT); } };

describe("engine (shared by every game)", () => {
  it("G-E1 the round ends at 60 seconds, once, and a finished game ignores more ticks", () => {
    const { g, hooks } = make(RunnerGame);
    run(g, 61);
    expect(hooks.onEnd).toHaveBeenCalledTimes(1);
    expect(hooks.onEnd.mock.calls[0][0]).toMatchObject({ score: 0, gems: 0, durationS: 60 });
    run(g, 5); expect(hooks.onEnd).toHaveBeenCalledTimes(1);
  });
  it("G-E2 pausing freezes the clock", () => {
    const { g } = make(RunnerGame);
    g.pause(true); run(g, 5); expect(g.timeLeft).toBe(60);
    g.pause(false); run(g, 1); expect(g.timeLeft).toBeLessThan(60);
  });
  it("G-E3 the HUD is updated about ten times a second", () => {
    const { g, hooks } = make(RunnerGame);
    run(g, 1); expect(hooks.onHud.mock.calls.length).toBeGreaterThanOrEqual(8); expect(hooks.onHud.mock.calls.length).toBeLessThanOrEqual(12);
  });
});

describe("Hill Dash", () => {
  it("R-N1 stands still until the player runs", () => {
    const { g } = make(RunnerGame);
    run(g, 3); expect(g.distance).toBe(0); expect(g.items).toHaveLength(0);
  });
  it("R-H1 running moves the world and spawns things", () => {
    const { g } = make(RunnerGame);
    g.setInput({ run: true }); run(g, 4);
    expect(g.distance).toBeGreaterThan(30); expect(g.items.length).toBeGreaterThan(0);
  });
  it("R-H2 gems in your lane are collected and score 10 each", () => {
    const { g } = make(RunnerGame); // random 0.5 = a row of gems in the middle lane
    g.setInput({ run: true, lane: 0 }); run(g, 10);
    expect(g.gems).toBeGreaterThan(0);
    expect(g.score()).toBe(Math.floor(g.distance * 0.5) + g.gems * 10);
  });
  it("R-E1 running into a fence costs a life", () => {
    const { g, hooks, ctl } = make(RunnerGame); ctl.v = 0.6; // fence in the middle lane
    g.setInput({ run: true, lane: 0 }); run(g, 10);
    expect(hooks.onHit.mock.calls[0][0]).toBe(2);
  });
  it("R-E2 jumping at the right moment clears the fences", () => {
    const { g, hooks, ctl } = make(RunnerGame); ctl.v = 0.6;
    g.setInput({ run: true, lane: 0 });
    run(g, 14, () => { if (g.items.some((i: any) => i.kind === "low" && i.mesh.position.z > -6 && i.mesh.position.z < -5)) g.setInput({ jump: true }); });
    expect(hooks.onHit).not.toHaveBeenCalled();
  });
  it("R-E3 standing in a gate's lane hurts, ducking passes under it", () => {
    const stand = make(RunnerGame); stand.ctl.v = 0.9; // high gate, right-hand lane
    stand.g.setInput({ run: true, lane: 1 }); run(stand.g, 10);
    expect(stand.hooks.onHit).toHaveBeenCalled();
    const duck = make(RunnerGame); duck.ctl.v = 0.9;
    duck.g.setInput({ run: true, lane: 1 });
    run(duck.g, 14, () => duck.g.setInput({ duck: duck.g.items.some((i: any) => i.kind === "high" && i.mesh.position.z > -5 && i.mesh.position.z < 2) }));
    expect(duck.hooks.onHit).not.toHaveBeenCalled();
  });
  it("R-E4 three hits end the round early", () => {
    const { g, hooks, ctl } = make(RunnerGame); ctl.v = 0.6;
    g.setInput({ run: true, lane: 0 }); run(g, 60);
    expect(hooks.onEnd).toHaveBeenCalledTimes(1);
    expect(hooks.onEnd.mock.calls[0][0].durationS).toBeLessThan(60);
    expect(g.lives).toBe(0);
  });
  it("R-E5 a flap does nothing in this game and does not pile up", () => {
    const { g } = make(RunnerGame);
    g.setInput({ flap: true }); run(g, 0.1); expect(g.input.flap).toBe(false);
  });
});

describe("Sky Glide", () => {
  const hover = (g: any, target = 0) => () => { if (g.y < target - 0.3) g.setInput({ flap: true }); }; // a tiny autopilot
  it("F-N1 without flapping the glider sinks, and touching the ground costs a life", () => {
    const { g, hooks } = make(FlapGame);
    run(g, 3); expect(hooks.onHit).toHaveBeenCalled(); expect(hooks.onHit.mock.calls[0][0]).toBe(2);
  });
  it("F-H1 one flap is one push up, however long the input is held", () => {
    const { g } = make(FlapGame);
    g.setInput({ flap: true }); g.tick(DT); const v1 = g.vy;
    g.tick(DT); const v2 = g.vy;
    expect(v1).toBeGreaterThan(7); expect(v2).toBeLessThan(v1);
  });
  it("F-H2 flapping climbs", () => {
    const { g } = make(FlapGame);
    g.setInput({ flap: true }); run(g, 0.25); expect(g.y).toBeGreaterThan(0.5);
  });
  it("F-H3 threading the gaps scores 10 a gap, with no hits", () => {
    const { g, hooks } = make(FlapGame); // random 0.5 = every gap centred at 0
    run(g, 8, hover(g));
    expect(g.passes).toBeGreaterThanOrEqual(2); expect(hooks.onHit).not.toHaveBeenCalled();
    expect(g.score()).toBe(g.passes * 10 + g.gems * 5);
  });
  it("F-E1 flying into a spire costs a life", () => {
    const { g, hooks, ctl } = make(FlapGame); ctl.v = 1; // gap centred high (+2.5)
    run(g, 5, hover(g, -1.5));
    expect(hooks.onHit).toHaveBeenCalled();
  });
  it("F-E2 a hit leaves a moment of safety, so one spire costs one life", () => {
    const { g, hooks, ctl } = make(FlapGame); ctl.v = 1;
    run(g, 3.4, hover(g, -1.5)); // long enough for the first spire only
    expect(hooks.onHit).toHaveBeenCalledTimes(1);
  });
  it("F-E3 the ceiling stops the climb without a penalty", () => {
    const { g, hooks } = make(FlapGame);
    run(g, 2, () => g.setInput({ flap: true }));
    expect(g.y).toBeLessThanOrEqual(6); expect(hooks.onHit).not.toHaveBeenCalled();
  });
  it("F-E4 a full round of hovering ends at 60 seconds with the right score", () => {
    const { g, hooks } = make(FlapGame);
    run(g, 61, hover(g));
    expect(hooks.onEnd).toHaveBeenCalledTimes(1);
    const r = hooks.onEnd.mock.calls[0][0];
    expect(r.durationS).toBe(60); expect(r.score).toBe(g.passes * 10 + g.gems * 5); expect(g.passes).toBeGreaterThan(20);
  });
  it("F-E5 on a wide screen the glider moves left and the view widens; on a thin one it keeps a minimum", () => {
    const { g } = make(FlapGame);
    g.onResize(2); expect(g.playerX()).toBeCloseTo(-9.24, 1);
    g.onResize(0.3); expect(g.halfW).toBe(4);
  });
});
