import * as THREE from 'three';
import { canPop } from '../game/engine';
import { GameState, Pos, StepResult } from '../game/types';
import type { ProgramPreview } from '../game/preview';
import { cellToWorld } from './scene';
import { buildBoard } from './board';
import { dirToYaw } from './turtle';
import { characters, DEFAULT_CHARACTER, makeCompass, makePlayer, setCompassPop, type Character } from './characters';
import type { Outfit } from './outfit';
import { ball } from './model';
import { makeCrate, makeBalloon, makePotOfGold, makeConfetti, makeSpikes, makeStoneWall } from './obstacles';
import { makeFrogMarker, ParticleSystem, SmokeTrail } from './effects';
import { PreviewLayer } from './preview';
import { ease, lerpAngle, tween, wait } from './anim';
import type { Sfx } from '../audio/sfx';

const key = (p: Pos) => `${p.row},${p.col}`;

const portraitFraming: Record<Character, [height: number, degrees: number, zoom: number]> = {
  turtle: [0.34, 22, 1.16],
  monster: [0.41, 12, 1.12],
  smiley: [0.44, 46, 1.15],
  duck: [0.47, 10, 1.05],
  bunny: [0.48, 24, 0.96],
  robot: [0.42, 28, 1.12],
  rocket: [0.32, 54, 0.96],
  racer: [0.25, 43, 1.02],
  teddy: [0.49, 17, 0.99],
};

/**
 * Owns all meshes that mirror the GameState: player, obstacles, gold, confetti.
 * The UI layer feeds StepResults into animateSteps().
 */
export class World {
  playbackSpeed = 1;
  private root = new THREE.Group();       // static board decor
  private dynamic = new THREE.Group();    // obstacles / gold / confetti
  private objects = new Map<string, THREE.Group>();
  private balloons = new Set<THREE.Group>();
  private turtle = new THREE.Group();
  private character: Character = DEFAULT_CHARACTER;
  private compass = makeCompass();
  private frogMarker = makeFrogMarker();
  private players = new Map((Object.keys(characters) as Character[]).map(id => [id, makePlayer(id)]));
  private smoke = new SmokeTrail();
  private progress = 0;
  private victory = 0;
  private tracks = Array.from({ length: 6 }, () => {
    const pair = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({ color: 0x302738, transparent: true, depthWrite: false });
    const strip = new THREE.PlaneGeometry(0.115, 1);
    for (const x of [-0.321, 0.321]) {
      const mark = new THREE.Mesh(strip, material);
      mark.rotation.x = -Math.PI / 2;
      mark.position.set(x, 0.015, 0.5);
      pair.add(mark);
    }
    pair.visible = false;
    return { pair, material };
  });
  private slime = Array.from({ length: 6 }, () => {
    const drop = new THREE.Group();
    ball(drop, 0xff964b, 0, 0.016, 0, 0.22, 0.015, 0.156);
    ball(drop, 0xffaf54, -0.13, 0.015, 0.085, 0.117, 0.012, 0.108);
    ball(drop, 0xffaf54, 0.23, 0.012, -0.13, 0.057, 0.01, 0.052);
    ball(drop, 0xfff3bc, 0.072, 0.031, 0.052, 0.06, 0.005, 0.023);
    drop.visible = false;
    return drop;
  });
  private treasure = makePotOfGold();
  private collecting = false;
  private particles: ParticleSystem;
  private clouds: THREE.Object3D[] = [];
  private preview = new PreviewLayer(this.compass);
  private sensor = new THREE.Mesh(
    new THREE.RingGeometry(0.31, 0.44, 32),
    new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true }),
  );

  constructor(scene: THREE.Scene) {
    this.root = buildBoard(scene);
    this.root.traverse((o) => {
      if (o.userData.floatPhase !== undefined) this.clouds.push(o);
    });
    scene.add(this.dynamic);
    scene.add(this.turtle, this.compass, this.frogMarker, this.smoke, ...this.slime);
    for (const { pair } of this.tracks) scene.add(pair);
    scene.add(this.preview.group);
    this.sensor.rotation.x = -Math.PI / 2;
    this.sensor.visible = false;
    this.sensor.renderOrder = 100;
    scene.add(this.sensor);
    this.particles = new ParticleSystem(scene);
  }

  setCharacter(id: Character, outfit: Outfit): void {
    this.character = id;
    const player = this.players.get(id)!;
    player.dress(outfit);
    this.turtle.clear().add(player.body);
    this.preview.setPlayer(player.body);
    this.clearTrails();
  }

  private clearTrails(): void {
    this.smoke.clearTrail();
    for (const drop of this.slime) drop.visible = false;
    for (const { pair } of this.tracks) pair.visible = false;
  }

  /** Keep try-ons separate from the animated player on the board. */
  portraits(renderer: THREE.WebGLRenderer) {
    const models = new Map<Character, ReturnType<typeof makePlayer>>();
    const studio = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.6, 0.6, 0.6, -0.6, 0.1, 10);
    const light = new THREE.DirectionalLight(0xfff6eb, 2.1);
    light.position.set(-2, 5, 4);
    studio.add(light, new THREE.HemisphereLight(0xffffff, 0xffe3da, 1.8));
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 160;
    const ctx = canvas.getContext('2d')!;
    function capture(body: THREE.Group, height: number, angle: number, zoom: number) {
      const viewport = renderer.getViewport(new THREE.Vector4());
      const size = canvas.width / renderer.getPixelRatio();
      renderer.setViewport(0, 0, size, size);
      camera.position.set(0, height + 3 * Math.tan(THREE.MathUtils.degToRad(angle)), 3);
      camera.lookAt(0, height, 0);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      studio.add(body);
      renderer.render(studio, camera);
      ctx.clearRect(0, 0, 160, 160);
      ctx.drawImage(renderer.domElement, 0, renderer.domElement.height - 160, 160, 160, 0, 0, 160, 160);
      studio.remove(body);
      renderer.setViewport(viewport);
      return canvas.toDataURL();
    }
    function portrait(id: Character, outfit: Outfit) {
      if (!models.has(id)) models.set(id, makePlayer(id));
      const model = models.get(id)!;
      model.dress(outfit);
      const [height, angle, zoom] = portraitFraming[id];
      // The smiley's hat extends straight up in its face-on portrait.
      const extra = outfit.hat < 0 || id === 'turtle' ? 0 : id === 'smiley' ? 0.17 : 0.13;
      return capture(model.body, height + extra, angle, zoom / (1 + extra * 1.6));
    }
    this.treasure.coin.position.y = 0.9;
    this.treasure.coin.rotation.x = -0.52;
    const goal = capture(this.treasure.group, 0.51, 24, 1);
    return { portrait, goal };
  }

  /** (Re)build all dynamic objects from a state — used on load, reset, undo, rewind. */
  syncFromState(state: GameState): void {
    this.clearTrails();
    this.compass.visible = true;
    setCompassPop(this.compass, canPop(state));
    this.dynamic.clear();
    this.objects.clear();
    this.balloons.clear();
    this.collecting = false;

    for (let r = 0; r < state.grid.length; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        const cell = state.grid[r][c];
        let mesh: THREE.Group | null = null;
        switch (cell.kind) {
          case 'stone': mesh = makeStoneWall(); break;
          case 'balloon':
            mesh = makeBalloon();
            this.balloons.add(mesh);
            break;
          case 'crate': mesh = makeCrate(); break;
          case 'spikes': mesh = makeSpikes(); break;
          case 'confetti': mesh = makeConfetti(); break;
          case 'jewel':
            mesh = this.treasure.group;
            mesh.visible = true;
            this.treasure.pot.scale.setScalar(1);
            this.treasure.coin.scale.setScalar(1);
            break;
          default: break;
        }
        if (mesh) {
          const p = cellToWorld(r, c);
          mesh.position.set(p.x, 0, p.z);
          this.dynamic.add(mesh);
          this.objects.set(`${r},${c}`, mesh);
        }
      }
    }

    const tp = cellToWorld(state.turtle.row, state.turtle.col);
    this.turtle.position.set(tp.x, 0, tp.z);
    this.turtle.rotation.y = dirToYaw(state.turtle.dir);
    this.turtle.scale.setScalar(1);
    this.turtle.visible = true;
  }

  /** Coder-mode help: draw where the program would take the turtle; null hides it. */
  showPreview(preview: ProgramPreview | null, showGhost = true): void {
    this.preview.show(preview, showGhost);
  }

  showFrog(active: boolean): void {
    this.frogMarker.visible = active;
  }

  async showLoopCheck(at: Pos, blocked: boolean): Promise<void> {
    const ring = this.sensor;
    ring.position.copy(cellToWorld(at.row, at.col)).setY(blocked ? 0.48 : 0.06);
    ring.material.color.setHex(blocked ? 0xffca34 : 0x00ffac);
    ring.visible = true;
    await tween((blocked ? 480 : 180) / this.playbackSpeed, ease.outQuad, t => {
      ring.scale.setScalar(0.65 + t * 0.45);
      ring.material.opacity = 1 - t * t;
    });
    ring.visible = false;
  }

  /** Sequentially animate a list of StepResults (the state is already updated). */
  async animateSteps(steps: StepResult[], sfx: Sfx, state: GameState): Promise<void> {
    for (const step of steps) await this.animateStep(step, sfx);
    setCompassPop(this.compass, canPop(state));
  }

  private async animateStep(step: StepResult, sfx: Sfx): Promise<void> {
    switch (step.type) {
      case 'move': {
        sfx.hop();
        sfx.chirp(this.character);
        const a = cellToWorld(step.from.row, step.from.col);
        const b = cellToWorld(step.to.row, step.to.col);
        const vault = a.distanceTo(b) > 1;
        await this.hopTo(a, b, vault ? 950 : 600, vault ? 1.65 : undefined);
        this.landDust(b);
        break;
      }
      case 'push': {
        sfx.push();
        sfx.chirp(this.character);
        const crate = this.objects.get(key(step.crateFrom));
        const cA = cellToWorld(step.crateFrom.row, step.crateFrom.col);
        const cB = cellToWorld(step.crateTo.row, step.crateTo.col);
        const a = cellToWorld(step.from.row, step.from.col);
        const b = cellToWorld(step.to.row, step.to.col);
        if (crate) {
          // A crate replaces any confetti at its destination.
          const confetti = this.objects.get(key(step.crateTo));
          if (confetti) this.dynamic.remove(confetti);
          this.objects.delete(key(step.crateFrom));
          this.objects.set(key(step.crateTo), crate);
          await Promise.all([
            tween(650 / this.playbackSpeed, ease.inOutQuad, (t) => {
              crate.position.lerpVectors(cA, cB, t);
              crate.position.y = Math.sin(t * Math.PI) * 0.06;
            }),
            this.hopTo(a, b, 650),
          ]);
          crate.position.copy(cB);
        } else {
          await this.hopTo(a, b, 650);
        }
        this.landDust(b);
        break;
      }
      case 'turn': {
        sfx.turn();
        sfx.chirp(this.character);
        const fromYaw = this.turtle.rotation.y;
        const toYaw = dirToYaw(step.dir);
        await tween(525 / this.playbackSpeed, ease.outBack, (t) => {
          this.turtle.rotation.y = lerpAngle(fromYaw, toYaw, t);
          this.turtle.position.y = Math.sin(t * Math.PI) * 0.15;
        });
        this.turtle.rotation.y = toYaw;
        this.turtle.position.y = 0;
        break;
      }
      case 'pop': {
        const id = key(step.at);
        const balloon = this.objects.get(id);
        if (!balloon) break;
        this.balloons.delete(balloon);
        const tilt = balloon.rotation.z;
        await tween(280 / this.playbackSpeed, ease.linear, t => {
          const swell = 1 + 0.25 * t * t;
          const wobble = Math.sin(t * Math.PI * 3) * 0.1;
          balloon.scale.set(swell + wobble, swell - wobble, swell + wobble);
          balloon.rotation.z = tilt + wobble;
        });
        if (this.objects.get(id) !== balloon) break;
        this.dynamic.remove(balloon);
        sfx.pop();
        this.particles.burst({
          at: balloon.position.clone().setY(0.8), count: 38,
          colors: [0xff214f, 0xffd23f, 0x32bdff, 0xffffff, 0xb47aff],
          speed: [1.2, 3.4], up: 1.6, gravity: 10, life: [0.32, 0.65],
        });
        const bits = makeConfetti();
        bits.position.copy(balloon.position);
        this.objects.set(id, bits);
        this.dynamic.add(bits);
        await tween(420 / this.playbackSpeed, ease.outQuad, t => {
          bits.position.y = 0.8 * (1 - t * t);
          bits.rotation.y = (t - 1) * Math.PI;
          bits.scale.setScalar(1 + Math.sin(t * Math.PI));
        });
        break;
      }
      case 'blocked': {
        sfx.boing();
        const baseYaw = this.turtle.rotation.y;
        await tween(540 / this.playbackSpeed, ease.linear, (t) => {
          const w = Math.sin(t * Math.PI * 6) * (1 - t) * 0.18;
          this.turtle.rotation.y = baseYaw + w;
          this.turtle.position.y = Math.sin(t * Math.PI) * 0.1;
        });
        this.turtle.rotation.y = baseYaw;
        this.turtle.position.y = 0;
        break;
      }
      case 'crash': {
        this.compass.visible = false;
        sfx.crash();
        this.particles.burst({
          at: this.turtle.position.clone().setY(0.6),
          count: 32, colors: [0xff3521, 0xffbf00, 0xffffff],
          speed: [1, 3], up: 3, gravity: 8,
        });
        const yaw = this.turtle.rotation.y;
        await tween(850 / this.playbackSpeed, ease.linear, t => {
          this.turtle.rotation.y = yaw + ease.outQuad(t) * Math.PI * 4;
          this.turtle.position.y = Math.sin(t * Math.PI) * 1.45 + t * 0.5;
          const squash = Math.max(0, (t - 0.8) * 5);
          this.turtle.scale.set(1 + squash * 0.3, 1 - squash * 0.8, 1 + squash * 0.3);
        });
        break;
      }
      case 'win': {
        sfx.fanfare();
        this.compass.visible = false;
        this.collecting = true;
        const { group, pot, coin } = this.treasure;
        const yaw = this.turtle.rotation.y;
        await tween(700 / this.playbackSpeed, ease.linear, (t) => {
          this.victory = t;
          pot.scale.setScalar(Math.max(0.001, 1 - 5 * t));
          coin.position.y = 0.9 + ease.outQuad(t) * 1.1;
          coin.rotation.y = t * Math.PI * 4;
          // Face the audience for the celebration, regardless of the final move.
          this.turtle.rotation.y = lerpAngle(yaw, 0, Math.min(1, t * 5));
        });
        this.victory = 0;
        await tween(450 / this.playbackSpeed, ease.inQuad, (t) => {
          coin.position.y = 2 - 1.5 * t;
          coin.scale.setScalar(Math.max(0.001, 1 - t));
        });
        group.visible = false;
        this.particles.confetti(this.turtle.position.clone().setY(1));
        break;
      }
    }
  }

  private async hopTo(a: THREE.Vector3, b: THREE.Vector3, ms: number, height = characters[this.character].lift): Promise<void> {
    // Anchor the tracks at the trailing axle. Vaulting leaves no marks in midair.
    const track = this.character === 'racer' && height === 0 ? this.tracks.shift() : undefined;
    if (track) {
      this.tracks.push(track);
      track.pair.position.copy(a).lerp(b, -0.28);
      track.pair.lookAt(b);
      track.pair.scale.z = 0;
      track.pair.visible = true;
      track.material.opacity = 0.55;
    }
    if (this.character === 'monster') {
      const drop = this.slime.shift()!;
      this.slime.push(drop);
      drop.position.copy(a);
      drop.rotation.y = this.turtle.rotation.y;
      drop.scale.setScalar(1);
      drop.visible = true;
    }
    await tween(ms / this.playbackSpeed, ease.inOutQuad, (t) => {
      this.progress = t;
      if (track) track.pair.scale.z = t;
      this.turtle.position.lerpVectors(a, b, t);
      this.turtle.position.y = Math.sin(t * Math.PI) * height;
    });
    this.progress = 0;
    this.turtle.position.copy(b);
  }

  private landDust(at: THREE.Vector3): void {
    this.particles.burst({
      at: at.clone().setY(0.08),
      count: 8,
      colors: [0xd9f2c8, 0xffffff],
      speed: [0.5, 1.4],
      up: 1,
      gravity: 3,
      life: [0.25, 0.5],
    });
  }

  /** Little jump + spin used when undoing (turtle snaps back instantly after). */
  async bugWiggle(): Promise<void> {
    const y0 = this.turtle.rotation.y;
    await tween(300, ease.outQuad, (t) => {
      this.turtle.position.y = Math.sin(t * Math.PI) * 0.3;
      this.turtle.rotation.y = y0 - t * Math.PI;
    });
    this.turtle.position.y = 0;
  }

  /** Per-frame idle animation. */
  update(dt: number, now: number): void {
    const t = now / 1000;
    if (this.frogMarker.visible) this.frogMarker.position.copy(this.turtle.position);
    this.compass.position.copy(this.turtle.position).setY(0);
    this.compass.rotation.y = this.turtle.rotation.y;
    const model = this.players.get(this.character)!;
    model.animate(t, this.progress, this.victory);
    this.smoke.update(dt, t, this.progress || this.victory ? model.nozzle : undefined);
    for (const { pair, material } of this.tracks) {
      if (!pair.visible) continue;
      material.opacity -= dt * 0.2;
      pair.visible = material.opacity > 0;
    }
    for (const drop of this.slime) {
      if (!drop.visible) continue;
      drop.scale.setScalar(drop.scale.x - dt / 3);
      if (drop.scale.x <= 0) drop.visible = false;
    }
    if (this.treasure.group.parent && !this.collecting) {
      const { group, coin } = this.treasure;
      coin.rotation.y += dt * 1.4;
      coin.position.y = 0.9 + Math.sin(t * 2.4) * 0.065;
      if (Math.random() < dt * 1.2) {
        this.particles.burst({
          at: group.position.clone().setY(0.7),
          count: 2,
          colors: [0xffcf27, 0xfff7ac],
          speed: [0.1, 0.5],
          up: 0.8,
          gravity: 1.5,
          life: [0.4, 0.8],
        });
      }
    }
    for (const balloon of this.balloons) {
      // Let the breeze travel across the board, pivoting each balloon at its ribbon.
      const { x, z } = balloon.position;
      const phase = x * 0.55 + z * 0.35;
      balloon.rotation.z = 0.075 * Math.sin(t * 1.2 - phase) + 0.025 * Math.sin(t * 2.1 - phase * 3);
    }
    for (const c of this.clouds) {
      c.position.y += Math.sin(t * 0.6 + c.userData.floatPhase) * dt * 0.15;
    }
    this.particles.update(dt);
  }

  sparkleAt(pos: Pos): void {
    this.particles.burst({
      at: cellToWorld(pos.row, pos.col).setY(0.4),
      count: 10,
      colors: [0xfff2b0, 0xffffff],
      speed: [0.5, 1.5],
      up: 1.5,
      gravity: 4,
    });
  }
}

export { wait };
