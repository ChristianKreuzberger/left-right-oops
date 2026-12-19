import { createScene } from './render/scene';
import { World } from './render/world';
import { updateTweens } from './render/anim';
import { GameController } from './ui/ui';
import { ensureAudio } from './audio/audio';
import { startMusic } from './audio/music';
import { initCharacters } from './ui/characters';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const { renderer, scene, camera } = createScene(canvas);

const world = new World(scene);
const { portrait, goal } = world.portraits(renderer);
initCharacters(portrait, (id, outfit) => world.setCharacter(id, outfit));
for (const demo of document.querySelectorAll<HTMLImageElement>('.demo-goal')) demo.src = goal;
const controller = new GameController(world);
controller.init();

// First user gesture anywhere → unlock audio + start music
window.addEventListener(
  'pointerdown',
  () => {
    ensureAudio();
    startMusic();
  },
  { once: true },
);

// Subtle mouse-parallax tilt (no orbit controls — fixed kid-friendly camera)
const baseCam = camera.position.clone();
window.addEventListener('pointermove', (e) => {
  const nx = (e.clientX / window.innerWidth - 0.5) * 2;
  const ny = (e.clientY / window.innerHeight - 0.5) * 2;
  camera.position.x = baseCam.x + nx * 0.5;
  camera.position.y = baseCam.y - ny * 0.35;
  camera.lookAt(0, 0, 0.5);
});

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateTweens(now);
  world.update(dt, now);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
