import * as THREE from 'three';

export interface SceneSetup {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}

export function createScene(canvas: HTMLCanvasElement): SceneSetup {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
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

  const topBar = document.getElementById('top-bar')!;
  const bottomBar = document.getElementById('bottom-bar')!;
  function fitBoard(): void {
    const { innerWidth: width, innerHeight: height } = window;
    const top = topBar.offsetHeight;
    const bottom = bottomBar.offsetHeight;
    // Look over the walls on tall screens, where there's room for a deeper board.
    const portrait = height - top - bottom >= width * 0.85;
    camera.position.z = portrait ? 5 : 9.5;
    camera.lookAt(0, 0, 0.5);
    // Projected frame size in viewport heights at unit zoom, including
    // clearance for raised pieces and mouse tilt.
    const frameWidth = portrait ? 1.06 : 0.94;
    const frameHeight = portrait ? 0.9 : 0.67;
    camera.zoom = Math.min(width / frameWidth, Math.max(1, height - top - bottom) / frameHeight) / height;
    camera.setViewOffset(width, height, 0, (bottom - top) / 2, width, height);
    document.documentElement.style.setProperty('--hud-top', `${top}px`);
    renderer.setSize(width, height);
  }
  fitBoard();
  window.addEventListener('resize', fitBoard);
  const observer = new ResizeObserver(fitBoard);
  observer.observe(topBar);
  observer.observe(bottomBar);

  return { renderer, scene, camera };
}

/** Grid cell (row, col) → world position on the board surface. */
export function cellToWorld(row: number, col: number): THREE.Vector3 {
  return new THREE.Vector3(col - 3.5, 0, row - 3.5);
}
