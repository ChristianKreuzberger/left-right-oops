import * as THREE from 'three';
import { ball } from './model';

export const colors = ['original', '#ff525c', '#ffae21', '#55ce75', '#36adff', '#985bff', '#ff70ba'];
export const hats = ['cap', 'crown', 'bow', 'topHat', 'partyHat'] as const;
const fabrics = [0xff454e, 0x336cff, 0x15c594, 0xb04bff];
export const lastHat = hats.length * fabrics.length - 1;
export interface Outfit {
  color: string;
  hat: number; // -1 is bare, 0 is the starter cap
}

function makeHat(index: number) {
  const group = new THREE.Group();
  const color = fabrics[Math.floor(index / hats.length)];
  const gold = 0xffbc21;
  function band(tint: number, top: number, bottom: number, height: number, y: number) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 24),
      new THREE.MeshStandardMaterial({ color: tint }));
    mesh.position.y = y;
    group.add(mesh);
  }
  switch (hats[index % hats.length]) {
    case 'cap':
      ball(group, color, 0, 0, 0, 0.2, 0.16, 0.19);
      ball(group, color, 0, 0, 0.14, 0.21, 0.025, 0.15);
      ball(group, gold, 0, 0.16, 0, 0.028);
      ball(group, 0xffffff, 0, 0.076, 0.162, 0.046, 0.046, 0.018);
      break;
    case 'crown':
      band(gold, 0.19, 0.17, 0.1, 0.04);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const x = Math.sin(a) * 0.155, z = Math.cos(a) * 0.155;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 8),
          new THREE.MeshStandardMaterial({ color: gold }));
        tip.position.set(x, 0.16, z);
        group.add(tip);
        ball(group, color, x, 0.23, z, 0.035);
      }
      break;
    case 'bow':
      for (const s of [-1, 1]) {
        ball(group, color, s * 0.13, 0.062, 0, 0.132, 0.116, 0.08).rotation.z = s * 0.45;
      }
      ball(group, gold, 0, 0.054, 0.04, 0.078);
      break;
    case 'topHat':
      band(0x252043, 0.24, 0.24, 0.035, 0);
      band(0x252043, 0.166, 0.148, 0.24, 0.13);
      band(color, 0.16, 0.155, 0.065, 0.07);
      break;
    case 'partyHat':
      band(color, 0, 0.17, 0.32, 0.15);
      band(0xffffff, 0.1, 0.126, 0.048, 0.104);
      ball(group, gold, 0, 0.31, 0, 0.052);
      break;
  }
  group.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = true; });
  return group;
}

const templates = new Map<number, THREE.Group>();

/** Bind the original paint before adding accessories, which can share its color. */
export function wardrobe(body: THREE.Group, paint: number[], head: THREE.Group,
  y: number, z: number, scale: number, hidden: THREE.Object3D[] = []) {
  const parts = new Map<THREE.Color, number>();
  body.traverse(o => {
    if (o instanceof THREE.Mesh && paint.includes(o.material.color.getHex())) {
      parts.set(o.material.color, o.material.color.getHex());
    }
  });
  const mount = new THREE.Group();
  mount.position.set(0, y, z);
  mount.scale.setScalar(scale);
  head.add(mount);
  return ({ color, hat }: Outfit) => {
    for (const [part, original] of parts) part.set(color === 'original' ? original : color);
    for (const part of hidden) part.visible = hat < 0;
    mount.clear();
    if (hat < 0) return;
    if (!templates.has(hat)) templates.set(hat, makeHat(hat));
    mount.add(templates.get(hat)!.clone());
  };
}
