import * as THREE from 'three';
import { AXIS_X, AXIS_Y, AXIS_Z, clamp, SIDES, smoothstep, type BonePose, type Side, type Skeleton } from './skeleton';

/** What the story asks him to do at a stop. */
export type Gesture =
  | 'greet'
  | 'remember'
  | 'proud'
  | 'point'
  | 'present'
  | 'explain'
  | 'laptop'
  | 'farewell'
  | 'beckon';

export type PoseName =
  | 'relaxed'
  | 'stride'
  | 'jog'
  | 'clasp'
  | 'wave'
  | 'chin'
  | 'recall'
  | 'hips'
  | 'tie'
  | 'point'
  | 'pointNear'
  | 'pointDown'
  | 'offerIn'
  | 'offerOut'
  | 'offerDown'
  | 'talkBoth'
  | 'talkLeft'
  | 'talkRight'
  | 'typing'
  | 'laptopRest'
  | 'welcome'
  | 'watch';

/** Where he looks: the visitor, the chapter card, up in thought, or down at his hands. */
export type Look = 'viewer' | 'card' | 'up' | 'hands' | 'ahead';

export interface Beat {
  pose: PoseName;
  seconds: number;
  look: Look;
  /** 0 … 1 */
  smile?: number;
  brow?: number;
  talk?: boolean;
  /** Weight on his left (1) or right (-1) leg. */
  lean?: number;
  /** Turn of the chest towards the card, radians. */
  turn?: number;
  nod?: boolean;
}

/** Each gesture plays its opening beats once, then cycles from `loop`. */
export const GESTURES: Record<Gesture, { beats: Beat[]; loop: number }> = {
  greet: {
    loop: 1,
    beats: [
      { pose: 'wave', seconds: 2.8, look: 'viewer', smile: 0.75, brow: 0.35, talk: true, lean: 0.6 },
      { pose: 'clasp', seconds: 3.6, look: 'viewer', smile: 0.4, lean: -0.7 },
      { pose: 'offerOut', seconds: 2.4, look: 'card', smile: 0.35, talk: true, lean: 0.4, turn: 0.12 },
      { pose: 'clasp', seconds: 3.4, look: 'viewer', smile: 0.45, lean: 0.8 },
      { pose: 'wave', seconds: 2.4, look: 'viewer', smile: 0.7, brow: 0.3, lean: 0.5 },
    ],
  },
  remember: {
    loop: 0,
    beats: [
      { pose: 'chin', seconds: 3.2, look: 'up', smile: 0.05, brow: 0.5, lean: -0.9 },
      { pose: 'chin', seconds: 1.4, look: 'card', smile: 0.15, lean: -0.9 },
      { pose: 'recall', seconds: 2.6, look: 'viewer', smile: 0.45, brow: 0.3, talk: true, lean: -0.4, nod: true },
    ],
  },
  proud: {
    loop: 0,
    beats: [
      { pose: 'hips', seconds: 3.4, look: 'card', smile: 0.4, lean: 0.8 },
      { pose: 'hips', seconds: 1.8, look: 'viewer', smile: 0.6, lean: 0.8, nod: true },
      { pose: 'tie', seconds: 2.3, look: 'viewer', smile: 0.35, brow: 0.2, lean: -0.3 },
      { pose: 'clasp', seconds: 2.4, look: 'viewer', smile: 0.4, lean: -0.7 },
    ],
  },
  point: {
    loop: 0,
    beats: [
      { pose: 'point', seconds: 2.6, look: 'card', smile: 0.25, brow: 0.3, lean: 0.7, turn: 0.18 },
      { pose: 'pointNear', seconds: 2.4, look: 'viewer', smile: 0.4, talk: true, lean: 0.4, turn: 0.08, nod: true },
      { pose: 'clasp', seconds: 2.6, look: 'viewer', smile: 0.35, lean: -0.6 },
    ],
  },
  present: {
    loop: 1,
    beats: [
      { pose: 'offerIn', seconds: 0.55, look: 'viewer', smile: 0.2, brow: 0.3, lean: -0.3 },
      { pose: 'offerOut', seconds: 3, look: 'card', smile: 0.25, talk: true, lean: 0.7, turn: 0.16 },
      { pose: 'chin', seconds: 2.8, look: 'card', smile: 0.05, brow: 0.45, lean: -0.7 },
      { pose: 'talkBoth', seconds: 2.2, look: 'viewer', smile: 0.3, brow: 0.3, talk: true, lean: 0.2 },
    ],
  },
  explain: {
    loop: 0,
    beats: [
      { pose: 'talkBoth', seconds: 1.3, look: 'viewer', smile: 0.35, brow: 0.35, talk: true, lean: 0.4 },
      { pose: 'talkRight', seconds: 1.1, look: 'viewer', smile: 0.3, talk: true, lean: 0.4 },
      { pose: 'talkLeft', seconds: 1.3, look: 'card', smile: 0.3, brow: 0.25, talk: true, lean: 0.7, turn: 0.1 },
      { pose: 'offerOut', seconds: 1.8, look: 'card', smile: 0.35, talk: true, lean: 0.7, turn: 0.14 },
      { pose: 'clasp', seconds: 2.2, look: 'viewer', smile: 0.5, lean: -0.6, nod: true },
    ],
  },
  laptop: {
    loop: 0,
    beats: [
      { pose: 'typing', seconds: 3.8, look: 'hands', smile: 0.12, lean: -0.6 },
      { pose: 'laptopRest', seconds: 1.8, look: 'viewer', smile: 0.5, brow: 0.3, lean: -0.6, nod: true },
      { pose: 'typing', seconds: 3, look: 'hands', smile: 0.1, lean: 0.6 },
      { pose: 'laptopRest', seconds: 1.4, look: 'card', smile: 0.3, lean: 0.6 },
    ],
  },
  farewell: {
    loop: 0,
    beats: [
      { pose: 'welcome', seconds: 3.4, look: 'viewer', smile: 0.7, brow: 0.3, talk: true, lean: -0.5 },
      { pose: 'clasp', seconds: 2.6, look: 'viewer', smile: 0.5, lean: 0.7 },
      { pose: 'wave', seconds: 2.8, look: 'viewer', smile: 0.75, brow: 0.3, lean: 0.4 },
      { pose: 'clasp', seconds: 2.4, look: 'card', smile: 0.4, lean: -0.6 },
    ],
  },
  // Played over a stop when the visitor has paused: "shall we?"
  beckon: {
    loop: 2,
    beats: [
      { pose: 'offerIn', seconds: 0.5, look: 'viewer', smile: 0.45, brow: 0.3, lean: -0.3 },
      { pose: 'offerOut', seconds: 1.7, look: 'card', smile: 0.5, lean: 0.7, turn: 0.22 },
      { pose: 'clasp', seconds: 3.2, look: 'viewer', smile: 0.45, lean: -0.6 },
      { pose: 'watch', seconds: 2, look: 'hands', smile: 0.2, brow: 0.2, lean: 0.4 },
      { pose: 'clasp', seconds: 3.4, look: 'viewer', smile: 0.5, lean: 0.7 },
      { pose: 'offerOut', seconds: 2, look: 'card', smile: 0.45, lean: 0.7, turn: 0.2 },
    ],
  },
};

/** On portrait screens the card is below him, so he gestures down to it. */
export const WHEN_CARD_BELOW: Partial<Record<PoseName, PoseName>> = {
  point: 'pointDown',
  offerOut: 'offerDown',
};

const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'] as const;
const CURL = [0.55, 0.85, 0.6];

interface ArmSpec {
  /** Direction of the upper arm. x points away from the body on either side. */
  upper: [number, number, number];
  /** Direction of the forearm, or a point for the wrist to go towards. */
  fore?: [number, number, number];
  wristAt?: THREE.Vector3 | (() => THREE.Vector3);
  /** Direction the palm faces. */
  palm?: [number, number, number];
  /** Direction of the hand; follows the forearm when left out. */
  hand?: [number, number, number];
  /** Curl per finger, index to pinky: 0 straight … 1 fist. */
  fingers?: [number, number, number, number];
  /** 0 spread … 1 folded in alongside the fingers. */
  thumb?: number;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Solves the pose library once from the model's own proportions. */
export class PoseLibrary {
  readonly poses = new Map<PoseName, BonePose>();
  readonly armBones: string[];

  constructor(private k: Skeleton) {
    this.armBones = [...k.bones.keys()].filter((n) => /(Shoulder|Arm|Hand)/.test(n));
    const chinPoint = k.pos('Head').add(v(-0.012, -0.045, 0.125));
    const chest = k.pos('Spine2');
    const hips = k.pos('Hips');

    const relaxed: ArmSpec = {
      upper: [0.17, -1, -0.02],
      fore: [0.06, -1, 0.26],
      palm: [-1, 0, -0.15],
      fingers: [0.28, 0.34, 0.4, 0.46],
      thumb: 0.85,
    };
    // Left hand cupped under the other elbow, wherever that ends up
    const chinSupport: ArmSpec = {
      upper: [0.1, -1, 0.3],
      wristAt: () => k.pos('RightForeArm').add(v(0.085, -0.045, 0.055)),
      palm: [0.1, 1, -0.35],
      hand: [-0.97, 0.05, -0.2],
      fingers: [0.42, 0.46, 0.5, 0.54],
      thumb: 0.35,
    };
    const open: [number, number, number, number] = [0.08, 0.14, 0.2, 0.26];

    this.add('relaxed', relaxed, relaxed);
    // Hands while walking and running: loosely closed, then half-made fists
    const stride: ArmSpec = { ...relaxed, palm: [-1, 0, -0.55], fingers: [0.42, 0.48, 0.54, 0.6], thumb: 0.9 };
    this.add('stride', stride, stride);
    const jog: ArmSpec = { ...relaxed, palm: [-1, 0, -0.1], fingers: [0.72, 0.76, 0.8, 0.84], thumb: 1 };
    this.add('jog', jog, jog);

    // Hands held together in front, the way a host waits
    this.add(
      'clasp',
      { upper: [0.2, -1, 0.1], wristAt: v(0.085, 0.975, 0.195), palm: [-0.5, 0.25, -1], hand: [-0.72, -0.66, 0.1], fingers: [0.42, 0.45, 0.48, 0.5], thumb: 0.3 },
      { upper: [0.2, -1, 0.1], wristAt: v(-0.09, 0.99, 0.225), palm: [-0.5, 0.2, -1], hand: [-0.78, -0.58, 0.05], fingers: [0.5, 0.52, 0.55, 0.58], thumb: 0.3 }
    );

    this.add('wave', relaxed, {
      upper: [0.86, -0.3, 0.36],
      fore: [0.3, 1, 0.24],
      palm: [0, 0.05, 1],
      hand: [0.08, 1, 0.12],
      fingers: [0.03, 0.05, 0.1, 0.16],
      thumb: 0.05,
    });

    this.add('chin', chinSupport, {
      upper: [0.12, -0.86, 0.5],
      wristAt: chinPoint.clone().add(v(-0.035, -0.105, 0.012)),
      palm: [-0.35, 0.1, -1],
      hand: [-0.42, 0.86, -0.12],
      fingers: [0.28, 0.78, 0.9, 0.95],
      thumb: 0.15,
    });
    this.add('recall', chinSupport, {
      upper: [0.24, -0.86, 0.46],
      fore: [0.42, 0.62, 0.82],
      palm: [-0.35, 0.75, 0.35],
      fingers: open,
      thumb: 0.1,
    });

    const onHip = (side: number): ArmSpec => ({
      upper: [0.72, -0.72, -0.3],
      wristAt: hips.clone().add(v(side * 0.185, 0.115, -0.005)),
      palm: [-1, 0.1, 0.15],
      hand: [-0.35, -0.42, 0.85],
      fingers: [0.3, 0.34, 0.4, 0.46],
      thumb: 0.1,
    });
    this.add('hips', onHip(1), onHip(-1));

    // Straightening his tie
    this.add(
      'tie',
      { upper: [0.24, -0.95, 0.3], wristAt: chest.clone().add(v(0.085, -0.075, 0.2)), palm: [-0.6, 0.1, -1], hand: [-0.8, 0.45, -0.12], fingers: [0.42, 0.5, 0.62, 0.7], thumb: 0.7 },
      { upper: [0.34, -0.9, 0.36], wristAt: chest.clone().add(v(-0.1, 0.085, 0.175)), palm: [-0.5, 0.1, -1], hand: [-0.75, 0.6, -0.2], fingers: [0.45, 0.55, 0.65, 0.72], thumb: 0.7 }
    );

    this.add(
      'point',
      { upper: [0.88, -0.14, 0.42], fore: [0.94, 0.14, 0.34], palm: [0.1, -0.7, 0.6], hand: [1, 0.12, 0.26], fingers: [0, 0.82, 0.9, 0.95], thumb: 0.75 },
      relaxed
    );
    this.add(
      'pointNear',
      { upper: [0.4, -0.88, 0.32], fore: [0.8, 0.42, 0.55], palm: [0.15, -0.35, 0.9], fingers: [0.04, 0.8, 0.9, 0.95], thumb: 0.7 },
      relaxed
    );

    this.add(
      'pointDown',
      { upper: [0.52, -0.82, 0.36], fore: [0.42, -0.68, 0.62], palm: [-0.3, -0.5, -0.8], hand: [0.34, -0.84, 0.46], fingers: [0, 0.82, 0.9, 0.95], thumb: 0.75 },
      relaxed
    );

    this.add(
      'offerIn',
      { upper: [0.16, -0.94, 0.34], fore: [-0.2, 0.3, 0.95], palm: [-0.2, 0.9, -0.35], fingers: [0.15, 0.2, 0.26, 0.32], thumb: 0.3 },
      relaxed
    );
    this.add(
      'offerOut',
      { upper: [0.56, -0.78, 0.36], fore: [0.86, 0.14, 0.5], palm: [0.05, 0.95, 0.35], hand: [0.95, 0.04, 0.42], fingers: open, thumb: 0.05 },
      relaxed
    );

    this.add(
      'offerDown',
      { upper: [0.5, -0.85, 0.24], fore: [0.68, -0.44, 0.6], palm: [0.1, 0.5, 0.85], hand: [0.62, -0.62, 0.5], fingers: open, thumb: 0.05 },
      relaxed
    );

    const talk = (lift: number): ArmSpec => ({
      upper: [0.3, -0.92, 0.26 + lift * 0.14],
      fore: [0.3, 0.12 + lift * 0.5, 0.92],
      palm: [-0.45, 0.85, 0.05],
      fingers: [0.14, 0.2, 0.28, 0.34],
      thumb: 0.12,
    });
    this.add('talkBoth', talk(0.35), talk(0.35));
    this.add('talkLeft', talk(0.75), talk(-0.35));
    this.add('talkRight', talk(-0.35), talk(0.75));

    // The laptop lies along his left forearm; the right hand types
    const carry: ArmSpec = {
      upper: [0.1, -0.98, 0.18],
      fore: [-0.3, 0.02, 0.95],
      palm: [-0.05, 1, 0],
      hand: [-0.42, 0, 0.9],
      fingers: [0.12, 0.12, 0.12, 0.12],
      thumb: 0,
    };
    this.add('typing', carry, {
      upper: [0.3, -0.93, 0.24],
      fore: [-0.46, 0.2, 0.9],
      palm: [0, -1, -0.12],
      hand: [-0.42, -0.16, 0.9],
      fingers: [0.4, 0.42, 0.44, 0.46],
      thumb: 0.3,
    });
    this.add('laptopRest', carry, {
      upper: [0.24, -0.96, 0.2],
      fore: [-0.08, 0.42, 0.9],
      palm: [-0.6, 0.45, -0.2],
      fingers: [0.2, 0.26, 0.32, 0.38],
      thumb: 0.2,
    });

    // Arms open: come in, let's talk
    const welcome: ArmSpec = {
      upper: [0.5, -0.86, 0.16],
      fore: [0.82, 0.02, 0.56],
      palm: [0.1, 0.72, 0.68],
      hand: [0.88, -0.02, 0.5],
      fingers: open,
      thumb: 0.05,
    };
    this.add('welcome', welcome, welcome);

    this.add(
      'watch',
      { upper: [0.22, -0.82, 0.5], fore: [-0.86, 0.3, 0.42], palm: [-0.1, -0.75, -0.6], hand: [-0.95, 0.12, 0.3], fingers: [0.45, 0.5, 0.55, 0.6], thumb: 0.5 },
      relaxed
    );

    k.restore(k.bind);
  }

  private add(name: PoseName, left: ArmSpec, right: ArmSpec) {
    this.k.restore(this.k.bind);
    this.arm('Right', right);
    this.arm('Left', left);
    this.poses.set(name, this.k.capture((n) => this.armBones.includes(n)));
  }

  private arm(side: Side, spec: ArmSpec) {
    const { k } = this;
    const s = side === 'Left' ? 1 : -1;
    const dir = (d: [number, number, number]) => v(d[0] * s, d[1], d[2]).normalize();
    const upper = dir(spec.upper);

    // The collarbone rises and comes forward with the arm
    k.rotate(`${side}Shoulder`, AXIS_Z, s * (smoothstep(-0.75, 0.7, upper.y) * 0.5 - 0.06));
    k.rotate(`${side}Shoulder`, AXIS_Y, -s * clamp(upper.z, -0.4, 0.8) * 0.28);

    k.aim(`${side}Arm`, `${side}ForeArm`, upper);
    if (spec.wristAt) this.reach(side, typeof spec.wristAt === 'function' ? spec.wristAt() : spec.wristAt, s);
    else k.aim(`${side}ForeArm`, `${side}Hand`, dir(spec.fore ?? spec.upper));
    if (spec.palm) this.turnPalm(side, dir(spec.palm));
    if (spec.hand) {
      k.aim(`${side}Hand`, `${side}HandMiddle1`, dir(spec.hand));
    }
    this.curl(side, spec.fingers ?? [0.2, 0.25, 0.3, 0.35], spec.thumb ?? 0.4);
  }

  /** Two-bone reach: keep the elbow roughly where the upper arm put it, bring the wrist to a point. */
  private reach(side: Side, target: THREE.Vector3, s: number) {
    const { k } = this;
    const shoulder = k.pos(`${side}Arm`);
    const elbow = k.pos(`${side}ForeArm`);
    const wrist = k.pos(`${side}Hand`);
    const a = shoulder.distanceTo(elbow);
    const b = elbow.distanceTo(wrist);
    const toTarget = target.clone().sub(shoulder);
    const d = clamp(toTarget.length(), Math.abs(a - b) + 0.02, (a + b) * 0.998);
    toTarget.normalize();
    const pole = elbow.sub(shoulder).add(v(s * 0.02, -0.02, 0));
    pole.addScaledVector(toTarget, -pole.dot(toTarget)).normalize();
    const along = (a * a - b * b + d * d) / (2 * d);
    const out = Math.sqrt(Math.max(0, a * a - along * along));
    const newElbow = shoulder.clone().addScaledVector(toTarget, along).addScaledVector(pole, out);
    k.aimAt(`${side}Arm`, `${side}ForeArm`, newElbow);
    k.aimAt(`${side}ForeArm`, `${side}Hand`, shoulder.addScaledVector(toTarget, d));
  }

  private palmNormal(side: Side) {
    const { k } = this;
    const hand = k.pos(`${side}Hand`);
    const along = k.pos(`${side}HandMiddle1`).sub(hand);
    const across = k.pos(`${side}HandPinky1`).sub(k.pos(`${side}HandIndex1`));
    const n = along.cross(across).normalize();
    return side === 'Left' ? n.negate() : n;
  }

  /** Twist the forearm so the palm faces `goal`, spread over its twist bones. */
  private turnPalm(side: Side, goal: THREE.Vector3) {
    const { k } = this;
    const axis = k.pos(`${side}Hand`).sub(k.pos(`${side}ForeArm`)).normalize();
    const palm = this.palmNormal(side);
    const target = goal.clone();
    target.addScaledVector(axis, -target.dot(axis));
    palm.addScaledVector(axis, -palm.dot(axis));
    if (target.lengthSq() < 1e-5 || palm.lengthSq() < 1e-5) return;
    target.normalize();
    palm.normalize();
    const angle = Math.atan2(palm.clone().cross(target).dot(axis), palm.dot(target));
    const share = k.has(`${side}ForeArm1`, `${side}ForeArm2`)
      ? [[`${side}ForeArm`, 0.34], [`${side}ForeArm1`, 0.33], [`${side}ForeArm2`, 0.33]]
      : [[`${side}ForeArm`, 1]];
    for (const [bone, part] of share) k.rotate(bone as string, axis, angle * (part as number));
  }

  private curl(side: Side, fingers: [number, number, number, number], thumb: number) {
    const { k } = this;
    if (!k.has(`${side}HandMiddle1`, `${side}HandIndex1`, `${side}HandPinky1`)) return;
    const palm = this.palmNormal(side);
    const along = k.pos(`${side}HandMiddle1`).sub(k.pos(`${side}Hand`)).normalize();
    // Knuckles bend about one axis across the hand
    const axis = along.clone().cross(palm).normalize();
    FINGERS.forEach((finger, f) => {
      CURL.forEach((amount, i) => {
        k.rotate(`${side}Hand${finger}${i + 1}`, axis, amount * 1.55 * fingers[f]);
      });
    });
    const across = k.pos(`${side}HandIndex1`).sub(k.pos(`${side}HandPinky1`)).normalize();
    // The thumb folds towards the fingers and slightly under the palm
    const fold = across.clone().negate().multiplyScalar(0.55).add(along.clone().multiplyScalar(0.6)).add(palm.clone().multiplyScalar(0.35));
    for (let i = 1; i <= 3; i++) {
      const a = `${side}HandThumb${i}`;
      const b = `${side}HandThumb${i + 1}`;
      if (!k.has(a, b)) continue;
      const direction = k.pos(b).sub(k.pos(a)).normalize();
      const bend = direction.clone().cross(fold);
      if (bend.lengthSq() > 1e-6) k.rotate(a, bend.normalize(), thumb * [0.5, 0.35, 0.3][i - 1]);
    }
  }
}

export { AXIS_X, SIDES };
