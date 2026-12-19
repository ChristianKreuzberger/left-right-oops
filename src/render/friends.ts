import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ball, type Model } from './model';

const ink = 0x16203d, cream = 0xfff4df, gold = 0xffb822, pink = 0xff8199;

function pivot(parent: THREE.Group, x: number, y: number, z: number) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

function part(parent: THREE.Group, color: number, geometry: THREE.BufferGeometry,
              x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.38 }));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function makeBunny(): Model {
  const body = new THREE.Group();
  const coat = 0xffe5cd, mint = 0x0ebda0;
  ball(body, coat, 0, 0.29, -0.1, 0.31, 0.28, 0.36);
  ball(body, cream, 0, 0.35, -0.46, 0.135);
  ball(body, mint, 0, 0.42, 0.1, 0.32, 0.11, 0.22).rotation.x = 0.35;
  ball(body, mint, -0.29, 0.42, -0.1, 0.08, 0.06, 0.21).rotation.y = 0.4;
  ball(body, gold, -0.29, 0.44, 0.08, 0.073);

  const head = pivot(body, 0, 0.54, 0.28);
  ball(head, cream, 0, 0, 0, 0.325, 0.275, 0.29);
  const face = pivot(head, 0, 0, 0);
  face.rotation.x = -0.68;
  const sides = [-1, 1].map(s => {
    const foot = ball(body, coat, s * 0.235, 0.13, -0.18, 0.14, 0.13, 0.21);
    const paw = ball(body, cream, s * 0.16, 0.115, 0.24, 0.1, 0.11, 0.165);
    const ear = pivot(head, s * 0.13, 0.15, -0.09);
    const tilt = -0.92 + s * 0.19;
    ear.rotation.set(tilt, 0, -s * (s < 0 ? 0.62 : 0.3));
    ball(ear, cream, 0, 0.19, 0, 0.104, 0.285, 0.078);
    ball(ear, pink, 0, 0.21, 0.047, 0.066, 0.213, 0.04);
    const eye = pivot(face, s * 0.135, 0.025, 0.26);
    ball(eye, ink, 0, 0, 0, 0.041, 0.054, 0.032);
    ball(eye, 0xffffff, -0.01, 0.019, 0.026, 0.013);
    ball(face, pink, s * 0.184, -0.045, 0.228, 0.055, 0.034, 0.028).rotation.y = s * 0.57;
    ball(face, 0xffffff, s * 0.044, -0.066, 0.272, 0.061, 0.05, 0.041);
    return { s, foot, paw, ear, tilt, eye };
  });
  ball(face, 0xee6178, 0, -0.034, 0.314, 0.035, 0.026, 0.021);

  return { body, animate(time, progress, victory) {
    const skip = Math.sin(2 * Math.PI * victory);
    const hop = Math.sin(Math.PI * progress) + Math.abs(skip);
    body.position.set(0.45 * skip, Math.abs(skip) * 0.86, 0);
    body.rotation.z = -0.42 * skip;
    head.position.y = 0.54 + 0.012 * Math.sin(time * 3) + 0.04 * hop;
    head.rotation.x = -0.16 * Math.sin(2 * Math.PI * progress);
    for (const { s, foot, paw, ear, tilt, eye } of sides) {
      ear.rotation.x = tilt + 0.055 * Math.sin(time * 4 + s) - 0.46 * hop + s * skip * 0.62;
      eye.scale.y = 1 - 0.93 * Math.pow(Math.max(0, Math.cos(time * 1.8 + 2)), 150);
      foot.position.z = -0.18 - 0.135 * hop;
      paw.position.z = 0.24 + 0.12 * hop;
      paw.position.y = 0.115 + 0.09 * hop;
    }
  } };
}

export function makeRobot(): Model {
  const body = new THREE.Group();
  const teal = 0x16bcb8, blue = 0x286699, glow = 0x83fff0;
  const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r);
  const torso = pivot(body, 0, 0.31, 0);
  part(torso, blue, box(0.45, 0.32, 0.36, 0.075), 0, 0, 0);
  part(torso, gold, box(0.26, 0.095, 0.06, 0.025), 0, -0.025, 0.18);
  const head = pivot(torso, 0, 0.285, 0.065);
  head.rotation.x = -0.65;
  part(head, teal, box(0.64, 0.45, 0.43, 0.105), 0, 0, 0);
  part(head, ink, box(0.55, 0.34, 0.12, 0.06), 0, 0, 0.18);
  const smile = part(head, glow, new THREE.TorusGeometry(0.055, 0.012, 6, 12, 2), 0, -0.023, 0.24);
  smile.rotation.z = -Math.PI / 2 - 1;

  const key = pivot(torso, 0, 0.07, -0.42);
  part(key, gold, new THREE.CylinderGeometry(0.047, 0.047, 0.28, 12), 0, 0, 0.12).rotation.x = Math.PI / 2;
  const sides = [-1, 1].map(s => {
    part(key, gold, new THREE.TorusGeometry(0.084, 0.031, 8, 18), s * 0.09, 0, 0);
    ball(head, gold, s * 0.32, 0, 0, 0.05, 0.105, 0.105);
    const eye = ball(head, glow, s * 0.135, 0.03, 0.24, 0.043, 0.071, 0.018);
    const arm = pivot(torso, s * 0.3, 0.05, 0);
    ball(arm, ink, 0, -0.06, 0, 0.073, 0.124, 0.073);
    ball(arm, teal, 0, -0.15, 0, 0.105);
    const boot = part(body, teal, box(0.21, 0.19, 0.34, 0.06), s * 0.135, 0.1, 0.045);
    return { s, arm, boot, eye };
  });
  return { body, animate(time, progress, victory) {
    const dance = Math.sin(4 * Math.PI * victory);
    const stride = Math.sin(2 * Math.PI * progress) + dance;
    body.position.x = dance * 0.22;
    head.rotation.z = -dance * 0.38;
    torso.position.y = 0.31 + 0.009 * Math.sin(time * 3) + 0.035 * stride ** 2;
    torso.rotation.z = 0.085 * stride;
    key.rotation.z = 0.46 + 0.18 * Math.sin(time * 2) + Math.PI * progress;
    for (const { s, arm, boot, eye } of sides) {
      arm.rotation.x = s * stride * 0.94;
      arm.rotation.z = s * Math.max(0, s * dance) * 2.65;
      boot.position.y = 0.1 + 0.09 * Math.max(0, s * stride);
      boot.position.z = 0.045 + s * stride * 0.12;
      eye.scale.y = 0.071 * (1 - 0.9 * Math.pow(Math.max(0, Math.sin(time * 2)), 120));
    }
  } };
}

export function makeRocket(): Model {
  const body = new THREE.Group();
  const red = 0xf43446, navy = 0x274384;
  const hull = pivot(body, 0, 0.32, 0);
  ball(hull, cream, 0, 0, 0.04, 0.27, 0.26, 0.485);
  ball(hull, red, 0, 0, 0.335, 0.226, 0.218, 0.292);
  part(hull, gold, new THREE.TorusGeometry(0.226, 0.021, 8, 28), 0, 0, 0.286);
  const window = pivot(hull, 0, 0.235, 0.06);
  window.rotation.x = -1.28;
  part(window, gold, new THREE.TorusGeometry(0.156, 0.024, 8, 28), 0, 0, 0);
  ball(window, navy, 0, 0, 0, 0.151, 0.151, 0.087);
  for (const s of [-1, 1]) {
    ball(window, 0xb6ffff, s * 0.058, 0, 0.079, 0.023, 0.046, 0.015);
    ball(hull, red, s * 0.286, -0.066, -0.17, 0.11, 0.067, 0.31).rotation.y = -s * 0.64;
    ball(hull, gold, s * 0.42, -0.066, -0.36, 0.058, 0.058, 0.095);
  }
  ball(hull, red, 0, 0.185, -0.285, 0.045, 0.145, 0.22).rotation.x = -0.73;
  part(hull, navy, new THREE.CylinderGeometry(0.135, 0.18, 0.16, 20), 0, 0, -0.386).rotation.x = Math.PI / 2;
  const jet = pivot(hull, 0, 0, -0.46);
  ball(jet, 0xff7216, 0, 0, -0.075, 0.121, 0.121, 0.15);
  ball(jet, 0xffe63a, 0, 0.046, -0.125, 0.074, 0.083, 0.16);
  return { body, nozzle: jet, animate(time, progress, victory) {
    const loop = victory * Math.PI * 2;
    const thrust = Math.sin(Math.PI * progress) + Math.sin(Math.PI * victory);
    hull.position.y = 0.32 + 0.026 * Math.sin(time * 3.5) + 0.78 * (1 - Math.cos(loop));
    hull.position.z = 0.55 * Math.sin(loop);
    hull.rotation.x = -0.09 + 0.13 * thrust - loop;
    hull.rotation.z = 0.055 * Math.sin(time * 2) + 0.25 * Math.sin(2 * Math.PI * progress);
    jet.scale.z = 0.48 + 0.09 * Math.sin(time * 28) + 0.68 * thrust;
  } };
}
