import * as THREE from 'three';
import { clamp, createRandom, Spring } from './skeleton';

interface Target {
  influences: number[];
  index: number;
}

/**
 * Drives the ARKit blendshapes: blinks, brows, smile and light speech.
 * avatar.glb contains only the shapes set here; others were removed to save weight.
 */
export class Face {
  private morphs = new Map<string, Target[]>();
  private smile = new Spring(0.2, 5);
  private brow = new Spring(0, 7);
  private talk = new Spring(0, 9);
  private jaw = new Spring(0, 26, 0.8);
  private wide = new Spring(0, 16);
  private round = new Spring(0, 16);
  private random = createRandom(11);
  private nextBlink = 1.4;
  private blinkAt = -1;
  private nextSyllable = 0;
  private jawGoal = 0;
  private wideGoal = 0;
  private roundGoal = 0;

  constructor(root: THREE.Object3D) {
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
      for (const [name, index] of Object.entries(mesh.morphTargetDictionary)) {
        const list = this.morphs.get(name) ?? [];
        list.push({ influences: mesh.morphTargetInfluences, index });
        this.morphs.set(name, list);
      }
    });
  }

  /** People blink when their gaze jumps. */
  blinkSoon(time: number) {
    if (time - this.blinkAt > 0.6) this.nextBlink = Math.min(this.nextBlink, time + 0.03);
  }

  update(time: number, dt: number, mood: { smile: number; brow: number; talk: boolean; eyeYaw: number; eyePitch: number }) {
    if (time >= this.nextBlink) {
      this.blinkAt = time;
      this.nextBlink = time + (this.random() < 0.18 ? 0.3 : 2 + this.random() * 3.4);
    }
    // Lids close fast and open slower
    const b = time - this.blinkAt;
    const blink = b < 0 || b > 0.24 ? 0 : b < 0.07 ? b / 0.07 : 1 - (b - 0.07) / 0.17;

    const talking = clamp(this.talk.step(mood.talk ? 1 : 0, dt), 0, 1);
    if (time >= this.nextSyllable) {
      // Four to six syllables a second, with the odd pause for breath
      const pause = this.random() < 0.16;
      this.nextSyllable = time + (pause ? 0.28 + this.random() * 0.25 : 0.12 + this.random() * 0.1);
      this.jawGoal = pause ? 0 : 0.08 + this.random() * 0.24;
      this.wideGoal = pause ? 0 : this.random() * 0.35;
      this.roundGoal = !pause && this.random() < 0.35 ? 0.25 + this.random() * 0.3 : 0;
    }
    const jaw = clamp(this.jaw.step(this.jawGoal * talking, dt), 0, 0.5);
    const wide = clamp(this.wide.step(this.wideGoal * talking, dt), 0, 1);
    const round = clamp(this.round.step(this.roundGoal * talking, dt), 0, 1);

    const smile = clamp(this.smile.step(mood.smile, dt), 0, 1) * (1 - 0.35 * talking);
    const brow = clamp(this.brow.step(mood.brow + (jaw > 0.18 ? 0.08 : 0), dt), 0, 1);

    this.set('jawOpen', jaw);
    this.set('mouthFunnel', round * 0.5);
    this.set('mouthPucker', round * 0.3);
    this.pair('mouthStretch', wide * 0.3);
    this.pair('mouthLowerDown', jaw * 0.7);
    this.pair('mouthUpperUp', jaw * 0.25);
    this.set('mouthSmileLeft', smile * 0.92);
    this.set('mouthSmileRight', smile);
    this.pair('mouthDimple', smile * 0.25);
    this.pair('cheekSquint', smile * 0.55);
    this.set('browInnerUp', brow * 0.55);
    this.pair('browOuterUp', brow * 0.4);

    // Lids follow the eyes: a smile narrows them, looking down lowers them
    const down = clamp(mood.eyePitch * 2.2, 0, 0.8);
    const up = clamp(-mood.eyePitch * 2, 0, 0.7);
    this.pair('eyeBlink', clamp(blink + down * 0.3, 0, 1));
    this.pair('eyeSquint', smile * 0.38);
    this.pair('eyeLookDown', down);
    this.pair('eyeLookUp', up);
    this.pair('eyeWide', up * 0.15 + brow * 0.12);
    // His left is +X; a positive yaw looks to his left
    const left = clamp(mood.eyeYaw * 1.6, 0, 0.8);
    const right = clamp(-mood.eyeYaw * 1.6, 0, 0.8);
    this.set('eyeLookOutLeft', left);
    this.set('eyeLookInRight', left);
    this.set('eyeLookOutRight', right);
    this.set('eyeLookInLeft', right);
  }

  private pair(name: string, value: number) {
    this.set(`${name}Left`, value);
    this.set(`${name}Right`, value);
  }

  private set(name: string, value: number) {
    const targets = this.morphs.get(name);
    if (!targets) return;
    for (const { influences, index } of targets) influences[index] = value;
  }
}
