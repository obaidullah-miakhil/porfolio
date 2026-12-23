import type * as THREE from 'three';
import { settle, span, wobble } from '../motion';
import { Model, type PaperMaterials } from '../paper';
import { Stop, type Clock } from '../stop';

/** The lab: a class diagram going up on the board, and desks with laptops. */
export class Teaching extends Stop {
  override readonly lively = 3;
  override readonly notices = [{ at: 0.7, seconds: 1.2, x: -1, y: 1.5 }];
  private steps: THREE.Object3D[] = [];
  private lids: THREE.Object3D[] = [];

  constructor(materials: PaperMaterials) {
    super(materials);
    const board = whiteboard().build(materials);
    const card = (colour: 'orange' | 'card', x: number, y: number, w: number, h: number) => {
      const one = new Model().box(w, h, 0.016, colour).build(materials, { shadow: false });
      one.position.set(x, y, 0.03);
      this.steps.push(one);
      board.add(one);
    };
    card('orange', 0, 1.62, 0.3, 0.17);
    const lines = new Model()
      .draw([[0, 0.135, 0], [0, 0.05, 0]])
      .draw([[-0.34, -0.03, 0], [-0.34, 0.05, 0], [0.34, 0.05, 0], [0.34, -0.03, 0]])
      .build(materials);
    lines.position.set(0, 1.4, 0.03);
    this.steps.push(lines);
    board.add(lines);
    card('card', -0.34, 1.29, 0.27, 0.16);
    card('card', 0, 1.24, 0.27, 0.07);
    card('card', 0.34, 1.29, 0.27, 0.16);
    this.stand(board, [-1.02, -0.85], 0.24, 'board');

    [[0.86, -0.5], [1.62, -0.85], [1.02, -1.5]].forEach(([x, z], i) => this.stand(this.place(i === 0), [x, z], -0.28, 'laptops'));
  }

  private place(first: boolean) {
    const desk = new Model().box(0.58, 0.03, 0.4, 'paper', { at: [0, 0.6, 0] });
    for (const x of [-0.25, 0.25]) desk.box(0.03, 0.6, 0.34, 'card', { at: [x, 0.3, 0] });
    desk.box(0.32, 0.018, 0.22, 'sand', { at: [0, 0.625, 0] });
    // A stool, pushed in
    desk.rod(0.13, 0.03, 'sand', { at: [0.02, 0.4, 0.34] }).rod(0.018, 0.4, 'card', { at: [0.02, 0.2, 0.34] }).rod(0.1, 0.02, 'card', { at: [0.02, 0.01, 0.34] });
    const built = desk.build(this.materials);
    const lid = new Model()
      .box(0.32, 0.21, 0.012, 'card', { at: [0, 0.105, 0] })
      .rod(0.018, 0.006, first ? 'orange' : 'paper', { at: [0, 0.11, 0.008], turn: [Math.PI / 2, 0, 0] })
      .build(this.materials);
    lid.position.set(0, 0.634, 0.1);
    built.add(lid);
    this.lids.push(lid);
    return built;
  }

  override move({ t, since }: Clock) {
    const redraw = since('board');
    const clock = redraw < 2 ? redraw + 0.3 : t;
    this.steps.forEach((step, i) => {
      const up = settle(span(clock, 0.5 + i * 0.24, 0.45));
      step.visible = clock > 0.5 + i * 0.24;
      step.scale.setScalar(Math.max(0.01, up));
    });
    // Lids open as the class starts; a touch claps them
    this.lids.forEach((lid, i) => {
      const open = settle(span(t, 0.3 + i * 0.18, 0.6));
      lid.rotation.x = -Math.PI / 2 + open * (Math.PI / 2 + 0.28) - Math.abs(wobble((since('laptops') - i * 0.08) / 1.1, 2)) * 1.2;
    });
  }
}

function whiteboard() {
  const model = new Model().box(1.24, 0.82, 0.03, 'paper', { at: [0, 1.42, 0] }).box(1.3, 0.04, 0.09, 'sand', { at: [0, 1.0, 0.02] });
  for (const x of [-0.5, 0.5]) {
    model.box(0.035, 1.9, 0.035, 'sand', { at: [x, 0.95, -0.04], turn: [-0.03, 0, 0] });
    model.box(0.035, 0.035, 0.5, 'sand', { at: [x, 0.018, 0] });
  }
  model.rod(0.012, 0.12, 'orange', { at: [0.3, 1.035, 0.03], turn: [0, 0, Math.PI / 2] }, 8);
  return model.box(1.0, 0.03, 0.03, 'sand', { at: [0, 0.42, -0.02] });
}
