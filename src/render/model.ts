import * as THREE from 'three';

export interface Model {
  body: THREE.Group;
  // Seconds on the idle clock; progress runs from 0 to 1 per step, otherwise 0.
  animate(time: number, progress: number): void;
}

const sphere = new THREE.SphereGeometry(1, 18, 12);

export function ball(parent: THREE.Object3D, color: number, x: number, y: number, z: number,
  rx: number, ry = rx, rz = rx): THREE.Mesh {
  const mesh = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ color, roughness: 0.48 }));
  mesh.position.set(x, y, z);
  mesh.scale.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}
