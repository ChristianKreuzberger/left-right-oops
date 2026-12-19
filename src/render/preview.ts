import * as THREE from 'three';
import type { ProgramPreview } from '../game/preview';
import { Pos } from '../game/types';
import { setCompassLaser } from './characters';
import { cellToWorld } from './scene';
import { dirToYaw } from './turtle';

type MarkerKind = 'bump' | 'melt' | 'fizzle';

const MARKER_COLOR: Record<MarkerKind, string> = {
  bump: '#ff5a5a',
  melt: '#ffd23f',
  fizzle: '#b8b8c4',
};

const INK = '#3a3450';

function discCanvas(fill: string, rim: string): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.beginPath();
  ctx.arc(32, 32, 27, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = rim;
  ctx.stroke();
  return ctx;
}

function toTexture(ctx: CanvasRenderingContext2D): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(ctx.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** White bubble with the chip number — same look as the program-line chips. */
function numberTexture(n: number): THREE.CanvasTexture {
  const ctx = discCanvas('#ffffff', INK);
  ctx.fillStyle = INK;
  ctx.font = `bold ${n > 99 ? 24 : n > 9 ? 30 : 38}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n), 32, 35);
  return toTexture(ctx);
}

/** Shapes are drawn by hand so the markers don't depend on emoji fonts. */
function markerTexture(kind: MarkerKind): THREE.CanvasTexture {
  const ctx = discCanvas(MARKER_COLOR[kind], '#ffffff');
  ctx.beginPath();
  if (kind === 'bump') {
    ctx.moveTo(21, 21); ctx.lineTo(43, 43);
    ctx.moveTo(43, 21); ctx.lineTo(21, 43);
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  } else {
    // lightning bolt
    ctx.moveTo(37, 11); ctx.lineTo(20, 36); ctx.lineTo(31, 36);
    ctx.lineTo(27, 53); ctx.lineTo(44, 28); ctx.lineTo(33, 28);
    ctx.closePath();
    ctx.fillStyle = kind === 'melt' ? INK : '#ffffff';
    ctx.fill();
  }
  return toTexture(ctx);
}

function makeGhost(player: THREE.Group): THREE.Group {
  const g = player.clone();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material = o.material.clone();
    m.transparent = true;
    m.opacity = 0.5;
    m.depthWrite = false;
    m.depthTest = false;
    o.castShadow = false;
    o.renderOrder = 10;
  });
  return g;
}

/**
 * Coder-mode help overlay: a trail with numbered stops showing where the
 * cards laid so far would take the turtle, markers for bumps and laser
 * shots, and a ghost turtle on the square (and facing) it would end on.
 */
export class PreviewLayer {
  readonly group = new THREE.Group();
  private marks = new THREE.Group(); // rebuilt on every show()
  private ghost = new THREE.Group();
  private ghostBody = new THREE.Group();

  // Geometry and materials are shared and cached: show() runs on every card
  // the player adds or removes, so it must not allocate GPU resources.
  private segGeo = new THREE.PlaneGeometry(1, 0.16);
  private stopGeo = new THREE.CircleGeometry(0.27, 24);
  private trailMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    toneMapped: false,
  });
  private stopMats = new Map<number, THREE.MeshBasicMaterial>();
  private markerMats = new Map<MarkerKind, THREE.SpriteMaterial>();

  private directions: THREE.Group;

  constructor(compass: THREE.Group) {
    this.directions = compass.clone();
    this.directions.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.material = o.material.clone();
      o.material.opacity *= 0.5;
    });
    this.ghost.add(this.ghostBody, this.directions);
    this.ghost.visible = false;
    this.group.add(this.marks, this.ghost);
  }

  setPlayer(player: THREE.Group): void {
    // Rebuild after outfit changes; only the translucent materials are private.
    this.ghostBody.traverse(o => { if (o instanceof THREE.Mesh) o.material.dispose(); });
    this.ghostBody.clear().add(makeGhost(player));
  }

  show(preview: ProgramPreview | null, showGhost = true): void {
    this.marks.clear();
    this.ghost.visible = false;
    if (!preview) return;

    const stops = new Map<string, { at: Pos; chip: number }>();
    let pos: Pos = preview.start;

    for (const { chip, step } of preview.steps) {
      switch (step.type) {
        case 'move':
        case 'push':
          this.addSegment(step.from, step.to);
          // a square crossed twice keeps the later number
          stops.set(`${step.to.row},${step.to.col}`, { at: step.to, chip });
          pos = step.to;
          break;
        case 'melt':
          this.addMarker('melt', cellToWorld(step.at.row, step.at.col));
          break;
        case 'blocked': {
          // A failed pull can be blocked behind the turtle.
          const edge = cellToWorld((pos.row + step.at.row) / 2, (pos.col + step.at.col) / 2);
          this.addMarker(step.reason === 'fizzle' ? 'fizzle' : 'bump', edge);
          break;
        }
        case 'crash':
          showGhost = false;
          this.addMarker('bump', cellToWorld(pos.row, pos.col));
          break;
        case 'win':
          break;
      }
    }
    for (const { at, chip } of stops.values()) this.addStop(at, chip + 1);

    if (showGhost) {
      setCompassLaser(this.directions, preview.canLaser);
      const p = cellToWorld(preview.end.row, preview.end.col);
      this.ghost.position.set(p.x, 0, p.z);
      this.ghost.rotation.y = dirToYaw(preview.end.dir);
      this.ghost.visible = true;
    }
  }

  private addSegment(from: Pos, to: Pos): void {
    const a = cellToWorld(from.row, from.col);
    const b = cellToWorld(to.row, to.col);
    const seg = new THREE.Mesh(this.segGeo, this.trailMat);
    seg.scale.x = a.distanceTo(b);
    seg.position.lerpVectors(a, b, 0.5).setY(0.02);
    // lie flat; the plane is long along X, so spin north–south moves by 90°
    seg.rotation.set(-Math.PI / 2, 0, from.col === to.col ? Math.PI / 2 : 0);
    seg.renderOrder = 1;
    this.marks.add(seg);
  }

  private addStop(at: Pos, n: number): void {
    let mat = this.stopMats.get(n);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        map: numberTexture(n),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      });
      this.stopMats.set(n, mat);
    }
    const stop = new THREE.Mesh(this.stopGeo, mat);
    const p = cellToWorld(at.row, at.col);
    stop.position.set(p.x, 0.03, p.z);
    stop.rotation.x = -Math.PI / 2;
    stop.renderOrder = 2;
    this.marks.add(stop);
  }

  private addMarker(kind: MarkerKind, at: THREE.Vector3): void {
    let mat = this.markerMats.get(kind);
    if (!mat) {
      // always on top, so a marker is never hidden behind the wall it is about
      mat = new THREE.SpriteMaterial({ map: markerTexture(kind), depthTest: false, toneMapped: false });
      this.markerMats.set(kind, mat);
    }
    const s = new THREE.Sprite(mat);
    s.position.set(at.x, 0.55, at.z);
    s.scale.setScalar(0.42);
    s.renderOrder = 12;
    this.marks.add(s);
  }
}
