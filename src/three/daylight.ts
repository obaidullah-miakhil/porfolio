import * as THREE from 'three';

/**
 * The light keeps the time of the story: a low morning at the start, high noon
 * half way, a warm evening at the workbench, and a sunrise behind him at the end.
 * Shadows grow and shrink with it.
 */
export interface Daylight {
  /** Towards the sun; x is positive on the side he walks to. */
  from: THREE.Vector3;
  /** 0 is noon white, 1 is low sun. */
  warm: number;
  /** 0 in front of him, 1 behind him. */
  behind: number;
}

const DAY: { t: number; from: [number, number, number]; warm: number; behind: number }[] = [
  { t: 0, from: [2.1, 3.3, 3.3], warm: 0.45, behind: 0 },
  { t: 0.45, from: [1.5, 4.7, 3.1], warm: 0, behind: 0 },
  { t: 0.86, from: [2.7, 2.5, 3.2], warm: 0.8, behind: 0 },
  { t: 1, from: [-0.5, 2, -4.2], warm: 1, behind: 1 },
];

const smooth = (t: number) => t * t * (3 - 2 * t);

/** `t` runs 0 … 1 along the walk. */
export function daylight(t: number, out: Daylight): Daylight {
  let i = 0;
  while (i < DAY.length - 2 && t > DAY[i + 1].t) i += 1;
  const a = DAY[i];
  const b = DAY[i + 1];
  const k = smooth(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
  out.from.set(...a.from).lerp(new THREE.Vector3(...b.from), k);
  out.warm = a.warm + (b.warm - a.warm) * k;
  out.behind = a.behind + (b.behind - a.behind) * k;
  return out;
}

export const newDaylight = (): Daylight => ({ from: new THREE.Vector3(), warm: 0, behind: 0 });
