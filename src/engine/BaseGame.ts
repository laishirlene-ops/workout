import * as THREE from "three";

// Shared engine for every mini-game: renderer, loop, pause, round timer, lives, HUD updates, finish.
// A game only describes its own scene and rules (update, score, distanceM).

export type Lane = -1 | 0 | 1;
/** What the body (or keyboard) is doing right now. Games read only the parts they need. */
export type GameInput = { lane: Lane; jump: boolean; duck: boolean; run: boolean; flap: boolean };
export type Hud = { score: number; lives: number; timeLeft: number; running: boolean };
export type GameResult = { score: number; gems: number; distance: number; durationS: number };
export type GameHooks = { onHud(h: Hud): void; onHit(livesLeft: number): void; onEnd(r: GameResult): void };
export interface Game {
  setInput(next: Partial<GameInput>): void;
  start(): void;
  pause(p: boolean): void;
  dispose(): void;
}
/** The small part of a WebGL renderer we use, so tests can pass a fake one. */
export type RendererLike = {
  setPixelRatio(n: number): void;
  setSize(w: number, h: number, updateStyle?: boolean): void;
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  dispose(): void;
};
export type GameOptions = { renderer?: RendererLike; rng?: () => number };

export const ROUND_SECONDS = 60;
export const START_LIVES = 3;

export abstract class BaseGame implements Game {
  protected readonly scene = new THREE.Scene();
  protected readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 140);
  protected input: GameInput = { lane: 0, jump: false, duck: false, run: false, flap: false };
  protected rng: () => number;
  protected gems = 0;
  protected lives = START_LIVES;
  protected timeLeft = ROUND_SECONDS;
  protected t = 0;
  protected invuln = 0;
  protected ended = false;
  private renderer: RendererLike;
  private ro?: ResizeObserver;
  private raf = 0;
  private last = 0;
  private hudTimer = 0;
  private paused = false;

  constructor(protected canvas: HTMLCanvasElement | null, protected hooks: GameHooks, opts: GameOptions = {}) {
    this.rng = opts.rng ?? Math.random;
    this.renderer = opts.renderer ?? (new THREE.WebGLRenderer({ canvas: canvas ?? undefined, antialias: true }) as unknown as RendererLike);
    this.renderer.setPixelRatio(Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, 2));
    const el = canvas?.parentElement ?? canvas;
    if (el && typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(el);
    }
  }

  // ----- what a game provides -----
  protected abstract update(dt: number): void;
  protected abstract score(): number;
  protected abstract distanceM(): number;
  /** Shown to the player as "keep moving" when false. Games that need no running just return true. */
  protected isRunning(): boolean { return true; }
  /** Called when the canvas changes shape. */
  protected onResize(_aspect: number): void {}

  // ----- the public controls -----
  /** Jump and flap are one-shot: they stay set until the game uses them. */
  setInput(next: Partial<GameInput>) {
    this.input = { ...this.input, ...next, jump: this.input.jump || !!next.jump, flap: this.input.flap || !!next.flap };
  }
  start() {
    this.resize();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }
  pause(p: boolean) {
    this.paused = p;
    if (!p) this.last = performance.now();
  }
  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
    });
    this.renderer.dispose();
  }

  /** Advance the game by dt seconds. The frame loop calls this; tests call it directly. */
  tick(dt: number) {
    if (this.paused || this.ended) return;
    this.t += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) return this.finish();
    this.invuln = Math.max(0, this.invuln - dt);
    this.update(dt);
    if (this.ended) return;
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.1;
      this.hooks.onHud(this.hud());
    }
  }

  /** Lose a life and become briefly untouchable. Returns true when that ended the round. */
  protected takeHit(): boolean {
    this.lives--;
    this.invuln = 1.2;
    this.hooks.onHit(this.lives);
    if (this.lives <= 0) this.finish();
    return this.ended;
  }

  protected finish() {
    if (this.ended) return;
    this.ended = true;
    this.hooks.onHud(this.hud());
    this.hooks.onEnd({
      score: this.score(),
      gems: this.gems,
      distance: this.distanceM(),
      durationS: Math.max(1, Math.round(ROUND_SECONDS - this.timeLeft)),
    });
  }

  private hud(): Hud {
    return { score: this.score(), lives: this.lives, timeLeft: Math.max(0, Math.ceil(this.timeLeft)), running: this.isRunning() };
  }

  private resize() {
    const el = this.canvas?.parentElement ?? this.canvas;
    if (!el) return;
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.onResize(w / h);
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.tick(dt);
    this.renderer.render(this.scene, this.camera);
  };
}
