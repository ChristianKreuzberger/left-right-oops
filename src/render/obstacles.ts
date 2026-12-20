import * as THREE from 'three';

const spikePlate = new THREE.BoxGeometry(0.9, 0.13, 0.9);
const warningRed = new THREE.MeshStandardMaterial({ color: 0xe31b38 });
const spike = new THREE.ConeGeometry(0.19, 0.53, 6);
const steel = new THREE.MeshStandardMaterial({ color: 0xfff4de, flatShading: true });

export function makeSpikes(): THREE.Group {
  const group = new THREE.Group();
  const plate = new THREE.Mesh(spikePlate, warningRed);
  plate.position.y = 0.065;
  group.add(plate);
  for (const x of [-0.21, 0.21]) {
    for (const z of [-0.21, 0.21]) {
      const tooth = new THREE.Mesh(spike, steel);
      tooth.position.set(x, 0.395, z);
      tooth.castShadow = true;
      group.add(tooth);
    }
  }
  return group;
}

const rock = new THREE.DodecahedronGeometry(1).rotateX(0.3).rotateZ(0.2);
// Flatten the underside so each boulder sits firmly on the tile.
const vertices = rock.getAttribute('position');
for (let i = 0; i < vertices.count; i++) {
  vertices.setY(i, Math.max(0, vertices.getY(i) + 0.55));
}
rock.computeVertexNormals();
const granite = new THREE.MeshStandardMaterial({ color: 0x9296a3, flatShading: true, roughness: 1 });

export function makeStoneWall(): THREE.Group {
  const g = new THREE.Group();
  const boulder = new THREE.Mesh(rock, granite);
  boulder.scale.set(0.49, 0.43, 0.45);
  const stone = new THREE.Mesh(rock, granite);
  stone.scale.set(0.2, 0.17, 0.17);
  stone.position.set(0.23, 0, 0.24);
  stone.rotation.y = 1.2;
  boulder.castShadow = stone.castShadow = true;
  boulder.receiveShadow = stone.receiveShadow = true;
  g.add(boulder, stone);
  g.rotation.y = Math.random() * Math.PI * 2;
  return g;
}

const latex = new THREE.MeshPhongMaterial({ color: 0xff214f, shininess: 48, specular: 0xffbabb });
const globe = new THREE.SphereGeometry(0.39, 24, 18);
const knot = new THREE.ConeGeometry(0.075, 0.12, 8);
const ribbon = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.03, 0.33), new THREE.Vector3(-0.06, 0.08, 0.22),
  new THREE.Vector3(0.04, 0.13, 0.12), new THREE.Vector3(0, 0.22, 0.06),
]), 12, 0.016, 5);
const string = new THREE.MeshBasicMaterial({ color: 0x842343 });

export function makeBalloon(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(globe, latex);
  body.scale.y = 1.14;
  body.position.y = 0.66;
  body.castShadow = true;
  const tie = new THREE.Mesh(knot, latex);
  tie.position.set(0, 0.21, 0.06);
  g.add(body, tie, new THREE.Mesh(ribbon, string));
  return g;
}

/** Wooden crate with a painted plank texture (CanvasTexture). */
let crateTexture: THREE.CanvasTexture | null = null;
function getCrateTexture(): THREE.CanvasTexture {
  if (crateTexture) return crateTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c98f4e';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#8a5a28';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);
  // diagonal planks
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(8, 8); ctx.lineTo(120, 120);
  ctx.moveTo(120, 8); ctx.lineTo(8, 120);
  ctx.stroke();
  // inner square
  ctx.lineWidth = 6;
  ctx.strokeRect(30, 30, 68, 68);
  crateTexture = new THREE.CanvasTexture(c);
  crateTexture.colorSpace = THREE.SRGBColorSpace;
  return crateTexture;
}

export function makeCrate(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: getCrateTexture(), roughness: 0.8 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.8, 0.86), mat);
  box.position.y = 0.4;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);
  return g;
}

export function makePotOfGold() {
  const group = new THREE.Group();
  const pot = new THREE.Group();
  const coin = new THREE.Group();
  group.add(pot, coin);
  const iron = new THREE.MeshStandardMaterial({ color: 0x31294b, roughness: 0.37 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xf99212, emissive: 0x732400 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffcf27, emissive: 0xf48600, emissiveIntensity: 0.75 });
  const shine = new THREE.MeshStandardMaterial({ color: 0xffed74, emissive: 0xffc300, emissiveIntensity: 0.65 });
  const profile = [[0, 0.02], [0.23, 0.02], [0.34, 0.11], [0.39, 0.24], [0.37, 0.36],
    [0.31, 0.45], [0.31, 0.5]].map(([r, y]) => new THREE.Vector2(r, y));
  pot.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 28), iron));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.048, 10, 32), brass);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.49;
  pot.add(lip);
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.091, 0.028, 8, 16), brass);
    handle.position.set(side * 0.39, 0.34, 0);
    handle.rotation.x = -0.5;
    pot.add(handle);
  }

  const pile = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 12), gold);
  pile.scale.y = 0.42;
  pile.position.y = 0.49;
  pot.add(pile);
  const disc = new THREE.CylinderGeometry(0.094, 0.094, 0.04, 16);
  for (let i = 0; i < 15; i++) {
    const angle = i * 2.4;
    const radius = 0.071 * Math.sqrt(i);
    const piece = new THREE.Mesh(disc, i % 3 ? shine : gold);
    piece.position.set(Math.cos(angle) * radius, 0.63 - radius * radius * 1.25, Math.sin(angle) * radius);
    piece.rotation.set(Math.sin(angle) * 0.4, 0, -Math.cos(angle) * 0.4);
    pot.add(piece);
  }

  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.055, 24), gold);
  medallion.rotation.x = Math.PI / 2;
  coin.add(medallion);
  const star = new THREE.Shape();
  star.moveTo(0, 0.116);
  for (let i = 1; i < 10; i++) {
    const a = i * Math.PI / 5;
    const r = i % 2 ? 0.054 : 0.116;
    star.lineTo(Math.sin(a) * r, Math.cos(a) * r);
  }
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.013, 6, 24), shine);
    const stamp = new THREE.Mesh(new THREE.ShapeGeometry(star), brass);
    rim.position.z = stamp.position.z = side * 0.03;
    if (side < 0) stamp.rotation.y = Math.PI;
    coin.add(rim, stamp);
  }
  group.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = true; });
  return { group, pot, coin };
}

const scrap = new THREE.PlaneGeometry(0.105, 0.058);
const paper = [0xff214f, 0xffb400, 0x2568ee, 0x9829d1].map(color =>
  new THREE.MeshBasicMaterial({ color }));

export function makeConfetti(): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const bit = new THREE.Mesh(scrap, paper[i % paper.length]);
    const angle = i * 2.4;
    const radius = 0.12 * Math.sqrt(i);
    bit.position.set(radius * Math.cos(angle), 0.012, radius * Math.sin(angle));
    bit.rotation.set(-Math.PI / 2, 0, angle * 2);
    g.add(bit);
  }
  return g;
}
