import * as THREE from 'three';
import { makeFlower } from './board';
import { makeBunny, makeRobot, makeRocket } from './friends';
import { ball, type Model } from './model';
import { makeTurtle } from './turtle';

const ink = 0x25182f;
const sides = [-1, 1];

function eye(parent: THREE.Object3D, x: number, y: number, z: number, r: number) {
  ball(parent, ink, x, y, z, r, r * 1.25, r);
  ball(parent, 0xffffff, x - r * 0.24, y + r * 0.55, z + r * 0.78, r * 0.31);
}

function makeMonster(): Model {
  const body = new THREE.Group();
  const peach = 0xffab60;
  ball(body, peach, 0, 0.33, 0, 0.41, 0.37, 0.38);
  for (let i = 0; i < 7; i++) {
    const angle = i * 2 * Math.PI / 7;
    ball(body, peach, Math.sin(angle) * 0.3, 0.12, Math.cos(angle) * 0.3, 0.17, 0.12, 0.17);
  }
  ball(body, ink, 0, 0.35, 0.37, 0.15, 0.086, 0.033);
  ball(body, 0xff6386, 0, 0.315, 0.395, 0.074, 0.035, 0.015);
  for (const s of sides) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0x9758de }));
    horn.position.set(s * 0.25, 0.66, -0.05);
    horn.rotation.z = -s * 0.46;
    body.add(horn);
    ball(body, 0xffffff, s * 0.13, 0.565, 0.26, 0.124);
    eye(body, s * 0.125, 0.59, 0.345, 0.069);
    ball(body, 0xff7345, s * 0.235, 0.428, 0.303, 0.058, 0.033, 0.036);
    ball(body, 0xfff9e8, s * 0.084, 0.393, 0.394, 0.028, 0.045, 0.019);
    ball(body, 0xff8642, s * 0.13, 0.606, -0.21, 0.064, 0.034, 0.06);
  }
  ball(body, 0xfff3c9, -0.06, 0.694, 0, 0.067, 0.016, 0.04);
  return { body, animate(time, p) {
    const stretch = 0.045 * Math.sin(time * 4) + 0.24 * Math.sin(p * Math.PI) - 0.23 * Math.sin(p * Math.PI * 2) ** 2;
    body.scale.set(1 - stretch / 2, 1 + stretch, 1 - stretch / 2);
  } };
}

function makeSmiley(): Model {
  const body = new THREE.Group();
  const face = new THREE.Group();
  body.add(face);
  face.position.y = 0.47;
  face.rotation.x = -0.83;
  ball(face, 0xffd000, 0, 0, 0, 0.414);
  for (const s of sides) {
    eye(face, s * 0.133, 0.093, 0.373, 0.058);
    ball(face, 0xff845c, s * 0.249, -0.05, 0.322, 0.062, 0.036, 0.037);
    ball(body, 0xef3949, s * 0.165, 0.101, 0.12, 0.139, 0.09, 0.21);
    ball(body, 0xfffafa, s * 0.165, 0.051, 0.128, 0.14, 0.04, 0.21);
  }
  const grin = new THREE.Mesh(new THREE.TorusGeometry(0.203, 0.028, 8, 28, 2.52),
    new THREE.MeshStandardMaterial({ color: ink }));
  grin.position.z = 0.362;
  grin.rotation.z = Math.PI * 1.5 - 1.26;
  face.add(grin);
  return { body, animate(time, p) {
    face.rotation.z = Math.sin(time * 2.6) * 0.1 + p * Math.PI * 2;
    face.position.y = 0.47 + Math.sin(time * 3) * 0.022;
  } };
}

function makeDuck(): Model {
  const body = new THREE.Group();
  const head = new THREE.Group();
  body.add(head);
  const gold = 0xffcb35;
  const orange = 0xff7221;
  ball(body, 0xffe071, 0, 0.312, -0.052, 0.335, 0.26, 0.392);
  ball(body, 0xffe071, 0, 0.398, -0.39, 0.134, 0.084, 0.172).rotation.x = 0.5;
  ball(head, gold, 0, 0.633, 0.182, 0.282);
  ball(head, orange, 0, 0.564, 0.476, 0.157, 0.05, 0.145);
  ball(head, 0xff9531, 0, 0.604, 0.476, 0.17, 0.055, 0.157);
  const feet: THREE.Group[] = [];
  const wings: THREE.Mesh[] = [];
  for (const s of sides) {
    eye(head, s * 0.169, 0.694, 0.39, 0.048);
    ball(head, 0xa64519, s * 0.051, 0.654, 0.493, 0.013);
    ball(head, gold, s * 0.041, 0.897, 0.13, 0.05, 0.087, 0.043).rotation.z = -s * 0.5;
    const wing = ball(body, gold, s * 0.295, 0.343, -0.097, 0.094, 0.151, 0.25);
    wings.push(wing);
    const foot = new THREE.Group();
    body.add(foot);
    foot.position.x = s * 0.164;
    for (const toe of [-1, 0, 1]) {
      ball(foot, orange, toe * 0.06, 0.05, 0, 0.061, 0.046, 0.157).rotation.y = toe * 0.22;
    }
    feet.push(foot);
  }
  return { body, animate(time, p) {
    const stride = Math.sin(p * Math.PI * 2);
    body.rotation.z = stride * 0.15;
    head.rotation.y = Math.sin(time * 2) * 0.18;
    head.rotation.x = Math.sin(time * 3) * 0.038 + Math.abs(stride) * 0.09;
    feet.forEach((foot, i) => {
      const side = sides[i];
      foot.position.z = 0.169 + side * stride * 0.172;
      foot.position.y = Math.max(0, side * stride) * 0.091;
      wings[i].rotation.x = 0.22 + side * stride * 0.52;
    });
  } };
}

export const characters = {
  turtle: { make: makeTurtle, lift: 0.27 },
  monster: { make: makeMonster, lift: 0.58 },
  smiley: { make: makeSmiley, lift: 0.36 },
  duck: { make: makeDuck, lift: 0 },
  bunny: { make: makeBunny, lift: 0.55 },
  robot: { make: makeRobot, lift: 0.035 },
  rocket: { make: makeRocket, lift: 0.13 },
};
export type Character = keyof typeof characters;

export function makePlayer(id: Character) {
  const model = characters[id].make();
  model.animate(0, 0);
  model.body.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  // Keep the compass level even when the character waddles or stretches.
  const group = new THREE.Group();
  const forward = makeFlower(0x4aa8ff);
  const left = makeFlower(0xffd23f);
  const right = makeFlower(0xb47aff);
  forward.position.set(0, 0.02, 0.527);
  left.position.set(0.527, 0.02, 0);
  right.position.set(-0.527, 0.02, 0);
  for (const flower of [forward, left, right]) flower.scale.setScalar(0.85);
  group.add(model.body, forward, left, right);
  return { group, model };
}
