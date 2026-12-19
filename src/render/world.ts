import * as THREE from 'three';
import { GameState, Pos, StepResult } from '../game/types';
import type { ProgramPreview } from '../game/preview';
import { cellToWorld } from './scene';
import { buildBoard } from './board';
import { makeTurtle, dirToYaw } from './turtle';
import { makeCrate, makeIceWall, makeJewel, makePuddle, makeStoneWall } from './obstacles';
import { ParticleSystem, makeLaserBeam } from './effects';
import { PreviewLayer } from './preview';
import { ease, lerpAngle, tween, wait } from './anim';
import type { Sfx } from '../audio/sfx';

const key = (p: Pos) => `${p.row},${p.col}`;

/**
 * Owns all meshes that mirror the GameState: turtle, obstacles, jewel, puddles.
 * The UI layer feeds StepResults into animateSteps().
 */
export class World {
  private root = new THREE.Group();       // static board decor
  private dynamic = new THREE.Group();    // obstacles / jewel / puddles
  private objects = new Map<string, THREE.Group>();
  private turtle: THREE.Group;
  private jewel: THREE.Group | null = null;
  private particles: ParticleSystem;
  private clouds: THREE.Object3D[] = [];
  private preview = new PreviewLayer();
  animating = false;

  constructor(private scene: THREE.Scene) {
    this.root = buildBoard(scene);
    this.root.traverse((o) => {
      if (o.userData.floatPhase !== undefined) this.clouds.push(o);
    });
    scene.add(this.dynamic);
    this.turtle = makeTurtle();
    scene.add(this.turtle);
    scene.add(this.preview.group);
    this.particles = new ParticleSystem(scene);
  }

  /** (Re)build all dynamic objects from a state — used on load, reset, undo, rewind. */
  syncFromState(state: GameState): void {
    this.dynamic.clear();
    this.objects.clear();
    this.jewel = null;

    for (let r = 0; r < state.grid.length; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        const cell = state.grid[r][c];
        let mesh: THREE.Group | null = null;
        switch (cell.kind) {
          case 'stone': mesh = makeStoneWall(); break;
          case 'ice': mesh = makeIceWall(); break;
          case 'crate': mesh = makeCrate(); break;
          case 'puddle': mesh = makePuddle(); break;
          case 'jewel':
            mesh = makeJewel();
            this.jewel = mesh;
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

  /** Sequentially animate a list of StepResults (the state is already updated). */
  async animateSteps(steps: StepResult[], sfx: Sfx): Promise<void> {
    this.animating = true;
    try {
      for (const step of steps) {
        await this.animateStep(step, sfx);
      }
    } finally {
      this.animating = false;
    }
  }

  private async animateStep(step: StepResult, sfx: Sfx): Promise<void> {
    switch (step.type) {
      case 'move': {
        sfx.hop();
        sfx.chirp();
        const a = cellToWorld(step.from.row, step.from.col);
        const b = cellToWorld(step.to.row, step.to.col);
        const vault = a.distanceTo(b) > 1;
        await this.hopTo(a, b, vault ? 760 : 480, vault ? 1.65 : 0.45);
        this.landDust(b);
        break;
      }
      case 'push': {
        sfx.push();
        const crate = this.objects.get(key(step.crateFrom));
        const cA = cellToWorld(step.crateFrom.row, step.crateFrom.col);
        const cB = cellToWorld(step.crateTo.row, step.crateTo.col);
        const a = cellToWorld(step.from.row, step.from.col);
        const b = cellToWorld(step.to.row, step.to.col);
        if (crate) {
          // A crate replaces any puddle at its destination.
          const puddle = this.objects.get(key(step.crateTo));
          if (puddle) this.dynamic.remove(puddle);
          this.objects.delete(key(step.crateFrom));
          this.objects.set(key(step.crateTo), crate);
          await Promise.all([
            tween(520, ease.inOutQuad, (t) => {
              crate.position.lerpVectors(cA, cB, t);
              crate.position.y = Math.sin(t * Math.PI) * 0.06;
            }),
            this.hopTo(a, b, 520),
          ]);
          crate.position.copy(cB);
        } else {
          await this.hopTo(a, b, 520);
        }
        this.landDust(b);
        break;
      }
      case 'turn': {
        sfx.turn();
        sfx.chirp();
        const fromYaw = this.turtle.rotation.y;
        const toYaw = dirToYaw(step.dir);
        await tween(420, ease.outBack, (t) => {
          this.turtle.rotation.y = lerpAngle(fromYaw, toYaw, t);
          this.turtle.position.y = Math.sin(t * Math.PI) * 0.15;
        });
        this.turtle.rotation.y = toYaw;
        this.turtle.position.y = 0;
        break;
      }
      case 'melt': {
        sfx.laser();
        const wall = this.objects.get(key(step.at));
        const head = this.turtle.userData.head as THREE.Group;
        const headWorld = new THREE.Vector3();
        (head?.children[0] ?? this.turtle).getWorldPosition(headWorld);
        const target = cellToWorld(step.at.row, step.at.col);
        target.y = 0.5;

        // beam flash
        const beam = makeLaserBeam(headWorld, target);
        this.scene.add(beam);
        await tween(220, ease.outQuad, (t) => {
          (beam.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - t * 0.5);
          beam.scale.x = beam.scale.z = 1 + t * 0.6;
        });
        sfx.melt();
        // ice wall sinks + droplets fly, puddle appears
        if (wall) {
          this.particles.burst({
            at: target.clone().setY(0.5),
            count: 26,
            colors: [0x9fdcff, 0xffffff, 0x6fc3ff],
            speed: [0.8, 2.6],
            up: 2.6,
            gravity: 7,
          });
          await tween(420, ease.inQuad, (t) => {
            wall.scale.setScalar(1 - t * 0.9);
            wall.position.y = -t * 0.6;
          });
          this.dynamic.remove(wall);
          this.objects.delete(key(step.at));
        }
        const puddle = makePuddle();
        const pp = cellToWorld(step.at.row, step.at.col);
        puddle.position.set(pp.x, 0, pp.z);
        puddle.scale.setScalar(0.01);
        this.dynamic.add(puddle);
        this.objects.set(key(step.at), puddle);
        await tween(300, ease.outBack, (t) => puddle.scale.setScalar(Math.max(0.01, t)));
        this.scene.remove(beam);
        break;
      }
      case 'blocked': {
        sfx.boing();
        const baseYaw = this.turtle.rotation.y;
        await tween(540, ease.linear, (t) => {
          const w = Math.sin(t * Math.PI * 6) * (1 - t) * 0.18;
          this.turtle.rotation.y = baseYaw + w;
          this.turtle.position.y = Math.sin(t * Math.PI) * 0.1;
        });
        this.turtle.rotation.y = baseYaw;
        this.turtle.position.y = 0;
        break;
      }
      case 'win': {
        sfx.fanfare();
        const startY = this.turtle.rotation.y;
        // big happy jump with a full spin
        await tween(700, ease.outQuad, (t) => {
          this.turtle.rotation.y = startY + t * Math.PI * 2;
          this.turtle.position.y = Math.sin(t * Math.PI) * 1.1;
        });
        this.turtle.position.y = 0;
        // jewel flies to turtle & shrinks away
        if (this.jewel) {
          const gem = this.jewel.userData.gem as THREE.Mesh;
          const target = this.turtle.position.clone().setY(1.6);
          const from = gem.getWorldPosition(new THREE.Vector3());
          await tween(450, ease.inQuad, (t) => {
            gem.position.lerpVectors(from, target, t);
            gem.scale.setScalar(Math.max(0.01, 1 - t));
          });
          this.jewel.visible = false;
        }
        this.particles.confetti(this.turtle.position.clone().setY(1));
        break;
      }
    }
  }

  private async hopTo(a: THREE.Vector3, b: THREE.Vector3, ms: number, height = 0.45): Promise<void> {
    // little squash before takeoff happens implicitly; hop arc + land squash
    await tween(ms, ease.inOutQuad, (t) => {
      this.turtle.position.lerpVectors(a, b, t);
      this.turtle.position.y = Math.sin(t * Math.PI) * height;
      const squash = t < 0.1 ? 1 - (0.1 - t) * 2 : t > 0.9 ? 1 - (t - 0.9) * 2 : 1;
      this.turtle.scale.set(1 + (1 - squash) * 0.5, squash, 1 + (1 - squash) * 0.5);
    });
    this.turtle.position.copy(b);
    this.turtle.scale.setScalar(1);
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
    if (!this.animating) {
      this.turtle.position.y = Math.sin(t * 2.2) * 0.03;
    }
    const bulb = this.turtle.userData.bulb as THREE.Mesh | undefined;
    if (bulb) {
      const m = bulb.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 0.6 + Math.sin(t * 4) * 0.35;
    }
    if (this.jewel && this.jewel.visible) {
      const gem = this.jewel.userData.gem as THREE.Mesh;
      gem.rotation.y += dt * 1.4;
      gem.position.y = 0.55 + Math.sin(t * 2.4) * 0.08;
      if (Math.random() < dt * 1.2) {
        this.particles.burst({
          at: this.jewel.position.clone().setY(0.7),
          count: 2,
          colors: [0x9fc8ff, 0xffffff],
          speed: [0.1, 0.5],
          up: 0.8,
          gravity: 1.5,
          life: [0.4, 0.8],
        });
      }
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
