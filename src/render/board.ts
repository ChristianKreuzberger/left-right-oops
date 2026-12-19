import * as THREE from 'three';
import { BOARD_SIZE } from '../game/types';
import { cellToWorld } from './scene';

const TILE = 1.0;
const TILE_H = 0.22;

const COLOR_A = 0x9fdd8e; // pastel green
const COLOR_B = 0x86cf78; // slightly darker pastel green
const FRAME = 0x7ab5e8;   // pastel blue frame

/** A small stylized flower used for the turtle's direction compass. */
export function makeFlower(petalColor: number): THREE.Group {
  const g = new THREE.Group();
  const petalMat = new THREE.MeshStandardMaterial({ color: petalColor, roughness: 0.6 });
  const petalGeo = new THREE.SphereGeometry(0.09, 10, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.position.set(Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14);
    p.scale.set(1, 0.55, 1);
    p.castShadow = true;
    g.add(p);
  }
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff2b0, roughness: 0.5 }),
  );
  center.position.y = 0.12;
  g.add(center);
  return g;
}

/**
 * Build the 8x8 checkerboard floor, a rounded frame, grass base, and the
 * three compass flowers (blue = forward, yellow = left, purple = right).
 */
export function buildBoard(scene: THREE.Scene): THREE.Group {
  const board = new THREE.Group();

  const tileGeo = new THREE.BoxGeometry(TILE * 0.96, TILE_H, TILE * 0.96);
  const matA = new THREE.MeshStandardMaterial({ color: COLOR_A, roughness: 0.85 });
  const matB = new THREE.MeshStandardMaterial({ color: COLOR_B, roughness: 0.85 });

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const tile = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? matA : matB);
      const p = cellToWorld(r, c);
      tile.position.set(p.x, -TILE_H / 2, p.z);
      tile.receiveShadow = true;
      board.add(tile);
    }
  }

  // Frame around the board
  const half = BOARD_SIZE / 2;
  const frameMat = new THREE.MeshStandardMaterial({ color: FRAME, roughness: 0.6 });
  const frameGeoH = new THREE.BoxGeometry(BOARD_SIZE + 1.2, 0.34, 0.6);
  const frameGeoV = new THREE.BoxGeometry(0.6, 0.34, BOARD_SIZE + 1.2);
  const n = new THREE.Mesh(frameGeoH, frameMat);
  n.position.set(0, -0.1, -half - 0.3);
  const s = n.clone();
  s.position.z = half + 0.3;
  const e = new THREE.Mesh(frameGeoV, frameMat);
  e.position.set(half + 0.3, -0.1, 0);
  const w = e.clone();
  w.position.x = -half - 0.3;
  for (const m of [n, s, e, w]) {
    m.receiveShadow = true;
    m.castShadow = true;
    board.add(m);
  }

  // Big soft grass base under everything
  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(9.5, 10.5, 0.5, 48),
    new THREE.MeshStandardMaterial({ color: 0x6ab04c, roughness: 1 }),
  );
  grass.position.y = -0.55;
  grass.receiveShadow = true;
  board.add(grass);

  // A few decorative clouds (flat white blobs floating around)
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  for (const [x, y, z, s2] of [
    [-7, 6.5, -5, 1.2],
    [6.5, 7.5, -6, 1.5],
    [8, 6, 4, 1.0],
    [-8, 7, 5, 1.3],
  ] as const) {
    const cloud = new THREE.Group();
    for (const [ox, oy, oz, r] of [
      [0, 0, 0, 0.7],
      [0.6, -0.08, 0.15, 0.5],
      [-0.6, -0.08, -0.1, 0.55],
    ] as const) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
      puff.position.set(ox, oy, oz);
      puff.scale.y = 0.6;
      cloud.add(puff);
    }
    cloud.position.set(x, y, z);
    cloud.scale.setScalar(s2);
    cloud.userData.floatPhase = Math.random() * Math.PI * 2;
    board.add(cloud);
  }

  scene.add(board);
  return board;
}

export { TILE, TILE_H };
