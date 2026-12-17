import * as THREE from "three";
import { BaseGame, type GameHooks, type GameOptions } from "../../engine/BaseGame";

// "Sky Glide": an original side-scroller. Flap your arms to climb, let go to sink.
// Thread the gaps between stone spires and grab the gems.

const GRAVITY = 22;
const FLAP_V = 8.5;
const MAX_FALL = -11;
const CEIL = 6;
const FLOOR = -6.5;
const GAP = 5;            // height of each opening
const GAP_FORGIVE = 0.3;  // the spires taper, so the hit box is a little kinder than the full width
const HALF_H = 0.4;       // glider half height
const SPACING = 15;       // distance between spires
const HIT_WIDTH = 1.1;
const VIEW_HALF_H = 9.24; // visible half-height at the glider's depth (fov 60, camera 16 away)

type Spire = { group: THREE.Group; gapCenter: number };

export class FlapGame extends BaseGame {
  private glider = new THREE.Group();
  private wing: THREE.Mesh;
  private spires: Spire[] = [];
  private gemMeshes: THREE.Mesh[] = [];
  private clouds: THREE.Object3D[] = [];
  private halfW = VIEW_HALF_H; // visible half-width; the glider sits left of centre
  private y = 0;
  private vy = 0;
  private speed = 7;
  private distance = 0;
  private passes = 0;
  private spawnIn = 0.4;
  private flapAnim = 0;
  private spireMat = new THREE.MeshLambertMaterial({ color: 0x8a7f78, flatShading: true });

  constructor(canvas: HTMLCanvasElement | null, hooks: GameHooks, opts: GameOptions = {}) {
    super(canvas, hooks, opts);
    this.scene.background = new THREE.Color(0x9ad8ff);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x88aacc, 1.2));
    const sun = new THREE.DirectionalLight(0xfff2cc, 1.1);
    sun.position.set(4, 8, 10);
    this.scene.add(sun);
    this.camera.position.set(0, 0, 16);
    this.camera.lookAt(0, 0, 0);

    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1 + this.rng() * 0.8, 10, 8), cloudMat);
        puff.position.set(k * 1.3, this.rng() * 0.6, 0);
        c.add(puff);
      }
      c.position.set(-this.halfW + this.rng() * (2 * this.halfW + 14), (this.rng() * 2 - 1) * 8, -8 - this.rng() * 6);
      this.scene.add(c);
      this.clouds.push(c);
    }

    // The glider: a round little bird (body, beak, one flapping wing). Faces right.
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), new THREE.MeshLambertMaterial({ color: 0xff6b6b }));
    body.scale.x = 1.3;
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 8), new THREE.MeshLambertMaterial({ color: 0xffd166 }));
    beak.rotation.z = -Math.PI / 2;
    beak.position.x = 0.75;
    this.wing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.5), new THREE.MeshLambertMaterial({ color: 0xffd166 }));
    this.wing.position.set(-0.1, 0.15, 0.3);
    this.glider.add(body, beak, this.wing);
    this.scene.add(this.glider);
    this.placeGlider();
  }

  private playerX() { return -this.halfW * 0.5; }

  protected onResize(aspect: number) { this.halfW = Math.max(4, VIEW_HALF_H * aspect); }
  protected score() { return this.passes * 10 + this.gems * 5; }
  protected distanceM() { return Math.floor(this.distance); }

  protected update(dt: number) {
    if (this.input.flap) { this.vy = FLAP_V; this.flapAnim = 1; this.input.flap = false; }
    this.input.jump = false; // this game has no jump

    this.vy = Math.max(this.vy - GRAVITY * dt, MAX_FALL);
    this.y += this.vy * dt;
    if (this.y > CEIL) { this.y = CEIL; this.vy = Math.min(this.vy, 0); }
    if (this.y < FLOOR) {
      if (this.invuln > 0) { this.y = FLOOR; this.vy = Math.max(this.vy, 0); }
      else { this.y = 0; this.vy = FLAP_V * 0.6; if (this.takeHit()) return; }
    }

    this.speed = 7 + Math.min(this.distance / 400, 1) * 3;
    const dx = this.speed * dt;
    this.distance += dx;

    this.spawnIn -= dt;
    if (this.spawnIn <= 0) { this.spawn((this.rng() * 2 - 1) * 2.5); this.spawnIn = SPACING / this.speed; }

    const px = this.playerX();
    for (let i = this.spires.length - 1; i >= 0; i--) {
      const s = this.spires[i];
      const before = s.group.position.x;
      s.group.position.x -= dx;
      const x = s.group.position.x;
      if (before >= px - 1.2 && x < px - 1.2) this.passes++; // counted the moment it is behind the glider
      if (Math.abs(x - px) < HIT_WIDTH && this.invuln <= 0) {
        const top = s.gapCenter + GAP / 2 + GAP_FORGIVE, bottom = s.gapCenter - GAP / 2 - GAP_FORGIVE;
        if (this.y + HALF_H > top || this.y - HALF_H < bottom) { if (this.takeHit()) return; }
      }
      if (x < -this.halfW - 4) { this.scene.remove(s.group); this.spires.splice(i, 1); }
    }

    for (let i = this.gemMeshes.length - 1; i >= 0; i--) {
      const g = this.gemMeshes[i];
      g.position.x -= dx;
      g.rotation.y += dt * 3;
      if (Math.hypot(g.position.x - px, g.position.y - this.y) < 0.9) { this.gems++; this.scene.remove(g); this.gemMeshes.splice(i, 1); }
      else if (g.position.x < -this.halfW - 4) { this.scene.remove(g); this.gemMeshes.splice(i, 1); }
    }

    for (const c of this.clouds) { c.position.x -= dx * 0.3; if (c.position.x < -this.halfW - 6) c.position.x += 2 * this.halfW + 14; }

    this.flapAnim = Math.max(0, this.flapAnim - dt * 5);
    this.placeGlider();
  }

  private placeGlider() {
    this.glider.position.set(this.playerX(), this.y, 0);
    this.glider.rotation.z = Math.max(-0.5, Math.min(0.5, this.vy * 0.06));
    this.wing.rotation.z = -0.9 * this.flapAnim;
    this.glider.visible = this.invuln <= 0 || Math.floor(this.t * 12) % 2 === 0;
  }

  /** Adds a pair of spires with an opening centred on gapCenter, and a gem halfway to the next pair. */
  protected spawn(gapCenter: number) {
    const x = this.halfW + 2;
    const group = new THREE.Group();
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.1, 10, 6), this.spireMat);
    top.rotation.z = Math.PI; // tip points down into the gap
    top.position.y = gapCenter + GAP / 2 + 5;
    const bottom = new THREE.Mesh(new THREE.ConeGeometry(1.1, 10, 6), this.spireMat);
    bottom.position.y = gapCenter - GAP / 2 - 5;
    group.add(top, bottom);
    group.position.x = x;
    this.scene.add(group);
    this.spires.push({ group, gapCenter });

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshLambertMaterial({ color: 0xffc933, emissive: 0x553d00 }));
    gem.position.set(x + SPACING / 2, (this.rng() * 2 - 1) * 3, 0);
    this.scene.add(gem);
    this.gemMeshes.push(gem);
  }
}
