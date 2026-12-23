/** Timing helpers: everything in the world is a plain function of time, so it can stop drawing when time runs out. */

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** 0 … 1 while `t` runs from `start` for `length` seconds. */
export const span = (t: number, start: number, length: number) => clamp01((t - start) / length);

export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => t * t * (3 - 2 * t);

/** Lands a little past the mark and settles, like stiff card. */
export const settle = (t: number) => {
  const c = 1.35;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

/** A dropped ball: falls, then two smaller bounces. Returns height, 1 … 0. */
export const drop = (t: number) => {
  if (t <= 0) return 1;
  if (t < 0.5) return 1 - (t / 0.5) ** 2;
  if (t < 0.8) return 0.16 * (1 - ((t - 0.65) / 0.15) ** 2);
  if (t < 1) return 0.035 * (1 - ((t - 0.9) / 0.1) ** 2);
  return 0;
};

/** A swing that dies away: `turns` full swings over 0 … 1. */
export const wobble = (t: number, turns: number) => (t <= 0 || t >= 1 ? 0 : Math.sin(t * turns * Math.PI * 2) * (1 - t) ** 2);

/** Repeatable noise, 0 … 1. */
export function noise(i: number, seed: number) {
  const n = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
