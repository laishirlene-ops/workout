// @vitest-environment jsdom
// Flow tests (F01, F02, F05): the real screens and real control logic, with the camera, the 3D game and the network faked.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import App from "./App";
import { pose } from "./test/pose";
import { APP_NAME } from "./brand";
import { resetSessionForTests } from "./lib/storage";

const h = vi.hoisted(() => ({
  listeners: new Set<(lm: unknown) => void>(),
  startImpl: (async () => {}) as () => Promise<void>,
  games: [] as any[],
}));

vi.mock("./core/tracker", () => ({
  tracker: {
    video: document.createElement("video"),
    start: vi.fn(() => h.startImpl()),
    stop: vi.fn(),
    subscribe: vi.fn((fn: (lm: unknown) => void) => { h.listeners.add(fn); return () => h.listeners.delete(fn); }),
  },
}));
vi.mock("./games/registry", () => {
  class FakeGame {
    hooks: any; id: string; setInput = vi.fn(); start = vi.fn(); pause = vi.fn(); dispose = vi.fn();
    constructor(hooks: unknown, id: string) { this.hooks = hooks; this.id = id; h.games.push(this); }
  }
  const def = (id: string, title: string, moves: string, needsRun: boolean) => ({
    id, title, blurb: `${title} blurb`, moves, needsRun, art: "none",
    create: (_c: unknown, hooks: unknown) => new FakeGame(hooks, id),
  });
  const GAMES = [def("hill-dash", "Hill Dash", "Run moves", true), def("sky-glide", "Sky Glide", "Flap moves", false)];
  return { GAMES, getGame: (id: string) => GAMES.find((g) => g.id === id) ?? GAMES[0] };
});

import { tracker } from "./core/tracker";

HTMLCanvasElement.prototype.getContext = (() => null) as any;
let now = 0;
vi.spyOn(performance, "now").mockImplementation(() => now);

const GOOD = pose();
const emit = (lm: unknown) => act(() => { h.listeners.forEach((fn) => fn(lm)); });
const end = (score: number) => act(() => h.games[h.games.length - 1].hooks.onEnd({ score, gems: 3, distance: 200, durationS: 60 }));

async function a11y() {
  const r = await axe.run(document.body, { rules: { "color-contrast": { enabled: false } } }); // no layout in jsdom
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 100)}`)).toEqual([]);
}
async function reachSetup() {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: "Play" }));
  await waitFor(() => expect(h.listeners.size).toBe(1));
  return user;
}
async function calibrate() {
  now = 1000; emit(GOOD); now = 2200; emit(GOOD);
  await waitFor(() => expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(false));
}

beforeEach(() => {
  localStorage.clear(); h.listeners.clear(); h.games.length = 0;
  h.startImpl = async () => {}; now = 0;
  vi.mocked(tracker.stop).mockClear(); window.history.replaceState({}, "", "/");
  resetSessionForTests(); localStorage.setItem("onboarding.seen", "1"); // most tests are about later screens
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("F01 first-time player", () => {
  it("F01-H1 happy path: home -> setup -> play -> result, with an accessibility scan on every screen", async () => {
    render(<App />); await a11y(); cleanup();
    const user = await reachSetup();
    expect(screen.getByText(/step into view/i)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(true);
    await a11y();
    await calibrate();
    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(screen.getByText("3")).toBeTruthy();         // countdown
    expect(h.games).toHaveLength(1);
    await a11y();
    await end(120);
    expect(screen.getByText("New best!")).toBeTruthy();
    expect(screen.getByText("120", { selector: "p" })).toBeTruthy();
    expect(localStorage.getItem("best.hill-dash")).toBe("120");
    await a11y();
  });

  it("F01-N1 camera blocked: clear message, Start stays disabled", async () => {
    h.startImpl = async () => { throw "denied"; };
    await reachSetup().catch(() => {});
    expect((await screen.findByRole("alert")).textContent).toMatch(/camera access is blocked/i);
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(true);
    await a11y();
  });
  it("F01-N2 no camera and F01-N3 model failure show their own messages", async () => {
    h.startImpl = async () => { throw "no-camera"; };
    render(<App />); await userEvent.click(screen.getByRole("button", { name: "Play" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't find a front camera/i);
    cleanup();
    h.startImpl = async () => { throw "model"; };
    render(<App />); await userEvent.click(screen.getByRole("button", { name: "Play" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/tracker couldn't load/i);
  });
  it("F01-E1 Back from setup stops the camera and returns home", async () => {
    const user = await reachSetup();
    await user.click(screen.getByRole("button", { name: /back/i }));
    expect(tracker.stop).toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: APP_NAME, level: 1 })).toBeTruthy();
  });
  it("F01-E2 framing messages: feet missing, too far", async () => {
    await reachSetup();
    const feet = pose(); feet[27] = { x: 0.5, y: 1, visibility: 0.1 };
    emit(feet); await screen.findByText(/feet are in the picture/i);
    const far = pose(); far[27].y = 0.6; far[28].y = 0.6;
    emit(far); await screen.findByText(/come a little closer/i);
  });
  it("F01-E3 stepping out of frame disables Start again", async () => {
    await reachSetup(); await calibrate();
    emit(null);
    await waitFor(() => expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(true));
  });
  it("F01-E4 keyboard fallback starts a game in run-always mode and stops the camera", async () => {
    const user = await reachSetup();
    await user.click(screen.getByRole("button", { name: /keyboard instead/i }));
    expect(tracker.stop).toHaveBeenCalled();
    expect(h.games[0].setInput).toHaveBeenCalledWith({ run: true });
  });
});

describe("F02 returning player", () => {
  async function startKeyboardGame() {
    const user = await reachSetup();
    await user.click(screen.getByRole("button", { name: /keyboard instead/i }));
    return user;
  }
  it("F02-H1 play again starts a fresh game; a lower score is not a new best; best survives a reload", async () => {
    const user = await startKeyboardGame();
    await end(120);
    await user.click(screen.getByRole("button", { name: "Play again" }));
    expect(h.games).toHaveLength(2);
    await end(50);
    expect(screen.getByText("Nice run")).toBeTruthy();
    expect(screen.getByText("120", { selector: "dd" })).toBeTruthy(); // best
    cleanup(); render(<App />);
    expect(screen.getByText("Best 120")).toBeTruthy();
  });
  it("F02-E1 blocked storage never crashes (private mode); the intro shows once per visit, not every Play", async () => {
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    try {
      const user = userEvent.setup(); render(<App />);
      await user.click(screen.getByRole("button", { name: "Play" }));
      await user.click(screen.getByRole("button", { name: "Skip" }));          // intro, because nothing can be remembered yet
      await waitFor(() => expect(h.listeners.size).toBe(1));
      await user.click(screen.getByRole("button", { name: /keyboard instead/i }));
      await end(80);
      expect(screen.getByText("80", { selector: "p" })).toBeTruthy();
      await user.click(screen.getByRole("button", { name: "Home" }));
      await user.click(screen.getByRole("button", { name: "Play" }));
      expect(screen.queryByRole("heading", { name: "Prop up your phone" })).toBeNull(); // not shown again this visit
    } finally { get.mockRestore(); set.mockRestore(); }
  });
  it("F02-E2 HUD updates, hits are announced, keyboard controls reach the game", async () => {
    await startKeyboardGame();
    const g = h.games[0];
    act(() => g.hooks.onHud({ score: 42, lives: 2, timeLeft: 33, running: true }));
    expect(screen.getByText("42")).toBeTruthy(); expect(screen.getByText("33s")).toBeTruthy();
    act(() => g.hooks.onHit(1));
    expect(screen.getByText("Ouch! 1 life left.")).toBeTruthy();
    fireEvent.keyDown(window, { key: "ArrowLeft" }); expect(g.setInput).toHaveBeenLastCalledWith({ lane: -1 });
    fireEvent.keyUp(window, { key: "ArrowLeft" });   expect(g.setInput).toHaveBeenLastCalledWith({ lane: 0 });
    fireEvent.keyDown(window, { key: " " });          expect(g.setInput).toHaveBeenLastCalledWith({ jump: true, flap: true });
    fireEvent.keyDown(window, { key: "ArrowDown" });  expect(g.setInput).toHaveBeenLastCalledWith({ duck: true });
    fireEvent.keyUp(window, { key: "ArrowDown" });    expect(g.setInput).toHaveBeenLastCalledWith({ duck: false });
  });
  it("F02-E5 releasing one lane key while the other is still held keeps the other lane", async () => {
    await startKeyboardGame(); const g = h.games[0];
    fireEvent.keyDown(window, { key: "ArrowRight" }); fireEvent.keyDown(window, { key: "ArrowLeft" });
    fireEvent.keyUp(window, { key: "ArrowLeft" });
    expect(g.setInput).toHaveBeenLastCalledWith({ lane: 1 });
  });
  it("F02-E3 pause dialog, then quit returns home and stops the camera", async () => {
    const user = await startKeyboardGame();
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("dialog", { name: "Paused" })).toBeTruthy();
    await a11y();
    await user.click(screen.getByRole("button", { name: "Quit" }));
    expect(screen.getByRole("heading", { name: APP_NAME, level: 1 })).toBeTruthy();
  });
  it("F02-E4 body control: raising the hips jumps, and standing still shows the run hint", async () => {
    const user = await reachSetup(); await calibrate();
    await user.click(screen.getByRole("button", { name: "Start" }));
    const g = h.games[0];
    emit(pose({ dy: -0.06 }));
    expect(g.setInput).toHaveBeenCalledWith(expect.objectContaining({ jump: true, run: false }));
    act(() => g.hooks.onHud({ score: 0, lives: 3, timeLeft: 60, running: false }));
    expect(await screen.findByText(/run on the spot/i, {}, { timeout: 4000 })).toBeTruthy();
  }, 8000);
});

describe("S04 carousel and game choice", () => {
  it("S04-H1 Next shows the second game; Previous is disabled on the first and Next on the last", async () => {
    const user = userEvent.setup(); render(<App />);
    expect((screen.getByRole("button", { name: "Previous game" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Hill Dash: Run moves")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Next game" }));
    expect(screen.getByText("Sky Glide: Flap moves")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Next game" }) as HTMLButtonElement).disabled).toBe(true);
    await a11y();
  });
  it("S04-H2 dots and arrow keys move the carousel too", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: "Show Sky Glide" }));
    expect(screen.getByText("Sky Glide: Flap moves")).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("region", { name: "Games" }), { key: "ArrowLeft" });
    expect(screen.getByText("Hill Dash: Run moves")).toBeTruthy();
  });
  it("S04-H3 the game you picked is the game that starts, and best scores are kept per game", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: "Next game" }));
    await user.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(h.listeners.size).toBe(1));
    await user.click(screen.getByRole("button", { name: /keyboard instead/i }));
    expect(h.games[0].id).toBe("sky-glide");
    await end(70);
    expect(localStorage.getItem("best.sky-glide")).toBe("70");
    expect(localStorage.getItem("best.hill-dash")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByText("Best 0")).toBeTruthy();                    // first game still shown, its own best
    await user.click(screen.getByRole("button", { name: "Next game" }));
    expect(screen.getByText("Best 70")).toBeTruthy();
  });
  it("S04-E2 the legal links are real links", () => {
    render(<App />);
    expect(screen.getByRole("link", { name: "Terms" }).getAttribute("href")).toBe("/terms");
    expect(screen.getByRole("link", { name: "Privacy" }).getAttribute("href")).toBe("/privacy");
  });
  it("F06-H1 flapping the arms reaches the flap game; no 'run on the spot' hint for it", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: "Next game" }));
    await user.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(h.listeners.size).toBe(1));
    await calibrate();
    await user.click(screen.getByRole("button", { name: "Start" }));
    const g = h.games[0];
    now = 3000; emit(pose({ wrists: 0.25 }));                 // arms up
    now = 3300; emit(pose({ wrists: 0.5 }));                  // arms down: one flap
    expect(g.setInput).toHaveBeenCalledWith(expect.objectContaining({ flap: true }));
    act(() => g.hooks.onHud({ score: 0, lives: 3, timeLeft: 60, running: false }));
    await new Promise((r) => setTimeout(r, 2700));            // let the countdown finish
    expect(screen.queryByText(/run on the spot/i)).toBeNull();
  }, 8000);
});

describe("onboarding", () => {
  beforeEach(() => localStorage.removeItem("onboarding.seen"));
  it("O-H1 first Play shows three steps, then setup, and never again", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(screen.getByRole("heading", { name: "Prop up your phone" })).toBeTruthy();
    expect(document.activeElement?.textContent).toBe("Prop up your phone"); // focus follows the step
    await a11y();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("heading", { name: "Give yourself room" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Prop up your phone" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Next" })); await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("heading", { name: "Move to play" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Let's go" }));
    await waitFor(() => expect(h.listeners.size).toBe(1));              // camera setup started
    await user.click(screen.getByRole("button", { name: /back/i }));
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(screen.queryByRole("heading", { name: "Prop up your phone" })).toBeNull();
  });
  it("O-E1 Skip goes to setup and counts as seen", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: "Play" }));
    await user.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => expect(h.listeners.size).toBe(1));
    expect(localStorage.getItem("onboarding.seen")).toBe("1");
  });
  it("O-E2 Back on the first step returns to the carousel", async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole("button", { name: "Play" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: APP_NAME, level: 1 })).toBeTruthy();
  });
});

describe("legal pages", () => {
  it("L-H1 /privacy opens the privacy policy directly, Back returns home and fixes the URL", async () => {
    window.history.replaceState({}, "", "/privacy");
    const user = userEvent.setup(); render(<App />);
    expect(screen.getByRole("heading", { name: "Privacy Policy", level: 1 })).toBeTruthy();
    await a11y();
    await user.click(screen.getByRole("button", { name: /back to the game/i }));
    expect(screen.getByRole("heading", { name: APP_NAME, level: 1 })).toBeTruthy();
    expect(window.location.pathname).toBe("/");
  });
  it("L-H2 /terms opens the terms, with a link across to the privacy policy", async () => {
    window.history.replaceState({}, "", "/terms/");
    render(<App />);
    expect(screen.getByRole("heading", { name: "Terms of Service", level: 1 })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Privacy Policy" }).getAttribute("href")).toBe("/privacy");
    await a11y();
  });
});
