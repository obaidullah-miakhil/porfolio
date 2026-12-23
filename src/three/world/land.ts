import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import type { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { easeInOut, clamp01, noise } from './motion';
import { inkLine } from './paper';

/** How far back each layer stands, in metres. Further ones pass by more slowly. */
export const HILLS_AT = -7.5;
export const HILL_COLOUR = '#EFE8DB';
const MOUNTAINS_AT = -20;

interface Range {
  from: number;
  to: number;
}

/**
 * The view behind the timeline: high folded mountains where the walk starts,
 * sinking to low hills once he has crossed the border.
 */
export class Land {
  readonly group = new THREE.Group();
  private layers: { mesh: THREE.Mesh; lines: LineSegments2 }[] = [];
  private readonly hill = new THREE.MeshBasicMaterial({ color: HILL_COLOUR });
  private readonly rock = new THREE.MeshLambertMaterial({ color: '#EFE9DE', flatShading: true });
  private readonly hillInk = inkLine({ color: '#8E8172', linewidth: 1.1 });
  private readonly rockInk = inkLine({ color: '#B3A797', linewidth: 1 });

  /** `range(z)` tells which stretch of a layer at depth z will ever be on screen. */
  rebuild(range: (z: number) => Range) {
    this.clear();
    this.addLayer(mountains(range(MOUNTAINS_AT)), this.rock, this.rockInk, MOUNTAINS_AT);
    this.addLayer(hills(range(HILLS_AT)), this.hill, this.hillInk, HILLS_AT);
  }

  private addLayer(
    { triangles, ink }: { triangles: number[]; ink: number[] },
    material: THREE.Material,
    inkMaterial: LineMaterial,
    z: number
  ) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(ink), inkMaterial);
    mesh.position.z = z;
    lines.position.z = z + 0.05;
    mesh.frustumCulled = lines.frustumCulled = false;
    this.group.add(mesh, lines);
    this.layers.push({ mesh, lines });
  }

  private clear() {
    for (const { mesh, lines } of this.layers) {
      this.group.remove(mesh, lines);
      mesh.geometry.dispose();
      lines.geometry.dispose();
    }
    this.layers = [];
  }

  dispose() {
    this.clear();
    [this.hill, this.rock, this.hillInk, this.rockInk].forEach((m) => m.dispose());
  }
}

/** One long sheet with a soft, uneven top edge. */
function hills({ from, to }: Range) {
  const step = 0.35;
  const height = (x: number) => 0.62 + 0.34 * Math.sin(x * 0.42 + 0.6) + 0.2 * Math.sin(x * 0.93 + 2) + 0.08 * Math.sin(x * 2.1);
  const triangles: number[] = [];
  const ink: number[] = [];
  for (let x = from; x < to; x += step) {
    const a = Math.max(0.12, height(x));
    const b = Math.max(0.12, height(x + step));
    triangles.push(x, 0, 0, x + step, 0, 0, x + step, b, 0, x, 0, 0, x + step, b, 0, x, a, 0);
    ink.push(x, a, 0, x + step, b, 0);
  }
  return { triangles, ink };
}

/** Peaks folded from card: each has a ridge that comes forward, so one side catches the light. */
function mountains({ from, to }: Range) {
  const spacing = 2.5;
  const count = Math.ceil((to - from) / spacing) + 1;
  const triangles: number[] = [];
  const ink: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const drop = 1 - 0.62 * easeInOut(clamp01((t - 0.2) / 0.22));
    const height = (2.7 + noise(i, 5) * 2.5) * drop;
    const width = 1.35 + height * 0.5 + noise(i, 2) * 0.5;
    const x = from + i * spacing + (noise(i, 9) - 0.5) * 1.1;
    const z = (noise(i, 3) - 0.5) * 2.4;
    peak(triangles, ink, x, z, width, height, i + 1);
  }
  return { triangles, ink };
}

type P = [number, number, number];

function peak(triangles: number[], ink: number[], cx: number, z: number, width: number, height: number, seed: number) {
  const jag = (i: number) => noise(i, seed) - 0.5;
  const at = (dx: number, share: number, forward: number): P => [cx + dx * width, share * height, z + forward * width];
  // They reach below the ground, so no gap shows where the hills dip
  const foot = -0.75 / height;
  const top = at(0, 1, 0);
  // Three chains run down from the summit: the left edge, the ridge, the right edge
  const left = [top, at(-0.2 + jag(1) * 0.08, 0.76 + jag(2) * 0.08, 0), at(-0.46, 0.47 + jag(3) * 0.1, 0), at(-0.7, 0.26 + jag(4) * 0.1, 0), at(-1.25, foot, 0)];
  const ridge = [
    top,
    at(0.07 + jag(5) * 0.1, 0.76, 0.1),
    at(-0.03 + jag(6) * 0.16, 0.5, 0.24),
    at(0.13 + jag(7) * 0.16, 0.26, 0.36),
    at(0.05, foot, 0.5),
  ];
  const right = [top, at(0.2 + jag(8) * 0.08, 0.8 + jag(9) * 0.08, 0), at(0.42, 0.52 + jag(10) * 0.1, 0), at(0.7, 0.25 + jag(11) * 0.1, 0), at(1.25, foot, 0)];
  const strip = (a: P[], b: P[]) => {
    for (let i = 0; i < 4; i++) {
      triangles.push(...a[i], ...a[i + 1], ...b[i + 1]);
      if (i > 0) triangles.push(...a[i], ...b[i + 1], ...b[i]);
    }
  };
  strip(left, ridge);
  strip(ridge, right);
  for (const chain of [left, right, ridge.slice(0, 4)]) {
    for (let i = 1; i < chain.length; i++) ink.push(...chain[i - 1], ...chain[i]);
  }
}
