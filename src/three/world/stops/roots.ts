import * as THREE from 'three';
import { drop, easeInOut, easeOut, span, wobble } from '../motion';
import { Model, type PaperMaterials } from '../paper';
import { Stop, type Clock } from '../stop';
import { FRUIT, fruitAt, orange, orangeTree, tuft } from './nature';

/** Jalalabad: orange trees behind a garden wall, and the desk where he sat the exam. */
export class Roots extends Stop {
  override readonly lively = 4.2;
  override readonly notices = [{ at: 2.4, seconds: 1.5, x: -0.45, y: 0.1 }];
  private tree: THREE.Object3D;
  private ripe: THREE.Object3D;
  private loose: THREE.Object3D;
  private exam: THREE.Object3D;
  private pencil: THREE.Object3D;

  constructor(materials: PaperMaterials) {
    super(materials);
    const fruit = orange(materials);
    const plant = (scale: number, count: number) => {
      const tree = orangeTree(materials);
      tree.scale.setScalar(scale);
      FRUIT.slice(0, count).forEach((spot) => {
        const one = fruit.clone();
        one.position.set(...fruitAt(spot));
        one.scale.setScalar(1 / scale);
        tree.add(one);
      });
      return tree;
    };
    this.stand(plant(1.12, 4), [-1.62, -1.75], 0.4);
    this.tree = this.stand(plant(1.32, 6), [-0.86, -0.95], 0, 'tree');
    this.stand(wall(), [-1.2, -0.5], 0.05);
    const table = desk().build(materials);
    this.exam = new Model().box(0.2, 0.006, 0.27, 'orange').build(materials);
    this.pencil = new Model().rod(0.008, 0.17, 'paper', { turn: [0, 0, Math.PI / 2] }, 6).build(materials);
    table.add(this.exam, this.pencil);
    this.stand(table, [0.86, -0.45], -0.32, 'desk');
    this.stand(tuft(1.2, 5), [-0.42, -0.4]);
    this.stand(tuft(1.4, 6), [1.75, -0.9]);

    this.ripe = fruit.clone();
    this.loose = fruit.clone();
    this.group.add(this.ripe, this.loose);
  }

  override move({ t, since }: Clock) {
    const shaken = since('tree');
    this.tree.rotation.z = wobble(shaken / 1.6, 4) * 0.07 + wobble((t - 1.4) / 1.8, 2) * 0.02;
    // The ripe one drops by itself and rolls to his feet
    this.fall(this.ripe, t - 2.2, -0.52, -0.28, 0.2);
    // Shake the tree and another comes down
    this.fall(this.loose, shaken - 0.25, -1.02, -0.22, -0.16);
    // Touch the desk: the exam paper turns over in the air, the pencil hops
    const turned = span(since('desk'), 0, 1.15);
    const up = Math.sin(turned * Math.PI);
    this.exam.position.set(-0.06, 0.741 + up * 0.34, 0.02);
    this.exam.rotation.set(easeInOut(turned) * Math.PI * 2, 0.14, 0);
    const hop = span(since('desk'), 0.1, 0.5);
    this.pencil.position.set(0.13, 0.747 + Math.sin(hop * Math.PI) * 0.09, 0.05);
    this.pencil.rotation.set(0, 0.5 + easeOut(hop) * Math.PI, 0);
  }

  private fall(ball: THREE.Object3D, t: number, x: number, z: number, roll: number) {
    ball.visible = t > 0 && Number.isFinite(t);
    if (!ball.visible) return;
    const rolled = easeOut(span(t, 0.45, 1.3)) * roll;
    ball.position.set(x + rolled, 0.05 + drop(span(t, 0, 0.95)) * 1.15, z);
    ball.rotation.z = -rolled / 0.052;
  }
}

function wall() {
  const model = new Model().box(1.3, 0.34, 0.12, 'card', { at: [0, 0.17, 0] }).box(1.36, 0.035, 0.17, 'paper', { at: [0, 0.357, 0] });
  const front = 0.0615;
  for (let row = 1; row < 3; row++) model.draw([[-0.65, row * 0.113, front], [0.65, row * 0.113, front]]);
  for (let row = 0; row < 3; row++) {
    for (let x = -0.5 + (row % 2) * 0.13; x < 0.62; x += 0.26) {
      model.draw([[x, row * 0.113, front], [x, (row + 1) * 0.113, front]]);
    }
  }
  return model;
}

function desk() {
  const model = new Model().box(0.62, 0.035, 0.42, 'paper', { at: [0, 0.72, 0] }).box(0.52, 0.09, 0.34, 'card', { at: [0, 0.655, 0] });
  for (const x of [-0.27, 0.27]) for (const z of [-0.17, 0.17]) model.box(0.035, 0.7, 0.035, 'sand', { at: [x, 0.35, z] });
  model.box(0.54, 0.03, 0.03, 'sand', { at: [0, 0.2, -0.17] });
  return model;
}
