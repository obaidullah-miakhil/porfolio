import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';

/**
 * Everything in his world is made of card: matte faces, ink on the folds and
 * a slightly heavier ink line around the outside. Units are metres next to him.
 */
export const COLOURS = {
  paper: '#FFFCF6',
  card: '#F4ECDF',
  sand: '#E6DAC7',
  ink: '#3A342D',
  orange: '#F04400',
} as const;
export type Colour = keyof typeof COLOURS;

type Vec = readonly [number, number, number];
export interface Placement {
  at?: Vec;
  /** Radians, applied x, then y, then z. */
  turn?: Vec;
  /** Fold angle in degrees above which an edge gets an ink line; 0 for none. */
  crease?: number;
}

/** Thickness of a cut sheet of card. */
export const SHEET = 0.014;

/**
 * A line of constant width. Its quads are built on screen, so in the mirrored
 * world of right-to-left pages they face away; drawing both sides keeps them.
 */
export const inkLine = (options: ConstructorParameters<typeof LineMaterial>[0]) =>
  new LineMaterial({ side: THREE.DoubleSide, ...options });

/** Materials shared by every model, so the whole world compiles three shaders. */
export class PaperMaterials {
  readonly face = new THREE.MeshLambertMaterial({
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  readonly fold = inkLine({ color: COLOURS.ink, linewidth: 1.05, transparent: true, opacity: 0.85 });

  /** The outside line: the back of the model, grown by a fixed number of pixels. */
  readonly outline = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      size: { value: new THREE.Vector2(1, 1) },
      weight: { value: 1.35 },
      ink: { value: new THREE.Color(COLOURS.ink) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 outward;
      uniform vec2 size;
      uniform float weight;
      void main() {
        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec2 way = (projectionMatrix * vec4(normalMatrix * outward, 0.0)).xy * size;
        float len = length(way);
        if (len > 0.0001) clip.xy += (way / len) * weight * 2.0 / size * clip.w;
        gl_Position = clip;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 ink;
      void main() {
        gl_FragColor = vec4(ink, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

  /** `metre` is the size of a metre in CSS pixels; smaller drawings get finer lines. */
  resize(width: number, height: number, metre: number) {
    const fine = Math.min(1.12, Math.max(0.68, metre / 240));
    this.fold.linewidth = 1.05 * fine;
    this.outline.uniforms.weight.value = 1.35 * fine;
    this.outline.uniforms.size.value.set(width, height);
  }

  dispose() {
    this.face.dispose();
    this.fold.dispose();
    this.outline.dispose();
  }
}

const matrix = new THREE.Matrix4();
const euler = new THREE.Euler();
const quaternion = new THREE.Quaternion();
const one = new THREE.Vector3(1, 1, 1);

function placed({ at = [0, 0, 0], turn = [0, 0, 0] }: Placement) {
  return matrix.compose(new THREE.Vector3(...at), quaternion.setFromEuler(euler.set(...turn, 'ZYX')), one);
}

/** Collects pieces of card and ink, then glues them into one object of three draw calls. */
export class Model {
  private faces: THREE.BufferGeometry[] = [];
  private ink: number[] = [];

  add(source: THREE.BufferGeometry, colour: Colour, place: Placement = {}) {
    const geometry = source.index ? source.toNonIndexed() : source;
    if (geometry !== source) source.dispose();
    geometry.deleteAttribute('uv');
    const crease = place.crease ?? 28;
    geometry.applyMatrix4(placed(place));
    if (crease > 0) {
      const edges = new THREE.EdgesGeometry(geometry, crease);
      this.ink.push(...edges.getAttribute('position').array);
      edges.dispose();
    }
    const tint = new THREE.Color(COLOURS[colour]);
    const count = geometry.getAttribute('position').count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tint.toArray(colours, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    this.faces.push(geometry);
    return this;
  }

  box(w: number, h: number, d: number, colour: Colour, place?: Placement) {
    return this.add(new THREE.BoxGeometry(w, h, d), colour, place);
  }

  /** A cylinder standing up; lay it down with `turn`. */
  rod(radius: number, length: number, colour: Colour, place?: Placement, sides = 20) {
    return this.add(new THREE.CylinderGeometry(radius, radius, length, sides), colour, place);
  }

  ball(radius: number, colour: Colour, place?: Placement) {
    return this.add(new THREE.SphereGeometry(radius, 20, 14), colour, { crease: 0, ...place });
  }

  /** A shape cut from card, centred on its own thickness. */
  cut(shape: THREE.Shape | readonly (readonly [number, number])[], colour: Colour, place?: Placement, depth = SHEET) {
    const outline = shape instanceof THREE.Shape ? shape : polygon(shape);
    const geometry = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: outline.holes.length ? 72 : 20 });
    geometry.translate(0, 0, -depth / 2);
    return this.add(geometry, colour, place);
  }

  /** An ink line through the given points. */
  draw(points: readonly Vec[], place: Placement = {}) {
    const m = placed(place);
    const line = points.map((p) => new THREE.Vector3(...p).applyMatrix4(m));
    for (let i = 1; i < line.length; i++) this.ink.push(...line[i - 1].toArray(), ...line[i].toArray());
    return this;
  }

  build(materials: PaperMaterials, { shadow = true }: { shadow?: boolean } = {}) {
    const group = new THREE.Group();
    if (this.faces.length > 0) {
      const geometry = glue(this.faces);
      const face = new THREE.Mesh(geometry, materials.face);
      face.castShadow = shadow;
      face.receiveShadow = true;
      const outline = new THREE.Mesh(geometry, materials.outline);
      group.add(face, outline);
    }
    if (this.ink.length > 0) {
      const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(this.ink), materials.fold);
      group.add(lines);
    }
    this.faces = [];
    this.ink = [];
    return group;
  }
}

/** One geometry from many, with an averaged normal per corner for the outside line. */
function glue(parts: THREE.BufferGeometry[]) {
  const total = parts.reduce((sum, g) => sum + g.getAttribute('position').count, 0);
  const merged = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color', 'outward'] as const) {
    const data = new Float32Array(total * 3);
    let offset = 0;
    for (const part of parts) {
      const values = name === 'outward' ? outwardNormals(part) : part.getAttribute(name).array;
      data.set(values, offset);
      offset += values.length;
    }
    merged.setAttribute(name, new THREE.BufferAttribute(data, 3));
  }
  parts.forEach((g) => g.dispose());
  return merged;
}

function outwardNormals(geometry: THREE.BufferGeometry) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const corners = new Map<string, { sum: THREE.Vector3; seen: Set<string> }>();
  const keys: string[] = [];
  const key = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, scale: number) =>
    `${Math.round(a.getX(i) * scale)},${Math.round(a.getY(i) * scale)},${Math.round(a.getZ(i) * scale)}`;
  for (let i = 0; i < position.count; i++) {
    const at = key(position, i, 4000);
    const way = key(normal, i, 50);
    keys.push(at);
    let corner = corners.get(at);
    if (!corner) corners.set(at, (corner = { sum: new THREE.Vector3(), seen: new Set() }));
    if (corner.seen.has(way)) continue;
    corner.seen.add(way);
    corner.sum.add(new THREE.Vector3(normal.getX(i), normal.getY(i), normal.getZ(i)));
  }
  corners.forEach((c) => c.sum.normalize());
  const out = new Float32Array(position.count * 3);
  keys.forEach((at, i) => corners.get(at)!.sum.toArray(out, i * 3));
  return out;
}

export function polygon(points: readonly (readonly [number, number])[]) {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

/** A closed, soft outline through the points. */
export function blob(points: readonly (readonly [number, number])[], tension = 0.5) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    'catmullrom',
    tension
  );
  return new THREE.Shape(curve.getPoints(points.length * 6).map((p) => new THREE.Vector2(p.x, p.y)));
}

export function ring(outer: number, inner: number) {
  const shape = new THREE.Shape().absarc(0, 0, outer, 0, Math.PI * 2, false);
  shape.holes.push(new THREE.Path().absarc(0, 0, inner, 0, Math.PI * 2, true));
  return shape;
}

/** Frees the geometry of a model tree; materials are shared and stay. */
export function freeGeometry(root: THREE.Object3D) {
  root.traverse((child) => (child as THREE.Mesh).geometry?.dispose());
}
