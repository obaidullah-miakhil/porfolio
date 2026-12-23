/**
 * A simplified head, drawn by code: thirty level cuts from the base of the
 * skull to the top, and a bleed that shows in a few of them. It is not a
 * patient. Coordinates are in head widths: x to the side, y towards the nose.
 */
export type Point = [number, number];

export const SLICES = 30;
/** Slices that show the bleed, counted from the bottom, starting at 0. */
const BLEED = { middle: 17, reach: 3.4, x: 0.27, y: 0.04, radius: 0.15 };

const bump = (x: number, middle: number, width: number) => Math.exp(-(((x - middle) / width) ** 2));

/** Size of a cut, 0 … 1: widest a little below half way. */
export function sizeOf(slice: number) {
  const v = (slice + 0.5) / SLICES;
  return Math.sqrt(1 - ((v - 0.44) / 0.6) ** 2);
}

function around(radius: (angle: number) => Point, steps: number): Point[] {
  return Array.from({ length: steps }, (_, i) => radius((i / steps) * Math.PI * 2));
}

export interface Cut {
  skin: Point[];
  bone: Point[];
  /** Inner edge of the skull. */
  skull: Point[];
  brain: Point[];
  /** Fluid spaces in the middle; only some cuts have them. */
  ventricles: Point[][];
  midline: Point[];
  bleed: Point[] | null;
}

export function cut(slice: number): Cut {
  const v = (slice + 0.5) / SLICES;
  const s = sizeOf(slice);
  const nose = 0.15 * bump(v, 0.2, 0.11);
  const ears = 0.07 * bump(v, 0.24, 0.09);
  const skin = around((a) => {
    const front = Math.max(0, Math.sin(a)) ** 40 * nose;
    const side = Math.abs(Math.cos(a)) ** 60 * ears;
    return [Math.cos(a) * (0.72 * s + side), Math.sin(a) * (0.9 * s + front)];
  }, 96);
  const inside = (inset: number, fold = 0): Point[] =>
    around((a) => {
      const wave = 1 + fold * (Math.sin(a * 13 + slice) + 0.6 * Math.sin(a * 21 + slice * 2));
      return [Math.cos(a) * (0.72 * s - inset) * wave, Math.sin(a) * (0.9 * s - inset) * wave];
    }, 96);

  const open = bump(v, 0.6, 0.13);
  const ventricles: Point[][] =
    open > 0.25
      ? [-1, 1].map((side) =>
          around((a) => {
            const y = Math.sin(a) * 0.27 * open * s;
            return [side * (0.075 + (y * y) / (0.3 * open) + Math.cos(a) * 0.036 * open) * s, y + 0.02];
          }, 28)
        )
      : [];

  const { middle, reach, x, y, radius } = BLEED;
  const size = 1 - ((slice - middle) / reach) ** 2;
  const bleed: Point[] | null =
    size > 0
      ? around((a) => {
          const r = radius * Math.sqrt(size) * (1 + 0.13 * Math.sin(a * 3 + slice * 0.4) + 0.07 * Math.sin(a * 5));
          return [x + Math.cos(a) * r, y + Math.sin(a) * r * 1.15];
        }, 40)
      : null;

  const edge = 0.9 * s - 0.115;
  return {
    skin,
    bone: inside(0.032),
    skull: inside(0.09),
    brain: inside(0.115, 0.011),
    ventricles,
    midline: edge > 0.1 ? [[0, edge], [0.004, edge * 0.45], [-0.004, -edge * 0.4], [0, -edge]] : [],
    bleed,
  };
}

export const hasBleed = (slice: number) => cut(slice).bleed !== null;

/** How much a well-trained model would lean on each slice; adds up to 1. Made up, like the head. */
export const WEIGHTS: number[] = (() => {
  const raw = Array.from({ length: SLICES }, (_, i) => bump(i, BLEED.middle, 2.1) + 0.035 + 0.03 * Math.sin(i * 2.3) ** 2);
  const total = raw.reduce((sum, w) => sum + w, 0);
  return raw.map((w) => w / total);
})();

/** From this weight on, a slice counts as one the model leaned on. */
export const LEANED = 0.05;

export const BEST_SLICE = WEIGHTS.indexOf(Math.max(...WEIGHTS));

export const toPath = (points: Point[], closed = true) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(3)} ${(-y).toFixed(3)}`).join('') + (closed ? 'Z' : '');
