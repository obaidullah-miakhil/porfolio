import * as THREE from 'three';
import { easeOut, span, wobble } from '../motion';
import { Model, type PaperMaterials } from '../paper';
import { Stop, type Clock } from '../stop';

const LINES = [
  [0, 0.3], [0.05, 0.36], [0.05, 0.22], [0, 0.32], [0.05, 0.26],
] as const;

/** The workbench, and the robot from Robo Tech 01. */
export class Building extends Stop {
  override readonly lively = 11;
  override readonly notices = [{ at: 1.1, seconds: 2.2, x: 0.75, y: 0.5 }];
  override readonly reaction = 2.6;
  private code: THREE.Object3D[] = [];
  private lamp: THREE.Object3D;
  private robot: Robot;

  constructor(materials: PaperMaterials) {
    super(materials);
    const bench = workbench().build(materials);
    LINES.forEach(([indent, length], i) => {
      const line = new Model()
        .box(length, 0.022, 0.006, i === 1 ? 'orange' : 'sand', { at: [length / 2, 0, 0], crease: 0 })
        .build(materials, { shadow: false });
      line.position.set(-0.44 + indent, 1.3 - i * 0.065, 0.028);
      this.code.push(line);
      bench.add(line);
    });
    this.lamp = lampHead().build(materials);
    this.lamp.position.set(0.44, 1.24, 0.02);
    bench.add(this.lamp);
    this.stand(bench, [-1.12, -0.7], 0.3, 'bench');
    this.stand(new Model().box(0.36, 0.34, 0.36, 'card', { at: [0, 0.17, 0] }).box(0.28, 0.26, 0.28, 'paper', { at: [0.02, 0.47, 0], turn: [0, 0.3, 0] }), [1.42, -0.8], 0.2);
    this.robot = new Robot(materials);
    this.stand(this.robot.group, [0.72, -0.22], 0, 'robot');
  }

  override move({ t, since }: Clock) {
    const typed = since('bench') < 2.6 ? since('bench') + 0.2 : t;
    this.code.forEach((line, i) => {
      // Letter by letter rather than smoothly
      const done = Math.floor(span(typed, 0.7 + i * 0.42, 0.4) * 9) / 9;
      line.visible = done > 0;
      line.scale.x = Math.max(0.01, done);
    });
    this.lamp.rotation.z = -0.5 + wobble(since('bench') / 1.8, 3) * 0.2;
    this.robot.move(t, since('robot'));
  }
}

class Robot {
  readonly group = new THREE.Group();
  private body = new THREE.Group();
  private head: THREE.Object3D;
  private eyes: THREE.Object3D;
  private arm = new THREE.Group();
  private wheels: THREE.Object3D[] = [];

  constructor(materials: PaperMaterials) {
    const trunk = new Model()
      .box(0.34, 0.25, 0.24, 'paper', { at: [0, 0.275, 0] })
      .box(0.16, 0.07, 0.01, 'sand', { at: [0, 0.3, 0.122] })
      .rod(0.03, 0.05, 'sand', { at: [0, 0.42, 0] })
      .box(0.035, 0.17, 0.035, 'sand', { at: [-0.205, 0.27, 0.03], turn: [-0.4, 0, -0.15] })
      .build(materials);
    this.head = new Model()
      .box(0.25, 0.18, 0.2, 'paper', { at: [0, 0.09, 0] })
      .box(0.2, 0.1, 0.01, 'sand', { at: [0, 0.095, 0.102] })
      .rod(0.006, 0.09, 'sand', { at: [0, 0.22, 0] }, 6)
      .ball(0.028, 'orange', { at: [0, 0.285, 0] })
      .build(materials);
    this.head.position.y = 0.445;
    this.eyes = new Model()
      .rod(0.017, 0.012, 'ink', { at: [-0.045, 0, 0], turn: [Math.PI / 2, 0, 0] })
      .rod(0.017, 0.012, 'ink', { at: [0.045, 0, 0], turn: [Math.PI / 2, 0, 0] })
      .build(materials, { shadow: false });
    this.eyes.position.set(0, 0.1, 0.11);
    this.head.add(this.eyes);
    this.arm.position.set(0.19, 0.37, 0.02);
    this.arm.add(new Model().box(0.035, 0.18, 0.035, 'sand', { at: [0, -0.08, 0] }).ball(0.026, 'orange', { at: [0, -0.18, 0] }).build(materials));
    this.body.add(trunk, this.head, this.arm);
    for (const x of [-0.15, 0.15]) {
      const wheel = new Model()
        .rod(0.085, 0.05, 'card', { turn: [0, 0, Math.PI / 2] })
        .rod(0.03, 0.06, 'orange', { turn: [0, 0, Math.PI / 2] }, 6)
        .build(materials);
      wheel.position.set(x, 0.085, 0);
      this.wheels.push(wheel);
      this.body.add(wheel);
    }
    this.group.add(this.body);
  }

  move(t: number, poked: number) {
    // It rolls over to him, turns to the visitor and waves; touched, it hops and does it again
    const rolled = easeOut(span(t, 0.4, 1.7));
    this.group.position.x = (1 - rolled) * 1.3;
    this.wheels.forEach((wheel) => (wheel.rotation.x = (rolled * 1.3) / 0.085));
    const facing = easeOut(span(t, 1.6, 0.6));
    const spin = poked < 1.2 ? easeOut(poked / 1.2) * Math.PI * 2 : 0;
    this.body.rotation.y = -1.35 * (1 - facing) - 0.18 + spin;
    this.body.position.y = Math.max(0, Math.sin(Math.min(1, poked / 0.4) * Math.PI)) * 0.12;
    const hello = Math.max(wave(t - 2.2, 2.2), wave(poked - 0.5, 1.9));
    this.arm.rotation.z = hello * 2.5 + (hello > 0.5 ? Math.sin(t * 13) * 0.32 : 0) + 0.15;
    this.head.rotation.z = Math.sin(hello * Math.PI) * 0.1 + hello * 0.08;
    // It looks up at him now and then, and blinks
    this.head.rotation.y = easeOut(span(t, 5, 0.5)) * -0.7 * (1 - easeOut(span(t, 7.4, 0.5)));
    const blink = [2.1, 4.6, 6.9, 9.2].some((at) => t > at && t < at + 0.13);
    this.eyes.scale.y = blink ? 0.12 : 1;
  }
}

/** 0 → 1 → 0 over `length` seconds, with a steady middle. */
const wave = (t: number, length: number) => easeOut(span(t, 0, 0.35)) * (1 - easeOut(span(t, length - 0.4, 0.4)));

function workbench() {
  const model = new Model()
    .box(1.25, 0.05, 0.5, 'paper', { at: [0, 0.78, 0] })
    .box(0.05, 0.76, 0.42, 'card', { at: [-0.56, 0.38, 0] })
    .box(0.38, 0.62, 0.42, 'card', { at: [0.38, 0.31 + 0.13, 0] })
    // The screen
    .box(0.66, 0.42, 0.035, 'paper', { at: [-0.18, 1.17, 0] })
    .box(0.05, 0.16, 0.03, 'sand', { at: [-0.18, 0.88, -0.03] })
    .box(0.24, 0.014, 0.14, 'sand', { at: [-0.18, 0.812, 0] })
    .box(0.36, 0.014, 0.12, 'sand', { at: [-0.18, 0.812, 0.17] })
    // A mug
    .rod(0.036, 0.08, 'card', { at: [-0.5, 0.845, 0.12] });
  for (const y of [0.24, 0.44, 0.64]) {
    model.draw([[0.19, y + 0.09, 0.211], [0.57, y + 0.09, 0.211]]).box(0.09, 0.016, 0.02, 'sand', { at: [0.38, y + 0.02, 0.218] });
  }
  // The lamp's arm
  model.rod(0.055, 0.025, 'sand', { at: [0.5, 0.818, 0.02] });
  model.rod(0.01, 0.28, 'sand', { at: [0.54, 0.95, 0.02], turn: [0, 0, -0.3] }, 8);
  return model.rod(0.01, 0.26, 'sand', { at: [0.515, 1.16, 0.02], turn: [0, 0, 0.62] }, 8);
}

function lampHead() {
  const cone = new THREE.CylinderGeometry(0.03, 0.1, 0.13, 20);
  return new Model().add(cone, 'orange', { at: [0, -0.05, 0], crease: 40 });
}
