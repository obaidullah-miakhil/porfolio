import * as THREE from 'three';

export type Side = 'Left' | 'Right';
export const SIDES: Side[] = ['Left', 'Right'];

export const AXIS_X = new THREE.Vector3(1, 0, 0);
export const AXIS_Y = new THREE.Vector3(0, 1, 0);
export const AXIS_Z = new THREE.Vector3(0, 0, 1);

export type BonePose = Map<THREE.Object3D, THREE.Quaternion>;

const _q = new THREE.Quaternion();
const _qp = new THREE.Quaternion();
const _qi = new THREE.Quaternion();
const _qd = new THREE.Quaternion();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();

/**
 * Works on a Mixamo / Avaturn / Ready Player Me style skeleton in the
 * "character frame": metres, +Y up, +Z out of the character's chest, his left
 * on +X. Every rotation is given in that frame and converted to the bone's
 * local space, so nothing here depends on per-bone axis conventions.
 */
export class Skeleton {
  readonly root: THREE.Object3D;
  readonly bones = new Map<string, THREE.Object3D>();
  readonly bind: BonePose = new Map();

  constructor(root: THREE.Object3D) {
    this.root = root;
    root.traverse((child) => {
      if (!(child as THREE.Bone).isBone) return;
      // Drop exporter prefixes such as "mixamorig:"
      const name = child.name.replace(/^.*[:|]/, '');
      if (this.bones.has(name)) return;
      this.bones.set(name, child);
      this.bind.set(child, child.quaternion.clone());
    });
  }

  has(...names: string[]) {
    return names.every((n) => this.bones.has(n));
  }

  bone(name: string) {
    return this.bones.get(name);
  }

  /** Orientation in the character frame. */
  quat(node: THREE.Object3D, out: THREE.Quaternion) {
    out.copy(node.quaternion);
    for (let p = node.parent; p && p !== this.root; p = p.parent) out.premultiply(p.quaternion);
    return out;
  }

  /** Position in the character frame. */
  pos(name: string, out = new THREE.Vector3()) {
    const node = this.bones.get(name);
    if (!node) return out.set(0, 0, 0);
    out.copy(node.position);
    for (let p = node.parent; p && p !== this.root; p = p.parent) {
      out.applyQuaternion(p.quaternion).add(p.position);
    }
    return out;
  }

  /** Apply a character-frame rotation: local' = P⁻¹ · delta · P · local */
  apply(node: THREE.Object3D, delta: THREE.Quaternion) {
    if (node.parent && node.parent !== this.root) this.quat(node.parent, _qp);
    else _qp.identity();
    _qi.copy(_qp).invert();
    node.quaternion.premultiply(_qp).premultiply(delta).premultiply(_qi);
  }

  rotate(name: string, axis: THREE.Vector3, angle: number) {
    const node = this.bones.get(name);
    if (!node || angle === 0) return;
    this.apply(node, _qd.setFromAxisAngle(axis, angle));
  }

  /** Give a bone an absolute orientation in the character frame. */
  orient(name: string, target: THREE.Quaternion) {
    const node = this.bones.get(name);
    if (!node) return;
    if (node.parent && node.parent !== this.root) this.quat(node.parent, _qp);
    else _qp.identity();
    node.quaternion.copy(target).premultiply(_qp.invert());
  }

  /** Turn a bone so that `child` lies in direction `dir` from it. */
  aim(name: string, child: string, dir: THREE.Vector3) {
    const node = this.bones.get(name);
    if (!node || !this.bones.has(child)) return;
    const from = this.pos(child, _a).sub(this.pos(name, _b)).normalize();
    _q.setFromUnitVectors(from, _c.copy(dir).normalize());
    this.apply(node, _q);
  }

  aimAt(name: string, child: string, point: THREE.Vector3) {
    if (!this.bones.has(name)) return;
    this.aim(name, child, point.clone().sub(this.pos(name)));
  }

  capture(filter?: (name: string) => boolean): BonePose {
    const pose: BonePose = new Map();
    for (const [name, bone] of this.bones) {
      if (!filter || filter(name)) pose.set(bone, bone.quaternion.clone());
    }
    return pose;
  }

  restore(pose: BonePose) {
    for (const [bone, q] of pose) bone.quaternion.copy(q);
  }
}

/**
 * A damped spring on a rotation. Slightly under-damped springs give limbs
 * weight: they ease out of a pose, overshoot a touch and settle, and softer
 * ones further down a limb trail behind it.
 */
export class QuatSpring {
  readonly value = new THREE.Quaternion();
  private vx = 0;
  private vy = 0;
  private vz = 0;

  constructor(
    initial: THREE.Quaternion,
    private stiffness: number,
    private damping: number
  ) {
    this.value.copy(initial);
  }

  step(target: THREE.Quaternion, dt: number) {
    const k = this.stiffness * this.stiffness;
    const c = 2 * this.damping * this.stiffness;

    // Shortest rotation from the current value to the target, as an axis-angle vector
    _q.copy(this.value).invert().premultiply(target);
    if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);
    const s = Math.sqrt(Math.max(0, 1 - _q.w * _q.w));
    const scale = s < 1e-4 ? 2 : (2 * Math.acos(Math.min(1, _q.w))) / s;

    this.vx += (k * _q.x * scale - c * this.vx) * dt;
    this.vy += (k * _q.y * scale - c * this.vy) * dt;
    this.vz += (k * _q.z * scale - c * this.vz) * dt;

    const speed = Math.hypot(this.vx, this.vy, this.vz);
    if (speed > 1e-5) {
      _a.set(this.vx / speed, this.vy / speed, this.vz / speed);
      this.value.premultiply(_q.setFromAxisAngle(_a, speed * dt)).normalize();
    }
    return this.value;
  }
}

/** The same idea for a plain number. */
export class Spring {
  velocity = 0;
  constructor(
    public value: number,
    private stiffness: number,
    private damping = 1
  ) {}

  step(target: number, dt: number) {
    const k = this.stiffness * this.stiffness;
    const c = 2 * this.damping * this.stiffness;
    this.velocity += (k * (target - this.value) - c * this.velocity) * dt;
    this.value += this.velocity * dt;
    return this.value;
  }

  reset(value: number) {
    this.value = value;
    this.velocity = 0;
  }
}

export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;

export function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Small seeded generator, so idle behaviour is varied but reproducible. */
export function createRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
