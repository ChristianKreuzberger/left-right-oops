import * as THREE from 'three';

const RADIUS = 9.5;

function meadow(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  // Cylinder cap UVs run along +Z and +X. Paint in board coordinates.
  const scale = canvas.width / (2 * RADIUS);
  ctx.setTransform(0, -scale, scale, 0, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = '#76bb55';
  ctx.fillRect(-RADIUS, -RADIUS, 2 * RADIUS, 2 * RADIUS);
  ctx.lineCap = 'round';
  function stroke(color: string, width: number) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(-10, -1.8);
  ctx.quadraticCurveTo(-8, -0.6, -7.3, -0.6);
  ctx.lineTo(-4.5, -0.6);
  ctx.moveTo(1, -10);
  ctx.bezierCurveTo(2, -5.4, 7.7, -6.5, 6.1, -1.8);
  ctx.bezierCurveTo(4, 3, 8, 4, 3.5, 10);
  stroke('#c19e58', 0.96);
  stroke('#f3d18c', 0.82);
  ctx.setLineDash([0.15, 0.42, 0.28, 0.6]);
  stroke('#ffebaf', 0.09);
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(-1, -10);
  ctx.bezierCurveTo(-2, -5, -8, -7, -6.4, -1.8);
  ctx.bezierCurveTo(-5, 2, -8, 3, -3, 10);
  stroke('#528e48', 1.85);
  stroke('#a0ebdf', 1.65);
  stroke('#40c6dc', 1.48);
  stroke('#33acd5', 0.94);
  for (const [x, z] of [[-6.4, -3.9], [-5.9, 1.2], [-6.1, 3.4], [-5.3, 5.8]]) {
    ctx.beginPath();
    ctx.moveTo(x - 0.28, z);
    ctx.quadraticCurveTo(x, z + 0.12, x + 0.28, z);
    ctx.moveTo(x - 0.2, z + 0.22);
    ctx.lineTo(x, z + 0.24);
    stroke('#a1f4ff', 0.06);
  }

  for (const [x, z] of [[-3.4, 5.4], [3, 5.7], [-2.2, 7.4], [7.5, 3.5], [-8, 0.4], [3.5, -5.3]]) {
    for (const [dx, dz] of [[0, 0], [0.36, -0.18], [0.58, 0.14]]) {
      ctx.fillStyle = '#fffbea';
      for (let i = 0; i < 5; i++) {
        const angle = i * 2 * Math.PI / 5;
        ctx.beginPath();
        ctx.arc(x + dx + Math.cos(angle) * 0.08, z + dz + Math.sin(angle) * 0.08, 0.06, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = '#ffb820';
      ctx.beginPath();
      ctx.arc(x + dx, z + dz, 0.055, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildIsland(): THREE.Group {
  const island = new THREE.Group();
  island.position.y = -0.3;
  const grass = new THREE.MeshStandardMaterial({ color: 0x6ab04c, roughness: 1 });
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(RADIUS, 10.5, 0.5, 48),
    [grass, new THREE.MeshStandardMaterial({ map: meadow(), roughness: 1 }), grass],
  );
  base.position.y = -0.25;
  base.receiveShadow = true;
  island.add(base);

  const trees = [
    [-7.6, -3.4, 1], [-8.1, -2.2, 0.68], [-5.2, -3.1, 0.75],
    [-7.7, 1.5, 0.95], [-7.4, 2.7, 0.65], [-6.9, 4.3, 0.55],
    [-3.2, -5.5, 0.72], [0.6, -6.1, 1], [1.7, -5.7, 0.65],
    [5.2, -3.7, 0.78], [7.6, -2, 1.1], [8.1, -0.8, 0.68],
    [6.8, 1, 0.76], [7.4, 2.2, 1], [5, 4.9, 0.56],
  ];
  const wood = new THREE.MeshStandardMaterial({ color: 0xab673b });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.2, 0.9, 8), wood, trees.length);
  const crowns = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({ flatShading: true }), trees.length);
  const matrix = new THREE.Matrix4();
  trees.forEach(([x, z, size], i) => {
    trunks.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(x, 0.45 * size, z));
    crowns.setMatrixAt(i, matrix.makeScale(0.7 * size, size, 0.7 * size).setPosition(x, 1.45 * size, z));
    crowns.setColorAt(i, new THREE.Color([0x258956, 0x9bd646, 0x4cb749][i % 3]));
  });

  const bridge = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.13, 1.16),
    new THREE.MeshStandardMaterial({ color: 0xdf9955 }), 9);
  for (let i = -4; i <= 4; i++) {
    matrix.makeRotationZ(-i * 0.07).setPosition(-6.08 + i * 0.28, 0.2 - i * i * 0.01, -0.6);
    bridge.setMatrixAt(i + 4, matrix);
  }
  for (const mesh of [trunks, crowns, bridge]) {
    mesh.castShadow = mesh.receiveShadow = true;
    island.add(mesh);
  }
  return island;
}
