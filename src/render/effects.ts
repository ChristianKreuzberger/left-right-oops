import * as THREE from 'three';

const MAX_PARTICLES = 2000;

interface Particle {
  alive: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
}

/** One reusable Points-based burst particle system. */
export class ParticleSystem {
  private geo: THREE.BufferGeometry;
  private posAttr: THREE.BufferAttribute;
  private colAttr: THREE.BufferAttribute;
  private particles: Particle[] = [];
  points: THREE.Points;

  constructor(scene: THREE.Scene) {
    this.geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3);
    this.colAttr = new THREE.BufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3);
    this.geo.setAttribute('position', this.posAttr);
    this.geo.setAttribute('color', this.colAttr);
    this.geo.setDrawRange(0, 0);

    const sprite = makeDotTexture();
    const mat = new THREE.PointsMaterial({
      size: 0.16,
      map: sprite,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(this.geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  burst(opts: {
    at: THREE.Vector3;
    count: number;
    colors: number[];
    speed?: [number, number];
    up?: number;
    gravity?: number;
    life?: [number, number];
    size?: number;
    spread?: number;
  }): void {
    const { at, count, colors } = opts;
    const speed = opts.speed ?? [1.5, 4];
    const gravity = opts.gravity ?? 6;
    const life = opts.life ?? [0.5, 1.1];
    const spread = opts.spread ?? 0.2;
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * spread;
      const sp = speed[0] + Math.random() * (speed[1] - speed[0]);
      tmp.setHex(colors[(Math.random() * colors.length) | 0]);
      const p: Particle = {
        alive: true,
        pos: new THREE.Vector3(at.x + Math.cos(a) * r, at.y, at.z + Math.sin(a) * r),
        vel: new THREE.Vector3(
          Math.cos(a) * sp * (0.4 + Math.random() * 0.6),
          (opts.up ?? 3) * (0.5 + Math.random() * 0.8),
          Math.sin(a) * sp * (0.4 + Math.random() * 0.6),
        ),
        life: 0,
        maxLife: life[0] + Math.random() * (life[1] - life[0]),
        size: opts.size ?? 1,
        gravity,
      };
      const idx = this.particles.length;
      this.colAttr.setXYZ(idx, tmp.r, tmp.g, tmp.b);
      this.particles.push(p);
    }
  }

  confetti(at: THREE.Vector3): void {
    for (let i = 0; i < 3; i++) {
      const o = at.clone();
      o.y += i * 0.4;
      this.burst({
        at: o,
        count: 60,
        colors: [0xff5a5a, 0xffd23f, 0x4aa8ff, 0x58cc5a, 0xb47aff, 0xffffff],
        speed: [2, 5.5],
        up: 5,
        gravity: 4.5,
        life: [1.2, 2.4],
      });
    }
  }

  update(dt: number): void {
    let n = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.alive) continue;
      p.life += dt;
      if (p.life >= p.maxLife || p.pos.y < -0.5) {
        p.alive = false;
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      this.posAttr.setXYZ(n, p.pos.x, p.pos.y, p.pos.z);
      // copy color forward so draw range stays contiguous
      this.colAttr.setXYZ(n, this.colAttr.getX(i), this.colAttr.getY(i), this.colAttr.getZ(i));
      n++;
    }
    this.particles = this.particles.filter((p) => p.alive);
    this.geo.setDrawRange(0, n);
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }
}

export class SmokeTrail extends THREE.Group {
  private puffs: THREE.Sprite[];
  private next = 0;
  private last = -Infinity;

  constructor() {
    super();
    const map = makeDotTexture();
    this.puffs = Array.from({ length: 14 }, () => {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({
        map, color: 0xe3edff, depthWrite: false, toneMapped: false, transparent: true,
      }));
      puff.visible = false;
      this.add(puff);
      return puff;
    });
  }

  clearTrail(): void {
    for (const puff of this.puffs) puff.visible = false;
  }

  update(dt: number, time: number, nozzle?: THREE.Object3D): void {
    if (nozzle && time - this.last >= 0.045) {
      this.last = time;
      const puff = this.puffs[this.next];
      this.next = (this.next + 1) % this.puffs.length;
      nozzle.localToWorld(puff.position.set(0, 0, -0.23));
      puff.material.opacity = 0.72;
      puff.visible = true;
    }
    for (const puff of this.puffs) {
      if (!puff.visible) continue;
      puff.position.y += dt * 0.38;
      puff.material.opacity -= dt * 1.25;
      puff.scale.setScalar(0.47 - puff.material.opacity * 0.42);
      puff.visible = puff.material.opacity > 0;
    }
  }
}

function makeDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.7, 'rgba(255,255,255,.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  return t;
}

/** A laser beam mesh — an emissive red rod stretched between two points. */
export function makeLaserBeam(from: THREE.Vector3, to: THREE.Vector3): THREE.Mesh {
  const len = from.distanceTo(to);
  const geo = new THREE.CylinderGeometry(0.06, 0.06, len, 8);
  const mat = new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.95 });
  const beam = new THREE.Mesh(geo, mat);
  const mid = from.clone().add(to).multiplyScalar(0.5);
  beam.position.copy(mid);
  beam.lookAt(to);
  beam.rotateX(Math.PI / 2); // cylinder Y-axis → along the beam
  return beam;
}
