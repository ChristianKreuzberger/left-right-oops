import * as THREE from 'three';

/** Chunky grey stone wall. */
export function makeStoneWall(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x9a9aa5, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x77777f, roughness: 0.95 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.9), mat);
  base.position.y = 0.4;
  base.rotation.y = (Math.random() - 0.5) * 0.12;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.66), dark);
  cap.position.y = 0.9;
  cap.rotation.y = base.rotation.y;
  base.castShadow = cap.castShadow = true;
  base.receiveShadow = cap.receiveShadow = true;
  g.add(base, cap);
  return g;
}

/** Translucent ice wall with a frosty cap. */
export function makeIceWall(): THREE.Group {
  const g = new THREE.Group();
  const ice = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.85, 0.88),
    new THREE.MeshPhongMaterial({
      color: 0x9fdcff,
      transparent: true,
      opacity: 0.72,
      shininess: 90,
      specular: 0xffffff,
    }),
  );
  ice.position.y = 0.42;
  const frost = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.12, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }),
  );
  frost.position.y = 0.88;
  ice.castShadow = true;
  ice.receiveShadow = true;
  frost.castShadow = true;
  g.add(ice, frost);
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

/** Sparkling jewel — the goal. */
export function makeJewel(): THREE.Group {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38),
    new THREE.MeshStandardMaterial({
      color: 0x3f7dff,
      emissive: 0x1a3fdd,
      emissiveIntensity: 0.55,
      roughness: 0.15,
      metalness: 0.35,
    }),
  );
  gem.position.y = 0.55;
  gem.castShadow = true;
  gem.name = 'gem';
  // small pedestal
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.36, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: 0xfff0c0, roughness: 0.5 }),
  );
  ped.position.y = 0.07;
  ped.receiveShadow = true;
  g.add(gem, ped);
  g.userData.gem = gem;
  return g;
}

/** Flat shimmering puddle disc (melted ice). */
export function makePuddle(): THREE.Group {
  const g = new THREE.Group();
  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 24),
    new THREE.MeshStandardMaterial({
      color: 0x6fc3ff,
      roughness: 0.1,
      metalness: 0.4,
      transparent: true,
      opacity: 0.85,
    }),
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.y = 0.012;
  puddle.receiveShadow = true;
  g.add(puddle);
  return g;
}
