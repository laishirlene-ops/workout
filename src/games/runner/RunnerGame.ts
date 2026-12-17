import * as THREE from "three";
import { BaseGame, type GameHooks, type GameOptions } from "../../engine/BaseGame";

// "Hill Dash": an original lane runner. Gems to collect, low fences to jump, high gates to duck.

const LANE_X = [-2.2, 0, 2.2];
const SPAWN_Z = -70;
const GONE_Z = 8;

type Item = { mesh: THREE.Object3D; kind: "gem" | "low" | "high" };

export class RunnerGame extends BaseGame {
  private player = new THREE.Group();
  private items: Item[] = [];
  private scenery: THREE.Object3D[] = [];
  private dashes: THREE.Object3D[] = [];
  private speed = 0;
  private distance = 0;
  private y = 0;
  private vy = 0;
  private duckAmt = 0;
  private spawnIn = 1;

  constructor(canvas: HTMLCanvasElement | null, hooks: GameHooks, opts: GameOptions = {}) {
    super(canvas, hooks, opts);

    this.scene.background = new THREE.Color(0x8fd3ff);
    this.scene.fog = new THREE.Fog(0x8fd3ff, 30, 110);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x6aa84f, 1.1));
    const sun = new THREE.DirectionalLight(0xfff2cc, 1.2);
    sun.position.set(5, 10, 4);
    this.scene.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 200), new THREE.MeshLambertMaterial({ color: 0x7ccf6a }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -60;
    this.scene.add(ground);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 200), new THREE.MeshLambertMaterial({ color: 0xf2d9a0 }));
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.01, -60);
    this.scene.add(path);

    const dashGeo = new THREE.BoxGeometry(0.12, 0.02, 2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const x of [-1.1, 1.1]) {
      for (let i = 0; i < 20; i++) {
        const d = new THREE.Mesh(dashGeo, dashMat);
        d.position.set(x, 0.03, -i * 6 + 6);
        this.scene.add(d);
        this.dashes.push(d);
      }
    }
    const hillMats = [0x4caf50, 0x66bb6a, 0x2e9e5b].map((c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    for (let i = 0; i < 28; i++) {
      const r = 3 + this.rng() * 3;
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.5, 6), hillMats[i % 3]);
      hill.position.set((i % 2 ? 1 : -1) * (9 + this.rng() * 12), r * 0.7, -this.rng() * 120 + 8);
      this.scene.add(hill);
      this.scenery.push(hill);
    }

    // Player: a round little traveller (capsule body, sphere head, cone hat). Origin at the feet.
    const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.8, 4, 12), new THREE.MeshLambertMaterial({ color: 0xff8a3d }));
    bodyMesh.position.y = 0.8;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshLambertMaterial({ color: 0xffe0bd }));
    head.position.y = 1.75;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 8), new THREE.MeshLambertMaterial({ color: 0x5436e0 }));
    hat.position.y = 2.2;
    this.player.add(bodyMesh, head, hat);
    this.scene.add(this.player);

    this.camera.position.set(0, 3.4, 6.5);
    this.camera.lookAt(0, 1.2, -8);
  }

  protected isRunning() { return this.speed > 1 || !this.input.run; }
  protected score() { return Math.floor(this.distance * 0.5) + this.gems * 10; }
  protected distanceM() { return Math.floor(this.distance); }

  protected update(dt: number) {
    const target = this.input.run ? 14 + Math.min(this.distance / 500, 1) * 6 : 0;
    this.speed += (target - this.speed) * Math.min(1, dt * 4);
    this.distance += this.speed * dt;

    if (this.input.jump && this.y <= 0.001) this.vy = 9;
    this.input.jump = false;
    this.input.flap = false; // this game ignores flaps; don't let them pile up
    this.vy -= 28 * dt;
    this.y = Math.max(0, this.y + this.vy * dt);
    if (this.y === 0 && this.vy < 0) this.vy = 0;

    this.duckAmt += ((this.input.duck && this.y === 0 ? 1 : 0) - this.duckAmt) * Math.min(1, dt * 14);
    const px = this.player.position.x;
    this.player.position.x = px + (LANE_X[this.input.lane + 1] - px) * Math.min(1, dt * 12);
    this.player.scale.y = 1 - this.duckAmt * 0.5;
    const bob = this.speed > 1 && this.y === 0 ? Math.abs(Math.sin(this.t * this.speed * 0.9)) * 0.1 : 0;
    this.player.position.y = this.y + bob;
    this.player.rotation.z = (px - LANE_X[this.input.lane + 1]) * 0.08;
    this.player.visible = this.invuln <= 0 || Math.floor(this.t * 12) % 2 === 0;

    this.spawnIn -= dt * (this.speed / 14);
    if (this.spawnIn <= 0 && this.speed > 1) { this.spawn(); this.spawnIn = 0.9 + this.rng() * 0.8; }

    const dz = this.speed * dt;
    for (const d of this.dashes) { d.position.z += dz; if (d.position.z > 8) d.position.z -= 120; }
    for (const s of this.scenery) { s.position.z += dz * 0.9; if (s.position.z > 10) s.position.z -= 125; }

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.mesh.position.z += dz;
      if (it.kind === "gem") it.mesh.rotation.y += dt * 3;
      const near = Math.abs(it.mesh.position.z) < 0.7 && Math.abs(it.mesh.position.x - this.player.position.x) < 1.1;
      if (near) {
        if (it.kind === "gem") { this.gems++; this.remove(i); continue; }
        const standing = this.duckAmt < 0.6;
        const hit = it.kind === "low" ? this.y < 0.7 : standing;
        if (hit && this.invuln <= 0) {
          this.remove(i);
          if (this.takeHit()) return;
          continue;
        }
      }
      if (it.mesh.position.z > GONE_Z) this.remove(i);
    }
  }

  private remove(i: number) {
    this.scene.remove(this.items[i].mesh);
    this.items.splice(i, 1);
  }

  private spawn() {
    const lane = Math.floor(this.rng() * 3);
    const x = LANE_X[lane];
    const roll = this.rng();
    if (roll < 0.55) {
      for (let k = 0; k < 3; k++) {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshLambertMaterial({ color: 0xffc933, emissive: 0x553d00 }));
        gem.position.set(x, 0.9, SPAWN_Z - k * 2.5);
        this.scene.add(gem);
        this.items.push({ mesh: gem, kind: "gem" });
      }
    } else if (roll < 0.8) {
      const fence = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.3), new THREE.MeshLambertMaterial({ color: 0x8d5a2b }));
      fence.position.set(x, 0.35, SPAWN_Z);
      this.scene.add(fence);
      this.items.push({ mesh: fence, kind: "low" });
    } else {
      const gate = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0xd94f4f });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2, 0.35, 0.3), mat);
      bar.position.y = 1.35;
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 0.3), mat);
      l.position.set(-0.9, 0.75, 0);
      const r = l.clone(); r.position.x = 0.9;
      gate.add(bar, l, r);
      gate.position.set(x, 0, SPAWN_Z);
      this.scene.add(gate);
      this.items.push({ mesh: gate, kind: "high" });
    }
  }
}
