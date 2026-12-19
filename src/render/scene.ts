import * as THREE from 'three';

export interface SceneSetup {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}

export function createScene(canvas: HTMLCanvasElement): SceneSetup {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xaad9f7);
  scene.fog = new THREE.Fog(0xaad9f7, 30, 60);

  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.1,
    100,
  );
  camera.position.set(0, 10.5, 9.5);
  camera.lookAt(0, 0, 0.5);

  // Toy-like lighting
  const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x7ec850, 0.9);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff5e0, 1.6);
  sun.position.set(6, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  function fitBoard(): void {
    camera.aspect = window.innerWidth / window.innerHeight;
    // Leave room for both outer lanes at the wide end of the board in portrait.
    camera.zoom = Math.min(1, camera.aspect / 0.8);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  fitBoard();
  window.addEventListener('resize', fitBoard);

  return { renderer, scene, camera };
}

/** Grid cell (row, col) → world position on the board surface. */
export function cellToWorld(row: number, col: number): THREE.Vector3 {
  return new THREE.Vector3(col - 3.5, 0, row - 3.5);
}
