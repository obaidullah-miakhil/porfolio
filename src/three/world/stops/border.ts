import * as THREE from 'three';
import { easeInOut, span, wobble } from '../motion';
import { Model, polygon, type PaperMaterials } from '../paper';
import { Stop, type Clock } from '../stop';
import { stone, tuft } from './nature';

const RAISED = 1.12;

/** The barrier goes up; the suitcase is packed. */
export class Border extends Stop {
  override readonly lively = 3.4;
  override readonly notices = [{ at: 0.5, seconds: 1.5, x: -0.75, y: 1.6 }];
  override readonly reaction = 2.6;
  private boom: THREE.Object3D;
  private suitcase: THREE.Object3D;

  constructor(materials: PaperMaterials) {
    super(materials);
    this.stand(booth(), [-1.5, -1.15], 0.3);
    const post = new Model().box(0.17, 0.86, 0.17, 'card', { at: [0, 0.43, 0] }).box(0.21, 0.04, 0.21, 'paper', { at: [0, 0.88, 0] }).build(materials);
    this.boom = boom(materials);
    this.boom.position.set(0, 0.8, 0.12);
    post.add(this.boom);
    this.stand(post, [-0.98, -0.45], 0, 'barrier');
    this.suitcase = this.stand(suitcase(), [0.72, -0.3], -0.35, 'suitcase');
    this.stand(stone(1.4, 2), [1.3, -0.8]);
    this.stand(tuft(1.3, 8), [1.5, -0.6]);
    this.stand(tuft(1.1, 9), [-0.6, -1.3]);
  }

  override move({ t, since }: Clock) {
    const up = easeInOut(span(t, 0.35, 1.5));
    const again = since('barrier');
    // Touched, it dips and opens again
    const dip = again < 2.6 ? easeInOut(span(again, 0, 0.7)) - easeInOut(span(again, 1.1, 1.2)) : 0;
    this.boom.rotation.z = RAISED * (up - dip * 0.85) + wobble((t - 1.8) / 1.4, 3) * 0.03;
    const knock = since('suitcase');
    this.suitcase.rotation.z = wobble(knock / 1.3, 3) * 0.16;
    this.suitcase.position.y = Math.max(0, Math.sin(Math.min(1, knock / 0.35) * Math.PI)) * 0.09;
  }
}

function booth() {
  const model = new Model()
    .box(0.62, 1.45, 0.56, 'paper', { at: [0, 0.725, 0] })
    .box(0.8, 0.05, 0.76, 'sand', { at: [0, 1.475, 0] })
    .box(0.36, 0.42, 0.02, 'sand', { at: [-0.02, 1.05, 0.28] })
    .box(0.44, 0.035, 0.12, 'card', { at: [-0.02, 0.82, 0.32] });
  model.draw([[-0.02, 0.84, 0.292], [-0.02, 1.26, 0.292]]);
  for (let y = 0.2; y < 0.8; y += 0.2) model.draw([[-0.31, y, 0.281], [0.31, y, 0.281]]);
  return model;
}

function boom(materials: PaperMaterials) {
  const model = new Model().box(1.5, 0.075, 0.05, 'paper', { at: [0.68, 0, 0] });
  // Slanted stripes, folded round the bar
  for (let i = 0; i < 4; i++) {
    const x = 0.26 + i * 0.33;
    model.cut(polygon([[x, -0.039], [x + 0.13, -0.039], [x + 0.17, 0.039], [x + 0.04, 0.039]]), 'orange', undefined, 0.056);
  }
  model.box(0.2, 0.13, 0.1, 'sand', { at: [-0.13, 0, 0] });
  model.rod(0.045, 0.09, 'card', { turn: [Math.PI / 2, 0, 0] });
  const arm = model.build(materials);
  return arm;
}

function suitcase() {
  const model = new Model().box(0.4, 0.54, 0.2, 'paper', { at: [0, 0.32, 0] });
  for (const y of [0.17, 0.32, 0.47]) model.draw([[-0.2, y, 0.101], [0.2, y, 0.101]]).draw([[0.201, y, 0.1], [0.201, y, -0.1]]).draw([[-0.201, y, 0.1], [-0.201, y, -0.1]]);
  for (const x of [-0.09, 0.09]) model.box(0.016, 0.24, 0.016, 'sand', { at: [x, 0.71, -0.05] });
  model.box(0.2, 0.03, 0.03, 'card', { at: [0, 0.83, -0.05] });
  for (const x of [-0.14, 0.14]) model.rod(0.032, 0.03, 'sand', { at: [x, 0.032, 0.05], turn: [0, 0, Math.PI / 2] });
  model.rod(0.055, 0.008, 'orange', { at: [0.08, 0.4, 0.103], turn: [Math.PI / 2, 0, 0] });
  model.cut([[-0.15, 0.2], [-0.03, 0.2], [-0.03, 0.28], [-0.15, 0.28]], 'sand', { at: [0, 0, 0.102], turn: [0, 0, 0.05] }, 0.006);
  return model;
}
