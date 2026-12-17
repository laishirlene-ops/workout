import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import type { Landmark } from "./events";

export type StartError = "denied" | "no-camera" | "model" | "error";
type Listener = (lm: Landmark[] | null) => void;

class Tracker {
  readonly video = document.createElement("video");
  latest: Landmark[] | null = null;
  private stream: MediaStream | null = null;
  private landmarker: PoseLandmarker | null = null;
  private listeners = new Set<Listener>();
  private raf = 0;
  private lastRun = 0;
  private lastVideoTime = -1;
  private starting: Promise<void> | null = null;
  private gen = 0; // bumped by stop(); a start that finds it changed knows it was cancelled

  constructor() {
    this.video.playsInline = true; // required on iOS Safari
    this.video.muted = true;
  }

  /** Safe to call twice at once (React dev mode) and safe to cancel with stop() while it is still starting. */
  start(): Promise<void> {
    if (this.stream) return Promise.resolve();
    if (!this.starting) {
      const run: Promise<void> = this.run(++this.gen).finally(() => { if (this.starting === run) this.starting = null; });
      this.starting = run;
    }
    return this.starting;
  }

  private async run(gen: number): Promise<void> {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
    } catch (e) {
      const name = (e as DOMException).name;
      throw (name === "NotAllowedError" || name === "SecurityError" ? "denied"
        : name === "NotFoundError" || name === "OverconstrainedError" ? "no-camera" : "error") as StartError;
    }
    if (gen !== this.gen) { stream.getTracks().forEach((t) => t.stop()); return; } // user left meanwhile: release the camera

    this.stream = stream;
    this.video.srcObject = stream;
    try { await this.video.play(); } catch { if (gen === this.gen) this.stop(); throw "error" as StartError; }
    if (gen !== this.gen) return;

    if (!this.landmarker) {
      try {
        const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
        const make = (delegate: "GPU" | "CPU") =>
          PoseLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: "/mediapipe/pose_landmarker_lite.task", delegate },
            runningMode: "VIDEO",
            numPoses: 1,
          });
        this.landmarker = await make("GPU").catch(() => make("CPU"));
      } catch {
        if (gen === this.gen) this.stop();
        throw "model" as StartError;
      }
    }
    if (gen !== this.gen) return;
    this.loop();
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    if (now - this.lastRun < 33 || !this.landmarker) return; // cap tracking at ~30 fps
    if (this.video.readyState < 2 || this.video.currentTime === this.lastVideoTime) return;
    this.lastRun = now;
    this.lastVideoTime = this.video.currentTime;
    const res = this.landmarker.detectForVideo(this.video, now);
    this.latest = (res.landmarks[0] as Landmark[] | undefined) ?? null;
    this.listeners.forEach((fn) => fn(this.latest));
  };

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  stop() {
    this.gen++; this.starting = null;
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.latest = null;
  }
}

export const tracker = new Tracker();
