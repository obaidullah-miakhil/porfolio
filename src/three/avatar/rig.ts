import * as THREE from 'three';
import { Face } from './face';
import { GESTURES, PoseLibrary, WHEN_CARD_BELOW, type Beat, type Gesture, type Look, type PoseName } from './gestures';
import { Locomotion } from './locomotion';
import {
  AXIS_X,
  AXIS_Y,
  AXIS_Z,
  clamp,
  createRandom,
  lerp,
  QuatSpring,
  SIDES,
  Skeleton,
  smoothstep,
  Spring,
} from './skeleton';

/** Body heading while standing: turned a little towards the chapter card. */
const STAND_HEADING = 0.34;
/** Heading while walking: nearly side-on, still showing his face. */
const WALK_HEADING = 1.33;
const MAX_STEP = 1 / 50;

const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'] as const;

export interface RigInput {
  /** Ground covered since the last frame in metres, positive walking towards +X. */
  travel: number;
  gesture: Gesture;
  /** Direction of the pointer from his eyes, radians, or null when there is none. */
  pointer: { yaw: number; pitch: number } | null;
  /** Direction of something beside him worth a look. */
  notice: { yaw: number; pitch: number } | null;
  /** The chapter card is under him rather than at his side. */
  cardBelow: boolean;
}

/** Softer, looser springs further down the arm make the hand arrive last. */
function springFor(bone: string): [number, number] {
  if (/Shoulder/.test(bone)) return [9.5, 0.95];
  if (/(Left|Right)Arm/.test(bone)) return [9, 0.84];
  if (/ForeArm$/.test(bone)) return [9.5, 0.74];
  if (/ForeArm/.test(bone)) return [10, 0.85];
  if (/Hand$/.test(bone)) return [11, 0.62];
  return [12.5, 0.85];
}

/** Brings the pieces together: legs, torso, arms, head, eyes and face. */
export class AvatarRig {
  readonly skeleton: Skeleton;
  readonly locomotion: Locomotion;
  /** 0 … 1, how far the laptop is out. */
  laptop = 0;

  private face: Face;
  private library: PoseLibrary;
  private armSprings: { bone: THREE.Object3D; name: string; spring: QuatSpring }[] = [];
  private random = createRandom(7);

  private time = 0;
  private gesture: Gesture = 'greet';
  private beats: Beat[] = GESTURES.greet.beats;
  private beatLoop = GESTURES.greet.loop;
  private beat = 0;
  private beatTime = -0.35;
  private beatLength = 0;
  private override: Beat[] | null = null;
  private walkingSide = 1;

  private weight = new Spring(0.5, 2.6, 1);
  private chestYaw = new Spring(0, 5.5, 0.9);
  private headYaw = new Spring(0, 7.5, 0.86);
  private headPitch = new Spring(0, 7, 0.86);
  private headRoll = new Spring(0, 5, 0.9);
  private eyeYaw = new Spring(0, 34, 1);
  private eyePitch = new Spring(0, 34, 1);
  private nod = new Spring(0, 11, 0.5);
  private poseWeight = { wave: new Spring(0, 7), typing: new Spring(0, 7), chin: new Spring(0, 6), talk: new Spring(0, 5) };
  private laptopSpring = new Spring(0, 6.5, 0.85);
  private saccade = { x: 0, y: 0, next: 0 };
  private lastGaze = 0;
  private breath = 0;
  private effort = 0;
  private pointerPull = new Spring(0, 3);

  constructor(root: THREE.Object3D) {
    this.skeleton = new Skeleton(root);
    this.face = new Face(root);
    this.library = new PoseLibrary(this.skeleton);
    this.locomotion = new Locomotion(this.skeleton, STAND_HEADING);
    const start = this.library.poses.get('relaxed')!;
    for (const name of this.library.armBones) {
      const bone = this.skeleton.bone(name)!;
      this.armSprings.push({ bone, name, spring: new QuatSpring(start.get(bone)!, ...springFor(name)) });
    }
    this.beatLength = this.beats[0].seconds;
  }

  static supports(root: THREE.Object3D) {
    const k = new Skeleton(root);
    return k.has('Hips', 'Spine', 'Head', 'LeftArm', 'RightArm', 'LeftUpLeg', 'RightUpLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase');
  }

  /** A one-off reply to being clicked: a quick wave and a smile. */
  react() {
    if (this.locomotion.moving > 0.3) return;
    this.override = [
      { pose: 'wave', seconds: 1.9, look: 'viewer', smile: 0.85, brow: 0.45, talk: true, lean: 0.4, nod: true },
    ];
    this.beatTime = 0;
    this.nod.velocity += 1.6;
  }

  update(dt: number, input: RigInput) {
    const steps = Math.max(1, Math.ceil(Math.min(dt, 0.1) / MAX_STEP));
    const h = Math.min(dt, 0.1) / steps;
    for (let i = 0; i < steps; i++) this.simulate(h, input, input.travel / steps);
    this.apply();
  }

  // ------------------------------------------------------------ simulation

  private current(): Beat {
    return this.override ? this.override[0] : this.beats[this.beat];
  }

  private simulate(dt: number, input: RigInput, travel: number) {
    this.time += dt;
    const loco = this.locomotion;

    if (input.gesture !== this.gesture) {
      this.gesture = input.gesture;
      this.beats = GESTURES[input.gesture].beats;
      this.beatLoop = GESTURES[input.gesture].loop;
      this.override = null;
      this.startBeat(0, -0.1);
    }

    // Beats only run while he stands; arriving somewhere starts them over
    const walking = loco.moving > 0.45;
    if (walking) {
      this.override = null;
      if (this.beat !== 0 || this.beatTime > -0.2) this.startBeat(0, -0.25);
    } else {
      this.beatTime += dt;
      if (this.beatTime > (this.override ? this.override[0].seconds : this.beatLength)) {
        if (this.override) {
          this.override = null;
          this.startBeat(Math.min(this.beatLoop, this.beats.length - 1), 0);
        } else {
          this.startBeat(this.beat + 1 < this.beats.length ? this.beat + 1 : this.beatLoop, 0);
        }
      }
    }
    const beat = this.current();
    const active = !walking && this.beatTime >= 0;
    const pose: PoseName = active
      ? ((input.cardBelow && WHEN_CARD_BELOW[beat.pose]) || beat.pose)
      : loco.moving < 0.4
        ? 'relaxed'
        : loco.run > 0.4
          ? 'jog'
          : 'stride';

    // Legs
    if (Math.abs(travel) / dt > 0.25) this.walkingSide = Math.sign(travel);
    const heading = loco.speed > 0.38 ? WALK_HEADING * this.walkingSide : STAND_HEADING;
    this.weight.step(active ? (beat.lean ?? 0) : 0.3, dt);
    loco.update(dt, travel, heading, this.weight.value * (1 - loco.moving));

    this.effort += (loco.run - this.effort) * (1 - Math.exp(-(loco.run > this.effort ? 1.2 : 0.35) * dt));
    this.breath += dt * lerp(1.55, 4.2, this.effort);

    // Arms
    const target = this.library.poses.get(pose)!;
    for (const { bone, spring } of this.armSprings) spring.step(target.get(bone)!, dt);
    this.poseWeight.wave.step(pose === 'wave' ? 1 : 0, dt);
    this.poseWeight.typing.step(pose === 'typing' ? 1 : 0, dt);
    this.poseWeight.chin.step(pose === 'chin' ? 1 : 0, dt);
    this.poseWeight.talk.step(active && beat.talk ? 1 : 0, dt);
    this.laptop = clamp(this.laptopSpring.step(this.gesture === 'laptop' && !walking ? 1 : 0, dt), 0, 1.04);

    this.simulateGaze(dt, beat, active, input);

    this.face.update(this.time, dt, {
      smile: active ? (beat.smile ?? 0.25) : 0.28 + loco.run * 0.25,
      brow: active ? (beat.brow ?? 0.05) : 0.05 + loco.run * 0.2,
      talk: active && Boolean(beat.talk),
      eyeYaw: this.eyeYaw.value,
      eyePitch: this.eyePitch.value,
    });
  }

  private startBeat(index: number, delay: number) {
    this.beat = index;
    this.beatTime = delay;
    // A little variation keeps the loop from ticking like a clock
    this.beatLength = this.beats[index].seconds * (0.9 + this.random() * 0.25);
    if (this.beats[index].nod && delay === 0) this.nod.velocity += 1.5;
  }

  private simulateGaze(dt: number, beat: Beat, active: boolean, { pointer, notice, cardBelow }: RigInput) {
    const loco = this.locomotion;
    const heading = loco.heading;
    let look: Look = active ? beat.look : 'viewer';
    if (loco.moving > 0.4) {
      // A guide checks that you're still with him
      const glance = (this.time % 2.9) < 0.95 && loco.run < 0.4;
      look = glance ? 'viewer' : 'ahead';
    }

    // Directions in the scene: 0 faces the visitor, positive towards the card
    let yaw = 0;
    let pitch = 0.07;
    if (look === 'card') [yaw, pitch] = cardBelow ? [0.5, 0.46] : [0.98, 0.04];
    else if (look === 'up') [yaw, pitch] = [0.62, -0.34];
    else if (look === 'hands') [yaw, pitch] = [heading + (beat.pose === 'watch' ? 0.3 : 0.06), 0.56];
    else if (look === 'ahead') [yaw, pitch] = [heading, 0.02];

    const noticed = notice !== null && loco.moving < 0.4;
    if (noticed) [yaw, pitch] = [clamp(notice.yaw, -1.1, 1.1), clamp(notice.pitch, -0.4, 0.6)];

    // When he looks at the visitor, his eyes follow the pointer
    const follow = this.pointerPull.step(look === 'viewer' && pointer && !noticed ? 1 : 0, dt);
    if (pointer) {
      yaw += clamp(pointer.yaw, -0.75, 0.95) * follow;
      pitch += clamp(pointer.pitch, -0.3, 0.42) * follow;
    }

    // Eyes never hold perfectly still
    if (this.time > this.saccade.next) {
      const wide = this.random() < 0.2;
      this.saccade.x = (this.random() - 0.5) * (wide ? 0.16 : 0.05);
      this.saccade.y = (this.random() - 0.5) * (wide ? 0.07 : 0.025);
      this.saccade.next = this.time + 0.35 + this.random() * 1.5;
    }

    const relative = clamp(wrapAngle(yaw - heading), -1.35, 1.2);
    if (Math.abs(relative - this.lastGaze) > 0.4) this.face.blinkSoon(this.time);
    this.lastGaze = relative;

    // The chest gives a little, the head most, the eyes jump ahead of both
    this.chestYaw.step((active ? (beat.turn ?? 0) : 0) + relative * 0.13, dt);
    const headGoal = clamp(relative * 0.76, -0.86, 0.82);
    this.headYaw.step(headGoal, dt);
    this.headPitch.step(pitch * 0.72, dt);
    const thinking = active && beat.pose === 'chin' ? 0.09 : 0;
    const friendly = active && (beat.smile ?? 0) > 0.55 ? 0.07 : 0;
    this.headRoll.step(thinking + friendly - relative * 0.05, dt);
    this.nod.step(0, dt);
    this.eyeYaw.step(clamp(relative + this.saccade.x - this.headYaw.value - this.chestYaw.value * 0.5, -0.5, 0.5), dt);
    this.eyePitch.step(clamp(pitch + this.saccade.y - this.headPitch.value, -0.3, 0.32), dt);
  }

  // ----------------------------------------------------------- application

  private apply() {
    const k = this.skeleton;
    const loco = this.locomotion;
    const t = this.time;
    const still = 1 - loco.moving;
    const weight = this.weight.value * still;
    const swing = loco.legSwing;

    k.restore(k.bind);
    for (const { bone, spring } of this.armSprings) bone.quaternion.copy(spring.value);

    // Hips lead the legs; the chest turns the other way
    const hipYaw = -0.17 * swing;
    const hipRoll = 0.05 * weight + Math.sin(2 * Math.PI * (loco.phase - 0.06)) * -0.03 * loco.moving;
    k.rotate('Hips', AXIS_Y, hipYaw);
    k.rotate('Hips', AXIS_Z, hipRoll);
    k.rotate('Hips', AXIS_X, loco.forwardLean * 0.35);
    loco.applyLegs();

    const breath = Math.sin(this.breath);
    const breathDepth = lerp(1, 2.4, this.effort);
    const lean = loco.forwardLean * 0.65;
    const drift = Math.sin(t * 0.41) * 0.012 * still;
    const chestYaw = this.chestYaw.value - hipYaw + 0.2 * swing + Math.sin(t * 0.33) * 0.015 * still;
    const chestRoll = -hipRoll * 1.25 - weight * 0.012 + drift;
    k.rotate('Spine', AXIS_Z, chestRoll * 0.45);
    k.rotate('Spine', AXIS_Y, chestYaw * 0.3);
    k.rotate('Spine', AXIS_X, lean * 0.5);
    k.rotate('Spine1', AXIS_Z, chestRoll * 0.3);
    k.rotate('Spine1', AXIS_Y, chestYaw * 0.35);
    k.rotate('Spine1', AXIS_X, lean * 0.3 - breath * 0.008 * breathDepth);
    k.rotate('Spine2', AXIS_Z, chestRoll * 0.25);
    k.rotate('Spine2', AXIS_Y, chestYaw * 0.35);
    k.rotate('Spine2', AXIS_X, lean * 0.2 - breath * 0.012 * breathDepth);

    this.applyArms(t, breath * breathDepth, swing, still);

    // Head: undo the trunk's lean, add gaze, nod and tilt, shared along the neck
    const nod = this.nod.value;
    const yaw = this.headYaw.value - this.chestYaw.value * 0.5 - 0.2 * swing * 0.7;
    const pitch = this.headPitch.value + nod - loco.forwardLean * 0.8 + breath * 0.006;
    const roll = this.headRoll.value - chestRoll * 0.3;
    const neck = k.has('Neck1', 'Neck2')
      ? ([['Neck', 0.22], ['Neck1', 0.16], ['Neck2', 0.17], ['Head', 0.45]] as const)
      : ([['Neck', 0.45], ['Head', 0.55]] as const);
    for (const [bone, share] of neck) {
      k.rotate(bone, AXIS_Y, yaw * share);
      k.rotate(bone, AXIS_X, pitch * share);
      k.rotate(bone, AXIS_Z, roll * share);
    }

    const head = k.bone('Head')!;
    const q = k.quat(head, new THREE.Quaternion());
    const across = AXIS_X.clone().applyQuaternion(q);
    const up = AXIS_Y.clone().applyQuaternion(q);
    for (const eye of ['LeftEye', 'RightEye']) {
      k.rotate(eye, across, this.eyePitch.value);
      k.rotate(eye, up, this.eyeYaw.value);
    }
  }

  private applyArms(t: number, breath: number, swing: number, still: number) {
    const k = this.skeleton;
    const loco = this.locomotion;
    const { wave, typing, chin, talk } = this.poseWeight;

    // Shoulders ride the breath
    k.rotate('LeftShoulder', AXIS_Z, breath * 0.009);
    k.rotate('RightShoulder', AXIS_Z, -breath * 0.009);

    // Never quite still
    k.rotate('LeftArm', AXIS_X, Math.sin(t * 0.7) * 0.014 * still);
    k.rotate('RightArm', AXIS_X, Math.sin(t * 0.63 + 1.7) * 0.014 * still);

    // Walking: arms swing against the legs and the elbows give; running folds them up
    if (loco.moving > 0.002) {
      const m = loco.moving;
      const reach = lerp(0.4, 0.72, loco.run);
      for (const side of SIDES) {
        const sign = side === 'Left' ? 1 : -1;
        const back = swing * sign * reach;
        const flex = lerp(0.12 + Math.max(0, -back) * 0.6, 1.2 + Math.max(0, -back) * 0.3, loco.run);
        k.rotate(`${side}Arm`, AXIS_X, back - loco.forwardLean * 0.4 * m + loco.run * 0.12);
        k.rotate(`${side}Arm`, AXIS_Z, sign * 0.06 * loco.run);
        k.rotate(`${side}ForeArm`, AXIS_X, -flex * m);
        k.rotate(`${side}ForeArm`, AXIS_Y, -sign * 0.45 * loco.run);
      }
    }

    // Waving: the forearm leads, the hand trails a fraction behind
    if (wave.value > 0.02) {
      const inBeat = Math.max(0, this.beatTime - 0.3);
      const fade = smoothstep(0, 0.35, inBeat);
      const s = Math.sin(inBeat * 9.6);
      const lag = Math.sin(inBeat * 9.6 - 0.7);
      k.rotate('RightForeArm', AXIS_Z, s * 0.25 * wave.value * fade);
      k.rotate('RightHand', AXIS_Z, lag * 0.24 * wave.value * fade);
    }

    // Typing: short bursts, finger by finger
    if (typing.value > 0.02) {
      const burst = 0.35 + 0.65 * smoothstep(-0.2, 0.3, Math.sin(t * 1.3) + 0.35);
      FINGERS.forEach((finger, i) => {
        const tap = Math.max(0, Math.sin(t * (12.5 + i * 1.7) + i * 2.1));
        k.rotate(`RightHand${finger}1`, AXIS_X, tap * 0.24 * typing.value * burst);
      });
      k.rotate('RightHand', AXIS_X, Math.sin(t * 7.3) * 0.035 * typing.value * burst);
      k.rotate('RightForeArm', AXIS_Y, Math.sin(t * 1.1) * 0.05 * typing.value);
    }

    // Thinking: a finger strokes the beard now and then
    if (chin.value > 0.02) {
      const stroke = Math.max(0, Math.sin(t * 3.6)) * smoothstep(0.1, 0.5, Math.sin(t * 0.8));
      k.rotate('RightHandIndex1', AXIS_X, stroke * 0.22 * chin.value);
      k.rotate('RightHandIndex2', AXIS_X, stroke * 0.18 * chin.value);
      k.rotate('RightHand', AXIS_X, stroke * 0.05 * chin.value);
    }

    // Talking hands: small beats that land with the words
    if (talk.value > 0.02) {
      const accent = Math.pow(Math.max(0, Math.sin(t * 4.1) * Math.sin(t * 1.7 + 0.6)), 1.5);
      k.rotate('LeftForeArm', AXIS_X, accent * 0.17 * talk.value);
      k.rotate('RightForeArm', AXIS_X, Math.sin(t * 3.7 + 1) * 0.05 * talk.value);
      k.rotate('LeftHand', AXIS_Z, Math.sin(t * 2.9) * 0.06 * talk.value);
    }
  }
}

function wrapAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
