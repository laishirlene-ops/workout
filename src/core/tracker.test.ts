// @vitest-environment jsdom
// The camera tracker: real class, faked camera and faked MediaPipe.
import { beforeEach, describe, expect, it, vi } from "vitest";

const mp = vi.hoisted(() => ({ fail: false }));
vi.mock("@mediapipe/tasks-vision", () => ({
  FilesetResolver: { forVisionTasks: async () => ({}) },
  PoseLandmarker: { createFromOptions: async () => { if (mp.fail) throw new Error("model"); return { detectForVideo: () => ({ landmarks: [] }) }; } },
}));

function fakeCamera() {
  const track = { stop: vi.fn() };
  const stream = { getTracks: () => [track] };
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const getUserMedia = vi.fn(async () => { await gate; return stream; });
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });
  return { track, getUserMedia, release };
}
const load = async () => { vi.resetModules(); return (await import("./tracker")).tracker; };

beforeEach(() => {
  mp.fail = false;
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.stubGlobal("requestAnimationFrame", () => 1); vi.stubGlobal("cancelAnimationFrame", () => {});
});

describe("tracker", () => {
  it("T-N1 permission denied -> 'denied'; T-N2 no camera -> 'no-camera'", async () => {
    const t = await load();
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => { throw new DOMException("x", "NotAllowedError"); } }, configurable: true });
    await expect(t.start()).rejects.toBe("denied");
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => { throw new DOMException("x", "NotFoundError"); } }, configurable: true });
    await expect(t.start()).rejects.toBe("no-camera");
  });
  it("T-N3 model fails to load -> 'model', and the camera is switched off again", async () => {
    const cam = fakeCamera(); cam.release(); mp.fail = true;
    const t = await load();
    await expect(t.start()).rejects.toBe("model");
    expect(cam.track.stop).toHaveBeenCalled();
  });
  it("T-E1 two start() calls at once (React dev double-mount) open the camera once", async () => {
    const cam = fakeCamera(); const t = await load();
    const a = t.start(), b = t.start(); cam.release(); await Promise.all([a, b]);
    expect(cam.getUserMedia).toHaveBeenCalledTimes(1);
  });
  it("T-E2 leaving while the camera is still starting must not leave it running", async () => {
    const cam = fakeCamera(); const t = await load();
    const starting = t.start().catch(() => {});
    t.stop();            // user pressed Back before permission/stream arrived
    cam.release(); await starting;
    expect(cam.track.stop).toHaveBeenCalled(); // otherwise the camera light stays on at the home screen
  });
  it("T-E3 Back then Play again quickly still ends with a live camera", async () => {
    const cam = fakeCamera(); const t = await load();
    const first = t.start().catch(() => {}); t.stop();
    const second = t.start(); cam.release(); await first; await second;
    expect(cam.getUserMedia).toHaveBeenCalledTimes(2);
    expect(cam.track.stop).toHaveBeenCalledTimes(1); // only the abandoned stream was released
  });
});
