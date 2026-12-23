import * as THREE from 'three';
import { easeInOut, easeOut, span } from '../motion';
import { blob, Model, ring, type PaperMaterials } from '../paper';
import { Stop, type Clock } from '../stop';

const CENTRE = 1.18;

/** The CT gantry stands behind him like a halo, and scans. */
export class Question extends Stop {
  override readonly lively = 9;
  override readonly notices = [{ at: 4, seconds: 1.4, x: 1.06, y: 1.25 }];
  override readonly reaction = 4;
  private scanner = new THREE.Group();
  private bleed: THREE.Object3D;
  private line: THREE.Object3D;

  constructor(materials: PaperMaterials) {
    super(materials);
    const gantry = new Model()
      .cut(ring(0.92, 0.6), 'paper', { at: [0, CENTRE, 0], crease: 40 }, 0.42)
      .cut([[-0.72, 0], [0.72, 0], [0.6, 0.42], [-0.6, 0.42]], 'card', { at: [0, 0, -0.02] }, 0.36)
      .box(0.18, 0.045, 0.02, 'orange', { at: [0, 0.2, 0.17] });
    circle(gantry, 0.85, CENTRE, 0.212, 72, 0.45);
    // The table, waiting on the far side of the opening
    gantry.box(0.42, 0.05, 1.3, 'card', { at: [0, 0.82, -0.6] }).box(0.26, 0.78, 0.3, 'sand', { at: [0, 0.4, -1.0] });
    const built = gantry.build(materials);
    // Tube and detectors, turning inside the ring
    const parts = new Model();
    for (const [start, length] of [[0.4, 0.8], [0.4 + Math.PI, 0.55]] as const) {
      const band = new THREE.Shape().absarc(0, 0, 0.675, start, start + length, false).absarc(0, 0, 0.61, start + length, start, true);
      parts.cut(band, 'orange', { crease: 40 }, 0.03);
    }
    this.scanner.add(parts.build(materials, { shadow: false }));
    this.scanner.position.set(0, CENTRE, 0.23);
    built.add(this.scanner);
    this.stand(built, [0, -0.75], 0, 'scanner');

    // The screen beside it: one slice of a head, and the model's mark on it
    const screen = monitor().build(materials);
    this.bleed = new Model()
      .cut(blob([[-0.035, 0], [-0.01, 0.04], [0.035, 0.03], [0.04, -0.01], [0.01, -0.035], [-0.025, -0.03]]), 'orange', {}, 0.01)
      .build(materials, { shadow: false });
    this.bleed.position.set(0.05, 1.2, 0.035);
    this.line = new Model().box(0.4, 0.008, 0.006, 'orange').build(materials, { shadow: false });
    screen.add(this.bleed, this.line);
    this.stand(screen, [1.06, -0.6], -0.3, 'scanner');
  }

  override move({ t, since }: Clock) {
    const again = Math.min(4, since('scanner'));
    this.scanner.rotation.z = -(easeInOut(span(t, 0.8, 6)) * 3 + (again < 4 ? easeOut(again / 4) * 2 : 0)) * Math.PI * 2;
    // The line passes down the picture twice, then the find appears
    const pass = again < 4 ? span(again, 0, 1.6) : (span(t, 1.2, 3) * 2) % 1;
    this.line.visible = pass > 0 && pass < 1;
    this.line.position.set(0, 1.4 - pass * 0.36, 0.036);
    const found = again < 4 ? easeOut(span(again, 1.4, 0.5)) : easeOut(span(t, 4, 0.6));
    this.bleed.visible = found > 0;
    this.bleed.scale.setScalar(Math.max(0.01, found));
  }
}

function circle(model: Model, radius: number, y: number, z: number, dashes: number, share: number) {
  for (let i = 0; i < dashes; i++) {
    const a = (i / dashes) * Math.PI * 2;
    const b = a + ((Math.PI * 2) / dashes) * share;
    model.draw([[Math.cos(a) * radius, y + Math.sin(a) * radius, z], [Math.cos(b) * radius, y + Math.sin(b) * radius, z]]);
  }
}

function monitor() {
  const model = new Model()
    .box(0.52, 0.48, 0.04, 'paper', { at: [0, 1.22, 0] })
    .box(0.44, 0.4, 0.01, 'sand', { at: [0, 1.22, 0.022] })
    .rod(0.022, 0.94, 'sand', { at: [0, 0.52, -0.02] })
    .rod(0.17, 0.04, 'card', { at: [0, 0.02, -0.02] });
  const head: [number, number, number][] = [];
  const brain: [number, number, number][] = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    head.push([Math.cos(a) * 0.135, 1.22 + Math.sin(a) * 0.17, 0.029]);
    brain.push([Math.cos(a) * 0.112 * (1 + 0.04 * Math.cos(a * 9)), 1.22 + Math.sin(a) * 0.147 * (1 + 0.03 * Math.sin(a * 11)), 0.029]);
  }
  return model.draw(head).draw(brain).draw([[0, 1.355, 0.029], [0.004, 1.26, 0.029], [-0.004, 1.17, 0.029], [0, 1.09, 0.029]]);
}
