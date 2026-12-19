/** Tiny tween helper — no dependencies. */

export type Easing = (t: number) => number;

export const ease = {
  linear: (t: number) => t,
  inOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  outQuad: (t: number) => 1 - (1 - t) * (1 - t),
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  outBack: (t: number) => {
    const c = 1.70158;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  },
  outElastic: (t: number) =>
    t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
  inQuad: (t: number) => t * t,
};

/** Run a tween; resolves when done. driven by the global ticker. */
export function tween(
  durationMs: number,
  easing: Easing,
  onUpdate: (t: number) => void,
): Promise<void> {
  return new Promise((resolve) => {
    tweens.push({ start: performance.now(), durationMs, easing, onUpdate, resolve });
  });
}

interface ActiveTween {
  start: number;
  durationMs: number;
  easing: Easing;
  onUpdate: (t: number) => void;
  resolve: () => void;
}

const tweens: ActiveTween[] = [];

/** Called every frame from the main loop. */
export function updateTweens(now: number): void {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    const raw = Math.min(1, (now - tw.start) / tw.durationMs);
    tw.onUpdate(tw.easing(raw));
    if (raw >= 1) {
      tweens.splice(i, 1);
      tw.resolve();
    }
  }
}

export function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** Shortest-angle lerp for yaw rotations (radians). */
export function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
