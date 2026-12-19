import * as THREE from 'three';
import type { Model } from './model';
import { wardrobe } from './outfit';

/**
 * Blue-shelled turtle built from primitives.
 * Faces +Z locally; rotate group.rotation.y for direction.
 * Direction mapping: dir 0(N)=-z → yaw π, 1(E)=+x → yaw -π/2? — see dirToYaw.
 */
export function makeTurtle(): Model {
  const g = new THREE.Group();

  const shellMat = new THREE.MeshStandardMaterial({ color: 0x3f8cff, roughness: 0.45 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x74c95e, roughness: 0.7 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf4e3a1, roughness: 0.7 });

  // Belly plate
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.12, 20), bellyMat);
  belly.position.y = 0.16;
  g.add(belly);

  // Shell — squashed sphere with a lighter rim
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14), shellMat);
  shell.scale.set(1, 0.62, 1);
  shell.position.y = 0.36;
  g.add(shell);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.05, 10, 24), bellyMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.3;
  g.add(rim);

  // Shell plate dots
  const dotMat = new THREE.MeshStandardMaterial({ color: 0x2b6fd6, roughness: 0.5 });
  for (const [dx, dz] of [[0.14, 0.1], [-0.14, 0.1], [0, -0.16]] as const) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), dotMat);
    dot.position.set(dx, 0.56, dz);
    dot.scale.y = 0.4;
    g.add(dot);
  }

  // Head — on a short neck, facing +Z
  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), bodyMat);
  skull.position.set(0, 0.42, 0.52);
  head.add(skull);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bellyMat);
  snout.position.set(0, 0.38, 0.66);
  head.add(snout);
  // Eyes on top
  const eyeW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const pupilM = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.3 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), eyeW);
    eye.position.set(0.1 * s, 0.53, 0.6);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), pupilM);
    pupil.position.set(0.1 * s, 0.54, 0.665);
    head.add(pupil);
  }
  // Little antenna with light bulb tip
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), bodyMat);
  antenna.position.set(0, 0.68, 0.5);
  head.add(antenna);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffc400, emissiveIntensity: 0.8 }),
  );
  bulb.position.set(0, 0.78, 0.5);
  bulb.name = 'bulb';
  head.add(bulb);
  g.add(head);

  // Legs — stubby capsules
  const legGeo = new THREE.CapsuleGeometry(0.07, 0.12, 4, 8);
  const legs: THREE.Mesh[] = [];
  for (const [dx, dz] of [[0.26, 0.24], [-0.26, 0.24], [0.26, -0.24], [-0.26, -0.24]] as const) {
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.set(dx, 0.1, dz);
    legs.push(leg);
    g.add(leg);
  }

  // Tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), bodyMat);
  tail.rotation.x = Math.PI / 2 + 0.3;
  tail.position.set(0, 0.16, -0.44);
  g.add(tail);

  return {
    body: g,
    dress: wardrobe(g, [shellMat.color.getHex()], head, 0.6, 0.49, 0.72, [antenna, bulb]),
    animate(time, progress, victory) {
      const leap = Math.sin(victory * Math.PI);
      g.position.y = leap * 1.1;
      g.rotation.y = victory * Math.PI * 2;
      const stride = Math.sin(progress * Math.PI * 2) + Math.sin(victory * Math.PI * 6);
      for (const leg of legs) {
        leg.rotation.x = Math.sign(leg.position.x * leg.position.z) * stride * 0.95;
      }
      head.rotation.x = Math.sin(time * 2.2) * 0.06 - Math.sin(progress * Math.PI) * 0.15;
      tail.rotation.y = Math.sin(time * 4) * 0.25;
      bulb.material.emissiveIntensity = 0.6 + Math.sin(time * 4) * 0.35 + 3 * leap;
    },
  };
}

/** Game direction (0=N,1=E,2=S,3=W) → yaw so the turtle's +Z head points that way. */
export function dirToYaw(dir: number): number {
  // local +Z = world +Z = south (dir 2). N(0): π, E(1): π/2? — careful:
  // world axes: +x = east (col+), +z = south (row+). Turtle faces +Z locally.
  // dir 2 (S, +z) → yaw 0. dir 0 (N, -z) → π. dir 1 (E, +x) → -π/2? Rotating +Z by -90° about Y gives +X? Rotation y by θ maps +Z→(sin θ, 0, cos θ). Want (1,0,0) → sinθ=1 → θ=π/2. dir 3 (W) → -π/2.
  switch (dir) {
    case 0: return Math.PI;
    case 1: return Math.PI / 2;
    case 2: return 0;
    case 3: return -Math.PI / 2;
    default: return 0;
  }
}
