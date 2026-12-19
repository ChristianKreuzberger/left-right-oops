import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ball, type Model } from './model';
import { wardrobe } from './outfit';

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

export function makeRacer(): Model {
  const body = new THREE.Group();
  const chassis = pivot(body, 0, 0.17, 0);
  const red = 0xf01d2f;
  const box = (w: number, h: number, d: number, r = 0.025) => new RoundedBoxGeometry(w, h, d, 2, r);
  part(chassis, red, box(0.55, 0.23, 0.92, 0.1), 0, 0.045, 0);
  part(chassis, ink, box(0.72, 0.055, 0.13), 0, -0.045, 0.46);
  part(chassis, red, box(0.74, 0.08, 0.15), 0, 0.27, -0.418);
  part(chassis, red, box(0.29, 0.16, 0.41, 0.06), 0, 0.099, 0.316);
  part(chassis, cream, box(0.085, 0.166, 0.4), 0, 0.101, 0.326);
  // A smoked visor and bright eyes keep the tiny cockpit readable from above.
  ball(chassis, red, 0, 0.17, -0.068, 0.235, 0.24, 0.228);
  const visor = pivot(chassis, 0, 0.285, 0.095);
  visor.rotation.x = -0.61;
  part(visor, ink, box(0.416, 0.166, 0.138, 0.065), 0, 0, 0);
  const wheels: THREE.Group[] = [];
  const tread = new THREE.BoxGeometry(0.123, 0.012, 0.027);
  for (const s of [-1, 1]) {
    ball(visor, 0xa4ffff, s * 0.085, 0, 0.069, 0.026, 0.052, 0.013);
    part(chassis, ink, box(0.04, 0.185, 0.07), s * 0.155, 0.17, -0.415);
    part(chassis, red, box(0.09, 0.16, 0.17), s * 0.35, 0.26, -0.42);
    ball(chassis, 0xffe993, s * 0.199, 0.099, 0.415, 0.06, 0.041, 0.053);
    for (const z of [-0.28, 0.28]) {
      const wheel = pivot(body, s * 0.321, 0.15, z);
      part(wheel, 0x242438, new THREE.CylinderGeometry(0.149, 0.149, 0.14, 20), 0, 0, 0).rotation.z = Math.PI / 2;
      ball(wheel, gold, s * 0.07, 0, 0, 0.018, 0.091, 0.091);
      ball(wheel, ink, s * 0.087, 0, 0, 0.022, 0.04, 0.04);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        part(wheel, 0x404056, tread,
          0, 0.148 * Math.cos(a), 0.148 * Math.sin(a)).rotation.x = a;
      }
      wheels.push(wheel);
    }
  }
  return { body, dress: wardrobe(body, [red], chassis, 0.4, -0.1, 0.73), animate(time, progress, victory) {
    const lap = victory * 2 * Math.PI;
    const speed = Math.sin(progress * Math.PI);
    body.rotation.y = lap;
    body.position.set(0.37 * (1 - Math.cos(lap)), 0, 0.37 * Math.sin(lap));
    chassis.position.y = 0.17 + 0.009 * Math.sin(time * 13);
    chassis.rotation.x = -0.09 * speed;
    chassis.rotation.z = -0.18 * Math.sin(victory * Math.PI);
    for (const wheel of wheels) wheel.rotation.x = progress * Math.PI * 2 + lap * 2;
  } };
}

export function makeTeddy(): Model {
  const body = new THREE.Group();
  const honey = 0xc77b40, caramel = 0x85412a, vanilla = 0xffd79d, bow = 0xe62b59;
  ball(body, honey, 0, 0.307, -0.045, 0.251, 0.284, 0.212);
  ball(body, vanilla, 0, 0.286, 0.082, 0.172, 0.192, 0.103);
  const head = pivot(body, 0, 0.66, 0.061);
  head.rotation.x = -0.51;
  ball(head, honey, 0, 0, 0, 0.331, 0.295, 0.285);
  ball(head, vanilla, 0, -0.085, 0.253, 0.151, 0.112, 0.076);
  ball(head, 0x432028, 0, -0.056, 0.328, 0.062, 0.041, 0.03);
  ball(head, caramel, 0, -0.103, 0.328, 0.008, 0.036, 0.008);
  const limbs = [-1, 1].map(s => {
    ball(head, honey, s * 0.249, 0.201, 0, 0.141);
    ball(head, caramel, s * 0.258, 0.213, 0.062, 0.087, 0.087, 0.076);
    ball(head, ink, s * 0.137, 0.018, 0.262, 0.043);
    ball(head, cream, s * 0.137 - 0.01, 0.034, 0.3, 0.012);
    ball(head, pink, s * 0.202, -0.058, 0.219, 0.048, 0.025, 0.019);
    ball(head, caramel, s * 0.026, -0.137, 0.32, 0.033, 0.008, 0.01).rotation.z = s * 0.28;
    ball(body, bow, s * 0.075, 0.418, 0.199, 0.087, 0.059, 0.04).rotation.z = s * 0.34;
    const arm = pivot(body, s * 0.21, 0.389, -0.015);
    ball(arm, honey, 0, -0.112, 0, 0.099, 0.174, 0.1);
    ball(arm, vanilla, 0, -0.197, 0.072, 0.06, 0.066, 0.033);
    const foot = pivot(body, s * 0.142, 0.119, 0.083);
    ball(foot, honey, 0, 0, 0, 0.133, 0.12, 0.146);
    ball(foot, caramel, 0, 0.005, 0.122, 0.076, 0.07, 0.033);
    return { s, arm, foot };
  });
  ball(body, gold, 0, 0.419, 0.231, 0.044);
  return { body, dress: wardrobe(body, [honey], head, 0.27, 0, 0.83), animate(time, progress, victory) {
    const stride = Math.sin(progress * Math.PI * 2);
    const cheer = Math.sin(victory * Math.PI);
    const wave = Math.sin(victory * Math.PI * 6);
    head.rotation.z = 0.09 * Math.sin(time * 2) + 0.24 * wave;
    body.rotation.z = 0.12 * stride + 0.14 * wave;
    body.position.y = 0.24 * cheer;
    for (const { s, arm, foot } of limbs) {
      arm.rotation.z = s * (0.6 + 1.59 * cheer) + wave * 0.38;
      arm.rotation.x = s * stride * 0.86;
      foot.position.z = 0.083 + s * stride * 0.102;
      foot.position.y = 0.119 + Math.max(0, s * stride) * 0.064;
    }
  } };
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

  return { body, dress: wardrobe(body, [coat, cream], head, 0.26, 0, 0.73), animate(time, progress, victory) {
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
  return { body, dress: wardrobe(body, [teal], head, 0.225, 0, 0.93), animate(time, progress, victory) {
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
  return { body, nozzle: jet, dress: wardrobe(body, [red], hull, 0.29, -0.22, 0.75), animate(time, progress, victory) {
    const loop = victory * Math.PI * 2;
    const thrust = Math.sin(Math.PI * progress) + Math.sin(Math.PI * victory);
    hull.position.y = 0.32 + 0.026 * Math.sin(time * 3.5) + 0.78 * (1 - Math.cos(loop));
    hull.position.z = 0.55 * Math.sin(loop);
    hull.rotation.x = -0.09 + 0.13 * thrust - loop;
    hull.rotation.z = 0.055 * Math.sin(time * 2) + 0.25 * Math.sin(2 * Math.PI * progress);
    jet.scale.z = 0.48 + 0.09 * Math.sin(time * 28) + 0.68 * thrust;
  } };
}
