import * as THREE from 'three';
import { AXIS_X, AXIS_Y, clamp, lerp, SIDES, smoothstep, Spring, type Side, type Skeleton } from './skeleton';

// Foot shape, measured from the model (metres, foot pointing along +Z)
const ANKLE_HEIGHT = 0.083;
const TOE_JOINT_HEIGHT = 0.044;
const BALL_AHEAD = 0.097;
const HEEL_BEHIND = 0.055;

const STANCE_HALF_WIDTH = 0.1;
const WALK_HALF_WIDTH = 0.055;
const STANCE_TOE_OUT = 0.24;
const MAX_REACH = 0.56;
/** Above this ground speed (m/s) the feet stop trying to keep up. */
const TOP_SPEED = 5.5;

interface Foot {
  side: Side;
  /** +1 for his left foot, -1 for his right. */
  sign: number;
  /** Ground position of the ankle, relative to the body, in scene axes. */
  x: number;
  z: number;
  yaw: number;
  swinging: boolean;
  t: number;
  duration: number;
  lift: number;
  fromX: number;
  fromZ: number;
  fromYaw: number;
  toX: number;
  toZ: number;
  toYaw: number;
  /** Heel-up (positive) or toe-up (negative) roll of the foot. */
  roll: number;
  height: number;
}

const _hip = new THREE.Vector3();
const _ankle = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _knee = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();

/**
 * Walks by placing feet. The ground slides past at `travel` metres per frame;
 * a planted foot moves with it, so it never skates. Swinging feet are aimed
 * at where the next step should land, legs are solved with two-bone IK, and
 * the hips ride on whatever the legs can reach. Faster ground turns the walk
 * into a jog. When the ground stops, he takes small steps to turn and settle.
 */
export class Locomotion {
  heading: number;
  speed = 0;
  /** 0 standing … 1 moving. */
  moving = 0;
  /** 0 walking … 1 running. */
  run = 0;
  /** Gait cycle, 0 … 1, left foot lifting off at `duty`. */
  phase = 0;

  private headingSpring: Spring;
  private speedSpring = new Spring(0, 11);
  private hipHeight: Spring;
  private hipSide = new Spring(0, 5);
  private feet: Record<Side, Foot>;
  private gait = false;
  private lastSpeed = 0;
  private lean = new Spring(0, 7);
  private readonly hipRest: THREE.Vector3;
  private readonly hipTarget: THREE.Vector3;
  private readonly hipToJoint: number;
  private readonly thigh: number;
  private readonly shin: number;
  private readonly footBind = new Map<Side, { quat: THREE.Quaternion; yaw: number }>();
  private readonly toeBind = new Map<Side, THREE.Quaternion>();

  constructor(
    private skeleton: Skeleton,
    initialHeading: number
  ) {
    this.heading = initialHeading;
    this.headingSpring = new Spring(initialHeading, 6.5, 0.95);
    this.hipRest = skeleton.bone('Hips')!.position.clone();
    this.hipHeight = new Spring(this.hipRest.y - 0.012, 20);

    this.hipTarget = this.hipRest.clone();
    const hip = skeleton.pos('LeftUpLeg');
    this.hipToJoint = this.hipRest.y - hip.y;
    const knee = skeleton.pos('LeftLeg');
    const ankle = skeleton.pos('LeftFoot');
    this.thigh = hip.distanceTo(knee);
    this.shin = knee.distanceTo(ankle);

    const foot = (side: Side): Foot => {
      const sign = side === 'Left' ? 1 : -1;
      const toe = skeleton.pos(`${side}ToeBase`).sub(skeleton.pos(`${side}Foot`));
      this.footBind.set(side, {
        quat: skeleton.quat(skeleton.bone(`${side}Foot`)!, new THREE.Quaternion()),
        yaw: Math.atan2(toe.x, toe.z),
      });
      this.toeBind.set(side, skeleton.bone(`${side}ToeBase`)!.quaternion.clone());
      const rest = { x: 0, z: 0, yaw: 0 };
      this.standing(sign, rest);
      return {
        side, sign, ...rest, swinging: false, t: 0, duration: 0.3, lift: 0.05,
        fromX: rest.x, fromZ: rest.z, fromYaw: rest.yaw,
        toX: rest.x, toZ: rest.z, toYaw: rest.yaw, roll: 0, height: 0,
      };
    };
    this.feet = { Left: foot('Left'), Right: foot('Right') };
  }

  /** Where a foot rests when he stands facing `heading`. */
  private standing(sign: number, out: { x: number; z: number; yaw: number }) {
    const side = sign * STANCE_HALF_WIDTH;
    // One foot a little ahead reads as relaxed rather than at attention
    const ahead = sign > 0 ? 0.045 : -0.02;
    const c = Math.cos(this.heading);
    const s = Math.sin(this.heading);
    out.x = side * c + ahead * s;
    out.z = -side * s + ahead * c;
    out.yaw = this.heading + sign * STANCE_TOE_OUT;
  }

  /**
   * @param travel ground distance covered this frame, metres, signed along scene +X
   * @param targetHeading where the body should face when standing or walking
   * @param weight which leg carries him while standing: -1 right … 1 left
   */
  update(dt: number, travel: number, targetHeading: number, weight: number) {
    const rawSpeed = dt > 0 ? Math.abs(travel) / dt : 0;
    this.speed = Math.max(0, this.speedSpring.step(Math.min(rawSpeed, TOP_SPEED * 1.4), dt));
    const v = Math.min(this.speed, TOP_SPEED);
    const slip = rawSpeed > TOP_SPEED ? TOP_SPEED / rawSpeed : 1;
    const ground = travel * slip;
    const direction = Math.sign(travel) || Math.sign(Math.sin(this.heading)) || 1;

    this.heading = this.headingSpring.step(targetHeading, dt);
    this.run = smoothstep(2.1, 3.4, v);

    if (!this.gait && v > 0.42) this.startGait(direction);
    else if (this.gait && v < 0.34) this.stopGait();
    this.moving += ((this.gait ? 1 : 0) - this.moving) * (1 - Math.exp(-9 * dt));

    for (const side of SIDES) if (!this.feet[side].swinging) this.feet[side].x -= ground;

    if (this.gait) this.stepGait(dt, v, direction);
    else this.stepStanding(dt);

    const accel = (v - this.lastSpeed) / Math.max(dt, 1e-3);
    this.lastSpeed = v;
    this.lean.step(clamp(accel * 0.012, -0.07, 0.09) + 0.035 * this.moving + 0.19 * this.run, dt);

    this.planHips(dt, weight);
  }

  /** Forward lean of the trunk, radians. */
  get forwardLean() {
    return this.lean.value;
  }

  /** Signed -1 … 1: positive while his left leg is forward. */
  get legSwing() {
    const c = Math.cos(this.heading);
    const s = Math.sin(this.heading);
    const ahead = (f: Foot) => f.x * s + f.z * c;
    return clamp((ahead(this.feet.Left) - ahead(this.feet.Right)) / 0.8, -1.2, 1.2) * this.moving;
  }

  /** How far each foot is off the ground, for the contact shadows. */
  footprint(side: Side) {
    return this.feet[side];
  }

  private startGait(direction: number) {
    this.gait = true;
    // The trailing foot lifts first
    const lead = (this.feet.Left.x - this.feet.Right.x) * direction;
    this.phase = lead > 0 ? 0.62 - 0.5 : 0.62;
    if (this.phase < 0) this.phase += 1;
  }

  private stopGait() {
    this.gait = false;
    for (const side of SIDES) {
      const foot = this.feet[side];
      if (foot.swinging) {
        const left = 1 - foot.t;
        this.beginSwing(foot, Math.max(0.14, left * 0.28), foot.height * 0.5);
      }
    }
  }

  private beginSwing(foot: Foot, duration: number, lift: number) {
    foot.swinging = true;
    foot.t = 0;
    foot.duration = duration;
    foot.lift = lift;
    foot.fromX = foot.x;
    foot.fromZ = foot.z;
    foot.fromYaw = foot.yaw;
  }

  private stepGait(dt: number, v: number, direction: number) {
    const cycle = clamp(0.72 + 0.56 * v, 0.8, 3.3);
    const cadence = v / cycle;
    const duty = lerp(0.62, 0.38, this.run);
    this.phase = (this.phase + cadence * dt) % 1;

    const reach = Math.min((cycle * duty) / 2, 0.46);
    const fx = direction;
    const effort = clamp(cycle / 1.35, 0.35, 1);

    for (const side of SIDES) {
      const foot = this.feet[side];
      let p = (this.phase + (side === 'Left' ? 0 : 0.5)) % 1;

      // Scroll speed is uneven; if a planted foot falls too far behind, lift it now
      const behind = -foot.x * fx;
      if (!foot.swinging && behind > MAX_REACH && p < duty) {
        foot.x = -MAX_REACH * fx;
        if (this.feet[side === 'Left' ? 'Right' : 'Left'].swinging === false || this.run > 0.3) {
          this.phase = (duty - (side === 'Left' ? 0 : 0.5) + 1) % 1;
          p = duty;
        }
      }

      if (p >= duty) {
        if (!foot.swinging) this.beginSwing(foot, 1, 0);
        const u = clamp((p - duty) / (1 - duty), 0, 1);
        foot.t = u;
        // Land ahead of the body, feet close to one line when moving
        const width = foot.sign * lerp(STANCE_HALF_WIDTH, WALK_HALF_WIDTH, this.moving);
        const c = Math.cos(this.heading);
        const s = Math.sin(this.heading);
        foot.toX = fx * reach + width * c;
        foot.toZ = -width * s;
        foot.toYaw = this.heading + foot.sign * 0.1;
        const e = u * u * (3 - 2 * u);
        foot.x = lerp(foot.fromX, foot.toX, e);
        foot.z = lerp(foot.fromZ, foot.toZ, e);
        foot.yaw = lerp(foot.fromYaw, foot.toYaw, e);
        const walkLift = 0.055 * Math.sin(Math.PI * Math.pow(u, 0.8));
        const runLift = 0.3 * Math.sin(Math.PI * Math.pow(u, 0.62));
        foot.height = lerp(walkLift, runLift, this.run) * effort;
        // Toe leaves last, then the foot flexes to clear the ground and meet it heel first
        const off = lerp(0.85, 1.15, this.run) * effort;
        const strike = lerp(-0.34, -0.04, this.run) * effort;
        foot.roll = lerp(off, strike, smoothstep(0.05, 0.82, u));
      } else {
        foot.swinging = false;
        foot.height = 0;
        const s = p / duty;
        const strike = lerp(-0.34, -0.04, this.run) * effort;
        const off = lerp(0.85, 1.15, this.run) * effort;
        foot.roll =
          strike * (1 - smoothstep(0, 0.16, s)) + off * Math.pow(smoothstep(0.52, 1, s), 1.4);
      }
    }
  }

  private stepStanding(dt: number) {
    const rest = { x: 0, z: 0, yaw: 0 };
    const other = (side: Side) => this.feet[side === 'Left' ? 'Right' : 'Left'];

    // Lift whichever foot is furthest from where it belongs, one at a time
    let worst: Foot | null = null;
    let worstError = 1;
    for (const side of SIDES) {
      const foot = this.feet[side];
      this.standing(foot.sign, rest);
      if (foot.swinging) {
        foot.toX = rest.x;
        foot.toZ = rest.z;
        foot.toYaw = rest.yaw;
        continue;
      }
      const error =
        Math.hypot(rest.x - foot.x, rest.z - foot.z) / 0.05 + Math.abs(rest.yaw - foot.yaw) / 0.3;
      if (error > worstError && !other(side).swinging) {
        worst = foot;
        worstError = error;
      }
    }
    if (worst) {
      this.standing(worst.sign, rest);
      const distance = Math.hypot(rest.x - worst.x, rest.z - worst.z);
      this.beginSwing(worst, clamp(0.22 + distance * 0.22, 0.22, 0.34), clamp(0.03 + distance * 0.1, 0.03, 0.08));
      worst.toX = rest.x;
      worst.toZ = rest.z;
      worst.toYaw = rest.yaw;
    }

    for (const side of SIDES) {
      const foot = this.feet[side];
      if (foot.swinging) {
        foot.t = Math.min(1, foot.t + dt / foot.duration);
        const e = foot.t * foot.t * (3 - 2 * foot.t);
        foot.x = lerp(foot.fromX, foot.toX, e);
        foot.z = lerp(foot.fromZ, foot.toZ, e);
        foot.yaw = lerp(foot.fromYaw, foot.toYaw, e);
        foot.height = Math.max(foot.lift, 0.03) * Math.sin(Math.PI * foot.t);
        foot.roll += (0.22 * Math.sin(Math.PI * foot.t) - foot.roll) * (1 - Math.exp(-18 * dt));
        if (foot.t >= 1) foot.swinging = false;
      } else {
        foot.height *= Math.exp(-20 * dt);
        foot.roll *= Math.exp(-14 * dt);
      }
    }
  }

  private planHips(dt: number, weight: number) {
    const c = Math.cos(this.heading);
    const s = Math.sin(this.heading);
    const reach = (this.thigh + this.shin) * 0.996;

    // Hips go as high as the planted legs allow, which gives the walk its rise and fall
    let height = this.hipRest.y - lerp(0.01, 0.018, this.moving);
    for (const side of SIDES) {
      const foot = this.feet[side];
      if (foot.swinging) continue;
      const ahead = foot.x * s + foot.z * c;
      const across = foot.x * c - foot.z * s - foot.sign * 0.072;
      const { up, forward } = rollOffset(foot.roll);
      const horizontal = Math.min(Math.hypot(ahead + forward, across), reach * 0.8);
      height = Math.min(height, up + Math.sqrt(reach * reach - horizontal * horizontal) + this.hipToJoint);
    }
    // Running: sink into the landing, float between steps
    const bounce = Math.cos(4 * Math.PI * (this.phase - 0.19));
    height -= this.run * (0.045 + 0.035 * bounce);

    // Standing: settle onto one leg. Walking: sway over the planted one
    const sway = Math.sin(2 * Math.PI * (this.phase - 0.06)) * 0.022 * (1 - 0.6 * this.run);
    const side = lerp(weight * 0.034, sway, this.moving);

    this.hipTarget.set(
      this.hipRest.x + this.hipSide.step(side, dt),
      this.hipHeight.step(height - Math.abs(weight) * 0.008 * (1 - this.moving), dt),
      this.hipRest.z
    );
  }

  /** Move the hips and solve the legs. Call after any rotation of the hips. */
  applyLegs() {
    this.skeleton.bone('Hips')!.position.copy(this.hipTarget);
    const c = Math.cos(this.heading);
    const s = Math.sin(this.heading);
    const k = this.skeleton;

    for (const side of SIDES) {
      const foot = this.feet[side];
      const { up, forward } = rollOffset(foot.roll);
      const yaw = foot.yaw - this.heading;
      const fx = Math.sin(yaw) * forward;
      const fz = Math.cos(yaw) * forward;
      _ankle.set(foot.x * c - foot.z * s + fx, up + foot.height, foot.x * s + foot.z * c + fz);

      k.pos(`${side}UpLeg`, _hip);
      _dir.copy(_ankle).sub(_hip);
      const a = this.thigh;
      const b = this.shin;
      const d = clamp(_dir.length(), Math.abs(a - b) + 0.05, (a + b) * 0.9995);
      _dir.normalize();

      // The knee bends the way the foot points, a little outwards
      _pole.set(Math.sin(yaw * 0.7) + foot.sign * 0.05, 0, Math.cos(yaw * 0.7));
      _pole.addScaledVector(_dir, -_pole.dot(_dir)).normalize();
      const along = (a * a - b * b + d * d) / (2 * d);
      const out = Math.sqrt(Math.max(0, a * a - along * along));
      _knee.copy(_hip).addScaledVector(_dir, along).addScaledVector(_pole, out);

      k.aim(`${side}UpLeg`, `${side}Leg`, _knee.clone().sub(_hip));
      _ankle.copy(_hip).addScaledVector(_dir, d);
      k.aim(`${side}Leg`, `${side}Foot`, _ankle.sub(_knee));

      const bind = this.footBind.get(side)!;
      _q.setFromAxisAngle(AXIS_Y, yaw - bind.yaw).multiply(bind.quat);
      // Roll about the foot's own left-right axis
      _dir.copy(AXIS_X).applyAxisAngle(AXIS_Y, yaw);
      _q.premultiply(_q2.setFromAxisAngle(_dir, foot.roll));
      k.orient(`${side}Foot`, _q);

      // The toes stay on the ground while the heel comes up
      const toe = k.bone(`${side}ToeBase`)!;
      toe.quaternion.copy(this.toeBind.get(side)!);
      const flat = foot.swinging ? 0.35 : 1;
      if (foot.roll > 0) k.rotate(`${side}ToeBase`, _dir, -foot.roll * flat);
    }
  }
}

/** Where the ankle goes when the foot rolls over its ball or back on its heel. */
function rollOffset(roll: number) {
  const s = Math.sin(roll);
  const c = Math.cos(roll);
  if (roll >= 0) {
    const above = ANKLE_HEIGHT - TOE_JOINT_HEIGHT;
    return {
      up: TOE_JOINT_HEIGHT + above * c + BALL_AHEAD * s,
      forward: BALL_AHEAD + above * s - BALL_AHEAD * c,
    };
  }
  return {
    up: ANKLE_HEIGHT * c - HEEL_BEHIND * s,
    forward: -HEEL_BEHIND + ANKLE_HEIGHT * s + HEEL_BEHIND * c,
  };
}
